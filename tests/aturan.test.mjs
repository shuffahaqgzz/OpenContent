import assert from "node:assert/strict";
import test from "node:test";
import * as A from "../public/aturan.js";

const buat = (...isi) => isi.reduce((p, i) => A.tambah(p, { judul: "Contoh", ...i }).papan, A.papanKosong());

test("nomor kartu berurutan dan tidak dipakai ulang setelah dihapus", () => {
  let p = buat({}, {});
  assert.deepEqual(p.kartu.map((k) => k.id), ["#01", "#02"]);
  p = A.hapus(p, "#02");
  assert.equal(A.tambah(p, { judul: "Baru" }).id, "#03");
});

test("pindah ke Tayang memakai tanggal hari ini, pindah lain tidak mengubah tanggal", () => {
  const p = buat({ tanggal: "2026-12-28" });
  assert.equal(A.pindah(p, "#01", "siap", "2026-12-30").kartu[0].tanggal, "2026-12-28");
  const t = A.pindah(p, "#01", "tayang", "2026-12-30");
  assert.equal(t.kartu[0].tanggal, "2026-12-30");
  assert.equal(A.pindah(t, "#01", "tayang", "2027-01-02").kartu[0].tanggal, "2026-12-30");
  assert.throws(() => A.pindah(p, "#99", "siap", "2026-12-30"));
});

test("minggu dimulai Senin, juga saat lewat tahun", () => {
  assert.equal(A.seninDari("2026-12-27"), "2026-12-21");
  assert.equal(A.seninDari("2026-12-28"), "2026-12-28");
  assert.equal(A.seninDari("2027-01-03"), "2026-12-28");
  const p = buat({ tanggal: "2026-12-28" }, { tanggal: "2027-01-01" }, { tanggal: "2027-01-02" }, { tanggal: "2027-01-04" });
  const m = A.minggu(p, "2026-12-28");
  assert.deepEqual(m.slot.map((s) => [s.nama, s.tanggal, s.kartu.length]), [["Senin", "2026-12-28", 1], ["Rabu", "2026-12-30", 0], ["Jumat", "2027-01-01", 1]]);
  assert.deepEqual(m.lain.map((k) => k.id), ["#03"]);
});

test("pengingat hasil muncul tepat setelah tiga hari dan hilang setelah dicatat", () => {
  const k = { ...A.kartuBaru(), id: "#01", judul: "x", status: "tayang", tanggal: "2026-12-28" };
  assert.equal(A.perluDicatat(k, "2026-12-30"), false);
  assert.equal(A.perluDicatat(k, "2026-12-31"), true);
  assert.equal(A.perluDicatat({ ...k, hasil: { saves: 0, shares: 0, dm: 0 } }, "2027-01-05"), false);
  assert.equal(A.perluDicatat({ ...k, status: "siap" }, "2027-01-05"), false);
});

test("terlambat hanya untuk konten yang belum tayang dan lewat tanggal", () => {
  const k = { ...A.kartuBaru(), id: "#01", judul: "x", status: "siap", tanggal: "2026-12-28" };
  assert.equal(A.terlambat(k, "2026-12-28"), false);
  assert.equal(A.terlambat(k, "2026-12-29"), true);
  assert.equal(A.terlambat({ ...k, status: "tayang" }, "2026-12-29"), false);
  assert.equal(A.terlambat({ ...k, tanggal: "" }, "2026-12-29"), false);
});

