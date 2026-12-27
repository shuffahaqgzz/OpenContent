// Halaman Inbox (Karakeep) dan Alat.
import * as A from "./aturan.js";
import { agen, el, hantu, kait, panggil, papan, pilar, salin, tempat, tgl } from "./inti.js";
import { gudang } from "./gudang.js";
import { bukaKartu } from "./kartu.js";
import { bukaReferensi } from "./referensi.js";

const hanyaLaptop = (judul, isi) => [el("section", { kelas: "bagian tumpuk" }, el("h2", {}, judul), el("p", {}, isi), el("p", { kelas: "redup" }, "Bagian ini hanya jalan di laptop pemilik papan, jadi tidak ada di versi contoh."))];

// ---------- inbox ----------
const tebakPlatform = (url) => [["Instagram", /instagram\.com/], ["TikTok", /tiktok\.com/], ["YouTube", /youtube\.com|youtu\.be/], ["X", /\/\/(www\.)?(x|twitter)\.com/]].find(([, p]) => p.test(url))?.[0] ?? "Lainnya";
let inbox = null; // null = belum dimuat
let cari = "";
let nomor = 0;
async function muatInbox() {
  const ini = (nomor += 1);
  inbox = { muat: true, bahan: inbox?.bahan ?? [] };
  kait.gambar();
  let h;
  try { h = await panggil(`inbox?cari=${encodeURIComponent(cari)}`); } catch (e) { h = { salah: e.message, bahan: [] }; }
  if (ini !== nomor) return;
  inbox = h;
  kait.gambar();
}

export function tampilInbox() {
  if (tempat.contoh) return hanyaLaptop("Inbox Karakeep", "Daftar artikel dan video terbaru dari Karakeep, yang bisa dijadikan ide sekali klik.");
  if (inbox === null) { queueMicrotask(muatInbox); inbox = { muat: true, bahan: [] }; }
  const kotak = el("input", { type: "search", value: cari, placeholder: "Cari di inbox", "aria-label": "Cari di inbox Karakeep", "data-kunci": "cari-inbox", oninput: (e) => { cari = e.target.value; } });
  return [el("section", { kelas: "bagian", "aria-labelledby": "judul-inbox" },
    el("div", { kelas: "kepala-bagian" }, el("h2", { id: "judul-inbox" }, "Inbox Karakeep"),
      el("form", { kelas: "kanan saring cari-inbox", onsubmit: (e) => { e.preventDefault(); muatInbox(); } }, kotak, el("button", { type: "submit", kelas: "hantu", disabled: inbox.muat }, inbox.muat ? "Memuat…" : "Cari"))),
    el("p", { kelas: "redup petunjuk" }, "Simpan bahan yang menarik jadi referensi, lalu pilih tiga terbaik di Sortir. Papan hanya membaca, jadi tidak ada yang berubah di Karakeep."),
    inbox.salah && el("p", { kelas: "salah" }, inbox.salah),
    inbox.bahan.length > 0 && el("ul", { kelas: "baris-daftar" }, inbox.bahan.map((b) => {
      const sudah = b.url && papan.kartu.find((k) => k.sumber.includes(b.url));
      const dirujuk = b.url && gudang?.referensi.find((r) => r.tautan === b.url);
      const p = A.tebakPilar(b.tag);
      return el("li", {}, el("div", {}, b.url ? el("a", { kelas: "judul-bahan", href: b.url, target: "_blank", rel: "noopener noreferrer" }, b.judul || b.url) : el("span", { kelas: "judul-bahan" }, b.judul),
        el("p", { kelas: "meta" }, `${tgl(b.tanggal)}. ${p ? `Pilar ${pilar(p).pendek}` : "Pilarnya pilih sendiri"}.${b.tag.length ? ` Tag: ${b.tag.slice(0, 4).join(", ")}.` : ""}`), b.ringkas && el("p", { kelas: "ringkas" }, b.ringkas)),
      el("div", { kelas: "jejer" }, dirujuk ? hantu(`Lihat ${dirujuk.id}`, () => bukaReferensi(dirujuk.id), `ref-inbox-${b.id}`)
        : gudang && b.url && hantu("Jadi referensi", () => bukaReferensi(null, { judul: b.judul.slice(0, 200), tautan: b.url.slice(0, 500), platform: tebakPlatform(b.url), ...(p && { pilar: p }) }), `ref-inbox-${b.id}`, { "aria-label": `Jadi referensi: ${b.judul}` }),
      sudah ? hantu(`Lihat ${sudah.id}`, () => bukaKartu(sudah.id), `inbox-${b.id}`)
        : hantu("Jadikan ide", () => bukaKartu(null, "judul", { judul: b.judul.slice(0, 200), ...(p && { pilar: p }), sumber: b.url || `Karakeep (${b.id})` }), `inbox-${b.id}`, { "aria-label": `Jadikan ide: ${b.judul}` })));
    })),
    !inbox.muat && !inbox.salah && inbox.bahan.length === 0 && el("p", { kelas: "redup" }, cari ? "Tidak ada yang cocok." : "Inbox kosong."),
    inbox.lagi && el("p", { kelas: "redup petunjuk" }, "Hanya 40 terbaru yang ditampilkan. Persempit lewat pencarian."))];
}

