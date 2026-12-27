import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as A from "../public/aturan.js";
import { gudangContoh, papanContoh } from "../public/contoh.js";
import * as F from "../public/flsr.js";
import { Alat } from "../lib/alat.mjs";
import { berkasReferensi, REFERENSI, Simpanan } from "../lib/simpan.mjs";
import { buatServer } from "../server.mjs";

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "papan.mjs");
const nilai = (pilar, bukti, kerja, beda) => ({ pilar, bukti, kerja, beda });
const ref = (isi) => ({ id: "R01", ...F.referensiBaru({ judul: "Satu", ...isi }) });
function tempat(t) {
  const akar = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "flsr-")));
  t.after(() => fs.rmSync(akar, { recursive: true, force: true, maxRetries: 5 }));
  const konten = path.join(akar, "konten");
  fs.mkdirSync(path.join(konten, "posts"), { recursive: true });
  const papan = new Simpanan(path.join(konten, "papan.json"));
  return { akar, konten, papan, gudang: new Simpanan(berkasReferensi(papan.berkas), { jenis: REFERENSI }) };
}
const isiGudang = (s, isi) => { const { rev, papan } = s.baca(); return s.simpan(F.tambahReferensi(papan, isi).gudang, rev); };

test("angka dibaca seperti orang menulisnya", () => {
  for (const [teks, n] of [["", null], ["52300", 52300], ["52.300", 52300], ["1,234,567", 1234567], ["52,3 rb", 52300], ["12.5K", 12500], ["1,2jt", 1200000], ["0", 0]]) assert.equal(F.bacaAngka(teks), n, teks);
  for (const teks of ["banyak", "12,5", "1.23", "-4", "5 miliar"]) assert.equal(F.bacaAngka(teks), undefined, teks);
});

test("rasio dan nilai performa mengikuti batas 3 dan 5", () => {
  const performa = (angka, rata) => F.skor(ref({ angka, rata })).performa;
  assert.equal(F.rasio(ref({ angka: 100, rata: null })), null);
  assert.deepEqual([performa(null, 10), performa(29, 10), performa(30, 10), performa(49, 10), performa(50, 10)], [0, 0, 1, 1, 2]);
});

test("lolos butuh nilai lengkap, total 7, dan tiga kriteria wajib di atas 0", () => {
  const s = (n, isi) => F.skor(ref({ nilai: nilai(...n), ...isi }));
  assert.equal(s([2, 2, 2, 1]).lolos, true); // tanpa angka performa tetap bisa lolos
  assert.equal(s([2, 2, 1, 1]).lolos, false);
  assert.match(s([2, 2, null, 2], { angka: 50, rata: 10 }).alasan, /Belum dinilai: bisa dikerjakan/);
  assert.match(s([2, 2, 2, 0], { angka: 50, rata: 10 }).alasan, /pembeda/);
  assert.equal(s([2, 2, 0, 2], { angka: 50, rata: 10 }).lolos, true); // kriteria tidak wajib boleh 0
});

test("tiga teratas diurutkan, dan kartu yang dihapus mengembalikan kandidatnya", () => {
  let g = F.gudangKosong();
  for (const [judul, n, isi] of [["a", [2, 2, 2, 1]], ["b", [2, 2, 2, 2]], ["c", [2, 2, 2, 1], { angka: 90, rata: 10 }], ["d", [2, 2, 2, 1], { angka: 60, rata: 10 }], ["e", [0, 2, 2, 2]]]) g = F.tambahReferensi(g, { judul, nilai: nilai(...n), ...isi }).gudang;
  let p = A.papanKosong();
  assert.deepEqual(F.teratas(g, p).map((x) => x.r.judul), ["c", "d", "b"]);
  p = A.tambah(p, { judul: "c" }).papan;
  g = F.ubahReferensi(g, "R03", { kartu: "#01", dipilih: "2026-12-28" });
  assert.deepEqual(F.teratas(g, p).map((x) => x.r.judul), ["d", "b", "a"]);
  assert.equal(F.diambilMinggu(g, p, "2027-01-03"), 1);
  assert.equal(F.diambilMinggu(g, p, "2027-01-04"), 0);
  assert.equal(F.teratas(g, A.hapus(p, "#01"))[0].r.judul, "c");
});

