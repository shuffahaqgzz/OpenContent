import { judulTampil } from "./brief.js";
// Halaman Video: gaya cahaya untuk orang bicara, dan pustaka gerak untuk sisanya.
import * as A from "./aturan.js";
import { BINGKAI, CAHAYA, cahayaKartu, cariCahaya, catatCahaya, promptWajah, TAHAN } from "./cahaya.js";
import { $, agen, cariKartu, el, hantu, jalankan, kait, papan, salin } from "./inti.js";
import { hitungDetik, hitungKata } from "./naskah.js";
import { cariPustaka, JENIS_VIDEO, PUSTAKA } from "./pustaka.js";
import { bukaTeleprompter } from "./reels.js";

import { ikon } from "./tampilan.js";
import { aksi, bilah, kosong, pilih, tab, tanda, tinjau, tombol } from "./panel.js";

let bidang = "cahaya";
let sorot = "rembrandt";
let saring = "semua";
let bacaan = ""; // teks teleprompter, tidak disimpan
let untuk = ""; // nomor kartu yang sedang diarahkan
const isian = { orang: "", tempat: "", bingkai: "sedang", ucapan: "" };

const bisaVideo = (k) => k.status !== "tayang" && k.format !== "Carousel";
const kartuPilihan = () => { const k = cariKartu(untuk); return k && bisaVideo(k) ? k : null; };

export function arahkan(id) {
  untuk = id;
  bidang = "cahaya";
  saring = "semua";
  sorot = cahayaKartu(kartuPilihan())?.id ?? sorot;
  if (location.hash === "#video") kait.gambar(); else location.hash = "#video";
}

function perintahVideo(jenis) {
  const k = kartuPilihan();
  const [utama, ...lain] = jenis.pakai.map(cariPustaka);
  const c = cahayaKartu(k);
  return [
    k ? `Buat video untuk ${k.id} "${k.judul}". Baca kartunya dengan: node "${agen.cli}" lihat "${k.id}".` : "Buat video vertikal 9:16. Tanyakan dulu topik dan naskahnya.",
    agen.video && "Pakai skill beginnerd-video.",
    `Jenis: ${jenis.nama.toLowerCase()}.`,
    `Mulai dari ${utama.nama} (${utama.url})${lain.length ? `, cadangannya ${lain.map((p) => p.nama).join(" atau ")}` : ""}.`,
    c && jenis.id === "bicara" && `Cahaya: ${c.nama}. Promptnya: node "${agen.cli}" cahaya ${c.id}.`,
    "Tunjukkan rancangan dan satu gambar diam dulu sebelum merender.",
  ].filter(Boolean).join(" ");
}


function tampilVideo() {
  const daftar = papan.kartu.filter(bisaVideo);
  const k = kartuPilihan();
  aksi(el("label", { kelas: "row forcard" }, el("span", {}, "Untuk kartu"),
    pilih("video-kartu", "Untuk kartu", k?.id ?? "", [["", "Tanpa kartu"], ...daftar.map((x) => [x.id, `${x.id} · ${judulTampil(x)}`])],
      (v) => { untuk = v; sorot = cahayaKartu(kartuPilihan())?.id ?? sorot; saring = "semua"; kait.gambar(); })));
  const baris = tab("video", "Alat video", bidang,
    [["cahaya", "Cahaya"], ["baca", "Teleprompter"], ["grafis", ["Grafis", el("span", { kelas: "desktoplabel" }, "dan animasi")]], ["pustaka", "Pustaka"]],
    (v) => { bidang = v; kait.gambar(); });
  if (bidang === "cahaya") return [baris, galeri(k)];
  if (bidang === "baca") return [baris, teleprompter()];
  if (bidang === "grafis") return [baris, ...JENIS_VIDEO.map((j) => el("div", { kelas: "listrow" },
    el("b", {}, j.nama), el("span", {}, j.perlu, el("small", {}, j.pakai.map((p) => cariPustaka(p).nama).join(", "))),
    tombol([ikon("doc"), "Lihat arahan"], () => {
      const teks = perintahVideo(j);
      tinjau(j.nama, el("p", { kelas: "teks-jadi" }, teks), tombol("Salin perintah", (e) => salin(teks, "Perintah", e.currentTarget), "salin-video", "primary"));
    }, "video-" + j.id)))];
  return [baris, el("p", { kelas: "subtle" }, "Pustaka pihak ketiga. Baca kode dan lisensinya sebelum memasang."),
    ...PUSTAKA.map((p) => el("div", { kelas: "listrow" },
      el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer", kelas: "jobtitle" }, p.nama, " ", ikon("open")),
      el("span", {}, p.isi), el("small", {}, agen.pustaka?.includes(p.id) ? "Ada di laptop · " : "", p.lisensi)))];
}