test("kartu yang salah ditolak dengan alasan", () => {
  const benar = { ...A.kartuBaru(), id: "#01", judul: "x" };
  assert.deepEqual(A.periksaKartu(benar), []);
  for (const [isi, kata] of [
    [{ judul: "  " }, "judul"], [{ judul: "a".repeat(201) }, "terlalu panjang"], [{ pilar: 7 }, "pilar"], [{ pilar: "3" }, "pilar"],
    [{ format: "Story" }, "format"], [{ status: "arsip" }, "status"], [{ tanggal: "2026-02-30" }, "tanggal"], [{ tanggal: "28/12/2026" }, "tanggal"],
    [{ status: "tayang" }, "tanggal"], [{ cek: { brief: true } }, "checklist"], [{ hasil: { saves: -1, shares: 0, dm: 0 } }, "angka"],
    [{ hasil: { saves: 3 } }, "angka"], [{ id: "06" }, "nomor"], [{ rahasia: "x" }, "tidak dikenal"], [{ catatan: null }, "teks"],
  ]) assert.match(A.periksaKartu({ ...benar, ...isi }).join(" "), new RegExp(kata), JSON.stringify(isi));
});

test("papan yang rusak susunannya ditolak", () => {
  const p = buat({}, {});
  assert.deepEqual(A.periksaPapan(p), []);
  for (const x of [null, [], {}, { ...p, versi: 3 }, { ...p, mingguan: [] }, { ...p, kartu: {} }, { ...p, riwayat: undefined }, { ...p, idTerakhir: 1 },
    { ...p, kartu: [p.kartu[0], p.kartu[0]] }]) assert.notEqual(A.periksaPapan(x).length, 0);
});

test("bandingkan mencatat tambah, pindah, ubah, dan hapus", () => {
  const p = buat({}, {}, {});
  let q = A.pindah(p, "#01", "siap", "2026-12-28");
  q = A.hapus(A.ubah(q, "#02", { catatan: "baru" }), "#03");
  q = A.tambah(q, { judul: "Lagi" }).papan;
  assert.deepEqual(A.bandingkan(p, q), [
    { id: "#01", aksi: "pindah ke siap" }, { id: "#02", aksi: "ubah" }, { id: "#04", aksi: "tambah" }, { id: "#03", aksi: "hapus" }]);
});

test("file versi 1 dinaikkan tanpa kehilangan isi", () => {
  const lama = { versi: 1, idTerakhir: 1, riwayat: [{ id: "#01", aksi: "tambah" }], kartu: [{ id: "#01", judul: "Lama", pilar: 3, format: "Carousel", status: "siap",
    tanggal: "2026-12-28", sumber: "s", folder: "f", catatan: "c", cek: { brief: true, visual: true, caption: false }, hasil: null, ulang: "" }] };
  const p = A.naikkan(lama);
  assert.deepEqual(A.periksaPapan(p), []);
  assert.deepEqual([p.kartu[0].judul, p.kartu[0].cek.brief, p.kartu[0].cek.caption, p.kartu[0].catatan, p.riwayat.length], ["Lama", true, false, "c", 1]);
  assert.equal(A.naikkan(p), p);
  for (const x of [null, {}, { versi: 1 }, { versi: 1, kartu: [null] }]) assert.notEqual(A.periksaPapan(A.naikkan(x)).length, 0);
});

test("checklist mengikuti format", () => {
  const k = (format, isi) => ({ ...A.kartuBaru({ format }), cek: { ...A.kartuBaru().cek, ...isi } });
  assert.deepEqual(A.cekKurang(k("Reels", { naskah: true })), ["rekam", "edit", "caption"]);
  assert.deepEqual(A.cekKurang(k("Carousel", { brief: true, visual: true, caption: true })), []);
  assert.deepEqual(A.cekUntuk("Carousel atau Reels").map((c) => c.id), ["brief", "visual", "caption"]);
});

test("urutan ide bisa digeser dan tercatat", () => {
  const p = buat({}, {}, {});
  const id = (x) => x.kartu.map((k) => k.id).join(" ");
  assert.equal(id(A.urutkan(p, "#03", "#01")), "#03 #01 #02");
  assert.equal(id(A.urutkan(p, "#01", null)), "#02 #03 #01");
  assert.equal(id(A.urutkan(p, "#02", "#02")), "#01 #02 #03");
  assert.deepEqual(A.bandingkan(p, A.urutkan(p, "#03", "#01")), [{ id: "", aksi: "ubah urutan" }]);
  assert.deepEqual(A.bandingkan(p, A.hapus(p, "#01")), [{ id: "#01", aksi: "hapus" }]);
});

