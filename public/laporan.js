import { judulTampil } from "./brief.js";
import * as A from "./aturan.js";
import { $, el, hantu, jalankan, kait, papan, pilar, tgl } from "./inti.js";
import { dariHasil, rasioSendiri, tambahReferensi } from "./flsr.js";
import { gudang, ubahGudang } from "./gudang.js";
import { bukaKartu } from "./kartu.js";
import { buatIsian } from "./isian.js";
import { bukaReferensi } from "./referensi.js";
import { ikon, meter } from "./tampilan.js";
import { aksi, bilah, kosong, pilih, tab, tinjau, tombol } from "./panel.js";

const angka = (n) => (n === null ? "–" : n.toLocaleString("id-ID"));
const tabel = (judul, kepala, baris, kelas = "") => el("div", { kelas: "gulung " + kelas, tabindex: "0", role: "group", "aria-label": judul }, el("table", {}, el("caption", { kelas: "tersembunyi" }, judul),
  el("thead", {}, el("tr", {}, kepala.map((k, i) => el("th", { scope: "col", kelas: i ? "kanan-teks" : "" }, k)))),
  el("tbody", {}, baris.map((b) => el("tr", {}, b.map((s, i) => el(i ? "td" : "th", { scope: i ? null : "row", kelas: i ? "kanan-teks angka-tabel" : "", "data-label": kepala[i] }, s)))))));


let metrik = "tayangan";
let bagian = "atas";
let periode = "";
const ukuran = [["tayangan", "Tayangan"], ["saves", "Saves"], ["shares", "Shares"], ["dm", "DM"]];
const rentang = (s) => `${tgl(s, { day: "numeric", month: "short" })} – ${tgl(A.tambahHari(s, 6), { day: "numeric", month: "short", year: "numeric" })}`;

function lihat(k) {
  const anak = papan.kartu.find((x) => x.asal === k.id);
  const sendiri = rasioSendiri(papan, k);
  const rujukan = gudang?.referensi.find((r) => r.dari === k.id);
  const lanjut = (aksi) => () => { dialog.close(); aksi(); };
  const kirim = () => {
    let id;
    ubahGudang((g) => { const h = tambahReferensi(g, dariHasil(papan, k)); id = h.id; return h.gudang; }, () => `${id} dibuat dari ${k.id}.`);
  };
  const reels = () => {
    let id;
    jalankan((p) => { const h = A.jadikanReels(p, k.id); id = h.id; return h.papan; }, () => `${id} dibuat di kolom Ide.`);
  };
  const dialog = tinjau(`Hasil ${k.id}`, el("h3", {}, judulTampil(k)), el("p", { kelas: "muted" }, `${tgl(k.tanggal)} · ${pilar(k.pilar).nama} · ${k.format}`),
    el("div", { kelas: "miniroll" }, ukuran.map(([f, label]) => el("div", {}, el("small", {}, label), el("b", {}, angka(k.hasil[f] ?? null))))),
    sendiri && el("p", {}, `Rasio tayangan akun sendiri ${angka(sendiri.rasio)}×`),
    el("div", { kelas: "jejer" },
      tombol("Buka kartu", lanjut(() => bukaKartu(k.id)), "atas-kartu", "bare"),
      anak ? tombol(`Lihat ${anak.id}`, lanjut(() => bukaKartu(anak.id)), `anak-${k.id}`) :
        k.format !== "Reels" && tombol("Jadikan ide Reels", lanjut(reels), `reels-${k.id}`),
      rujukan ? tombol(`Lihat ${rujukan.id}`, lanjut(() => bukaReferensi(rujukan.id)), `rujuk-${k.id}`) :
        gudang && tombol("Kirim ke Referensi", lanjut(kirim), `rujuk-${k.id}`, "primary")));
}

function grafik(daftar) {
  const nilai = (k) => metrik === "gabung" ? k.hasil.saves + k.hasil.shares : k.hasil[metrik];
  const urut = daftar.slice().sort((a, b) => (nilai(b) ?? -1) - (nilai(a) ?? -1));
  const maks = nilai(urut[0]) || 1;
  return el("div", { kelas: "barlist" }, urut.map((k) => tombol([
    el("span", {}, el("b", {}, judulTampil(k)), el("small", {}, `${tgl(k.tanggal)} · ${k.format}`)),
    nilai(k) == null ? el("span") : el("progress", { kelas: "graph", max: maks, value: nilai(k), "aria-hidden": "true" }),
    el("code", {}, angka(nilai(k) ?? null)), ikon("chev"),
  ], () => lihat(k), "atas-" + k.id, "barrow")));
}

function perMinggu(minggu) {
  return tabel("Hasil per minggu", ["Minggu", "Tayang", ...ukuran.map(([, t]) => t), ...A.ANGKA_MINGGU.map((a) => a.nama), ""], minggu.map((m) => [
    rentang(m.senin), m.dicatat < m.tayang ? `${m.tayang} (${m.tayang - m.dicatat} belum dicatat)` : angka(m.tayang),
    ...ukuran.map(([f]) => angka(m.dicatat ? m[f] : null)), ...A.ANGKA_MINGGU.map((a) => angka(m.angka?.[a.id] ?? null)),
    hantu(m.angka ? "Ubah" : "Catat", () => bukaMinggu(m), `minggu-${m.senin}`, { kelas: "ghost", "aria-label": `${m.angka ? "Ubah" : "Catat"} angka minggu ${rentang(m.senin)}` })]), "mingguan");
}

