import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as A from "../public/aturan.js";
import { papanContoh } from "../public/contoh.js";
import * as F from "../public/flsr.js";
import { Simpanan } from "../lib/simpan.mjs";
import { buatServer } from "../server.mjs";
import { jamVersi, perubahanVersi } from "../public/ringkasan.js";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function siapkan(t, pilihan) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "papan-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  return new Simpanan(path.join(folder, "papan.json"), pilihan);
}
const isi = (s, judul) => { const { rev, papan } = s.baca(); return s.simpan(A.tambah(papan, { judul }).papan, rev); };

test("simpan, baca ulang, dan catat riwayat", (t) => {
  const s = siapkan(t);
  isi(s, "Satu");
  const h = s.baca();
  assert.equal(h.papan.kartu[0].judul, "Satu");
  assert.deepEqual(h.papan.riwayat.map((r) => [r.oleh, r.id, r.aksi]), [["papan", "#01", "tambah"]]);
  assert.deepEqual(fs.readdirSync(path.dirname(s.berkas)).filter((n) => n.endsWith(".tmp")), []);
});

test("dua cadangan dengan jumlah dan waktu sama tetap bisa dibedakan", (t) => {
  const s = siapkan(t, { jam: () => new Date(2026, 11, 27, 17, 8, 35, 261) });
  const h = isi(s, "Satu");
  s.simpan(A.ubah(h.papan, "#01", { catatan: "Brief terbaru" }), h.rev);
  const [akhir, awal] = s.cadangan();
  assert.deepEqual(awal.rincian, akhir.rincian);
  assert.equal(jamVersi(awal), "17.08.35,261");
  assert.notEqual(jamVersi(awal), jamVersi(akhir));
  assert.deepEqual(awal.perubahan, [{ id: "#01", aksi: "diubah", bidang: ["catatan"] }]);
  assert.deepEqual(akhir.perubahan, []);
  assert.ok(!JSON.stringify(awal).includes("Brief terbaru"));
  const rev = s.revisi();
  fs.copyFileSync(s.berkas, path.join(s.folderCadangan, awal.nama));
  assert.throws(() => s.pulihkan(awal.nama, awal.versi), { kode: "bentrok" });
  assert.equal(s.revisi(), rev);
});

test("arah perbandingan mencakup urutan, angka mingguan, akun dan referensi", () => {
  const data = papanContoh("2026-12-28");
  const balik = { ...data, kartu: [...data.kartu].reverse(), mingguan: {} };
  assert.deepEqual(perubahanVersi(data, balik), [
    { id: "Urutan kartu", aksi: "diubah" },
    ...Object.keys(data.mingguan).map((m) => ({ id: "Minggu " + m, aksi: "dihapus" })),
  ]);
  const a = F.tambahAkun(F.gudangKosong(), { nama: "Contoh" });
  const r = F.tambahReferensi(a.gudang, { judul: "Ide" });
  const tujuan = F.ubahAkun(a.gudang, a.id, { nama: "Lain" });
  assert.deepEqual(perubahanVersi(r.gudang, tujuan), [
    { id: r.id, aksi: "dihapus" }, { id: a.id, aksi: "diubah", bidang: ["nama"] },
  ]);
  assert.deepEqual(perubahanVersi(a.gudang, r.gudang), [{ id: r.id, aksi: "ditambahkan" }]);
  assert.equal(perubahanVersi(null, data), null);
});

test("perubahan dari tempat lain tidak ditimpa", (t) => {
  const s = siapkan(t);
  isi(s, "Satu");
  const layar = s.baca();
  isi(s, "Dari agen");
  assert.throws(() => s.simpan(A.hapus(layar.papan, "#01"), layar.rev), { kode: "bentrok" });
  assert.equal(s.baca().papan.kartu.length, 2);
});

test("data salah ditolak dan file lama utuh", (t) => {
  const s = siapkan(t);
  isi(s, "Satu");
  const sebelum = fs.readFileSync(s.berkas);
  const { rev, papan } = s.baca();
  assert.throws(() => s.simpan(A.ubah(papan, "#01", { judul: "" }), rev), { kode: "tidak-sah" });
  assert.throws(() => s.simpan(undefined, rev), { kode: "tidak-sah" });
  assert.deepEqual(fs.readFileSync(s.berkas), sebelum);
});

test("file rusak tidak ditimpa dan bisa dipulihkan", (t) => {
  const s = siapkan(t);
  isi(s, "Satu"); isi(s, "Dua");
  const { papan, rev } = s.baca();
  fs.writeFileSync(s.berkas, "{ rusak");
  assert.throws(() => s.baca(), { kode: "rusak" });
  assert.throws(() => s.simpan(papan, rev), { kode: "rusak" });
  assert.equal(fs.readFileSync(s.berkas, "utf8"), "{ rusak");
  const h = s.pulihkan(s.cadangan()[0].nama);
  assert.equal(h.papan.kartu.length, 2);
  assert.equal(s.baca().papan.kartu[0].judul, "Satu");
  assert.ok(s.cadangan().some((c) => c.jumlah === null), "file rusaknya ikut dicadangkan");
});

