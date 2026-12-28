import { judulTampil } from "./brief.js";
import { el, hantu, papan, tgl } from "./inti.js";

const IKON = {
  menu: "M3 5h18M3 12h18M3 19h18",
  book: "M12 6Q8 3 2 5v15q5-2 10 1 5-3 10-1V5q-6-2-10 1v15",
  swap: "M3 7h17l-4-4M21 17H4l4 4",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  light: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5M7 12a5 5 0 1 0 10 0 5 5 0 0 0-10 0",
  monitor: "M3 4h18v13H3zM12 17v4m-4 0h8",
  info: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 11v6m0-10v1",
  board: "M3 4h18v16H3zM9 4v16M15 4v16M3 9h6M9 13h6M15 8h6",
  calendar: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M7 14h1m3 0h1m3 0h1m-9 3h1m3 0h1",
  inbox: "M3 13l3-9h12l3 9v6H3zM3 13h5l1.5 3h5l1.5-3h5",
  mark: "M5 4q0-1 1-1h12q1 0 1 1v17l-7-4-7 4z",
  sort: "M3 6h18M6 12h12M9 18h6",
  film: "M3 5h13v14H3zM16 10l5-3v10l-5-3z",
  chart: "M4 20h16M6 16v-5m6 5V4m6 12V8",
  tools: "M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12M10 4h4v4h-4zM15 10h4v4h-4zM5 16h4v4H5z",
  archive: "M3 4h18v4H3zM5 8v12h14V8m-9 4h4",
  chev: "M9 5l7 7-7 7", prev: "M15 5l-7 7 7 7", down: "M5 9l7 7 7-7",
  right: "M4 12h16m-7-7 7 7-7 7", back: "M20 12H4m7-7-7 7 7 7",
  plus: "M5 12h14M12 5v14", close: "M5 5l14 14M5 19 19 5",
  copy: "M9 8h11v13H9zM5 16H3V3h11v2",
  doc: "M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h4",
  list: "M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11",
  layers: "m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",

  done: "M2.5 12a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0m5.3-.1 2.8 2.9 5.5-5.8",
  time: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m9-5v5l3 2",
  search: "M3 10.5a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0m13 5.7 5 5",
  open: "M9 5H4v15h15v-5M13 4h7v7m0-7L10 14",
  zoom: "M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6",
  edit: "M5 15 17 3l4 4L9 19l-5 1zM14 6l4 4",
  cpu: "M5 5h14v14H5zM9 9h6v6H9zM8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3M19 8h3m-3 4h3m-3 4h3",
  shield: "M12 2 21 6v5q0 7-9 11Q3 18 3 11V6zM8 9l3 3-3 3m5 0h3",
  clip: "M7 5H4v16h16V5h-3M9 3h6v4H9zM8 13l3 3 5-5"
};

function ikon(nama) {
  const buat = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
  const svg = buat("svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "ikon-ui");
  const garis = buat("path");
  garis.setAttribute("d", IKON[nama]);
  svg.append(garis);
  return svg;
}

function tombolIkon(nama, label, jalan, kunci) {
  return hantu(ikon(nama), jalan, kunci, { kelas: "i", title: label, "aria-label": label });
}

function meter(n, maks) {
  return el("span", { kelas: "meter", "aria-hidden": "true" },
    Array.from({ length: maks }, (_, i) => el("i", { kelas: i < n ? "on" : "" })));
}

const nomor = (n) => String(n).padStart(2, "0");
const alamat = (jenis, id) => `#${jenis}-${id.slice(1)}`;
const keDetail = (id) => { location.hash = alamat("kartu", id); };
const gambarSlide = (id, s, mini = false) => `slide/${id.slice(1)}/${s.nama}?v=${s.waktu}${mini ? "&mini=1" : ""}`;

function jejak(k, jenis, ...aksi) {
  const pilih = el("select", {
    "aria-label": "Pilih kartu", title: "Pilih kartu",
    onchange: (e) => { location.hash = alamat(jenis, e.target.value); },
  }, papan.kartu.map((x) => el("option", { value: x.id, selected: x.id === k.id }, `${x.id} · ${judulTampil(x)}`)));
  return el("div", { kelas: "crumb" },
    el("a", { href: "#papan", kelas: "back" }, ikon("back"), "Papan"), ikon("chev"),
    el("label", { kelas: "pilih-kartu" }, el("code", {}, k.id), ikon("down"), pilih),
    el("span", { kelas: "nama-layar row" }, ikon("chev"), jenis === "kartu" ? "Detail kartu" : "Bahan"),
    el("div", { kelas: "aksi-jejak" }, aksi));
}

function kepala(k, judul, tambahan) {
  return el("div", { kelas: "detailtop" }, el("h1", { tabIndex: -1 }, judul),
    el("div", { kelas: "subjudul" }, ikon("calendar"),
      [k.tanggal ? tgl(k.tanggal, { weekday: "long", day: "numeric", month: "short", year: "numeric" }) : "Belum terjadwal",
        ...tambahan].filter(Boolean).flatMap((t, i) => [i > 0 && el("span", { kelas: "dot" }), t])));
}

// Ganti isi tanpa menggambar ulang halaman, agar fokus dan posisi baca tetap.
function tabulasi(label, pilihan, awal, ganti) {
  const baris = el("nav", { kelas: "tabs", "aria-label": label });
  const pilih = (id) => {
    for (const b of baris.children) b.setAttribute("aria-pressed", String(b.value === id));
    ganti(id);
  };
  for (const [id, nama, jumlah] of pilihan) {
    baris.append(hantu([nama, jumlah != null && el("code", {}, jumlah)], () => pilih(id), undefined,
      { kelas: "tab", value: id, "aria-pressed": String(awal === id) }));
  }
  return { baris, pilih };
}

export { ikon, tombolIkon, meter, nomor, alamat, keDetail, gambarSlide, jejak, kepala, tabulasi };
