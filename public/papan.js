import * as A from "./aturan.js";
import { bukaBahan } from "./bahan.js";
import { Salah, el, hariIni, jalankan, kait, namaStatus, papan, pilar, tempat, tgl } from "./inti.js";
import { bukaKartu, bukaPilih } from "./kartu.js";

let saring = { pilar: "", cari: "" };
let semuaTayang = false;
// Hari Minggu dipakai menyiapkan minggu berikutnya.
let senin = A.seninDari(new Date().getDay() === 0 ? A.tambahHari(hariIni(), 1) : hariIni());

export const tampilPapan = (kini) => [gambarPengingat(kini), gambarMinggu(kini), gambarPapan(kini)];

export const tombolJudul = (k, tempatnya) => el("button", { type: "button", kelas: "judul-tombol", "data-kunci": `${tempatnya}-${k.id}`, onclick: () => bukaKartu(k.id) }, k.judul);

function gambarPengingat(kini) {
  const perlu = papan.kartu.filter((k) => A.perluDicatat(k, kini));
  return perlu.length > 0 && el("section", { kelas: "pengingat", "aria-label": "Perlu dicatat" }, el("ul", {}, perlu.map((k) =>
    el("li", {}, el("span", {}, `${k.id} ${k.judul}: sudah tayang ${A.selisihHari(k.tanggal, kini)} hari, hasilnya belum dicatat.`),
      el("button", { type: "button", kelas: "hantu", "data-kunci": `ingat-${k.id}`, onclick: () => bukaKartu(k.id, "saves") }, "Catat hasil")))));
}

function gambarMinggu(kini) {
  const ini = A.seninDari(kini);
  const beda = A.selisihHari(ini, senin) / 7;
  const nama = { "-1": "Minggu lalu", 0: "Minggu ini", 1: "Minggu depan" }[beda] ?? (beda < 0 ? `${-beda} minggu lalu` : `${beda} minggu lagi`);
  const geser = (n) => () => { senin = n === 0 ? ini : A.tambahHari(senin, n * 7); kait.gambar(); };
  const { slot, lain } = A.minggu(papan, senin);
  return el("section", { kelas: "bagian", "aria-labelledby": "judul-minggu" },
    el("div", { kelas: "kepala-bagian" },
      el("h2", { id: "judul-minggu" }, nama),
      el("span", { kelas: "redup" }, `${tgl(senin, { day: "numeric", month: "short" })} – ${tgl(A.tambahHari(senin, 6), { day: "numeric", month: "short", year: "numeric" })}`),
      el("div", { kelas: "kanan" },
        el("button", { type: "button", kelas: "hantu", "data-kunci": "mundur", onclick: geser(-1) }, "Sebelumnya"),
        el("button", { type: "button", kelas: "hantu", "data-kunci": "kini", disabled: beda === 0, onclick: geser(0) }, "Minggu ini"),
        el("button", { type: "button", kelas: "hantu", "data-kunci": "maju", onclick: geser(1) }, "Berikutnya"))),
    el("div", { kelas: "jadwal" }, slot.map((s) => gambarSlot(s, kini))),
    lain.length > 0 && el("p", { kelas: "lain redup" }, "Di luar jadwal: ", lain.flatMap((k, i) => [i ? ", " : "", `${tgl(k.tanggal)} `, tombolJudul(k, "lain")])));
}

function gambarSlot(s, kini) {
  return el("div", { kelas: `slot${s.tanggal === kini ? " hari-ini" : ""}` },
    el("div", { kelas: "baris" }, el("h3", {}, s.nama), el("span", { kelas: "angka" }, s.tanggal === kini ? "Hari ini" : tgl(s.tanggal, { day: "numeric", month: "short" }))),
    el("p", { kelas: "rotasi" }, `${s.pilar.map((p) => pilar(p).pendek).join(" atau ")}. ${s.format}.`),
    s.kartu.map((k) => el("div", {}, tombolJudul(k, "slot"),
      el("p", { kelas: "meta" }, `${namaStatus(k.status)}. ${pilar(k.pilar).pendek}`, !s.pilar.includes(k.pilar) && ", di luar rotasi hari ini", "."))),
    s.kartu.length === 0 && (s.tanggal < kini
      ? el("p", { kelas: "kosong" }, "Tidak ada konten.")
      : el("button", { type: "button", kelas: "hantu bawah", "data-kunci": `isi-${s.tanggal}`, onclick: () => bukaPilih(s) }, "Isi slot ini")));
}