test("kartu hanya dibuat kalau lolos dan pembedanya ditulis", () => {
  const lolos = { nilai: nilai(2, 2, 2, 1), pilar: 4, tautan: "https://a.b/c" };
  assert.throws(() => F.isiKartu(ref({})), /Belum dinilai/);
  assert.throws(() => F.isiKartu(ref(lolos)), /pembeda/);
  const isi = F.isiKartu(ref({ ...lolos, pembeda: "Diuji di laptop lama." }));
  assert.deepEqual(isi, { judul: "Satu", pilar: 4, format: "Carousel", sumber: "https://a.b/c" });
  assert.deepEqual(A.periksaPapan(A.tambah(A.papanKosong(), isi).papan), []);
});

test("hasil bedah hanya mengisi yang kosong", () => {
  const h = { akun: "dia", durasi: 33.6, tanggal: "2026-12-01", caption: "Baris satu\nBaris dua", transkrip: "[00:00] Laptop ini mau\n[00:02] dibuang. Tapi tunggu dulu.\n" };
  assert.deepEqual(F.dariBedah(ref({ akun: "@gue" }), h), { tanggal: "2026-12-01", hook: "Laptop ini mau dibuang.", bentuk: "Video 34 detik" });
  assert.deepEqual(F.dariBedah(ref({}), { caption: "Baris satu\nBaris dua", tanggal: "2026-99-01" }), { hook: "Baris satu" });
});

test("data yang salah ditolak", () => {
  const g = F.tambahReferensi(F.gudangKosong(), { judul: "Satu" }).gudang;
  assert.deepEqual(F.periksaGudang(g), []);
  for (const isi of [{ judul: " " }, { pilar: 9 }, { angka: 1.5 }, { rata: 0 }, { tautan: "javascript:alert(1)" }, { nilai: nilai(3, 0, 0, 0) }, { nilai: {} }, { kartu: "06" }, { tanggal: "besok" }, { arsip: "ya" }, { asing: 1 }, { hook: "x".repeat(501) }]) {
    assert.ok(F.periksaGudang(F.ubahReferensi(g, "R01", isi)).length > 0, JSON.stringify(isi).slice(0, 60));
  }
  assert.ok(F.periksaGudang({ ...g, idTerakhir: 0 }).length > 0);
  assert.ok(F.periksaGudang(F.tambahAkun(g, { nama: "" }).gudang).length > 0);
});

test("pencarian mencocokkan semua kata dan saringan", () => {
  let g = F.gudangKosong();
  g = F.tambahReferensi(g, { judul: "Satu", pola: "Buka dengan hasil", pilar: 2, angka: 50, rata: 10 }).gudang;
  g = F.tambahReferensi(g, { judul: "Dua", hook: "Hasil dulu", pilar: 4 }).gudang;
  const cari = (x) => F.cariReferensi(g, x).map((r) => r.judul);
  assert.deepEqual(cari({ cari: "HASIL" }), ["Satu", "Dua"]);
  assert.deepEqual(cari({ cari: "hasil buka" }), ["Satu"]);
  assert.deepEqual([cari({ pilar: "4" }), cari({ rasioMin: 3 })], [["Dua"], ["Satu"]]);
});