function tampilHasil(kini) {
  const semua = A.rekap(papan);
  const ini = A.seninDari(kini);
  const pekan = [...semua.minggu];
  if (!pekan.some((m) => m.senin === ini)) pekan.unshift({ senin: ini, tayang: 0, dicatat: 0 });
  if (!pekan.some((m) => m.senin === periode)) periode = "";
  const minggu = pekan.filter((m) => !periode || m.senin === periode);
  const r = periode ? A.rekap({ ...papan, kartu: papan.kartu.filter((k) => k.tanggal && A.seninDari(k.tanggal) === periode) }) : semua;
  const catat = () => bukaMinggu(pekan.find((m) => m.senin === (periode || ini)));
  aksi(tombol([ikon("edit"), "Catat angka mingguan"], catat, "catat-minggu"));
  const angkaTotal = (f) => {
    const isi = r.teratas.filter((k) => k.hasil[f] != null);
    return isi.length ? angka(isi.reduce((n, k) => n + k.hasil[f], 0)) : "–";
  };
  const pola = (nama, daftar) => [
    tabel("Rata-rata per " + nama, [nama, "Tayang", ...ukuran.map(([, t]) => t)],
      daftar.map((p) => [p.nama, angka(p.tayang), ...ukuran.map(([f]) => angka(p[f]))])),
    el("p", { kelas: "subtle" }, "Rata-rata per konten. Kurang dari tiga hasil belum cukup untuk membaca pola."),
  ];
  return [
    el("div", { kelas: "goal" }, bilah(el("h2", {}, `${semua.tayang} dari ${A.TUJUAN} konten tayang`),
      el("small", {}, semua.tayang >= A.TUJUAN ? "Target tercapai. Alat fase 2 bisa dipertimbangkan." : "Target fase pertama")), meter(semua.tayang, A.TUJUAN)),
    bilah(el("h2", {}, "Performa konten"), pilih("periode", "Periode laporan", periode, [["", "Semua minggu"], ...pekan.map((m) => [m.senin, rentang(m.senin)])],
      (v) => { periode = v; kait.gambar(); })),
    r.teratas.length > 0 && el("div", { kelas: "numbers" }, ukuran.map(([id, nama]) =>
      tombol([el("span", {}, nama), el("b", {}, angkaTotal(id))], () => { metrik = id; bagian = "atas"; kait.gambar(); },
        "metric-" + id, "metric", { "aria-pressed": String(metrik === id) }))),
    bilah(tab("rekap", "Rekap hasil", bagian, [["atas", "Peringkat"], ["minggu", "Per minggu"], ["pilar", "Per pilar"], ["format", "Per format"]],
      (id) => { bagian = id; kait.gambar(); }), el("small", {}, `${r.teratas.length} dari ${r.tayang} hasil dicatat`)),
    bagian === "minggu" ? perMinggu(minggu) : !r.teratas.length ? kosong("Belum ada hasil yang dicatat.",
      el("p", {}, "Catat hasil 72 jam setelah tayang. Angka yang belum tersedia tetap kosong."),
      el("a", { href: "#papan", kelas: "primary" }, "Buka papan", ikon("right"))) :
      bagian === "atas" ? [
        el("div", { kelas: "spread rankhead" },
          el("h3", { "aria-live": "polite" }, "Peringkat · " + (metrik === "gabung" ? "Saves + shares" : ukuran.find(([id]) => id === metrik)[1])),
          tombol("Saves + shares", () => { metrik = metrik === "gabung" ? "tayangan" : "gabung"; kait.gambar(); }, "gabung", "ghost",
            { "aria-label": "Peringkat saves + shares", "aria-pressed": String(metrik === "gabung") })),
        grafik(r.teratas), el("small", { kelas: "footline" }, "– berarti belum dicatat.")] :
        pola(bagian === "pilar" ? "Pilar" : "Format", r[bagian]),
  ].flat();
}

export { tampilHasil };

const isianMinggu = buatIsian($("minggu"), {
  kelompok: [{ bidang: A.ANGKA_MINGGU.map((a) => ({ nama: a.id, label: a.nama, mode: "numeric" })) }],
  periksa: (isi) => {
    const salah = A.ANGKA_MINGGU.find((a) => !/^\d{1,9}$/.test(isi[a.id]));
    if (salah) return [`Isi ${salah.nama.toLowerCase()} dengan angka. Tulis 0 kalau tidak ada.`, salah.id];
  },
  simpan: (senin, beda) => jalankan((p) => {
    const angkaBaru = Object.fromEntries(Object.entries(beda).map(([k, v]) => [k, Number(v)]));
    return A.catatMinggu(p, senin, { ...p.mingguan[senin], ...angkaBaru });
  }, "Angka minggu itu dicatat."),
});
function bukaMinggu(m) {
  isianMinggu.buka(m.senin, m.angka ?? {}, { judul: "Minggu " + rentang(m.senin) });
}