const urutTanggal = (a, b) => (a.tanggal || "9999").localeCompare(b.tanggal || "9999") || Number(a.id.slice(1)) - Number(b.id.slice(1));

function gambarPapan(kini) {
  const cari = saring.cari.trim().toLowerCase();
  const cocok = papan.kartu.filter((k) => (!saring.pilar || k.pilar === Number(saring.pilar))
    && (!cari || [k.id, k.judul, k.sumber, k.catatan].some((t) => t.toLowerCase().includes(cari))));
  return el("section", { kelas: "bagian", "aria-labelledby": "judul-papan" },
    el("div", { kelas: "kepala-bagian" }, el("h2", { id: "judul-papan" }, "Semua konten"),
      el("div", { kelas: "kanan saring" },
        el("select", { "aria-label": "Saring pilar", "data-kunci": "saring-pilar", onchange: (e) => { saring.pilar = e.target.value; kait.gambar(); } },
          el("option", { value: "" }, "Semua pilar"), A.PILAR.map((p) => el("option", { value: String(p.id), selected: saring.pilar === String(p.id) }, p.pendek))),
        kotakCari())),
    el("div", { kelas: "papan" }, A.STATUS.map((s) => gambarKolom(s, cocok.filter((k) => k.status === s.id), kini))));
}

function kotakCari() {
  const n = el("input", { type: "search", placeholder: "Cari judul atau catatan", "aria-label": "Cari konten", value: saring.cari, "data-kunci": "cari" });
  n.addEventListener("input", () => {
    saring.cari = n.value;
    const [awal, akhir] = [n.selectionStart, n.selectionEnd];
    kait.gambar();
    document.querySelector('[data-kunci="cari"]').setSelectionRange(awal, akhir);
  });
  return n;
}

function gambarKolom(s, kartu, kini) {
  const urut = s.id === "ide" ? kartu : kartu.sort(s.id === "tayang" ? (a, b) => urutTanggal(b, a) : urutTanggal);
  const tampil = s.id === "tayang" && !semuaTayang ? urut.slice(0, 12) : urut;
  const disaring = saring.pilar || saring.cari.trim();
  const kolom = el("section", { kelas: "kolom", "aria-labelledby": `kolom-${s.id}` },
    el("header", {}, el("h3", { id: `kolom-${s.id}` }, s.nama), el("span", { kelas: "angka" }, String(kartu.length))),
    el("ul", {}, tampil.map((k) => el("li", {}, gambarKartu(k, kini)))),
    s.id === "ide" && kartu.length > 1 && el("p", { kelas: "redup petunjuk" }, "Teratas paling penting. Seret untuk mengurutkan."),
    kartu.length === 0 && el("p", { kelas: "kosong" }, disaring ? "Tidak ada yang cocok."
      : { ide: "Belum ada ide. Mulai dari tombol Tambah ide.", dikerjakan: "Belum ada yang dikerjakan.", siap: "Belum ada yang siap.", tayang: "Belum ada yang tayang." }[s.id]),
    tampil.length < urut.length && el("button", { type: "button", kelas: "hantu", "data-kunci": "semua-tayang", onclick: () => { semuaTayang = true; kait.gambar(); } }, `Tampilkan ${urut.length - tampil.length} lagi`));
  kolom.addEventListener("dragover", (e) => { if (diangkat) { e.preventDefault(); kolom.classList.add("tuju"); } });
  kolom.addEventListener("dragleave", (e) => { if (!kolom.contains(e.relatedTarget)) kolom.classList.remove("tuju"); });
  kolom.addEventListener("drop", (e) => {
    e.preventDefault();
    kolom.classList.remove("tuju");
    const k = papan.kartu.find((x) => x.id === diangkat);
    if (!k) return;
    if (k.status !== s.id) pindahkan(k.id, s.id);
    else if (s.id === "ide") {
      const bawah = [...kolom.querySelectorAll(".kartu")].find((n) => { const r = n.getBoundingClientRect(); return n.dataset.id !== k.id && e.clientY < r.top + r.height / 2; });
      jalankan((p) => A.urutkan(p, k.id, bawah?.dataset.id ?? null), `Urutan ${k.id} diubah.`);
    }
  });
  return kolom;
}