// ---------- alat ----------
let status = null;
async function muatAlat() {
  try { status = await panggil("alat"); } catch (e) { status = { salah: e.message }; }
  if (location.hash === "#alat") kait.gambar();
}
window.addEventListener("hashchange", () => { if (location.hash === "#alat") status = null; });

export function tampilAlat() {
  if (tempat.contoh) return hanyaLaptop("Alat produksi", "Papan tersambung ke template brief, perender slide, Karakeep, reel-read, dan Obsidian.");
  if (status === null) { queueMicrotask(muatAlat); status = { muat: true }; }
  if (status.muat || status.salah) return [el("section", { kelas: "bagian" }, el("h2", {}, "Alat produksi"), el("p", { kelas: status.salah ? "salah" : "redup" }, status.salah ?? "Mengecek alat…"))];
  const tayang = papan.kartu.filter((k) => k.status === "tayang").length;
  const baris = (nama, guna, siap, isi) => el("li", {}, el("div", {}, el("strong", {}, nama), el("p", { kelas: "meta" }, guna)), isi ?? el("span", { kelas: siap ? "tanda" : "awas" }, siap ? "Siap" : "Tidak ditemukan"));
  return [
    el("section", { kelas: "bagian", "aria-labelledby": "judul-alat" }, el("h2", { id: "judul-alat" }, "Alat yang tersambung"),
      !status.aktif && el("p", { kelas: "salah" }, "Folder kerja BeginNerd tidak ditemukan di dekat papan ini, jadi alatnya tidak bisa dipakai."),
      el("ul", { kelas: "baris-daftar" },
        baris("Karakeep", "Bahan ide di halaman Inbox.", status.karakeep, status.karakeep && el("span", { kelas: status.karakeepTerakhir === false ? "awas" : "tanda" }, { true: "Tersambung", false: "Tidak menjawab" }[status.karakeepTerakhir] ?? "Belum dicoba")),
        baris("reel-read", "Bedah sumber: caption dan transkrip dari tautan Instagram, YouTube, atau TikTok.", status.reel),
        baris("Template brief", "Siapkan folder: brief dan slide dari template, sudah terisi nomor, pilar, dan tanggal.", status.template),
        baris("ffmpeg", "Memeriksa rekaman, mengambil sampul, dan merakit file siap unggah.", status.ffmpeg),
        baris("Whisper", "Subtitle otomatis dari ucapan di rekaman.", status.transkrip),
        baris("Piper", "Suara Indonesia sementara untuk mengukur waktu naskah.", status.suara),
        baris("Obsidian", "Buka brief dari menu Bahan.", status.obsidian),
        baris("render.mjs", "Render slide jadi PNG 1080×1350.", status.render),
        baris("check.mjs", "Memeriksa slide, brief, dan tautan setelah dirender.", status.cek),
        baris("Agen AI", "Perintah papan untuk Claude Code, Antigravity, atau Codex.", true, hantu("Salin perintahnya", () => salin(`Baca papan konten dengan: node "${agen.cli}" daftar. Ubah kartu hanya lewat perintah itu, jangan menyunting papan.json langsung.`, "Perintah"), "salin-agen")),
        baris("Instagram", "Unggahnya tetap lo lakukan sendiri. Papan tidak masuk ke akun lo.", true, el("a", { kelas: "hantu", href: "https://www.instagram.com/", target: "_blank", rel: "noopener noreferrer" }, "Buka Instagram")))),
    el("section", { kelas: "bagian", "aria-labelledby": "judul-fase2" }, el("h2", { id: "judul-fase2" }, "Nanti, setelah 12 konten"),
      el("p", { kelas: "redup" }, `Sekarang ${tayang} dari ${A.TUJUAN}. Dipasang satu per satu, dan belum tersambung ke papan.`),
      el("ul", { kelas: "baris-daftar" }, [["ExifCleaner", "Hapus metadata foto. Untuk video sudah dilakukan saat merakit."], ["Postiz", "Jadwal dan unggah lintas Instagram, TikTok, dan X."]].map(([n, g]) => baris(n, g, false, el("span", { kelas: "redup" }, tayang >= A.TUJUAN ? "Boleh dipertimbangkan" : "Belum waktunya"))))),
  ];
}