test("rasio konten sendiri menunggu tiga pembanding", () => {
  let p = A.papanKosong();
  const tayang = (n, tanggal) => { p = A.tambah(p, { judul: "x", status: "tayang", tanggal, hasil: { saves: 1, shares: 1, dm: 0, ...(n && { tayangan: n }) } }).papan; };
  tayang(100, "2026-12-01"); tayang(200, "2026-12-02"); tayang(null, "2026-12-03"); tayang(900, "2026-12-04");
  assert.equal(F.rasioSendiri(p, p.kartu[3]), null);
  tayang(300, "2026-12-05");
  assert.deepEqual(F.rasioSendiri(p, p.kartu[3]), { rata: 200, rasio: 4.5 });
  assert.equal(F.rasioSendiri(p, p.kartu[2]), null);
  const r = F.dariHasil(p, p.kartu[3]);
  assert.deepEqual([r.dari, r.angka, r.rata], ["#04", 900, 200]);
  assert.deepEqual(F.periksaReferensi({ id: "R01", ...r }), []);
  assert.deepEqual(A.periksaPapan(p), []);
  assert.equal(A.rekap(p).pilar[0].tayangan, 375);
  assert.ok(A.periksaKartu(A.ubah(p, "#01", { hasil: { saves: 1, shares: 1, dm: 1, tayangan: -1 } }).kartu[0]).length);
});

test("data contoh sah", () => {
  assert.deepEqual(F.periksaGudang(gudangContoh("2026-12-27")), []);
  assert.equal(F.teratas(gudangContoh("2026-12-27"), papanContoh("2026-12-27")).length, 2);
});

test("referensi disimpan terpisah, dengan cadangan sendiri", (t) => {
  const { papan, gudang } = tempat(t);
  papan.simpan(A.tambah(papan.baca().papan, { judul: "Kartu" }).papan, "belum-ada");
  const sebelum = fs.readFileSync(papan.berkas);
  isiGudang(gudang, { judul: "Satu" });
  const layar = gudang.baca();
  isiGudang(gudang, { judul: "Dua" });
  assert.throws(() => gudang.simpan(layar.papan, layar.rev), { kode: "bentrok" });
  assert.deepEqual(fs.readFileSync(papan.berkas), sebelum);
  assert.ok(papan.cadangan().every((c) => c.nama.startsWith("papan-")));
  assert.ok(gudang.cadangan().every((c) => c.nama.startsWith("referensi-")));
  assert.throws(() => gudang.pulihkan(papan.cadangan()[0].nama), { kode: "tidak-sah" });
  fs.writeFileSync(gudang.berkas, "{rusak");
  assert.throws(() => gudang.baca(), { kode: "rusak" });
  assert.equal(papan.baca().papan.kartu.length, 1);
  gudang.pulihkan(gudang.cadangan().find((c) => c.jumlah === 1).nama);
  assert.deepEqual(gudang.baca().papan.referensi.map((r) => r.judul), ["Satu"]);
});

test("brief diisi pola dan pembeda dari referensinya", (t) => {
  const { akar, konten, papan } = tempat(t);
  fs.mkdirSync(path.join(konten, "_templates"));
  fs.writeFileSync(path.join(konten, "_templates", "reels-brief.md"), "# x\n\n- **Pola yang dipakai ulang (FLSR):** `...`\n- **Pembeda (1 kalimat):** `...`\n\n---\n");
  const k = { ...A.kartuBaru({ judul: "Uji", format: "Reels", tanggal: "2026-12-30" }), id: "#01" };
  const h = new Alat(papan.berkas, { rumah: akar }).siapkan(k, ref({ pola: "Hasil dulu $&", pembeda: "Diuji sendiri" }));
  const brief = fs.readFileSync(path.join(akar, h.folder, "brief.md"), "utf8");
  assert.match(brief, /FLSR\):\*\* Hasil dulu \$& \(R01\)\n- \*\*Pembeda \(1 kalimat\):\*\* Diuji sendiri\n/);
});

