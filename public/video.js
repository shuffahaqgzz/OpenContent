// Halaman Video: gaya cahaya untuk orang bicara, dan pustaka gerak untuk sisanya.
import * as A from "./aturan.js";
import { BINGKAI, CAHAYA, cahayaKartu, cariCahaya, catatCahaya, promptWajah, TAHAN } from "./cahaya.js";
import { $, agen, cariKartu, el, hantu, jalankan, kait, papan, salin } from "./inti.js";
import { hitungDetik, hitungKata } from "./naskah.js";
import { cariPustaka, JENIS_VIDEO, PUSTAKA } from "./pustaka.js";
import { bukaTeleprompter } from "./reels.js";

let saring = "semua";
let bacaan = ""; // teks teleprompter, tidak disimpan
let untuk = ""; // nomor kartu yang sedang diarahkan
const isian = { orang: "", tempat: "", bingkai: "sedang", ucapan: "" };

const bisaVideo = (k) => k.status !== "tayang" && k.format !== "Carousel";
const kartuPilihan = () => { const k = cariKartu(untuk); return k && bisaVideo(k) ? k : null; };

export function arahkan(id) {
  untuk = id;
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

export function tampilVideo() {
  const calon = papan.kartu.filter(bisaVideo);
  const kini = kartuPilihan();
  const dipilih = cahayaKartu(kini);
  const cocok = CAHAYA.filter((c) => saring === "semua" || (saring === "merek" ? c.merek : c.tahan === saring));
  const pilihKartu = el("select", { "data-kunci": "video-kartu", onchange: (e) => { untuk = e.target.value; kait.gambar(); } },
    el("option", { value: "" }, "Tanpa kartu"), calon.map((k) => el("option", { value: k.id }, `${k.id} ${k.judul}`)));
  pilihKartu.value = kini?.id ?? "";
  const pilihSaring = el("select", { "data-kunci": "video-saring", onchange: (e) => { saring = e.target.value; kait.gambar(); } },
    el("option", { value: "semua" }, "Semua gaya"), TAHAN.map((t) => el("option", { value: t.id }, t.nama)), el("option", { value: "merek" }, "Cocok dengan warna BeginNerd"));
  pilihSaring.value = saring;
  return [
    el("section", { kelas: "bagian", "aria-labelledby": "judul-cahaya-video" },
      el("div", { kelas: "kepala-bagian" }, el("h2", { id: "judul-cahaya-video" }, "Cahaya untuk orang bicara"),
        el("div", { kelas: "kanan saring" }, el("label", { kelas: "isian" }, "Untuk kartu", pilihKartu), el("label", { kelas: "isian" }, "Dipakai untuk", pilihSaring))),
      el("p", { kelas: "redup petunjuk" }, TAHAN.find((t) => t.id === saring)?.arti ?? "Pilih satu gaya untuk mendapat prompt video AI dan cara menirunya dengan lampu sungguhan.",
        dipilih && ` ${kini.id} memakai ${dipilih.nama}.`),
      el("ul", { kelas: "gaya" }, cocok.map((c) => el("li", {}, el("button", { type: "button", "data-kunci": `cahaya-${c.id}`, "aria-current": dipilih?.id === c.id && "true", onclick: () => bukaCahaya(c.id) },
        el("img", { src: `cahaya/${c.id}.webp`, alt: "", width: 360, height: 450, loading: "lazy" }), el("strong", {}, c.nama), el("span", { kelas: "meta" }, c.arti)))))),
    teleprompter(),
    el("section", { kelas: "bagian", "aria-labelledby": "judul-gerak" }, el("h2", { id: "judul-gerak" }, "Grafis dan animasi"),
      el("p", { kelas: "redup" }, "Pilih jenis videonya, lalu tempel perintahnya ke agen AI."),
      el("ul", { kelas: "baris-daftar" }, JENIS_VIDEO.map((j) => el("li", {},
        el("div", {}, el("strong", {}, j.nama), el("p", { kelas: "meta" }, `Siapkan: ${j.perlu} Alat: ${j.pakai.map((p) => cariPustaka(p).nama).join(", ")}.`)),
        el("button", { type: "button", kelas: "hantu", "data-kunci": `video-${j.id}`, "aria-label": `Salin perintah: ${j.nama}`, onclick: () => salin(perintahVideo(j), "Perintah") }, "Salin perintah"))))),
    el("section", { kelas: "bagian", "aria-labelledby": "judul-pustaka" }, el("h2", { id: "judul-pustaka" }, "Sumber alatnya"),
      el("p", { kelas: "redup" }, "Dibuat orang lain, masing-masing dengan lisensinya. Baca kodenya sebelum dipasang."),
      el("ul", { kelas: "baris-daftar" }, PUSTAKA.map((p) => el("li", {},
        el("div", {}, el("a", { kelas: "judul-bahan", href: p.url, target: "_blank", rel: "noopener noreferrer" }, p.nama), el("p", { kelas: "meta" }, p.isi)),
        el("span", { kelas: "meta" }, agen.pustaka?.includes(p.id) ? el("span", { kelas: "tanda" }, "Ada di laptop") : p.lisensi))))),
  ];
}

function teleprompter() {
  const ukur = el("p", { kelas: "meta", role: "status" });
  const buka = el("button", { type: "button", kelas: "hantu", "data-kunci": "buka-teleprompter", onclick: () => bukaTeleprompter(bacaan) }, "Buka teleprompter");
  const perbarui = () => { const n = hitungKata(bacaan); buka.disabled = n === 0; ukur.textContent = n ? `${n} kata, sekitar ${hitungDetik(bacaan)} detik.` : "Teksnya tidak disimpan. Untuk naskah dari brief, buka Bahan di kartunya."; };
  const kotak = el("textarea", { rows: 4, maxLength: 20000, value: bacaan, "data-kunci": "teks-teleprompter", oninput: (e) => { bacaan = e.target.value; perbarui(); } });
  perbarui();
  return el("section", { kelas: "bagian tumpuk", "aria-labelledby": "judul-baca" }, el("h2", { id: "judul-baca" }, "Baca naskah sambil merekam"),
    el("label", { kelas: "isian" }, "Tempel naskah", kotak), ukur, el("div", {}, buka));
}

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
      el("div", { kelas: "jejer" }, el("button", { type: "button", kelas: "utama", onclick: () => salin(hasil.textContent, "Prompt") }, "Salin prompt"),
        k && hantu(`Simpan ke ${k.id}`, async () => {
          if (catatCahaya(k.catatan, c).length > 4000) return salin(`Cahaya: ${c.nama} (${c.id})`, "Catatan kartu penuh, jadi barisnya");
          if (await jalankan((p) => A.ubah(p, k.id, { catatan: catatCahaya(p.kartu.find((x) => x.id === k.id)?.catatan ?? "", c) }), `${k.id} memakai ${c.nama}.`)) $("cahaya").close();
        })))));
  $("cahaya").showModal();
  $("cahaya").scrollTop = 0;
}
