import { judulTampil } from "./brief.js";
import * as A from "./aturan.js";
import { el, hariIni, jalankan, kait, namaStatus, papan, pilar, tgl } from "./inti.js";
import { bukaPilih } from "./kartu.js";
import { angkat, diangkat, gambarSampul } from "./papan.js";
import { ikon, keDetail, meter, tombolIkon } from "./tampilan.js";
import { aksi, bilah, kosong, panel, periksa, tab, tanda, tinjau, tombol } from "./panel.js";

let pilihan = hariIni();
let awal = pilihan.slice(0, 7) + "-01";
let bagian = "pekan";
const pendek = (t) => tgl(t, { day: "numeric", month: "short" });
const lengkap = (t) => tgl(t, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function pindahBulan(n) {
  const d = A.dariTanggal(awal);
  pilihan = n ? A.keTanggal(new Date(d.getFullYear(), d.getMonth() + n, 1)) : hariIni();
  awal = pilihan.slice(0, 7) + "-01";
  bagian = "pekan";
  kait.gambar();
}

function isi(tanggal) {
  const rotasi = A.JADWAL.find((j) => j.hari === A.dariTanggal(tanggal).getDay());
  bukaPilih({ tanggal, pilar: rotasi?.pilar ?? A.PILAR.map((p) => p.id) });
}

function jadwalkan(id, tanggal) {
  return jalankan((p) => {
    const k = p.kartu.find((x) => x.id === id);
    if (!k || k.status === "tayang") throw new Error("Kartu sudah berubah. Periksa lagi jadwalnya.");
    return A.ubah(p, id, { tanggal });
  }, tanggal ? `${id} dijadwalkan ${tgl(tanggal)}.` : `Jadwal ${id} dilepas.`);
}

function geser(k) {
  const tanggal = el("input", { type: "date", required: true, value: k.tanggal || pilihan });
  const simpan = async (t) => {
    d.close();
    if (t !== k.tanggal && await jadwalkan(k.id, t)) {
      if (t) { pilihan = t; awal = t.slice(0, 7) + "-01"; }
      bagian = t ? "pekan" : "lepas";
      kait.gambar();
    }
  };
  const d = tinjau(k.tanggal ? "Geser jadwal" : "Jadwalkan ide", el("p", {}, `${k.id} · ${judulTampil(k)}`),
    el("label", { kelas: "isian" }, "Target tayang", tanggal),
    el("div", { kelas: "jejer" }, k.tanggal && tombol("Lepas jadwal", () => simpan(""), "lepas", "bare"),
      tombol("Batal", () => d.close()), tombol("Simpan jadwal", () => { if (tanggal.reportValidity()) simpan(tanggal.value); }, "geser-simpan", "primary")));
}

function tujuan(n, tanggal) {
  n.addEventListener("dragover", (e) => { if (diangkat) { e.preventDefault(); n.classList.add("tuju"); } });
  n.addEventListener("dragleave", (e) => { if (!n.contains(e.relatedTarget)) n.classList.remove("tuju"); });
  n.addEventListener("drop", (e) => {
    e.preventDefault();
    n.classList.remove("tuju");
    const k = papan.kartu.find((x) => x.id === diangkat);
    angkat(null);
    if (k && k.tanggal !== tanggal) jadwalkan(k.id, tanggal);
  });
  return n;
}

function seret(n, k) {
  if (!k || k.status === "tayang") return n;
  n.draggable = true;
  n.addEventListener("dragstart", (e) => {
    angkat(k.id);
    e.dataTransfer.setData("text/plain", k.id);
    e.dataTransfer.effectAllowed = "move";
  });
  n.addEventListener("dragend", () => angkat(null));
  return n;
}

function baris(k, kini) {
  const tanggal = k.tanggal ? tgl(k.tanggal) : pilar(k.pilar).pendek;
  return seret(el("div", { kelas: "calrow" + (k.tanggal === pilihan ? " isday" : "") }, gambarSampul(k),
    el("div", {}, el("small", {}, `${tanggal} · ${k.id} · ${namaStatus(k.status)}`, A.terlambat(k, kini) && el("span", { kelas: "awas" }, "Lewat")),
      tombol(judulTampil(k), () => keDetail(k.id), "kal-" + k.id, "jobtitle"),
      k.status !== "tayang" && tombol([ikon("calendar"), k.tanggal ? "Geser jadwal" : "Jadwalkan"], () => geser(k), "geser-" + k.id, "linkbtn"))), k);
}

function hari(h, kini, senin, akhir) {
  const { kartu, tanggal: t } = h;
  const [k] = kartu;
  const kelas = ["day", !h.dalam && "off", h.jadwal && "planned", t >= senin && t <= akhir && "inweek", t === pilihan && "chosen"].filter(Boolean).join(" ");
  const label = [lengkap(t), ...kartu.map((x) => judulTampil(x))].join(" · ");
  const isiHari = k && seret(el("span", { kelas: "calitem" }, el("code", {}, k.id, kartu.length > 1 && ` +${kartu.length - 1}`), el("span", {}, judulTampil(k))), k);
  return tujuan(tombol([
    el("span", { kelas: "daytop" }, el("b", {}, !h.dalam && t.endsWith("-01") ? pendek(t) : String(Number(t.slice(8)))),
      t === kini ? el("small", {}, "Hari ini") : !k && h.jadwal && t > kini && ikon("plus")), isiHari,
  ], () => { pilihan = t; bagian = "pekan"; periksa("hari-" + t); }, "hari-" + t, kelas,
  { "aria-pressed": String(t === pilihan), title: label, "aria-label": label }), t);
}

function tampilKalender(kini) {
  const senin = A.seninDari(pilihan);
  const akhir = A.tambahHari(senin, 6);
  const { slot, lain } = A.minggu(papan, senin);
  const lepas = papan.kartu.filter((k) => !k.tanggal && k.status !== "tayang");
  const rentang = `${pendek(senin)} – ${tgl(akhir, { day: "numeric", month: "short", year: "numeric" })}`;
  const tabs = tab("kal", "Daftar jadwal", bagian, [["pekan", "Pekan pilihan"], ["lepas", "Belum terjadwal", lepas.length]], (n) => { bagian = n; kait.gambar(); });
  tujuan(tabs.lastChild, "");
  const entri = [...slot, ...lain.map((k) => ({ tanggal: k.tanggal, kartu: [k] }))]
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  aksi(tombol([ikon("plus"), "Jadwalkan ide"], () => isi(pilihan), "jadwalkan", "primary"));
  const daftar = el("section", { kelas: "indexpane" },
    bilah(el("h2", {}, tgl(awal, { month: "long", year: "numeric" })),
      tombol("Hari ini", () => pindahBulan(0), "bulan-kini"), tombolIkon("prev", "Bulan sebelumnya", () => pindahBulan(-1), "bulan-mundur"),
      tombolIkon("chev", "Bulan berikutnya", () => pindahBulan(1), "bulan-maju")),
    el("div", { kelas: "calendar" },
      ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((n, i) => el("strong", { kelas: A.JADWAL.some((j) => j.hari === i + 1) ? "workday" : "" }, n)),
      A.bulan(papan, awal).map((h) => hari(h, kini, senin, akhir))),
    el("div", { kelas: "spread legend" }, el("div", { kelas: "row" }, el("span", {}, el("i"), "Jadwal rutin"), el("span", {}, el("i"), "Ada konten")),
      el("span", { kelas: "desktop" }, "Seret judul ke tanggal lain atau ke Belum terjadwal.")),
    tombol(["Lihat pekan ", rentang, ikon("right")], () => { bagian = "pekan"; periksa("hari-" + pilihan); }, "lihat-pekan", "ghost compactonly"));
  return [panel("calendarbody", daftar, [tabs,
    bagian === "pekan" && el("div", { kelas: "weektitle" }, el("h3", {}, rentang), meter(slot.filter((s) => s.kartu.length).length, slot.length)),
    bagian === "pekan" ? el("div", { kelas: "calcontent" }, entri.map((s) => s.kartu.length ? s.kartu.map((k) => baris(k, kini)) :
      el("div", { kelas: "calempty" }, el("strong", {}, tgl(s.tanggal)), el("small", {}, s.pilar.map((p) => pilar(p).pendek).join(" atau ")),
        tombol("Isi slot", () => isi(s.tanggal), "isi-" + s.tanggal)))) :
      tujuan(el("div", { kelas: "calcontent" }, lepas.length ? lepas.map((k) => baris(k, kini)) : kosong("Semua ide sudah terjadwal.")), ""),
    el("div", { kelas: "calfoot" }, tanda("calendar", lengkap(pilihan)), tombol(["Pilih ide untuk tanggal ini", ikon("right")], () => isi(pilihan), "isi-pilihan", "bare")),
  ], "calpanel", "Kembali ke kalender")];
}

export { tampilKalender };
