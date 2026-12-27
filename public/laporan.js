// Halaman Kalender dan Hasil.
import * as A from "./aturan.js";
import { $, el, hantu, hariIni, jalankan, kait, papan, pilar, tgl } from "./inti.js";
import { dariHasil, rasioSendiri, tambahReferensi } from "./flsr.js";
import { gudang, ubahGudang } from "./gudang.js";
import { bukaKartu, bukaPilih } from "./kartu.js";
import { angkat, diangkat, tombolJudul } from "./papan.js";
import { bukaReferensi } from "./referensi.js";

// ---------- kalender ----------
let awalBulan = `${hariIni().slice(0, 7)}-01`;
const geserBulan = (n) => { const d = A.dariTanggal(awalBulan); awalBulan = A.keTanggal(new Date(d.getFullYear(), d.getMonth() + n, 1)); kait.gambar(); };

function butir(k, kini) {
  const bisa = k.status !== "tayang";
  const n = el("div", { kelas: `butir ${k.status}`, draggable: bisa ? "true" : null },
    tombolJudul(k, "kal"), el("p", { kelas: "meta" }, `${pilar(k.pilar).pendek}, ${A.STATUS.find((s) => s.id === k.status).nama.toLowerCase()}`, A.terlambat(k, kini) && el("span", { kelas: "awas" }, " (lewat)")));
  if (bisa) {
    n.addEventListener("dragstart", (e) => { angkat(k.id); e.dataTransfer.setData("text/plain", k.id); e.dataTransfer.effectAllowed = "move"; n.classList.add("diangkat"); });
    n.addEventListener("dragend", () => { angkat(null); n.classList.remove("diangkat"); });
  }
  return n;
}

function tujuan(n, tanggal, pesan) {
  n.addEventListener("dragover", (e) => { if (diangkat) { e.preventDefault(); n.classList.add("tuju"); } });
  n.addEventListener("dragleave", (e) => { if (!n.contains(e.relatedTarget)) n.classList.remove("tuju"); });
  n.addEventListener("drop", (e) => {
    e.preventDefault();
    n.classList.remove("tuju");
    const k = papan.kartu.find((x) => x.id === diangkat);
    if (k && k.tanggal !== tanggal) jalankan((p) => A.ubah(p, k.id, { tanggal }), pesan(k));
  });
  return n;
}

export function tampilKalender(kini) {
  const lepas = papan.kartu.filter((k) => k.tanggal === "" && k.status !== "tayang");
  return [el("section", { kelas: "bagian", "aria-labelledby": "judul-kalender" },
    el("div", { kelas: "kepala-bagian" }, el("h2", { id: "judul-kalender" }, tgl(awalBulan, { month: "long", year: "numeric" })),
      el("div", { kelas: "kanan" }, hantu("Sebelumnya", () => geserBulan(-1), "bulan-mundur"),
        hantu("Bulan ini", () => { awalBulan = `${kini.slice(0, 7)}-01`; kait.gambar(); }, "bulan-kini", { disabled: awalBulan.slice(0, 7) === kini.slice(0, 7) }),
        hantu("Berikutnya", () => geserBulan(1), "bulan-maju"))),
    el("p", { kelas: "redup petunjuk" }, "Seret konten ke sebuah tanggal, pindahkan ke tanggal lain, atau kembalikan ke Belum terjadwal."),
    el("div", { kelas: "dua-kolom" },
    tujuan(el("div", { kelas: "lepas" }, el("h3", {}, "Belum terjadwal"),
      lepas.length ? lepas.map((k) => butir(k, kini)) : el("p", { kelas: "redup" }, "Semua konten sudah punya tanggal.")), "", (k) => `Jadwal ${k.id} dilepas.`),
    el("div", { kelas: "gulung", tabindex: "0", role: "group", "aria-label": "Kalender satu bulan" }, el("div", { kelas: "kalender" },
      ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => el("div", { kelas: "nama-hari" }, h)),
      A.bulan(papan, awalBulan).map((h) => tujuan(el("div", { kelas: `hari${h.dalam ? "" : " luar"}${h.tanggal === kini ? " hari-ini" : ""}` },
        el("span", { kelas: "angka", "aria-label": tgl(h.tanggal, { weekday: "long", day: "numeric", month: "long" }) }, String(Number(h.tanggal.slice(8)))),
        h.kartu.map((k) => butir(k, kini)),
        h.dalam && h.jadwal && h.kartu.length === 0 && h.tanggal >= kini && el("button", { type: "button", kelas: "isi-hari", "data-kunci": `hari-${h.tanggal}`,
          "aria-label": `Isi ${tgl(h.tanggal, { weekday: "long", day: "numeric", month: "long" })}`, onclick: () => bukaPilih({ ...h.jadwal, tanggal: h.tanggal }) }, `Isi: ${h.jadwal.pilar.map((p) => pilar(p).pendek).join(" / ")}`)),
      h.tanggal, (k) => `${k.id} dijadwalkan ${tgl(h.tanggal)}.`))))))];
}

