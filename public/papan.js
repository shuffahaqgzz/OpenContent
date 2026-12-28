import { bacaBrief, judulTampil } from "./brief.js";
import { gambarSlide, ikon, keDetail, meter, tombolIkon } from "./tampilan.js";
import * as A from "./aturan.js";
import { bukaBahan } from "./bahan.js";
import { Salah, el, hantu, hariIni, jalankan, kait, namaStatus, papan, pilar, panggil, rev, tempat, tgl } from "./inti.js";
import { bukaKartu, bukaPilih } from "./kartu.js";

const filterDaftar = { pilar: "", cari: "", waktu: "belum" };
const filterKanban = { pilar: "", cari: "", waktu: "semua" };
let saring = filterDaftar;
let kolomAktif = false;
let semuaTayang = false;
// Hari Minggu dipakai menyiapkan minggu berikutnya.
let senin = A.seninDari(new Date().getDay() === 0 ? A.tambahHari(hariIni(), 1) : hariIni());

export const tampilPapan = (kini) => [gambarPengingat(kini), gambarMinggu(kini), gambarPapan(kini)];

export const tombolJudul = (k, tempatnya) => el("button", { type: "button", kelas: "judul-tombol", "data-kunci": `${tempatnya}-${k.id}`, onclick: () => bukaKartu(k.id) }, judulTampil(k));

function gambarPengingat(kini) {
  const perlu = papan.kartu.filter((k) => A.perluDicatat(k, kini));
  return perlu.length > 0 && el("section", { kelas: "pengingat", "aria-label": "Perlu dicatat" }, el("ul", {}, perlu.map((k) =>
    el("li", {}, el("span", {}, `${k.id} ${judulTampil(k)}: sudah tayang ${A.selisihHari(k.tanggal, kini)} hari, hasilnya belum dicatat.`),
      el("button", { type: "button", kelas: "hantu", "data-kunci": `ingat-${k.id}`, onclick: () => bukaKartu(k.id, "saves") }, "Catat hasil")))));
}

const sampul = new Map();

export function gambarSampul(k, info) {
  const kotak = el("span", { kelas: "tile", "aria-hidden": "true" },
    ikon(["", "cpu", "shield", "layers", "tools", "board", "doc"][k.pilar]));
  if (tempat.contoh || k.format === "Reels" || !k.folder || !["siap", "tayang"].includes(k.status)) return kotak;
  // Pakai nama dan versi file yang sebenarnya. Pencarian tidak perlu membaca folder berulang.
  const lama = sampul.get(k.id);
  if (lama?.rev !== rev || Date.now() - lama.waktu > 30000) {
    const daftar = panggil(`bahan?id=${encodeURIComponent(k.id)}`).then((b) => b.slide, () => []);
    sampul.set(k.id, { rev, daftar, waktu: Date.now() });
  }
  sampul.get(k.id).daftar.then((slide) => {
    if (!slide.length || !kotak.isConnected) return;
    const s = slide[0];
    if (k.status === "siap" && info && !info.textContent) info.textContent = `${slide.length} slide`;
    const gambar = el("img", { alt: "", onload: () => kotak.replaceChildren(gambar) });
    gambar.src = gambarSlide(k.id, s, true);
  });
  return kotak;
}

function gambarMinggu(kini) {
  const ini = A.seninDari(kini);
  const beda = A.selisihHari(ini, senin) / 7;
  const nama = { "-1": "Minggu lalu", 0: "Minggu ini", 1: "Minggu depan" }[beda] ?? (beda < 0 ? `${-beda} minggu lalu` : `${beda} minggu lagi`);
  const geser = (n) => () => { senin = n === 0 ? ini : A.tambahHari(senin, n * 7); kait.gambar(); };
  const { slot, lain } = A.minggu(papan, senin);
  const siap = slot.filter((s) => s.kartu.length && s.kartu.every((k) => ["siap", "tayang"].includes(k.status))).length;
  const akhir = A.tambahHari(senin, 6);
  const gaya = { day: "numeric", month: "short", year: "numeric" };
  const mulai = tgl(senin, senin.slice(0, 4) === akhir.slice(0, 4) ? { ...gaya, year: undefined } : gaya);
  return el("section", { "aria-labelledby": "judul-minggu" },
    el("div", { kelas: "spread wkhead" },
      el("div", { kelas: "row" }, el("h2", { id: "judul-minggu" }, nama),
        el("span", { kelas: "wkdate" }, ikon("calendar"), `${mulai} – ${tgl(akhir, gaya)}`)),
      el("div", { kelas: "row" },
        el("div", { kelas: "weekmark", title: "Slot siap tayang atau sudah tayang" }, meter(siap, slot.length), el("span", {}, `${siap} dari ${slot.length} siap`)),
        el("div", { kelas: "row weekbuttons" },
          beda !== 0 && hantu("Minggu ini", geser(0), "kini", { kelas: "bare" }),
          tombolIkon("prev", "Minggu sebelumnya", geser(-1), "mundur"),
          tombolIkon("chev", "Minggu berikutnya", geser(1), "maju")))),
    el("div", { kelas: "agenda" }, slot.map((s) => (s.kartu.length ? s.kartu : [null]).map((k) => gambarSlot(s, kini, k)))),
    lain.length > 0 && el("p", { kelas: "lain redup" }, "Di luar jadwal: ", lain.flatMap((k, i) => [i ? ", " : "", `${tgl(k.tanggal)} `, tombolJudul(k, "lain")])));
}