test("file hilang tidak dianggap papan kosong selama cadangan ada", (t) => {
  const s = siapkan(t);
  assert.equal(s.baca().papan.kartu.length, 0);
  isi(s, "Satu");
  fs.rmSync(s.berkas);
  assert.throws(() => s.baca(), { kode: "hilang" });
  s.pulihkan(s.cadangan()[0].nama);
  assert.equal(s.baca().papan.kartu.length, 1);
});

test("pulihkan bisa dibatalkan, dan nomor kartu tetap maju", (t) => {
  const s = siapkan(t);
  isi(s, "Satu"); isi(s, "Dua");
  assert.deepEqual(s.cadangan().map((c) => [c.jumlah, c.sekarang]), [[2, true], [1, false]]);
  s.pulihkan(s.cadangan()[1].nama);
  assert.equal(s.baca().papan.kartu.length, 1);
  assert.equal(A.tambah(s.baca().papan, { judul: "x" }).id, "#03");
  s.pulihkan(s.cadangan()[1].nama);
  assert.equal(s.baca().papan.kartu.length, 2);
  for (const n of ["../papan.json", "papan.json", "", null]) assert.throws(() => s.pulihkan(n), { kode: "tidak-sah" });
});

test("perubahan langsung di file ikut dicadangkan sebelum ditimpa", (t) => {
  const s = siapkan(t);
  isi(s, "Satu");
  fs.writeFileSync(s.berkas, fs.readFileSync(s.berkas, "utf8").replace("Satu", "Diubah di editor"));
  isi(s, "Dua");
  s.pulihkan(s.cadangan()[1].nama);
  assert.deepEqual(s.baca().papan.kartu.map((k) => k.judul), ["Diubah di editor"]);
});

test("cadangan dirapikan: 30 terbaru dan satu per hari", (t) => {
  let jam = new Date(2026, 11, 1, 8, 0, 0);
  const s = siapkan(t, { jam: () => jam });
  isi(s, "Awal");
  for (let hari = 1; hari <= 5; hari += 1) for (let i = 0; i < 12; i += 1) {
    jam = new Date(2026, 11, hari, 9, i, 0);
    const { rev, papan } = s.baca();
    s.simpan(A.ubah(papan, "#01", { catatan: `${hari}-${i}` }), rev);
  }
  const c = s.cadangan();
  assert.equal(c.length, 33); // 30 terbaru, plus cadangan pertama tanggal 1, 2, dan 3
  assert.deepEqual([...new Set(c.map((x) => x.tanggal))].length, 5);
});

// ---------- lewat server ----------
async function nyalakan(t) {
  const s = siapkan(t);
  isi(s, "Satu");
  const server = buatServer(s);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const { port } = server.address();
  const minta = (metode, jalan, { kepala = {}, kirim } = {}) => new Promise((ya, tidak) => {
    const r = http.request({ host: "127.0.0.1", port, method: metode, path: jalan, headers: { host: `127.0.0.1:${port}`, ...kepala } }, (res) => {
      let teks = ""; res.on("data", (d) => { teks += d; }); res.on("end", () => ya({ kode: res.statusCode, teks, kepala: res.headers }));
    });
    r.on("error", tidak);
    r.end(kirim === undefined ? undefined : JSON.stringify(kirim));
  });
  return { s, minta, port };
}
const TANDA = { "x-papan": "1" };

test("server: baca, simpan, bentrok, dan pulihkan", async (t) => {
  const { s, minta } = await nyalakan(t);
  const awal = JSON.parse((await minta("GET", "/api/papan", { kepala: TANDA })).teks);
  const kirim = { rev: awal.rev, papan: A.pindah(awal.papan, "#01", "siap", "2026-12-28") };
  assert.equal((await minta("PUT", "/api/papan", { kepala: TANDA, kirim })).kode, 200);
  assert.equal((await minta("PUT", "/api/papan", { kepala: TANDA, kirim })).kode, 409);
  assert.equal((await minta("PUT", "/api/papan", { kepala: TANDA, kirim: { rev: s.baca().rev, papan: {} } })).kode, 400);
  const c = JSON.parse((await minta("GET", "/api/cadangan", { kepala: TANDA })).teks).cadangan;
  assert.equal((await minta("POST", "/api/pulihkan", { kepala: TANDA, kirim: { nama: c[1].nama } })).kode, 200);
  assert.equal(s.baca().papan.kartu[0].status, "ide");
  assert.equal((await minta("POST", "/api/pulihkan", { kepala: TANDA, kirim: { papan: { versi: 1 } } })).kode, 400);
});