async function simpanGaya(k, c) {
  if (!k) return;
  if (catatCahaya(k.catatan, c).length > 4000) return salin(`Cahaya: ${c.nama} (${c.id})`, "Catatan kartu penuh, jadi barisnya");
  return jalankan((p) => {
    const kini = p.kartu.find((x) => x.id === k.id);
    if (!kini || !bisaVideo(kini)) throw new Error("Pilih lagi kartu untuk video.");
    return A.ubah(p, k.id, { catatan: catatCahaya(kini.catatan, c) });
  }, `${k.id} memakai ${c.nama}.`);
}

function pasang(k, c) {
  if (k) return simpanGaya(k, c);
  const calon = papan.kartu.filter(bisaVideo);
  if (!calon.length) return tinjau("Pilih kartu video", kosong("Belum ada kartu untuk Reels.", el("a", { kelas: "ghost", href: "#papan", onclick: () => $("tinjau").close() }, "Buka papan")));
  const kolom = pilih("tujuan-cahaya", "Kartu video", "", calon.map((x) => [x.id, `${x.id} · ${judulTampil(x)}`]), () => {});
  const d = tinjau("Pakai " + c.nama, el("label", { kelas: "isian" }, "Simpan di catatan kartu", kolom),
    tombol("Simpan gaya", () => { untuk = kolom.value; d.close(); simpanGaya(cariKartu(untuk), c); }, "simpan-gaya", "primary"));
}

function galeri(k) {
  const cocok = CAHAYA.filter((c) => saring === "semua" || (saring === "merek" ? c.merek : c.tahan === saring));
  const c = cocok.find((x) => x.id === sorot) ?? cocok[0];
  const dipakai = cahayaKartu(k);
  const awal = Math.floor(cocok.indexOf(c) / 3) * 3;
  const akhir = Math.min(awal + 3, cocok.length);
  const ganti = (id) => { sorot = id; kait.gambar(); };
  const geser = (n, arah, nama) => tombol(ikon(arah), () => ganti(cocok[n].id), "gaya-" + arah, "i",
    { "aria-label": nama, disabled: !cocok[n] });
  const potret = (x, besar) => el("div", { kelas: besar ? "portrait specimen" : "portrait" },
    el("img", { src: `cahaya/${x.id}.webp`, alt: besar ? `Contoh cahaya ${x.nama}` : "", width: 360, height: 450, loading: besar ? "eager" : "lazy" }));
  const saringGaya = pilih("video-saring", "Kegunaan cahaya", saring, [["semua", "Semua gaya"], ...TAHAN.map((t) => [t.id, t.nama]), ["merek", "Warna BeginNerd"]],
    (v) => { saring = v; kait.gambar(); });
  return el("div", { kelas: "lightdesk" }, el("div", { kelas: "lightmenu" },
    bilah(el("h2", {}, `${cocok.length} gaya cahaya`), saringGaya),
    el("div", { kelas: "narrowtools" }, geser(awal - 3, "prev", "Gaya sebelumnya"), el("code", {}, `${awal + 1} – ${akhir} dari ${cocok.length}`),
      geser(akhir, "chev", "Gaya berikutnya")),
    el("div", { kelas: "swatches" }, cocok.map((x, i) =>
      tombol([potret(x, false), el("span", {}, x.nama)], () => ganti(x.id), "cahaya-" + x.id,
        "swatch" + (i < awal || i >= akhir ? " elsewhere" : ""), { title: x.arti, "aria-pressed": String(c === x), "aria-current": dipakai === x ? "true" : null })))),
    el("section", { kelas: "lightfocus" }, potret(c, true),
      el("div", { kelas: "lightdetails", "aria-live": "polite" },
        el("h2", {}, c.nama), el("small", {}, tanda("light", TAHAN.find((t) => t.id === c.tahan).nama)),
        el("p", {}, c.arti), el("h3", {}, "Cocok untuk"), el("p", {}, c.pakai), el("h3", {}, "Posisi lampu"), el("p", {}, c.lampu),
        c.awas && el("p", { kelas: "warnline" }, c.awas)),
      dipakai && el("p", { kelas: "subtle" }, `${k.id} memakai ${dipakai.nama}.`),
      el("div", { kelas: "spread endactions" },
        tombol([ikon("doc"), "Lihat prompt"], () => bukaCahaya(c.id), "lihat-prompt"),
        tombol(dipakai === c ? [ikon("done"), "Terpilih"] : ["Pakai gaya ini", ikon("right")], () => pasang(k, c), "pakai-gaya", "primary", { disabled: dipakai === c }))));
}