test("server: referensi, bedah, dan cadangan", async (t) => {
  const { akar, papan, gudang } = tempat(t);
  isiGudang(gudang, { judul: "Satu", tautan: "https://www.instagram.com/reel/ABCDEFGHIJK/" });
  isiGudang(gudang, { judul: "Dua", tautan: "https://example.com/" });
  const server = buatServer(papan, new Alat(papan.berkas, { rumah: akar }));
  await new Promise((r) => { server.listen(0, "127.0.0.1", r); });
  t.after(() => server.close());
  const minta = (jalan, metode = "GET", isi, kepala = { "x-papan": "1" }) => new Promise((ya) => {
    const req = http.request({ port: server.address().port, host: "127.0.0.1", path: `/api/${jalan}`, method: metode, headers: kepala }, (res) => { let b = ""; res.on("data", (d) => { b += d; }).on("end", () => ya({ kode: res.statusCode, isi: JSON.parse(b) })); });
    req.end(isi && JSON.stringify(isi));
  });
  const { isi } = await minta("referensi");
  assert.equal(isi.papan.referensi.length, 2);
  assert.equal((await minta("referensi", "GET", null, {})).kode, 403);
  assert.equal((await minta("referensi", "PUT", { papan: isi.papan, rev: "lama" })).kode, 409);
  assert.equal((await minta("referensi", "PUT", { papan: { ...isi.papan, versi: 9 }, rev: isi.rev })).kode, 400);
  assert.equal((await minta("referensi", "PUT", { papan: F.ubahReferensi(isi.papan, "R01", { pola: "p" }), rev: isi.rev })).isi.papan.referensi[0].pola, "p");
  assert.deepEqual((await minta("bedahan?id=R01")).isi, { hasil: null });
  assert.equal((await minta("bedahan?id=../papan")).kode, 400);
  assert.match((await minta("bedah", "POST", { id: "R02" })).isi.pesan, /bukan tautan/);
  assert.match((await minta("bedah", "POST", { id: "R01" })).isi.pesan, /reel-read tidak ditemukan/);
  assert.ok((await minta("cadangan?untuk=referensi")).isi.cadangan.length > 0);
  assert.equal((await minta("cadangan")).isi.cadangan.length, 0);
  fs.writeFileSync(gudang.berkas, "{rusak");
  const rusak = await minta("referensi");
  assert.deepEqual([rusak.kode, rusak.isi.kode, rusak.isi.berkas], [422, "rusak", gudang.berkas]);
  assert.equal((await minta("papan")).kode, 200);
});

test("perintah agen: dari referensi sampai jadi kartu", (t) => {
  const { papan } = tempat(t);
  const jalan = (...arg) => { const r = spawnSync(process.execPath, [CLI, ...arg], { encoding: "utf8", env: { ...process.env, PAPAN_DATA: papan.berkas } }); return { ok: r.status === 0, teks: r.stdout + r.stderr }; };
  assert.match(jalan("akun", "tambah", "nama=@contoh", "rata=10rb", "pilar=4").teks, /A01.*rata-rata 10\.000 tayangan, dicek/);
  assert.match(jalan("referensi", "tambah", "judul=Server dari laptop", "pilar=4", "angka=61rb", "rata=9rb").teks, /R02 {2}rasio 6,8/);
  assert.match(jalan("referensi", "kartu", "R02").teks, /Belum dinilai/);
  assert.equal(jalan("referensi", "ubah", "R02", "nilai-pilar=5").ok, false);
  assert.ok(jalan("referensi", "ubah", "R02", "nilai-pilar=2", "nilai-bukti=2", "nilai-kerja=1").ok);
  assert.ok(jalan("referensi", "ubah", "R02", "nilai-beda=1", "pembeda=Diuji sendiri", "pola=Hasil dulu").ok);
  assert.match(jalan("sortir").teks, /8\/10 {2}R02[\s\S]*Lolos\. Pembeda: Diuji sendiri/);
  assert.match(jalan("referensi", "kartu", "R02").teks, /#01 dibuat dari R02/);
  assert.match(jalan("referensi", "kartu", "R02").teks, /sudah dipakai di #01/);
  assert.equal(JSON.parse(jalan("lihat", "#01").teks).referensi.pola, "Hasil dulu");
  assert.match(jalan("sortir").teks, /diambil 1 dari 3/);
  assert.match(jalan("referensi", "laptop").teks, /\(#01\)/);
});
