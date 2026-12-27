import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { Alat } from "../lib/alat.mjs";
import { Simpanan } from "../lib/simpan.mjs";
import * as V from "../lib/video.mjs";
import * as A from "../public/aturan.js";
import * as N from "../public/naskah.js";
import { buatServer } from "../server.mjs";

const MD = `# Judul

| Waktu | Visual | Teks Overlay | Ucapan |
| :--- | :--- | :--- | :--- |
| **00:00–00:03** *(Hook)* | Wajah | \`Data lo aman?\` | Password lo bukan masalah utamanya. |
| **00:03–00:15** *(Problem + Reveal)* | Jalankan \`a \\| b\` | \`...\` | \`...\` |

| Bukan | naskah |
`;
const adaFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;

test("naskah dibaca dari tabel brief, contoh kosong dilewati", () => {
  const n = N.uraikanNaskah(MD);
  assert.equal(n.length, 2);
  assert.deepEqual(n[0], { mulai: 0, selesai: 3, nama: "Hook", visual: "Wajah", teks: "Data lo aman?", ucapan: "Password lo bukan masalah utamanya." });
  assert.deepEqual([n[1].visual, n[1].teks, n[1].ucapan, n[1].selesai], ["Jalankan `a | b`", "", "", 15]);
  assert.equal(N.ucapanPenuh(n), "Password lo bukan masalah utamanya.");
  assert.deepEqual(N.uraikanNaskah(undefined), []);
  assert.equal(N.hitungKata("Wi-Fi 2.4 GHz, don't – panik!"), 5);
  assert.equal(N.hitungDetik("kata ".repeat(145)), 60);
});

test("subtitle dipotong di tanda baca, jeda, dan panjang baris, tanpa tumpang tindih", () => {
  const kata = "Password lo aman, tapi datanya bocor. Cek sekarang juga ya teman-teman semua".split(" ").map((text, i) => ({ text, start: i * 0.3 + (i > 8 ? 2 : 0), end: i * 0.3 + 0.28 + (i > 8 ? 2 : 0) }));
  const c = N.jadiSubtitle(kata);
  assert.equal(c.map((x) => x.teks).join(" "), kata.map((k) => k.text).join(" "));
  assert.equal(c[0].teks, "Password lo aman,");
  assert.ok(c.every((x) => x.teks.length <= 26));
  for (let i = 1; i < c.length; i += 1) assert.ok(c[i].mulai >= c[i - 1].selesai - 1e-9, `baris ${i}`);
  assert.equal(N.periksaSubtitle(c), "");
  assert.deepEqual(N.jadiSubtitle([]), []);
  const sisa = "Tapi itu bukan masalah utamanya.".split(" ").map((text, i) => ({ text, start: i * 0.3, end: i * 0.3 + 0.28 }));
  assert.deepEqual(N.jadiSubtitle(sisa).map((x) => x.teks), ["Tapi itu bukan", "masalah utamanya."]);
});

test("SRT bolak-balik, SRT asing dibaca, waktu kacau ditolak", () => {
  const c = [{ mulai: 0.5, selesai: 1.25, teks: "Satu" }, { mulai: 3661.001, selesai: 3662, teks: "Dua\nbaris" }];
  assert.deepEqual(N.bacaSrt(N.tulisSrt(c)), c);
  assert.equal(N.jamSrt(59.9996), "00:01:00,000");
  assert.equal(N.bacaSrt("\uFEFF1\r\n00:00:01.000 --> 00:00:02.000\r\nHalo\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\n\r\n").length, 1);
  assert.deepEqual(N.bacaSrt("bukan subtitle"), []);
  assert.match(N.periksaSubtitle([c[1], c[0]]), /baris 2/);
  assert.match(N.periksaSubtitle([{ mulai: 2, selesai: 2, teks: "x" }]), /baris 1/);
});

test("teks subtitle tidak bisa menjadi perintah gaya", () => {
  const a = N.tulisAss([{ mulai: 0, selesai: 61.5, teks: "{\\fs200}besar\nC:\\Windows" }]);
  assert.ok(a.includes("0:00:00.00,0:01:01.50,Utama,,0,0,0,,(/fs200)besar\\NC:/Windows"));
});

test("pemeriksa video dan caption", () => {
  const v = { lebar: 1080, tinggi: 1920, durasi: 40, fps: 30, suara: true, keras: -14, jejak: [] };
  assert.ok(N.periksaVideo(v).every((x) => x.ok));
  const s = N.periksaVideo({ ...v, lebar: 1920, tinggi: 1080, keras: -30, jejak: ["lokasi"], durasi: 200 }).filter((x) => !x.ok).map((x) => x.nama);
  assert.deepEqual(s, ["Ukuran", "Durasi", "Keras suara", "Data pribadi"]);
  assert.equal(N.periksaVideo({ ...v, suara: false, keras: undefined }).find((x) => x.nama === "Suara").ok, false);
  assert.equal(N.periksaCaption(""), null);
  assert.match(N.periksaCaption("Halo\n#a #b").teks, /2 tagar, baris pertama 4 huruf/);
  assert.match(N.periksaCaption("x".repeat(2300)).awas, /Kelebihan 100 huruf/);
});