function teleprompter() {
  const ukur = el("small", { role: "status" });
  const buka = tombol("Buka teleprompter", () => bukaTeleprompter(bacaan), "buka-teleprompter", "primary");
  const perbarui = () => {
    const n = hitungKata(bacaan);
    buka.disabled = n === 0;
    ukur.textContent = n ? `${n} kata · sekitar ${hitungDetik(bacaan)} detik` : "Naskah tidak disimpan. Buka Bahan untuk membaca brief.";
  };
  const kotak = el("textarea", { kelas: "scriptfield", rows: 6, maxLength: 20000, value: bacaan, "data-kunci": "teks-teleprompter",
    placeholder: "Tempel teks untuk dibaca", "aria-label": "Naskah", oninput: (e) => { bacaan = e.target.value; perbarui(); } });
  perbarui();
  return el("section", { kelas: "readingpane" }, el("h2", {}, "Naskah latihan"), kotak, bilah(ukur, buka));
}

export { tampilVideo };

function bukaCahaya(id) {
  const c = cariCahaya(id);
  const t = TAHAN.find((x) => x.id === c.tahan);
  const hasil = el("p", { kelas: "teks-jadi", id: "prompt-cahaya", tabIndex: 0, role: "region", "aria-label": "Prompt" });
  const perbarui = () => { hasil.textContent = promptWajah(c, isian); };
  const teks = (nama, label, contoh, maks) => el("label", { kelas: "isian" }, label, el("input", { value: isian[nama], placeholder: contoh, maxLength: maks, autocomplete: "off", oninput: (e) => { isian[nama] = e.target.value; perbarui(); } }));
  const bingkai = el("select", { onchange: (e) => { isian.bingkai = e.target.value; perbarui(); } }, BINGKAI.map((b) => el("option", { value: b.id }, b.nama)));
  bingkai.value = isian.bingkai;
  const k = kartuPilihan();
  perbarui();
  $("judul-cahaya").textContent = c.nama;
  $("isi-cahaya").replaceChildren(el("div", { kelas: "tumpuk" },
    el("div", { kelas: "rinci-cahaya" }, el("img", { src: `cahaya/${c.id}.webp`, alt: `Contoh ${c.nama} pada kepala patung`, width: 360, height: 450 }),
      el("dl", {}, el("dt", {}, "Terlihat"), el("dd", {}, c.arti), el("dt", {}, t.nama), el("dd", {}, t.arti), el("dt", {}, "Cocok untuk"), el("dd", {}, c.pakai),
        el("dt", {}, "Dengan lampu sungguhan"), el("dd", {}, c.lampu), c.awas && el("dt", {}, "Awas"), c.awas && el("dd", {}, c.awas))),
    el("section", { kelas: "tumpuk garis-atas" }, el("h3", {}, "Prompt video AI"),
      el("div", { kelas: "isian-cahaya" }, teks("orang", "Orangnya, dalam bahasa Inggris", "one adult presenter in a plain dark t-shirt", 300), teks("tempat", "Tempatnya, dalam bahasa Inggris", "a simple room with an uncluttered background", 300),
        el("label", { kelas: "isian" }, "Jarak kamera", bingkai), teks("ucapan", "Ucapan, dalam bahasa Indonesia", "Boleh dikosongkan", 600)),
      hasil,
      el("p", { kelas: "redup" }, "Pakai wajah sendiri atau orang yang sudah setuju. Beri label AI saat mengunggah kalau orangnya terlihat nyata."),
      el("div", { kelas: "jejer" }, el("button", { type: "button", kelas: "utama", onclick: (e) => salin(hasil.textContent, "Prompt", e.currentTarget) }, "Salin prompt"),
        k && hantu(`Simpan ke ${k.id}`, async () => {
          if (await simpanGaya(k, c)) $("cahaya").close();
        })))));
  $("cahaya").showModal();
  $("cahaya").scrollTop = 0;
}
