// Alur Reels di Bahan: naskah, rekaman, subtitle, sampul, sampai file siap unggah. Juga teleprompter.
import { $, el, hantu, kabar, panggil, tangani, tunggu } from "./inti.js";
import { bacaSrt, hitungDetik, hitungKata, KATA_PER_MENIT, periksaVideo, tulisSrt, ucapanPenuh } from "./naskah.js";

const bagian = (judul, kanan, ...isi) => el("section", { kelas: "tumpuk rapat garis-atas" }, el("div", { kelas: "kepala-bagian" }, el("h3", {}, judul), kanan && el("div", { kelas: "kanan" }, kanan)), ...isi);
const jam = (d) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, "0")}`;
const alamat = (k, nama, versi) => `media/${k.id.slice(1)}/${encodeURIComponent(nama)}${versi ? `?v=${versi}` : ""}`;

// Perbaikan subtitle yang belum disimpan ikut disimpan sebelum tampilannya dimuat ulang.
let perbaikan = null; // { id, teks() }, teks kosong berarti tidak ada yang berubah
async function amankan(k) {
  const teks = perbaikan?.id === k.id ? perbaikan.teks() : "";
  return teks ? panggil("subtitle", "POST", { id: k.id, teks }) : null;
}

// Menutup Bahan tidak membuang perbaikan yang belum disimpan.
export async function simpanSisa() {
  const sisa = perbaikan;
  perbaikan = null;
  const teks = sisa?.teks();
  if (!teks) return;
  try { await panggil("subtitle", "POST", { id: sisa.id, teks }); kabar(`Perbaikan subtitle ${sisa.id} disimpan.`); } catch (e) { tangani(e); }
}

// Pekerjaan lama: tombolnya mati, kabarnya di kotak, dan hasilnya dimuat ulang.
async function kerjakan(k, jenis, isi, { kotak, tombol, pesan, muatUlang }) {
  tombol.disabled = true;
  kotak.replaceChildren(el("p", { kelas: "redup" }, pesan));
  try {
    if (muatUlang) await amankan(k);
    await panggil(jenis, "POST", { id: k.id, ...isi });
    const h = await tunggu(jenis, k.id);
    if (!h) return;
    hasilTerakhir = { id: k.id, jenis, ...h };
    if (!kotak.isConnected) kabar(h.ok ? `${k.id}: ${h.hasil.baris[0] ?? "selesai."}` : `${k.id}: ${h.hasil.baris.join(" ")}`, { gagal: !h.ok });
    else if (h.ok && muatUlang) await muatUlang();
    else { tombol.disabled = false; kotak.replaceChildren(...tampilHasil(h)); }
  } catch (e) { tombol.disabled = false; kotak.replaceChildren(el("p", { kelas: "salah" }, e.message)); }
}
let hasilTerakhir = null; // supaya hasilnya tetap terbaca setelah bahan dimuat ulang
const tampilHasil = (h) => [
  h.hasil.baris.length > 0 && el("p", { kelas: h.ok ? "" : "salah" }, h.hasil.baris.join(" ")),
  h.hasil.periksa && el("ul", { kelas: "baris-daftar" }, periksaVideo(h.hasil.periksa).map((x) => el("li", {}, el("div", {}, el("strong", {}, x.nama), el("p", { kelas: "meta" }, x.teks)), el("span", { kelas: x.ok ? "tanda" : "awas" }, x.ok ? "Baik" : "Cek")))),
].filter(Boolean);
const kotakHasil = (k, ...jenis) => el("div", { role: "status", kelas: "tumpuk rapat" }, hasilTerakhir?.id === k.id && jenis.includes(hasilTerakhir.jenis) ? tampilHasil(hasilTerakhir) : []);

let dipilih = {}; // video yang dipilih per kartu
export function bagianReels(k, b, muatUlang) {
  const penuh = ucapanPenuh(b.naskah);
  const nama = b.video.includes(dipilih[k.id]) ? dipilih[k.id] : b.video[0];
  return el("div", { kelas: "tumpuk" }, naskah(k, b, penuh, muatUlang),
    b.video.length ? rekaman(k, b, nama, muatUlang) : bagian("Rekaman", null, el("p", { kelas: "redup" }, "Belum ada video di folder ini. Taruh file MP4 atau MOV di folder kerja, lalu buka Bahan lagi.")),
    nama && subtitle(k, b, nama, muatUlang), nama && siapUnggah(k, b, nama, muatUlang));
}

function naskah(k, b, penuh, muatUlang) {
  const kotak = kotakHasil(k, "suara");
  const total = b.naskah.reduce((n, x) => n + hitungDetik(x.ucapan), 0);
  const target = b.naskah.at(-1)?.selesai ?? 0;
  const tombolSuara = b.alat.suara && penuh && hantu(b.jadi.suara ? "Ulang suara sementara" : "Buat suara sementara", (e) => kerjakan(k, "suara", {}, { kotak, tombol: e.currentTarget, pesan: "Membacakan naskah. Biasanya di bawah satu menit.", muatUlang }));
  return bagian("Naskah", penuh && [tombolSuara, hantu("Teleprompter", () => bukaTeleprompter(penuh, k.id))],
    penuh ? [
      el("p", { kelas: "redup" }, `${hitungKata(penuh)} kata, sekitar ${total} detik kalau dibaca santai.${target && total > target ? ` Targetnya ${target} detik, jadi perlu dipotong.` : ""}`),
      el("ol", { kelas: "naskah" }, b.naskah.map((x) => {
        const d = hitungDetik(x.ucapan);
        const jatah = x.selesai - x.mulai;
        return el("li", {}, el("p", { kelas: "angka" }, `${jam(x.mulai)}–${jam(x.selesai)}`), el("div", {}, el("p", {}, x.ucapan || el("span", { kelas: "redup" }, "Tanpa ucapan")),
          el("p", { kelas: "meta" }, [x.teks && `Di layar: ${x.teks}`, x.visual && `Gambar: ${x.visual}`].filter(Boolean).join(". ")), d > jatah && el("p", { kelas: "meta awas" }, `Butuh sekitar ${d} detik, jatahnya ${jatah}.`)));
      })),
    ] : el("p", { kelas: "redup" }, "Kolom ucapan di brief.md masih kosong."),
    b.jadi.suara && el("div", { kelas: "tumpuk rapat" }, el("audio", { controls: true, preload: "metadata", src: alamat(k, "suara", b.jadi.suara) }), el("p", { kelas: "meta" }, "Suara sementara untuk mengukur waktu. Jangan dipakai di konten yang tayang: data suaranya berlisensi nonkomersial.")), kotak);
}

function rekaman(k, b, nama, muatUlang) {
  const pilih = b.video.length > 1 && el("select", { "aria-label": "Pilih video", onchange: async (e) => { dipilih = { ...dipilih, [k.id]: e.target.value }; hasilTerakhir = null; try { await amankan(k); } catch (x) { tangani(x); } muatUlang(); } }, b.video.map((v) => el("option", { value: v }, v)));
  if (pilih) pilih.value = nama;
  const video = el("video", { controls: true, preload: "metadata", playsInline: true, src: alamat(k, nama) });
  const aman = el("div", { kelas: "zona-aman", "aria-hidden": "true", hidden: true });
  const kotak = kotakHasil(k, "periksa");
  const saklar = el("label", { kelas: "centang" }, el("input", { type: "checkbox", onchange: (e) => { aman.hidden = !e.target.checked; } }), "Tampilkan zona aman Reels");
  const sampul = hantu("Jadikan sampul", async (e) => {
    const t = e.currentTarget; t.disabled = true;
    try { await amankan(k); await panggil("sampul", "POST", { id: k.id, nama, detik: video.currentTime }); hasilTerakhir = null; kabar(`Sampul diambil dari detik ${Math.round(video.currentTime * 10) / 10}.`); await muatUlang(); } catch (x) { t.disabled = false; tangani(x); }
  });
  return bagian("Rekaman", pilih, el("div", { kelas: "rekaman" }, el("div", { kelas: "layar" }, video, aman),
    el("div", { kelas: "tumpuk rapat" }, el("p", { kelas: "jalur" }, nama), saklar,
      b.alat.ffmpeg ? el("div", { kelas: "jejer" }, hantu("Periksa video", (e) => kerjakan(k, "periksa", { nama }, { kotak, tombol: e.currentTarget, pesan: "Memeriksa ukuran, suara, dan data pribadi." })), sampul)
        : el("p", { kelas: "salah" }, "ffmpeg tidak ditemukan, jadi video tidak bisa diperiksa atau dirakit."),
      b.alat.ffmpeg && el("p", { kelas: "meta" }, "Untuk sampul, geser videonya ke gambar yang paling jelas dulu."),
      b.jadi.sampul && el("figure", { kelas: "sampul" }, el("img", { src: alamat(k, "sampul", b.jadi.sampul), alt: "Sampul yang dipilih", width: 1080, height: 1920 }), el("figcaption", { kelas: "meta" }, "out/sampul.jpg")), kotak)));
}

function subtitle(k, b, nama, muatUlang) {
  if (!b.alat.ffmpeg || (!b.alat.transkrip && !b.subtitle)) return bagian("Subtitle", null, el("p", { kelas: "redup" }, "Whisper belum terpasang di laptop ini. subtitle.srt dari alat lain tetap bisa dipakai kalau ditaruh di folder kerja."));
  const kotak = kotakHasil(k, "transkrip");
  const cue = bacaSrt(b.subtitle);
  const isian = cue.map((c, i) => el("input", { value: c.teks.replace(/\n/g, " "), "aria-label": `Subtitle ${i + 1}, detik ${Math.round(c.mulai * 10) / 10}`, autocomplete: "off", maxLength: 200 }));
  const semula = isian.map((n) => n.value);
  perbaikan = cue.length ? { id: k.id, teks: () => (isian.some((n, i) => n.value !== semula[i]) ? tulisSrt(cue.map((c, i) => (isian[i].value === semula[i] ? c : { ...c, teks: isian[i].value.trim() })).filter((c) => c.teks)) : "") } : null;
  const simpan = cue.length > 0 && hantu("Simpan perbaikan", async (e) => {
    const t = e.currentTarget; t.disabled = true;
    try {
      const h = await amankan(k);
      kabar(h ? `${h.baris} baris subtitle disimpan.` : "Tidak ada yang berubah."); hasilTerakhir = null; await muatUlang();
    } catch (x) { t.disabled = false; tangani(x); }
  });
  const buat = b.alat.transkrip && hantu(cue.length ? "Buat ulang" : "Buat subtitle", (e) => kerjakan(k, "transkrip", { nama }, { kotak, tombol: e.currentTarget, pesan: "Mendengarkan ucapan. Video satu menit butuh satu sampai tiga menit.", muatUlang }));
  return bagian("Subtitle", [buat, simpan], kotak,
    cue.length ? [el("p", { kelas: "redup" }, "Baca semua baris, terutama nama tool dan angka. Kosongkan satu baris untuk menghapusnya."),
      el("ol", { kelas: "subtitle" }, cue.map((c, i) => el("li", {}, el("span", { kelas: "angka" }, jam(c.mulai)), isian[i])))]
      : el("p", { kelas: "redup" }, "Dibuat dari ucapan di rekaman, seluruhnya di laptop."));
}

function siapUnggah(k, b, nama, muatUlang) {
  if (!b.alat.ffmpeg) return null;
  const kotak = kotakHasil(k, "rakit");
  const pakai = el("input", { type: "checkbox", checked: Boolean(b.subtitle), disabled: !b.subtitle });
  return bagian("File siap unggah", null,
    el("p", { kelas: "redup" }, "Menjadikan 1080×1920, meratakan suara, menempel subtitle, dan menghapus lokasi serta nama perangkat. Rekaman aslinya tidak diubah."),
    el("div", { kelas: "jejer" }, el("button", { type: "button", kelas: "utama", onclick: (e) => kerjakan(k, "rakit", { nama, subtitle: pakai.checked }, { kotak, tombol: e.currentTarget, pesan: "Merakit video. Biasanya selama durasi videonya, atau sedikit lebih lama.", muatUlang }) }, b.jadi.siap ? "Rakit ulang" : "Rakit video"),
      el("label", { kelas: "centang" }, pakai, "Tempel subtitle")), kotak,
    b.jadi.siap && el("div", { kelas: "layar" }, el("video", { controls: true, preload: "metadata", playsInline: true, src: alamat(k, "siap", b.jadi.siap) })),
    b.jadi.siap && el("p", { kelas: "jalur" }, "out/reels-siap.mp4"));
}

// ---------- teleprompter ----------
const atur = { laju: KATA_PER_MENIT, besar: 52, cermin: false };
export function bukaTeleprompter(teks, judul = "") {
  const kata = hitungKata(teks);
  const isi = el("div", { kelas: "tp-isi" }, teks.split(/\n\s*\n/).map((p) => el("p", {}, p.trim())));
  const layar = el("div", { kelas: "tp-layar", tabIndex: 0, role: "region", "aria-label": "Naskah" }, isi);
  const sisa = el("p", { kelas: "angka", role: "timer" });
  let jalan = false, kini = 0, terakhir = 0, hitung = 0;
  const panjang = () => Math.max(1, layar.scrollHeight - layar.clientHeight);
  const lama = () => Math.max(2, (kata / atur.laju) * 60);
  const pasang = () => { isi.style.fontSize = `${atur.besar}px`; isi.classList.toggle("cermin", atur.cermin); tulis(); };
  const tulis = () => { sisa.textContent = hitung > 0 ? `Mulai dalam ${Math.ceil(hitung)}` : `${jam(lama() * (1 - Math.min(1, layar.scrollTop / panjang())))} lagi`; };
  const tombol = el("button", { type: "button", kelas: "utama", onclick: () => ganti() }, "Mulai");
  const langkah = (t) => {
    if (!jalan) return;
    const d = Math.min(0.1, (t - (terakhir || t)) / 1000); terakhir = t;
    if (hitung > 0) hitung -= d;
    else { if (Math.abs(layar.scrollTop - kini) > 2) kini = layar.scrollTop; kini += (panjang() / lama()) * d; layar.scrollTop = kini; if (kini >= panjang()) return berhenti(); }
    tulis(); requestAnimationFrame(langkah);
  };
  const berhenti = () => { jalan = false; hitung = 0; tombol.textContent = "Mulai"; tulis(); };
  const ganti = () => {
    if (jalan) return berhenti();
    if (layar.scrollTop >= panjang() - 1) layar.scrollTop = 0;
    jalan = true; kini = layar.scrollTop; terakhir = 0; hitung = 3; tombol.textContent = "Jeda"; layar.focus(); requestAnimationFrame(langkah);
  };
  const geser = (nama, kunci, min, max, langkahnya, satuan) => { const n = el("output", {}, `${atur[kunci]}${satuan}`); return el("label", { kelas: "isian" }, el("span", {}, nama, " ", n), el("input", { type: "range", min, max, step: langkahnya, value: atur[kunci], oninput: (e) => { atur[kunci] = Number(e.target.value); n.textContent = `${atur[kunci]}${satuan}`; pasang(); } })); };
  $("judul-teleprompter").textContent = judul ? `Teleprompter ${judul}` : "Teleprompter";
  $("isi-teleprompter").replaceChildren(layar, el("div", { kelas: "tp-atur" }, tombol, sisa, geser("Laju", "laju", 90, 220, 5, " kata per menit"), geser("Huruf", "besar", 28, 96, 4, " px"),
    el("label", { kelas: "centang" }, el("input", { type: "checkbox", checked: atur.cermin, onchange: (e) => { atur.cermin = e.target.checked; pasang(); } }), "Cermin")));
  const dialog = $("teleprompter");
  dialog.onkeydown = (e) => { if (e.key === " " && !["INPUT", "BUTTON"].includes(e.target.tagName)) { e.preventDefault(); ganti(); } };
  dialog.onclose = () => { jalan = false; };
  dialog.showModal(); layar.scrollTop = 0; pasang(); tombol.focus();
}
