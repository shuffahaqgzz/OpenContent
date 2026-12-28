import { judulTampil } from "./brief.js";
// Bahan unggah satu kartu: slide, caption, pinned comment, alt text, dan alat yang memakan waktu.
import * as A from "./aturan.js";
import { $, agen, cariKartu, el, hantu, hariIni, jalankan, kabar, namaStatus, panggil, salin, tangani, tgl, tunggu } from "./inti.js";
import { galeri, panelTeks, dialog } from "./galeri.js";
import { alamat, ikon, jejak, kepala, keDetail } from "./tampilan.js";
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
let panah;
let permintaan = 0;

function bukaBahan(id) { location.hash = alamat("bahan", id); }

function lepasGaleri() {
  if (panah) document.removeEventListener("keydown", panah);
  panah = null;
  for (const d of document.querySelectorAll("dialog.zoom, dialog.longdialog, dialog.konfirmasi-tayang")) d.close();
}

function tinggalkanBahan() {
  if (!terbuka) return;
  terbuka = null;
  lepasGaleri();
  simpanSisa();
}

function tampilBahan(k) {
  // Polling papan atau referensi tidak boleh menghapus draf subtitle yang sedang diketik.
  const kunci = JSON.stringify([k.id, k.folder, k.format, k.status, k.tanggal, k.judul, judulTampil(k), k.tautan]);
  if (terbuka?.kunci === kunci && terbuka.node.isConnected) return [terbuka.node];
  tinggalkanBahan();
  const node = el("section", { id: "bahan" },
    jejak(k, "bahan", el("span", { kelas: "state inline" }, ikon("done"), namaStatus(k.status)),
      hantu("Detail kartu", () => keDetail(k.id), undefined, { kelas: "ghost" })),
    kepala(k, judulTampil(k), [k.format]),
    el("div", { id: "isi-bahan" }, el("p", { kelas: "redup" }, "Membaca folder kerja…")));
  terbuka = { id: k.id, kunci, node };
  muat(k.id);
  return [node];
}

async function muat(id, hasilRender) {
  const k = cariKartu(id);
  if (!k || terbuka?.id !== id) return;
  const urutan = ++permintaan;
  const isi = terbuka.node.querySelector("#isi-bahan");
  if (!k.folder) return tampilTanpaFolder(k, isi);
  let b;
  try { b = await panggil(`bahan?id=${encodeURIComponent(id)}`); } catch (e) {
    if (urutan === permintaan && terbuka?.id === id) isi.replaceChildren(el("p", { kelas: "salah" }, e.message), el("p", { kelas: "jalur" }, k.folder),
      hantu("Coba lagi", () => muat(id)));
    return;
  }
  if (urutan !== permintaan || terbuka?.id !== id) return;
  lepasGaleri();
  const carousel = k.format !== "Reels";
  const teks = panelTeks(b, carousel && b.slide.length > 0, k.status !== "tayang" && setelahUnggah(k));
  const posisi = terbuka.node.querySelector(".detailtop");
  posisi.querySelector(".dimensi")?.remove();
  const ukuran = el("span", { kelas: "dimensi" });
  posisi.querySelector(".subjudul").append(ukuran);
  const gambar = carousel && b.slide.length > 0 && galeri(k, b, teks.pilih, (lebar, tinggi) => {
    ukuran.textContent = `·  ${lebar} × ${tinggi} px`;
  });
  if (gambar) {
    panah = gambar.panah;
    document.addEventListener("keydown", panah);
  }
  const video = k.format !== "Carousel" && (b.video.length || !carousel) && bagianReels(k, b, () => muat(id));
  const alat = el("div", { kelas: "jejer alat-bahan" },
    hantu("Buka folder", () => panggil("buka", "POST", { id }).then(() => kabar("Folder dibuka di laptop."), tangani)),
    b.brief && el("a", { kelas: "hantu", href: `obsidian://open?path=${encodeURIComponent(`${b.jalur}\\brief.md`)}` }, "Buka brief di Obsidian"),
    b.html && el("button", { type: "button", kelas: "hantu", id: "tombol-render", onclick: () => render(id) }, b.slide.length ? "Render ulang slide" : "Render slide"));
  posisi.querySelector(".alat-bahan")?.remove();
  posisi.append(alat);
  isi.replaceChildren(el("div", {},
    el("div", { id: "hasil-render", role: "status" }, hasilRender),
    b.basi && el("p", { kelas: "awas" }, "slides.html lebih baru daripada gambarnya. Render ulang sebelum diunggah."),
    el("div", { kelas: carousel ? "studio" : "studio studio-reels" },
      carousel ? gambar?.wadah || el("p", { kelas: "redup kosong-bahan" }, "Belum ada slide yang dirender.") : video, teks.panel),
    carousel && video));
}

function tampilTanpaFolder(k, isi) {
  isi.replaceChildren(el("div", { kelas: "tumpuk kosong-bahan" },
    k.tanggal ? el("p", {}, k.format === "Reels" ? "Kartu ini belum punya folder kerja. Papan bisa membuatnya, lengkap dengan brief Reels yang sudah terisi nomor, pilar, dan tanggal."
      : "Kartu ini belum punya folder kerja. Papan bisa membuatnya, lengkap dengan brief dan slide dari template.")
      : el("p", {}, "Isi target tayang di kartunya dulu. Nama folder memakai tanggal itu."),
    k.tanggal && el("div", {}, el("button", { type: "button", kelas: "utama", onclick: (e) => siapkan(k.id, e.currentTarget) }, "Siapkan folder"))));
}