test("carousel ramai jadi ide Reels yang tertaut ke asalnya", () => {
  const p = buat({ judul: "Ramai", pilar: 5, status: "tayang", tanggal: "2026-12-28" });
  const h = A.jadikanReels(p, "#01");
  const k = h.papan.kartu.find((x) => x.id === h.id);
  assert.deepEqual([k.format, k.status, k.asal, k.pilar, h.papan.kartu[0].ulang], ["Reels", "ide", "#01", 5, "ya"]);
  assert.deepEqual(A.periksaPapan(h.papan), []);
});

test("rekap menghitung rata-rata hanya dari yang sudah dicatat", () => {
  const h = (saves, shares, dm) => ({ saves, shares, dm });
  let p = buat({ pilar: 3, status: "tayang", tanggal: "2026-12-28", hasil: h(10, 2, 0) }, { pilar: 3, status: "tayang", tanggal: "2027-01-03", hasil: h(5, 1, 1) },
    { pilar: 2, status: "tayang", tanggal: "2027-01-04" }, { pilar: 1, status: "siap", tanggal: "2027-01-08" });
  p = A.catatMinggu(p, "2026-12-21", { kunjungan: 40, pengikut: 5, channel: 0 });
  assert.deepEqual(A.periksaPapan(p), []);
  const r = A.rekap(p);
  assert.equal(r.tayang, 3);
  assert.deepEqual(r.pilar.map((x) => [x.id, x.tayang, x.dicatat, x.saves]), [[3, 2, 2, 7.5], [2, 1, 0, null]]);
  assert.deepEqual(r.minggu.map((m) => [m.senin, m.tayang, m.saves, m.angka?.pengikut]), [["2027-01-04", 1, 0, undefined], ["2026-12-28", 2, 15, undefined], ["2026-12-21", 0, 0, 5]]);
  assert.deepEqual(r.teratas.map((k) => k.id), ["#01", "#02"]);
  for (const [s, a] of [["2026-12-22", { kunjungan: 1, pengikut: 1, channel: 1 }], ["2026-12-21", { kunjungan: -1, pengikut: 1, channel: 1 }], ["2026-12-21", { kunjungan: 1 }]]) {
    assert.notEqual(A.periksaPapan(A.catatMinggu(p, s, a)).length, 0);
  }
});

test("kalender sebulan selalu minggu utuh", () => {
  for (const [awal, jumlah, pertama] of [["2026-12-15", 35, "2026-11-30"], ["2027-02-01", 28, "2027-02-01"], ["2027-05-31", 42, "2027-04-26"]]) {
    const h = A.bulan(A.papanKosong(), awal);
    assert.deepEqual([h.length, h[0].tanggal], [jumlah, pertama], awal);
  }
  assert.equal(A.bulan(buat({ tanggal: "2026-12-28" }), "2026-12-01").find((x) => x.tanggal === "2026-12-28").kartu.length, 1);
});

test("tebakan pilar dari tag dan tautan postingan", () => {
  assert.deepEqual([["ai"], ["ai", "cybersec"], ["devops", "opensource"], ["learning-resources", "ai"], ["aneh"], []].map(A.tebakPilar), [1, 2, 4, 6, null, null]);
  const k = { ...A.kartuBaru({ judul: "x" }), id: "#01" };
  assert.deepEqual(A.periksaKartu({ ...k, tautan: "https://www.instagram.com/p/abc/" }), []);
  for (const tautan of ["javascript:alert(1)", "http://a.b", "https://a b"]) assert.match(A.periksaKartu({ ...k, tautan }).join(), /https/);
});