function gambarSlot(s, kini, k) {
  const rotasi = `${s.pilar.map((p) => pilar(p).pendek).join(" atau ")} · ${s.format}`;
  const tanggal = el("time", { kelas: "stamp", dateTime: s.tanggal, title: `${s.nama} · ${rotasi}` },
    el("span", {}, s.nama.slice(0, 3)), el("b", {}, s.tanggal.slice(-2)));
  const kelas = `job${s.tanggal === kini ? " hari-ini" : ""}`;
  if (!k) return el("article", { kelas: kelas + " lowong" }, tanggal,
    el("div", { kelas: "topic" }, el("strong", {}, s.tanggal < kini ? "Tidak ada konten" : "Slot kosong"), el("p", { kelas: "meta" }, rotasi)),
    s.tanggal >= kini && hantu("Isi slot ini", () => bukaPilih(s), `isi-${s.tanggal}`, { kelas: "ghost go" }));
  const b = bacaBrief(k.catatan);
  const bahan = !tempat.contoh && ["siap", "dikerjakan"].includes(k.status);
  const ingat = k.status !== "tayang" && b.pengingat;
  const lewat = A.terlambat(k, kini);
  const label = lewat ? "Lewat target" : ingat ? ingat.judul : k.status === "ide" && b.judul ? "Brief disetujui" : namaStatus(k.status);
  const info = ingat ? ingat.tanggal.replace(/\s+\d{4}$/, "") : label !== namaStatus(k.status) ? namaStatus(k.status)
    : k.status === "tayang" ? (k.hasil ? "Hasil tercatat" : "Hasil " + tgl(A.tambahHari(k.tanggal, A.HARI_CATAT))) : "";
  const keterangan = el("small", {}, info);
  return el("article", { kelas }, tanggal, gambarSampul(k, keterangan),
    el("div", { kelas: "topic" },
      hantu(judulTampil(k, b), () => keDetail(k.id), `slot-${k.id}`, { kelas: "jobtitle", title: k.judul }),
      el("div", { kelas: "subjudul" }, el("code", {}, k.id), el("span", { kelas: "dot" }), pilar(k.pilar).pendek,
        el("span", { kelas: "dot" }), k.format, !s.pilar.includes(k.pilar) && el("span", { kelas: "awas" }, "Di luar rotasi"))),
    el("div", { kelas: "stateline" }, el("span", { kelas: `inline state${ingat || lewat ? " warn" : ""}` },
      ikon(ingat || lewat ? "time" : ["siap", "tayang"].includes(k.status) ? "done" : "clip"), label), keterangan),
    hantu([bahan ? "Buka bahan" : b.hook && k.status === "ide" ? "Baca brief" : "Lihat kartu", ikon("right")],
      () => bahan ? bukaBahan(k.id) : keDetail(k.id), `aksi-slot-${k.id}`, { kelas: `${bahan && k.status === "siap" ? "primary" : "ghost"} go` }));
}

function filter(nama, label, pilihan) {
  return el("select", { kelas: "filt", "aria-label": label, "data-kunci": "saring-" + nama,
    onchange: (e) => { saring[nama] = e.target.value; kait.gambar(); } },
    pilihan.map(([value, teks]) => el("option", { value, selected: saring[nama] === value }, teks)));
}

function daftar(kartu, kini) {
  if (!kartu.length) return el("div", { kelas: "jobselse" },
    el("p", {}, papan.kartu.length ? "Tidak ada konten yang cocok." : "Belum ada ide. Mulai dari tombol Tambah ide."),
    papan.kartu.length > 0 && hantu("Tampilkan semua", () => { Object.assign(saring, { pilar: "", cari: "", waktu: "semua" }); kait.gambar(); }));
  return el("div", { kelas: "library" },
    el("div", { kelas: "thead" }, ["Judul", "Pilar", "Format", "Target tayang"].map((n) => el("span", {}, n))),
    kartu.map((k) => hantu([
      el("span", { kelas: "row" }, el("code", { kelas: "mono" }, k.id), el("b", {}, judulTampil(k))),
      el("span", {}, pilar(k.pilar).pendek), el("span", {}, k.format),
      el("span", { kelas: A.terlambat(k, kini) ? "awas" : "" }, k.tanggal ? tgl(k.tanggal) : "Belum diatur",
        k.status !== "ide" && el("small", {}, namaStatus(k.status))), ikon("chev"),
    ], () => keDetail(k.id), `daftar-${k.id}`, { kelas: "story" })));
}