// ---------- hasil ----------
const angka = (n) => (n === null ? "–" : n.toLocaleString("id-ID"));
const tabel = (judul, kepala, baris) => el("div", { kelas: "gulung", tabindex: "0", role: "group", "aria-label": judul }, el("table", {}, el("caption", { kelas: "tersembunyi" }, judul),
  el("thead", {}, el("tr", {}, kepala.map((k, i) => el("th", { scope: "col", kelas: i ? "kanan-teks" : "" }, k)))),
  el("tbody", {}, baris.map((b) => el("tr", {}, b.map((s, i) => el(i ? "td" : "th", { scope: i ? null : "row", kelas: i ? "kanan-teks angka-tabel" : "" }, s)))))));

export function tampilHasil(kini) {
  const r = A.rekap(papan);
  const ini = A.seninDari(kini);
  const minggu = r.minggu.some((m) => m.senin === ini) ? r.minggu : [{ senin: ini, tayang: 0, dicatat: 0, tayangan: null, saves: 0, shares: 0, dm: 0, angka: null }, ...r.minggu].sort((a, b) => b.senin.localeCompare(a.senin));
  const sedikit = r.pilar.some((p) => p.dicatat < 3);
  const pola = (nama, daftar) => tabel(`Rata-rata per ${nama}`, [nama[0].toUpperCase() + nama.slice(1), "Tayang", "Tayangan", "Saves", "Shares", "DM"],
    daftar.map((p) => [p.nama, angka(p.tayang), angka(p.tayangan), angka(p.saves), angka(p.shares), angka(p.dm)]));
  return [
    el("section", { kelas: "bagian", "aria-labelledby": "judul-hasil" }, el("h2", { id: "judul-hasil" }, `${r.tayang} dari ${A.TUJUAN} konten tayang`),
      el("div", { kelas: "takik", "aria-hidden": "true" }, Array.from({ length: A.TUJUAN }, (_, i) => el("span", { kelas: i < r.tayang ? "isi" : "" }))),
      el("p", { kelas: "redup" }, r.tayang >= A.TUJUAN ? "Ritme Fase 1 sudah tercapai. Alat Fase 2 boleh mulai dipertimbangkan satu per satu." : `Alat Fase 2 baru dipertimbangkan setelah ${A.TUJUAN} konten tayang.`)),
    el("section", { kelas: "bagian", "aria-labelledby": "judul-mingguan" }, el("h2", { id: "judul-mingguan" }, "Per minggu"),
      tabel("Hasil per minggu", ["Minggu", "Tayang", "Tayangan", "Saves", "Shares", "DM", ...A.ANGKA_MINGGU.map((a) => a.nama), ""], minggu.map((m) => [
        `${tgl(m.senin, { day: "numeric", month: "short" })} – ${tgl(A.tambahHari(m.senin, 6), { day: "numeric", month: "short", year: "numeric" })}`,
        m.dicatat < m.tayang ? `${m.tayang} (${m.tayang - m.dicatat} belum dicatat)` : angka(m.tayang), angka(m.tayangan),
        ...["saves", "shares", "dm"].map((f) => (m.dicatat ? angka(m[f]) : "–")), ...A.ANGKA_MINGGU.map((a) => angka(m.angka?.[a.id] ?? null)),
        hantu(m.angka ? "Ubah" : "Catat", () => bukaMinggu(m), `minggu-${m.senin}`, { "aria-label": `${m.angka ? "Ubah" : "Catat"} angka minggu ${tgl(m.senin, { day: "numeric", month: "long" })}` })]))),
    r.tayang > 0 && el("section", { kelas: "bagian", "aria-labelledby": "judul-pola" }, el("h2", { id: "judul-pola" }, "Rata-rata per konten"),
      sedikit && el("p", { kelas: "redup" }, "Pilar dengan kurang dari 3 hasil tercatat belum bisa dibaca sebagai pola."), pola("pilar", r.pilar), pola("format", r.format)),
    el("section", { kelas: "bagian", "aria-labelledby": "judul-teratas" }, el("h2", { id: "judul-teratas" }, "Paling banyak disimpan dan dibagikan"),
      r.teratas.length ? el("ul", { kelas: "baris-daftar" }, r.teratas.slice(0, 5).map((k) => {
        const anak = papan.kartu.find((x) => x.asal === k.id);
        const sendiri = rasioSendiri(papan, k);
        const rujukan = gudang?.referensi.find((r) => r.dari === k.id);
        return el("li", {}, el("div", {}, tombolJudul(k, "atas"), el("p", { kelas: "meta" }, `${k.id}, ${pilar(k.pilar).pendek}. ${k.hasil.tayangan === undefined ? "" : `Tayangan ${angka(k.hasil.tayangan)}${sendiri ? ` (rasio ${angka(sendiri.rasio)})` : ""}, `}saves ${angka(k.hasil.saves)}, shares ${angka(k.hasil.shares)}, DM ${angka(k.hasil.dm)}.`)),
          el("div", { kelas: "jejer" }, rujukan ? hantu(`Lihat ${rujukan.id}`, () => bukaReferensi(rujukan.id), `rujuk-${k.id}`) : gudang && hantu("Kirim ke Referensi", () => {
            let id; ubahGudang((g) => { const h = tambahReferensi(g, dariHasil(papan, k)); id = h.id; return h.gudang; }, () => `${id} dibuat dari ${k.id}.`);
          }, `rujuk-${k.id}`, { "aria-label": `Kirim ke Referensi: ${k.judul}` }),
          anak ? hantu(`Lihat ${anak.id}`, () => bukaKartu(anak.id), `anak-${k.id}`) : k.format !== "Reels" && hantu("Jadikan ide Reels", () => {
            let id; jalankan((p) => { const h = A.jadikanReels(p, k.id); id = h.id; return h.papan; }, () => `${id} dibuat di kolom Ide.`);
          }, `reels-${k.id}`, { "aria-label": `Jadikan ide Reels: ${k.judul}` })));
      })) : el("p", { kelas: "redup" }, "Belum ada hasil yang dicatat. Hasil diisi tiga hari setelah konten tayang.")),
  ];
}

