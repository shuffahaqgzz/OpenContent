// Halaman Inbox (Karakeep) dan Alat.
import * as A from "./aturan.js";
import { agen, el, hantu, kait, panggil, papan, pilar, salin, tempat, tgl } from "./inti.js";
import { gudang } from "./gudang.js";
import { bukaKartu } from "./kartu.js";
import { bukaReferensi } from "./referensi.js";

import { ikon } from "./tampilan.js";
import { aksi, bilah, cariTeks, kosong, panel, periksa, tab, tanda, tombol, tutupPanel } from "./panel.js";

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


let saring = "semua";
let aktif = null;

function artikel(b) {
  const kartu = b.url && papan.kartu.find((k) => k.sumber.includes(b.url));
  const ref = b.url && gudang?.referensi.find((r) => r.tautan === b.url);
  const p = A.tebakPilar(b.tag);
  let sumber = "Karakeep";
  if (b.url) try { sumber = new URL(b.url).hostname.replace(/^www\./, ""); } catch { /* tanpa alamat */ }
  const tanggal = A.dariTanggal(b.tanggal) ? tgl(b.tanggal) : "Tanpa tanggal";
  return { ...b, kartu, ref, p, sumber, tanggal, judul: b.judul || b.url || "Tanpa judul" };
}

function baca(b) {
  const isi = { judul: b.judul.slice(0, 200), ...(b.p && { pilar: b.p }) };
  const ide = b.kartu ? tombol(`Lihat ${b.kartu.id}`, () => bukaKartu(b.kartu.id), `inbox-${b.id}`) :
    tombol("Jadikan ide", () => bukaKartu(null, "judul", { ...isi, sumber: b.url || `Karakeep (${b.id})` }), `inbox-${b.id}`);
  const simpan = b.ref ? tombol(`Buka ${b.ref.id}`, () => bukaReferensi(b.ref.id), `ref-inbox-${b.id}`, "primary") :
    gudang && b.url && tombol([ikon("mark"), "Simpan ke Referensi"], () => bukaReferensi(null, {
      ...isi, tautan: b.url.slice(0, 500), platform: tebakPlatform(b.url),
    }), `ref-inbox-${b.id}`, "primary");
  return [
    el("div", { kelas: "spread" }, tanda("book", b.sumber), el("small", {}, b.tanggal)),
    el("h2", {}, b.judul), el("p", {}, b.ringkas || "Sumber ini tidak menyertakan ringkasan."),
    b.url && el("a", { kelas: "bare", href: b.url, target: "_blank", rel: "noopener noreferrer" }, "Baca sumber", ikon("open")),
    el("div", { kelas: "rule" }), el("h3", {}, "Pilar"), el("p", {}, b.p ? pilar(b.p).nama : "Pilih saat menyimpan."),
    b.tag.length > 0 && [el("h3", {}, "Tag"), el("p", {}, b.tag.join(", "))],
    b.ref?.pola && [el("h3", {}, "Pola"), el("p", {}, b.ref.pola)],
    b.ref?.pembeda && [el("h3", {}, "Pembeda"), el("p", {}, b.ref.pembeda)],
    el("div", { kelas: "spread endactions" }, ide, simpan),
  ];
}