export let diangkat = null;
export const angkat = (id) => { diangkat = id; };
const LANJUT = { ide: ["dikerjakan", "Kerjakan"], dikerjakan: ["siap", "Siap tayang"], siap: ["tayang", "Sudah tayang"] };

function gambarKartu(k, kini) {
  const kurang = A.cekKurang(k);
  const lanjut = LANJUT[k.status];
  const n = el("article", { kelas: "kartu", draggable: "true", "data-id": k.id },
    el("div", { kelas: "atas-kartu" }, el("span", { kelas: "cip" }, pilar(k.pilar).pendek), el("span", { kelas: "angka" }, k.id)),
    tombolJudul(k, "kartu"),
    el("p", { kelas: "meta" }, k.format, k.tanggal && `, ${tgl(k.tanggal)}`, A.terlambat(k, kini) && el("span", { kelas: "awas" }, " (lewat target)")),
    ["dikerjakan", "siap"].includes(k.status) && el("div", { kelas: "cek" }, A.cekUntuk(k.format).map((c) => el("label", { kelas: "centang" },
      el("input", { type: "checkbox", checked: k.cek[c.id], "data-kunci": `cek-${c.id}-${k.id}`, onchange: (e) => centang(k.id, c, e.target.checked) }), c.nama))),
    k.status === "siap" && kurang.length > 0 && el("p", { kelas: "meta awas" }, `Belum lengkap: ${kurang.join(", ")}.`),
    k.status === "tayang" && gambarHasil(k, kini),
    k.asal && el("p", { kelas: "meta" }, `Dari ${k.asal}.`),
    (lanjut || k.tautan) && el("div", { kelas: "jejer" }, ["dikerjakan", "siap"].includes(k.status) && !tempat.contoh
      && el("button", { type: "button", kelas: "hantu", "data-kunci": `bahan-${k.id}`, "aria-label": `Bahan: ${k.judul}`, onclick: () => bukaBahan(k.id) }, "Bahan"),
    k.tautan && el("a", { href: k.tautan, target: "_blank", rel: "noopener noreferrer" }, "Lihat postingan"),
    lanjut && el("button", { type: "button", kelas: "hantu", "data-kunci": `lanjut-${k.id}`, "aria-label": `${lanjut[1]}: ${k.judul}`, onclick: () => pindahkan(k.id, lanjut[0]) }, lanjut[1])));
  n.addEventListener("dragstart", (e) => { diangkat = k.id; e.dataTransfer.setData("text/plain", k.id); e.dataTransfer.effectAllowed = "move"; n.classList.add("diangkat"); });
  n.addEventListener("dragend", () => { diangkat = null; n.classList.remove("diangkat"); });
  return n;
}

function gambarHasil(k, kini) {
  if (k.hasil) return el("p", { kelas: "meta" }, `Saves ${k.hasil.saves}, shares ${k.hasil.shares}, DM ${k.hasil.dm}.`, k.ulang === "ya" && " Dipakai ulang.");
  if (A.perluDicatat(k, kini)) return el("button", { type: "button", kelas: "hantu", "data-kunci": `catat-${k.id}`, onclick: () => bukaKartu(k.id, "saves") }, "Catat hasil");
  return el("p", { kelas: "meta" }, `Catat hasilnya mulai ${tgl(A.tambahHari(k.tanggal, A.HARI_CATAT))}.`);
}

function pindahkan(id, status) {
  jalankan((p) => A.pindah(p, id, status, hariIni()), () => {
    const kurang = status === "siap" ? A.cekKurang(papan.kartu.find((k) => k.id === id)) : [];
    return `${id} dipindah ke ${namaStatus(status)}.${kurang.length ? ` Belum lengkap: ${kurang.join(", ")}.` : ""}`;
  });
}

function centang(id, c, nilai) {
  jalankan((p) => {
    const k = p.kartu.find((x) => x.id === id);
    if (!k) throw new Salah("tidak-ada", { pesan: `Kartu ${id} sudah tidak ada.` });
    return A.ubah(p, id, { cek: { ...k.cek, [c.id]: nilai } });
  }, `${c.nama} ${id} ${nilai ? "selesai" : "dibuka lagi"}.`).then((ok) => { if (!ok) kait.gambar(); });
}