test("server: situs lain dan alamat palsu ditolak", async (t) => {
  const { minta, port, s } = await nyalakan(t);
  const sebelum = fs.readFileSync(s.berkas, "utf8");
  assert.equal((await minta("GET", "/api/papan")).kode, 403);
  assert.equal((await minta("PUT", "/api/papan", { kirim: { papan: A.papanKosong(), rev: s.baca().rev } })).kode, 403);
  assert.equal((await minta("GET", "/api/papan", { kepala: { ...TANDA, host: `jahat.example:${port}` } })).kode, 403);
  const izin = await minta("OPTIONS", "/api/papan", { kepala: { origin: "https://jahat.example", "access-control-request-headers": "x-papan" } });
  assert.equal(izin.kode, 403);
  assert.equal(izin.kepala["access-control-allow-origin"], undefined);
  assert.equal(fs.readFileSync(s.berkas, "utf8"), sebelum);
});

test("server: hanya isi folder public yang bisa dibuka", async (t) => {
  const { minta } = await nyalakan(t);
  assert.equal((await minta("GET", "/aturan.js")).kode, 200);
  for (const j of ["/../server.mjs", "/..%2fserver.mjs", "/%2e%2e/package.json", "/..%5cserver.mjs", "/papan.json", "/font", "/%zz"]) {
    assert.ok([400, 404].includes((await minta("GET", j)).kode), j);
  }
});

test("perintah agen memakai file, cadangan, dan aturan yang sama", (t) => {
  const s = siapkan(t);
  const jalan = (...a) => spawnSync(process.execPath, [path.join(AKAR, "papan.mjs"), ...a], { encoding: "utf8", env: { ...process.env, PAPAN_DATA: s.berkas } });
  assert.equal(jalan("tambah", "judul=Dari agen = baru", "pilar=2").status, 0);
  assert.equal(jalan("ubah", "#01", "status=tayang", "tanggal=2026-12-28", "brief=ya").status, 0);
  const k = s.baca().papan.kartu[0];
  assert.deepEqual([k.judul, k.pilar, k.status, k.tanggal, k.cek.brief, k.cek.visual], ["Dari agen = baru", 2, "tayang", "2026-12-28", true, false]);
  for (const a of [["ubah", "#01", "saves=10"], ["ubah", "#09", "status=siap"], ["ubah", "#01", "status=arsip"], ["ubah", "#01", "warna=merah"], ["tambah", "pilar=1"], ["hapus"]]) {
    const h = jalan(...a);
    assert.equal(h.status, 1, a.join(" "));
    assert.match(h.stderr, /^Gagal: /);
  }
  assert.equal(jalan("ubah", "#01", "saves=10", "shares=2", "dm=0", "ulang=ya").status, 0);
  assert.equal(s.baca().papan.riwayat.every((r) => r.oleh === "agen"), true);
  assert.equal(jalan("hapus", "#01").status, 0);
  assert.equal(jalan("daftar").stdout.trim(), "Kosong.");
});


test("cadangan memisahkan ringkasan papan dan referensi serta menolak pemulihan basi", async (t) => {
  const { s, minta } = await nyalakan(t);
  const baca = async (untuk) => JSON.parse((await minta("GET", "/api/cadangan?untuk=" + untuk, { kepala: TANDA })).teks);
  const { rev, papan } = s.baca();
  s.simpan(A.ubah(papan, "#01", { tanggal: "2026-12-30" }), rev);
  const data = await baca("papan");
  const [baru, lama] = data.cadangan;
  assert.deepEqual(baru.rincian, { Konten: 1, Terjadwal: 1, "Siap tayang": 0, Tayang: 0 });
  assert.equal(lama.rincian.Terjadwal, 0);
  const awal = F.tambahReferensi(F.gudangKosong(), { judul: "Contoh" });
  const g = F.KRITERIA.reduce((g, k) => F.nilai(g, awal.id, k.id, 1), awal.gudang);
  const simpan = await minta("PUT", "/api/referensi", { kepala: TANDA, kirim: { papan: g, rev: "belum-ada" } });
  assert.equal(simpan.kode, 200);
  const sumber = await baca("referensi");
  assert.deepEqual(sumber.cadangan[0].rincian, { Referensi: 1, "Akun pantauan": 0, "Sudah dinilai": 1 });
  isi(s, "Perubahan lain");
  for (const input of [{ nama: lama.nama }, { papan }]) {
    const hasil = await minta("POST", "/api/pulihkan", { kepala: TANDA, kirim: { ...input, rev: data.rev } });
    assert.equal(hasil.kode, 409);
  }
  assert.equal(s.baca().papan.kartu.length, 2);
  const pulih = await minta("POST", "/api/pulihkan", { kepala: TANDA, kirim: { nama: lama.nama, rev: s.revisi() } });
  assert.equal(pulih.kode, 200);
  assert.equal(s.baca().papan.kartu[0].tanggal, "");
  assert.equal((await baca("referensi")).rev, sumber.rev);
});


test("unduhan versi contoh tetap valid sebagai cadangan papan", (t) => {
  const s = siapkan(t);
  const data = papanContoh("2026-12-28");
  assert.deepEqual(A.periksaPapan(data), []);
  assert.equal(s.gantiSemua(data, "dari contoh").papan.kartu.length, data.kartu.length);
});