const isianMinggu = Object.fromEntries(A.ANGKA_MINGGU.map((a) => [a.id, el("input", { inputmode: "numeric", autocomplete: "off", name: a.id })]));
const salahMinggu = el("p", { kelas: "salah lebar", role: "alert", hidden: true });
let mingguDibuka = null;
$("form-minggu").append(...A.ANGKA_MINGGU.map((a) => el("label", { kelas: "isian" }, a.nama, isianMinggu[a.id])), salahMinggu,
  el("div", { kelas: "kaki-dialog lebar" }, el("span"), el("button", { type: "submit", kelas: "utama" }, "Simpan")));
function bukaMinggu(m) {
  mingguDibuka = m.senin;
  $("judul-minggu-catat").textContent = `Minggu ${tgl(m.senin, { day: "numeric", month: "long" })}`;
  for (const a of A.ANGKA_MINGGU) { isianMinggu[a.id].value = m.angka?.[a.id] ?? ""; isianMinggu[a.id].removeAttribute("aria-invalid"); }
  salahMinggu.hidden = true;
  $("minggu").showModal();
}
$("form-minggu").addEventListener("submit", async (e) => {
  e.preventDefault();
  const salah = A.ANGKA_MINGGU.find((a) => !/^\d{1,9}$/.test(isianMinggu[a.id].value.trim()));
  for (const a of A.ANGKA_MINGGU) isianMinggu[a.id].removeAttribute("aria-invalid");
  if (salah) { salahMinggu.textContent = `Isi ${salah.nama.toLowerCase()} dengan angka. Tulis 0 kalau tidak ada.`; salahMinggu.hidden = false; isianMinggu[salah.id].setAttribute("aria-invalid", "true"); isianMinggu[salah.id].focus(); return; }
  const isi = Object.fromEntries(A.ANGKA_MINGGU.map((a) => [a.id, Number(isianMinggu[a.id].value.trim())]));
  if (await jalankan((p) => A.catatMinggu(p, mingguDibuka, isi), "Angka minggu itu dicatat.")) $("minggu").close();
});