async function siapkan(id, tombol) {
  tombol.disabled = true;
  try {
    const h = await panggil("siapkan", "POST", { id });
    const tersimpan = await jalankan((p) => { const k = p.kartu.find((x) => x.id === id); return A.ubah(p, id, { folder: h.folder, ...(k?.status === "ide" && { status: "dikerjakan" }) }); },
      h.baru ? `Folder ${id} dibuat.` : `Folder ${id} sudah ada, jadi dipakai tanpa diubah.`);
    if (!tersimpan) tombol.disabled = false;
  } catch (e) { tombol.disabled = false; tangani(e); }
}

async function render(id) {
  const kotak = $("hasil-render");
  const tombol = $("tombol-render");
  tombol.disabled = true;
  kotak.replaceChildren(el("p", { kelas: "redup" }, "Merender dan memeriksa slide. Biasanya di bawah satu menit."));
  try {
    await panggil("render", "POST", { id });
    const h = await tunggu("render", id);
    if (!h) throw new Error("Hasil render tidak tersedia. Coba buka Bahan lagi.");
    const baris = h.hasil.baris;
    const hasil = el("div", { kelas: "tumpuk rapat" }, el("p", { kelas: h.ok ? "" : "salah" }, h.ok ? "Slide selesai dirender dan lolos pemeriksaan. Tetap lihat gambarnya satu per satu." : "Belum lolos. Ini yang perlu dibetulkan:"),
      baris.length > 0 && el("ul", { kelas: "keluaran" }, baris.map((b) => el("li", {}, b))));
    if (terbuka?.id === id) await muat(id, hasil); else kabar(h.ok ? `Slide ${id} selesai dirender.` : `Render ${id} belum lolos.`, { gagal: !h.ok });
  } catch (e) {
    tombol.disabled = false;
    kotak.replaceChildren(el("p", { kelas: "salah" }, e.message));
  }
}

function setelahUnggah(k) {
  return el("section", { kelas: "spread publish" },
    el("div", {}, el("strong", {}, "Sudah diunggah?"), el("p", {}, "Catat setelah postingan terlihat di Instagram.")),
    hantu("Tandai tayang", () => konfirmasi(k), undefined, { kelas: "ghost" }));
}

function konfirmasi(k) {
  const tautan = el("input", { type: "url", maxLength: 500, placeholder: "https://www.instagram.com/p/…", autocomplete: "off", value: k.tautan, "aria-describedby": "salah-tautan" });
  const tanggal = el("input", { type: "date", required: true, max: hariIni(), value: hariIni() });
  const yakin = el("input", { type: "checkbox", required: true });
  const salah = el("p", { kelas: "salah", id: "salah-tautan", role: "alert", hidden: true });
  const simpan = hantu("Tandai sudah tayang", kirim, undefined, { kelas: "primary", disabled: true });
  const tutup = hantu("Batal", () => d.close());
  const d = dialog("konfirmasi-tayang", "Konfirmasi tayang",
    el("div", { kelas: "tumpuk" },
      el("h2", {}, "Konfirmasi tayang"), el("strong", {}, `${k.id} · ${judulTampil(k)}`),
      el("label", { kelas: "isian" }, "Tanggal tayang", tanggal),
      el("label", { kelas: "isian" }, "Tautan postingan, boleh dikosongkan", tautan), salah,
      el("label", { kelas: "centang" }, yakin, "Postingan sudah terlihat di Instagram."),
      el("div", { kelas: "kaki-dialog" }, tutup, simpan)));
  yakin.addEventListener("change", () => { simpan.disabled = !yakin.checked; });
  async function kirim() {
    const isi = tautan.value.trim();
    const hari = tanggal.value;
    if (!yakin.checked || !tanggal.reportValidity()) return;
    if (isi && (!/^https:\/\/\S+$/.test(isi) || !tautan.validity.valid)) {
      salah.textContent = "Pakai tautan postingan yang diawali https://";
      salah.hidden = false;
      tautan.setAttribute("aria-invalid", "true");
      tautan.focus();
      return;
    }
    salah.hidden = true;
    simpan.disabled = yakin.disabled = tutup.disabled = true;
    const ok = await jalankan((p) => {
      const sekarang = p.kartu.find((x) => x.id === k.id);
      if (!sekarang || sekarang.status === "tayang" || sekarang.tautan !== k.tautan) throw new Error("Kartu sudah berubah. Periksa lagi sebelum menandai tayang.");
      return A.ubah(A.pindah(p, k.id, "tayang", hari), k.id, { tautan: isi });
    }, `${k.id} ditandai tayang. Catat hasilnya mulai ${tgl(A.tambahHari(hari, A.HARI_CATAT))}.`);
    if (ok) {
      d.close();
      if (terbuka?.id === k.id) location.hash = "papan";
    } else {
      simpan.disabled = yakin.disabled = tutup.disabled = false;
      salah.textContent = "Belum tersimpan. Periksa kondisi papan dan coba lagi.";
      salah.hidden = false;
    }
  }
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

export { bukaBahan, tampilBahan, tinggalkanBahan };