function tampilInbox() {
  if (tempat.contoh) return hanyaLaptop("Inbox Karakeep", "Artikel atau video dari Karakeep bisa dijadikan ide atau referensi.");
  if (!inbox) { queueMicrotask(muatInbox); inbox = { muat: true, bahan: [] }; }
  aksi(tanda("inbox", "Karakeep · RSS", "muted"));
  const semua = inbox.bahan.map(artikel);
  const daftar = semua.filter((b) => saring === "semua" || Boolean(b.kartu || b.ref) === (saring === "arsip"));
  const b = daftar.find((x) => x.id === aktif) ?? daftar[0];
  const pilih = tab("rss", "Artikel", saring, [["semua", "Semua", semua.length], ["baru", "Belum disimpan"], ["arsip", "Tersimpan"]],
    (v) => { tutupPanel(); saring = v; kait.gambar(); });
  const form = el("form", { kelas: "row pencarian", onsubmit: (e) => { e.preventDefault(); tutupPanel(); muatInbox(); } },
    cariTeks("cari-inbox", "Cari di Inbox", cari, (v) => { cari = v; }),
    el("button", { type: "submit", kelas: "ghost", disabled: inbox.muat }, inbox.muat ? "Memuat…" : "Cari"));
  const daftarIsi = el("div", { kelas: "indexpane sourceList" }, daftar.map((x) =>
    tombol([el("span", { kelas: "sourceMark" }, ikon(["book", "cpu", "shield", "layers", "tools", "board", "doc"][x.p || 0])),
      el("span", {}, el("small", {}, `${x.sumber} · ${x.p ? pilar(x.p).pendek : x.tanggal}`), el("b", {}, x.judul)),
      ikon(x.ref || x.kartu ? "mark" : "chev")], () => { aktif = x.id; periksa("baca-" + x.id); }, "baca-" + x.id, "entry", { "aria-pressed": String(b === x) })));
  return [bilah(pilih, form), inbox.salah ? kosong(inbox.salah, tombol("Coba lagi", muatInbox)) :
    b ? panel("reader", daftarIsi, baca(b), "excerpt") : kosong(inbox.muat ? "Memuat artikel…" : cari || semua.length ? "Belum ada artikel yang cocok." : "Inbox kosong."),
    inbox.lagi && el("p", { kelas: "subtle" }, "Hanya 40 terbaru yang ditampilkan. Persempit lewat pencarian.")];
}
// ---------- alat ----------
let status = null;
async function muatAlat() {
  try { status = await panggil("alat"); } catch (e) { status = { salah: e.message }; }
  if (location.hash === "#alat") kait.gambar();
}
window.addEventListener("hashchange", () => { if (location.hash === "#alat") status = null; });


let kelompok = "semua";
let kata = "";
let pilihan = "";

function daftarAlat() {
  const salinAgen = tombol([ikon("copy"), "Salin perintahnya"], () => salin(`Baca papan konten dengan: node "${agen.cli}" daftar. Ubah kartu hanya lewat perintah itu, jangan menyunting papan.json langsung.`, "Perintah"), "salin-agen", "primary");
  const ig = el("a", { kelas: "primary", href: "https://www.instagram.com/", target: "_blank", rel: "noopener noreferrer" }, "Buka Instagram", ikon("open"));
  const jumlah = papan.kartu.filter((k) => k.status === "tayang").length;
  const nanti = jumlah >= A.TUJUAN ? "Bisa ditinjau" : "Ditunda";
  const syarat = `Sekarang ${jumlah} dari ${A.TUJUAN} konten tayang. Alat fase 2 belum tersambung ke papan.`;
  const statusRSS = status.karakeep && (status.karakeepTerakhir === false ? "Tidak menjawab" : status.karakeepTerakhir ? "Tersambung" : "Belum dicek");
  return [
    ["Karakeep", "Riset", statusRSS, "inbox", "Membaca bahan ide dari RSS di Inbox.", "Kalau Inbox kosong, tambahkan sumber secara manual di Referensi.", "#inbox"],
    ["reel-read", "Riset", status.reel, "doc", "Membaca caption dan transkrip Instagram, YouTube, atau TikTok.", "Pilih referensi dengan tautan video untuk membedah sumber.", "#referensi"],
    ["Template brief", "Produksi", status.template, "layers", "Menyiapkan folder berisi nomor, pilar, tanggal dan template slide.", "Pilih kartu dengan tanggal tayang, lalu siapkan folder dari Bahan."],
    ["FFmpeg", "Produksi", status.ffmpeg, "film", "Memeriksa rekaman, mengambil sampul, dan merakit video tanpa metadata.", "Buka Bahan untuk Reels dan periksa rekaman sebelum merakit."],
    ["Whisper", "Produksi", status.transkrip, "doc", "Membuat subtitle dari rekaman.", "Jika transkripsi belum tersedia, pakai file subtitle.srt yang sudah ada."],
    ["Piper", "Produksi", status.suara, "time", "Mengukur durasi naskah dengan suara sementara.", "Gunakan hanya untuk latihan. Jangan sertakan suara ini dalam unggahan."],
    ["Obsidian", "Produksi", status.obsidian, "book", "Membuka brief di editor lokal.", "Buka brief.md lewat Bahan setelah folder kartu siap."],
    ["render.mjs", "Produksi", status.render, "board", "Mengubah slide HTML jadi PNG 1080×1350.", "Jalankan dari Bahan saat slides.html sudah ada."],
    ["check.mjs", "Produksi", status.cek, "clip", "Memeriksa slide, brief, dan tautan.", "Periksa hasil render sebelum mengunggah."],
    ["Agen AI", "Perencanaan", true, "tools", "Perintah papan untuk Claude Code, Antigravity, atau Codex.", "Tempel perintah ini ke agen untuk membaca kartu.", salinAgen],
    ["Instagram", "Distribusi", "Manual", "open", "Unggah konten dari akun lo sendiri.", "Setelah unggah, tandai tayang dari Bahan.", ig],
    ["ExifCleaner", "Fase 2", nanti, "time", "Menghapus metadata foto. Untuk video, metadata dihapus saat merakit.", syarat, "#hasil"],
    ["Postiz", "Fase 2", nanti, "time", "Menjadwalkan unggahan lintas Instagram, TikTok, dan X.", syarat, "#hasil"],
  ].map(([nama, grup, siap, gambar, guna, cara, tujuan = "#bahan"]) => {
    const teks = siap === true ? "Siap" : siap || "Tidak ditemukan";
    const cek = !siap || ["Belum dicek", "Tidak menjawab"].includes(teks);
    const lencana = () => tanda(cek || grup === "Fase 2" ? "time" : teks === "Manual" ? "open" : "done", teks, cek ? "warn" : "");
    return { nama, grup, gambar, guna, cara, tujuan, cek, lencana };
  });
}

