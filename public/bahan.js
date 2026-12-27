// Bahan unggah satu kartu: slide, caption, pinned comment, alt text, dan alat yang memakan waktu.
import * as A from "./aturan.js";
import { $, agen, cariKartu, el, hantu, hariIni, jalankan, kabar, panggil, salin, tangani, tgl, tunggu } from "./inti.js";
import { periksaCaption } from "./naskah.js";
import { bagianReels, simpanSisa } from "./reels.js";

export function alamatBedah(sumber) {
  return /https?:\/\/(www\.)?(instagram\.com|youtube\.com|youtu\.be|tiktok\.com|vt\.tiktok\.com)\//.test(sumber) || /\bIG (Reel|Carousel|Post) [\w-]{8,15}\b/i.test(sumber);
}

export function perintahAgen(k) {
  const kapan = k.tanggal ? ` buat ${tgl(k.tanggal, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}` : "";
  const cara = k.format === "Reels" ? `jadi skrip Reels${agen.video ? " pakai skill beginnerd-video" : ""}` : `jadi carousel${agen.skill ? " pakai skill beginnerd-carousel" : ""}`;
  return `Garap ${k.id} "${k.judul}"${kapan} ${cara}. Baca kartunya dengan: node "${agen.cli}" lihat "${k.id}"`;
}

const teksSalin = (judul, isi, kosong, nama = judul) => el("section", { kelas: "tumpuk rapat" },
  el("div", { kelas: "kepala-bagian" }, el("h3", {}, judul), isi && el("div", { kelas: "kanan" }, hantu(`Salin ${nama.toLowerCase()}`, () => salin(isi, nama)))),
  isi ? el("p", { kelas: "teks-jadi" }, isi) : el("p", { kelas: "redup" }, kosong));

let terbuka = null;
export async function bukaBahan(id) {
  terbuka = id;
  $("judul-bahan").textContent = `Bahan ${id}`;
  $("isi-bahan").replaceChildren(el("p", { kelas: "redup" }, "Membaca folder kerja…"));
  if (!$("bahan").open) $("bahan").showModal();
  await muat(id);
}
$("bahan").addEventListener("close", () => { terbuka = null; });

async function muat(id, hasilRender) {
  const k = cariKartu(id);
  if (!k || terbuka !== id) return;
  if (!k.folder) return tampilTanpaFolder(k);
  let b;
  try { b = await panggil(`bahan?id=${encodeURIComponent(id)}`); } catch (e) {
    if (terbuka === id) $("isi-bahan").replaceChildren(el("p", { kelas: "salah" }, e.message), el("p", { kelas: "jalur" }, k.folder));
    return;
  }
  if (terbuka !== id) return;
  const carousel = k.format !== "Reels";
  const caption = periksaCaption(b.caption);
  $("isi-bahan").replaceChildren(el("div", { kelas: "tumpuk" },
    el("p", { kelas: "judul-konten" }, k.judul),
    el("div", { kelas: "jejer" },
      hantu("Buka folder", () => panggil("buka", "POST", { id }).then(() => kabar("Folder dibuka di laptop."), tangani)),
      b.brief && el("a", { kelas: "hantu", href: `obsidian://open?path=${encodeURIComponent(`${b.jalur}\\brief.md`)}` }, "Buka brief di Obsidian"),
      b.html && el("button", { type: "button", kelas: "hantu", id: "tombol-render", onclick: () => render(id) }, b.slide.length ? "Render ulang slide" : "Render slide")),
    el("div", { id: "hasil-render", role: "status" }, hasilRender),
    b.basi && el("p", { kelas: "awas" }, "slides.html lebih baru daripada gambarnya. Render ulang sebelum diunggah."),
    carousel && (b.slide.length
      ? el("ul", { kelas: "slide" }, b.slide.map((s, i) => el("li", {},
        el("img", { src: `slide/${id.slice(1)}/${s.nama}?v=${s.waktu}`, alt: b.alt[i] ?? `Slide ${i + 1}`, width: 1080, height: 1350, loading: "lazy" }),
        el("p", { kelas: "meta" }, b.alt[i] ?? "Alt text belum ditulis."),
        b.alt[i] && hantu(`Salin alt ${i + 1}`, () => salin(b.alt[i], `Alt text slide ${i + 1}`)))))
      : el("p", { kelas: "redup" }, "Belum ada slide yang dirender.")),
    k.format !== "Carousel" && (b.video.length || !carousel) && bagianReels(k, b, () => muat(id)),
    el("div", { kelas: "tumpuk rapat" }, teksSalin("Caption", b.caption, "Caption belum ditulis di brief.md."),
      caption && el("p", { kelas: "meta" }, caption.teks, caption.awas && el("span", { kelas: "awas" }, ` ${caption.awas}`))),
    teksSalin("Pinned comment", b.pinned, "Pinned comment belum ditulis di brief.md."),
    k.status !== "tayang" && setelahUnggah(k)));
}

function tampilTanpaFolder(k) {
  $("isi-bahan").replaceChildren(el("div", { kelas: "tumpuk" },
    el("p", { kelas: "judul-konten" }, k.judul),
    k.tanggal ? el("p", {}, k.format === "Reels" ? "Kartu ini belum punya folder kerja. Papan bisa membuatnya, lengkap dengan brief Reels yang sudah terisi nomor, pilar, dan tanggal."
      : "Kartu ini belum punya folder kerja. Papan bisa membuatnya, lengkap dengan brief dan slide dari template.")
      : el("p", {}, "Isi target tayang di kartunya dulu. Nama folder memakai tanggal itu."),
    k.tanggal && el("div", {}, el("button", { type: "button", kelas: "utama", onclick: (e) => siapkan(k.id, e.currentTarget) }, "Siapkan folder"))));
}