function gambarPapan(kini) {
  const cari = saring.cari.trim().toLowerCase();
  const cocok = papan.kartu.filter((k) =>
    (saring.waktu === "semua" || (saring.waktu === "belum" ? !k.tanggal : k.tanggal && A.seninDari(k.tanggal) === senin))
    && (!saring.pilar || k.pilar === Number(saring.pilar))
    && (!cari || [k.id, k.judul, k.sumber, k.catatan, k.format, pilar(k.pilar).nama].some((t) => t.toLowerCase().includes(cari))));
  const mode = (kanban, ikonMode, label) => {
    const tombol = tombolIkon(ikonMode, label, () => {
      if (kanban === kolomAktif) return;
      kolomAktif = kanban;
      // Kanban pertama kali menampilkan semua status, termasuk kartu terjadwal.
      saring = kanban ? filterKanban : filterDaftar;
      kait.gambar();
    }, "mode-" + ikonMode);
    tombol.setAttribute("aria-pressed", String(kolomAktif === kanban));
    return tombol;
  };
  return el("section", { "aria-labelledby": "judul-papan" },
    el("div", { kelas: "spread listbar" }, el("h2", { id: "judul-papan" }, "Antrean konten", el("span", { kelas: "mono" }, cocok.length)),
      el("div", { kelas: "row query" },
        el("label", { kelas: "search" }, ikon("search"), kotakCari()),
        filter("pilar", "Saring pilar", [["", "Semua pilar"], ...A.PILAR.map((p) => [String(p.id), p.pendek])]),
        filter("waktu", "Saring jadwal", [["belum", "Belum terjadwal"], ["semua", "Semua konten"], ["pekan", "Pekan pilihan"]]),
        el("div", { kelas: "seg boardtoggle", role: "group", "aria-label": "Tampilan antrean" }, mode(false, "list", "Daftar"), mode(true, "board", "Kanban")))),
    kolomAktif ? el("div", { kelas: "papan" }, A.STATUS.map((s) => gambarKolom(s, cocok.filter((k) => k.status === s.id), kini))) : daftar(cocok, kini));
}

const urutTanggal = (a, b) => (a.tanggal || "9999").localeCompare(b.tanggal || "9999") || Number(a.id.slice(1)) - Number(b.id.slice(1));

function kotakCari() {
  const n = el("input", { type: "search", placeholder: "Cari konten", "aria-label": "Cari konten", value: saring.cari, "data-kunci": "cari" });
  n.addEventListener("input", () => {
    saring.cari = n.value;
    kait.gambar();
  });
  return n;
}

function gambarKolom(s, kartu, kini) {
  const urut = s.id === "ide" ? kartu : kartu.sort(s.id === "tayang" ? (a, b) => urutTanggal(b, a) : urutTanggal);
  const tampil = s.id === "tayang" && !semuaTayang ? urut.slice(0, 12) : urut;
  const disaring = saring.waktu !== "semua" || saring.pilar || saring.cari.trim();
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
      && el("button", { type: "button", kelas: "hantu", "data-kunci": `bahan-${k.id}`, "aria-label": `Bahan: ${judulTampil(k)}`, onclick: () => bukaBahan(k.id) }, "Bahan"),
    k.tautan && el("a", { href: k.tautan, target: "_blank", rel: "noopener noreferrer" }, "Lihat postingan"),
    lanjut && el("button", { type: "button", kelas: "hantu", "data-kunci": `lanjut-${k.id}`, "aria-label": `${lanjut[1]}: ${judulTampil(k)}`, onclick: () => pindahkan(k.id, lanjut[0]) }, lanjut[1])));
  n.addEventListener("dragstart", (e) => { diangkat = k.id; e.dataTransfer.setData("text/plain", k.id); e.dataTransfer.effectAllowed = "move"; n.classList.add("diangkat"); });
  n.addEventListener("dragend", () => { diangkat = null; n.classList.remove("diangkat"); });
  return n;
}

function gambarHasil(k, kini) {
  if (k.hasil) return el("p", { kelas: "meta" }, `${k.hasil.tayangan === undefined ? "" : `Tayangan ${k.hasil.tayangan.toLocaleString("id-ID")}, `}saves ${k.hasil.saves}, shares ${k.hasil.shares}, DM ${k.hasil.dm}.`, k.ulang === "ya" && " Dipakai ulang.");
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
