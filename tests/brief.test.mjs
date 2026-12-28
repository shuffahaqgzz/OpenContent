import assert from "node:assert/strict";
import test from "node:test";
import { bacaBrief, judulTampil, penilaian, tautanSumber } from "../public/brief.js";

test("judul publik mengikuti persetujuan tanpa menimpa judul riset", () => {
  const kartu = Object.freeze({ judul: "Riset", catatan });
  assert.equal(judulTampil(kartu), "Judul untuk dibaca");
  assert.equal(judulTampil({ judul: "Riset", catatan: "Hook\nBahan" }), "Riset");
  assert.equal(kartu.judul, "Riset");
});

const catatan = `PENGINGAT • Kamis, 12 Februari
Periksa kembali sumber.

Brief disetujui untuk Jumat
Judul untuk dibaca
Target utama • Simpan

Hook
Apa bedanya?
Coba sendiri.

Pola FLSR
Perbandingan

Pembeda
Uji dua contoh

Outline carousel
1. Pembuka
Baris awal
2. Latihan
1. Soal pertama
2. Soal kedua
3. Penutup
Jawaban

Skor editorial FLSR 7/10
Performa 0 (belum ada rasio), pilar 2, bukti 1, pengerjaan 2, pembeda 2.

Batasan
Contoh saja.

Sumber resmi
https://example.org/docs
https://example.org/docs
Catatan awal
Disimpan utuh.`;

test("brief panjang, pengingat, skor editorial dan penomoran di dalam slide", () => {
  const b = bacaBrief(catatan.replaceAll("\n", "\r\n"));
  assert.equal(b.judul, "Judul untuk dibaca");
  assert.equal(b.target, "Simpan");
  assert.equal(b.pengingat.tanggal, "Kamis, 12 Februari");
  assert.equal(b.hook, "Apa bedanya?\nCoba sendiri.");
  assert.equal(b.pola, "Perbandingan");
  assert.equal(b.pembeda, "Uji dua contoh");
  assert.equal(b.outline.length, 3);
  assert.equal(b.outline[1].isi, "1. Soal pertama\n2. Soal kedua");
  assert.equal(b.batasan, "Contoh saja.");
  assert.deepEqual(penilaian(b).nilai, [0, 2, 1, 2, 2]);
  assert.equal(penilaian(b).total, 7);
});

test("catatan bebas atau nilai tidak lengkap tetap bisa dibaca tanpa skor rekaan", () => {
  for (const t of ["", "Ringkasan satu paragraf", "Skor editorial FLSR 8/10"]) {
    const b = bacaBrief(t);
    assert.equal(b.judul, undefined);
    assert.deepEqual(b.outline, []);
    assert.equal(penilaian(b), null);
  }
  assert.equal(penilaian(bacaBrief(catatan.replace("7/10", "9/10"))), null);
});

test("sumber unik dari catatan, kartu, dan referensi, hanya URL web", () => {
  const k = { catatan, sumber: "https://example.org/docs dan https://example.org/dua. file:///contoh" };
  assert.deepEqual(tautanSumber(k, bacaBrief(catatan), { tautan: "https://example.org/tiga" }),
    ["https://example.org/docs", "https://example.org/dua", "https://example.org/tiga"]);
});

test("nilai referensi yang terhubung diutamakan, tanda kosong tidak menjadi nol", () => {
  const b = bacaBrief(catatan);
  const r = { id: "R01", nilai: { pilar: 2, bukti: 2, kerja: 2, beda: 2 }, angka: 500, rata: 100 };
  assert.equal(penilaian(b, r).total, 10);
  r.nilai.kerja = null;
  assert.equal(penilaian(b, r).total, null);
  assert.equal(penilaian(b, r).nilai[3], null);
});