async function siapkan(id, tombol) {
  tombol.disabled = true;
  try {
    const h = await panggil("siapkan", "POST", { id });
    await jalankan((p) => { const k = p.kartu.find((x) => x.id === id); return A.ubah(p, id, { folder: h.folder, ...(k?.status === "ide" && { status: "dikerjakan" }) }); },
      h.baru ? `Folder ${id} dibuat.` : `Folder ${id} sudah ada, jadi dipakai tanpa diubah.`);
    await muat(id);
  } catch (e) { tombol.disabled = false; tangani(e); }
}

async function render(id) {
  const kotak = $("hasil-render");
  $("tombol-render").disabled = true;
  kotak.replaceChildren(el("p", { kelas: "redup" }, "Merender dan memeriksa slide. Biasanya di bawah satu menit."));
  try {
    await panggil("render", "POST", { id });
    const h = await tunggu("render", id);
    if (!h) return;
    const baris = h.hasil.baris;
    const hasil = el("div", { kelas: "tumpuk rapat" }, el("p", { kelas: h.ok ? "" : "salah" }, h.ok ? "Slide selesai dirender dan lolos pemeriksaan. Tetap lihat gambarnya satu per satu." : "Belum lolos. Ini yang perlu dibetulkan:"),
      baris.length > 0 && el("ul", { kelas: "keluaran" }, baris.map((b) => el("li", {}, b))));
    if (terbuka === id) await muat(id, hasil); else kabar(h.ok ? `Slide ${id} selesai dirender.` : `Render ${id} belum lolos.`, { gagal: !h.ok });
  } catch (e) {
    if ($("tombol-render")) $("tombol-render").disabled = false;
    kotak.replaceChildren(el("p", { kelas: "salah" }, e.message));
  }
}

function setelahUnggah(k) {
  const tautan = el("input", { type: "url", placeholder: "https://www.instagram.com/p/…", autocomplete: "off", value: k.tautan, "aria-describedby": "salah-tautan" });
  const salah = el("p", { kelas: "salah", id: "salah-tautan", role: "alert", hidden: true });
  return el("section", { kelas: "tumpuk rapat garis-atas" }, el("h3", {}, "Setelah diunggah"),
    el("label", { kelas: "isian" }, "Tautan postingan, boleh dikosongkan", tautan), salah,
    el("div", {}, el("button", { type: "button", kelas: "utama", onclick: async () => {
      const isi = tautan.value.trim();
      if (isi && !/^https:\/\/\S+$/.test(isi)) { salah.textContent = "Tautan harus diawali https://"; salah.hidden = false; tautan.setAttribute("aria-invalid", "true"); tautan.focus(); return; }
      if (await jalankan((p) => A.ubah(A.pindah(p, k.id, "tayang", hariIni()), k.id, { tautan: isi }), `${k.id} ditandai tayang. Catat hasilnya mulai ${tgl(A.tambahHari(hariIni(), A.HARI_CATAT))}.`)) $("bahan").close();
    } }, "Tandai sudah tayang")));
}

// ---------- bedah sumber dengan reel-read ----------
export const isiBedahan = (h) => el("div", { kelas: "tumpuk" },
  el("p", { kelas: "redup" }, "Ini bahan dari orang lain. Pakai polanya, bukan kalimat atau videonya, dan cek faktanya ke sumber resmi."),
  teksSalin("Caption asli", h.caption, "Tidak ada caption."), teksSalin("Transkrip", h.transkrip, "Tidak ada suara yang bisa ditranskrip."),
  h.folder && el("p", { kelas: "jalur" }, h.folder),
  h.folder && h.durasi && agen.bedahVideo && el("div", {}, hantu("Salin perintah bedah editing", () => salin(`Bedah teknik editing video di folder "${h.folder}" pakai alat di repos/bedah-video, lalu ringkas potongan, gerak kamera, tempo, dan teksnya.`, "Perintah"))));

export async function bedah(id) {
  $("judul-bedah").textContent = `Isi sumber ${id}`;
  $("isi-bedah").replaceChildren(el("div", { kelas: "tumpuk" }, el("p", {}, "Mengambil video atau slide dan menulis transkripnya. Bisa beberapa menit."), el("p", { kelas: "redup" }, "Dialog ini boleh ditutup. Hasilnya diberi tahu kalau sudah selesai.")));
  $("bedah").showModal();
  try {
    await panggil("bedah", "POST", { id });
    const h = await tunggu("bedah", id);
    if (!h) return;
    if (!h.ok) { $("isi-bedah").replaceChildren(el("p", { kelas: "salah" }, "Sumbernya tidak bisa dibaca."), el("p", { kelas: "redup" }, h.hasil.baris.join(" "))); if (!$("bedah").open) kabar(`Sumber ${id} tidak bisa dibaca.`, { gagal: true }); return; }
    $("isi-bedah").replaceChildren(isiBedahan(h.hasil));
    if (!$("bedah").open) { kabar(`Isi sumber ${id} sudah siap.`); $("bedah").showModal(); }
  } catch (e) { $("isi-bedah").replaceChildren(el("p", { kelas: "salah" }, e.message)); if (!$("bedah").open) tangani(e); }
}

$("bahan").addEventListener("close", simpanSisa);