function meja(t) {
  const akar = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "reels-")));
  t.after(() => fs.rmSync(akar, { recursive: true, force: true, maxRetries: 5 }));
  const dir = path.join(akar, "konten", "posts", "x");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "brief.md"), MD);
  const s = new Simpanan(path.join(akar, "konten", "papan.json"));
  s.simpan(A.tambah(A.papanKosong(), { judul: "Satu", format: "Reels", folder: "konten/posts/x/" }).papan, "belum-ada");
  return { akar, dir, s, alat: new Alat(s.berkas, { rumah: akar }), k: s.baca().papan.kartu[0] };
}

test("media hanya dari folder kartu, subtitle diperiksa sebelum ditulis", async (t) => {
  const { akar, dir, alat, k } = meja(t);
  fs.writeFileSync(path.join(dir, "klip satu.mp4"), "0123456789");
  fs.writeFileSync(path.join(akar, "rahasia.mp4"), "x");
  assert.equal(alat.media(k, "klip satu.mp4"), path.join(dir, "klip satu.mp4"));
  for (const n of ["../../../rahasia.mp4", "brief.md", "siap", "constructor", "", "tidak-ada.mp4"]) assert.equal(alat.media(k, n), null, n);
  assert.throws(() => alat.subtitle(k, { teks: "kosong" }), { kode: "tidak-sah" });
  assert.throws(() => alat.subtitle(k, {}), { kode: "tidak-sah" });
  assert.ok(!fs.existsSync(path.join(dir, "subtitle.srt")));
  assert.equal(alat.subtitle(k, { teks: "1\n00:00:00,000 --> 00:00:01,000\nHalo" }).baris, 1);
  assert.equal(alat.bahan(k).naskah.length, 2);
  await assert.rejects(alat.sampul(k, { nama: "klip satu.mp4", detik: "0;x" }));
});

test("server mengalirkan potongan video dan menolak situs lain", async (t) => {
  const { dir, s, alat } = meja(t);
  fs.writeFileSync(path.join(dir, "klip satu.mp4"), "0123456789");
  const server = buatServer(s, alat);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const { port } = server.address();
  const minta = (jalan, kepala = {}) => new Promise((ya) => http.get({ host: "127.0.0.1", port, path: jalan, headers: { host: `127.0.0.1:${port}`, ...kepala } }, (r) => { let x = ""; r.on("data", (d) => { x += d; }); r.on("end", () => ya([r.statusCode, x, r.headers["content-range"]])); }));
  const J = "/media/01/klip%20satu.mp4";
  assert.deepEqual(await minta(J), [200, "0123456789", undefined]);
  assert.deepEqual(await minta(J, { range: "bytes=2-4" }), [206, "234", "bytes 2-4/10"]);
  assert.deepEqual(await minta(J, { range: "bytes=8-" }), [206, "89", "bytes 8-9/10"]);
  assert.deepEqual(await minta(J, { range: "bytes=-3" }), [206, "789", "bytes 7-9/10"]);
  assert.equal((await minta(J, { range: "bytes=50-" }))[0], 416);
  assert.equal((await minta(J, { "sec-fetch-site": "cross-site" }))[0], 403);
  assert.equal((await minta("/media/01/..%2Fbrief.md"))[0], 404);
});

test("rakit: 9:16, suara rata, subtitle tertempel, jejak hilang, asli utuh", { skip: !adaFfmpeg && "ffmpeg tidak ada" }, async (t) => {
  const { dir, alat, k } = meja(t);
  const asli = path.join(dir, "rekaman.mp4");
  const b = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=c=0x203040:s=640x360:r=24:d=3", "-f", "lavfi", "-i", "sine=f=300:d=3", "-af", "volume=0.05", "-metadata", "location=+06.17+106.82/", "-shortest", "-pix_fmt", "yuv420p", asli]);
  assert.equal(b.status, 0, String(b.stderr));
  const semula = fs.readFileSync(asli);
  assert.deepEqual((await V.info(asli)).jejak, ["lokasi"]);
  alat.subtitle(k, { teks: "1\n00:00:00,000 --> 00:00:03,000\nHALO DUNIA" });
  alat.rakit(k, { nama: "rekaman.mp4", subtitle: true });
  await alat.menunggu;
  assert.equal(alat.kerja.ok, true, JSON.stringify(alat.kerja.hasil));
  const p = alat.kerja.hasil.periksa;
  assert.deepEqual([p.lebar, p.tinggi, p.fps, p.suara, p.jejak], [1080, 1920, 30, true, []]);
  assert.ok(Math.abs(p.keras + 14) < 1.5, `${p.keras} LUFS`);
  assert.ok(Math.abs(p.durasi - 3) < 0.2);
  assert.ok(fs.readFileSync(asli).equals(semula));
  // Terang di pita subtitle membuktikan hurufnya benar-benar tergambar.
  const g = spawnSync("ffmpeg", ["-v", "error", "-ss", "1", "-i", path.join(dir, "out", "reels-siap.mp4"), "-frames:v", "1", "-vf", "crop=800:140:140:1390,format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1e7 }).stdout;
  assert.ok(g.some((x) => x > 200), "subtitle tidak terlihat");
  await alat.sampul(k, { nama: "rekaman.mp4", detik: 1 });
  assert.equal(alat.media(k, "sampul"), path.join(dir, "out", "sampul.jpg"));
  assert.throws(() => alat.rakit(k, { nama: "../x.mp4" }), { kode: "alat" });
});