function tampilAlat() {
  if (tempat.contoh) return hanyaLaptop("Alat produksi", "Papan tersambung ke template brief, perender slide, Karakeep, reel-read, dan Obsidian.");
  if (!status) { queueMicrotask(muatAlat); status = { muat: true }; }
  if (status.muat || status.salah) return [kosong(status.salah || "Mengecek alat…", status.salah && tombol("Coba lagi", muatAlat))];
  aksi(tanda("monitor", "Status lokal", "muted"));
  const semua = daftarAlat();
  const cek = semua.filter((a) => a.cek);
  const aktif = semua.filter((a) => a.grup !== "Fase 2");
  const daftar = (kelompok === "cek" ? cek : kelompok === "nanti" ? semua.filter((a) => !aktif.includes(a)) : aktif)
    .filter((a) => [a.nama, a.grup, a.guna, a.cara].join(" ").toLowerCase().includes(kata.trim().toLowerCase()));
  const a = daftar.find((x) => x.nama === pilihan) ?? daftar.find((x) => x.cek) ?? daftar[0];
  const kontrol = bilah(tab("alat", "Kelompok alat", kelompok, [["semua", "Semua alat", aktif.length], ["cek", "Perlu dicek", cek.length], ["nanti", `Setelah ${A.TUJUAN} konten`]],
    (v) => { kelompok = v; tutupPanel(); kait.gambar(); }), cariTeks("cari-alat", "Cari alat atau fungsi", kata, (v) => { kata = v; tutupPanel(); kait.gambar(); }));
  const tautan = { "#bahan": "Bahan", "#hasil": "Hasil", "#inbox": "Inbox", "#referensi": "Referensi" };
  return [kontrol, !status.aktif && el("p", { kelas: "salah" }, "Folder kerja BeginNerd tidak ditemukan di dekat papan ini, jadi alatnya tidak bisa dipakai."),
    a ? panel("toolsdesk", el("div", { kelas: "indexpane" }, daftar.map((x) =>
      tombol([el("span", { kelas: "inline" }, ikon(x.gambar), el("b", {}, x.nama)), el("span", {}, x.grup), x.lencana(), ikon("chev")],
        () => { pilihan = x.nama; periksa("alat-" + x.nama); }, "alat-" + x.nama, "toolrow", { "aria-pressed": String(x === a) }))),
    [a.lencana(), el("h2", {}, a.nama), el("p", {}, a.guna), el("div", { kelas: "rule" }), el("h3", {}, a.cek ? "Langkah berikutnya" : "Cara pakai"), el("p", {}, a.cara),
      typeof a.tujuan === "string" ? el("a", { kelas: "primary", href: a.tujuan }, "Buka " + tautan[a.tujuan], ikon("right")) : a.tujuan], "toolpanel") :
      kosong(kata ? "Alat tidak ditemukan." : "Semua alat sudah siap.", tombol("Tampilkan semua", () => { kata = ""; kelompok = "semua"; kait.gambar(); }))];
}

export { tampilAlat, tampilInbox };
