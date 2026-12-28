import { judulTampil } from "./brief.js";
import { tampilBahan, tinggalkanBahan } from "./bahan.js";
import { tampilDetail, tinggalkanDetail } from "./detail.js";
import { alamat, ikon } from "./tampilan.js";
import { tampilAlat, tampilInbox } from "./alat.js";
import { tampilCadangan, gambarRusak, rusak, selesaiPulih } from "./cadangan.js";
import { $, cariKartu, el, hariIni, namaStatus, kait, pakaiContoh, papan, pita, pitaBiasa, rev, setelahAntre, tangani, tempat, terima } from "./inti.js";
import { muatGudang } from "./gudang.js";
import { bisaDitinggal, bukaKartu, cobaTutup } from "./kartu.js";
import { tampilHasil } from "./laporan.js";
import { tampilKalender } from "./kalender.js";
import { tinjau, tutupPanel } from "./panel.js";
import { diangkat, tampilPapan } from "./papan.js";
import { tampilReferensi, tampilSortir } from "./referensi.js";
import { tampilVideo } from "./video.js";

const HALAMAN = { papan: tampilPapan, kalender: tampilKalender, inbox: tampilInbox, referensi: tampilReferensi, sortir: tampilSortir, video: tampilVideo, hasil: tampilHasil, alat: tampilAlat, cadangan: tampilCadangan };

for (const item of $("menu").querySelectorAll("[data-ikon]")) {
  const nama = item.textContent;
  item.title = nama;
  item.setAttribute("aria-label", nama);
  item.replaceChildren(ikon(item.dataset.ikon), el("span", {}, nama));
}
$("tambah").prepend(ikon("plus"));
$("semua-menu").append(ikon("menu"));
$("semua-menu").addEventListener("click", () => {
  const nav = $("menu").cloneNode(true);
  nav.removeAttribute("id");
  nav.className = "menu-lengkap";
  for (const n of nav.querySelectorAll("[id]")) n.removeAttribute("id");
  const d = tinjau("Semua halaman", nav);
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) d.close(); });
});

for (const b of document.querySelectorAll(".kepala-dialog button")) {
  b.className = "i";
  b.setAttribute("aria-label", "Tutup");
  b.title = "Tutup";
  b.replaceChildren(ikon("close"));
}

// Fokus keyboard harus terlihat di atas bilah Simpan, termasuk setelah validasi.
document.addEventListener("focusin", ({ target }) => {
  const dialog = target.closest("dialog");
  const kaki = dialog?.querySelector(".tempel");
  if (!kaki || kaki.contains(target)) return;
  requestAnimationFrame(() => {
    if (!dialog.open || document.activeElement !== target || getComputedStyle(kaki).position !== "sticky") return;
    const kotak = target.getBoundingClientRect();
    const batas = kaki.getBoundingClientRect().top - 16;
    const atas = dialog.getBoundingClientRect().top + 32;
    if (kotak.bottom > batas) dialog.scrollTop += Math.min(kotak.bottom - batas, kotak.top - atas);
  });
});

function rute() {
  const hash = location.hash.slice(1);
  const m = /^(kartu|bahan)(?:-(\d{2,6}))?$/.exec(hash);
  if (m) return { jenis: m[1], id: m[2] && "#" + m[2] };
  return { jenis: Object.hasOwn(HALAMAN, hash) ? hash : "papan" };
}

function isiHalaman(jenis, id) {
  const khusus = jenis === "kartu" || jenis === "bahan";
  const halamanKerja = !khusus && jenis !== "papan";
  $("isi").dataset.screen = jenis;
  $("isi").classList.toggle("halaman-kerja", halamanKerja);
  $("aksi-halaman").replaceChildren();
  $("aksi-halaman").hidden = true;
  $("tambah").hidden = halamanKerja;
  const k = id && cariKartu(id);
  const contohBahan = jenis === "bahan" && tempat.contoh;
  const menu = $("menu");
  $("lingkungan").textContent = tempat.contoh ? "Versi contoh" : "Workspace lokal";
  $("menu-bahan").hidden = tempat.contoh;
  for (const n of ["kartu", "bahan"]) $("menu-" + n).setAttribute("href", k ? alamat(n, k.id) : "#" + n);
  for (const a of menu.querySelectorAll("a")) {
    if (a.hash.split("-")[0] === "#" + jenis) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  const nama = jenis === "papan" ? "Papan konten" : menu.querySelector("[aria-current]").title;
  $("kepala").hidden = Boolean(k && !contohBahan);
  $("kepala").querySelector("h1").textContent = nama;
  document.title = `${nama}${k ? " " + k.id : ""} · OpenContent`;
  if (jenis !== "bahan" || !k || contohBahan) tinggalkanBahan();
  if (jenis !== "kartu" || !k) tinggalkanDetail();
  if (papan && rusak) selesaiPulih();
  if (!khusus) return HALAMAN[jenis](hariIni());
  if (contohBahan) return [el("p", {}, "Bahan memerlukan folder kerja di laptop.")];
  if (k) return jenis === "kartu" ? tampilDetail(k) : tampilBahan(k);
  // Lewat menu tanpa kartu aktif, biarkan pengguna memilih sendiri.
  const daftar = [...papan.kartu].sort((a, b) => (a.tanggal || "9999").localeCompare(b.tanggal || "9999"));
  return [
    el("p", { kelas: "redup" }, id ? "Kartu ini sudah tidak ada." : daftar.length ? "Pilih kartu untuk dibuka." : "Belum ada kartu. Tambah ide dulu."),
    el("div", { kelas: "pilih-produksi" }, daftar.map((x) => el("a", { href: alamat(jenis, x.id) },
      el("code", {}, x.id), el("b", {}, judulTampil(x)), el("span", {}, namaStatus(x.status)), ikon("chev")))),
  ];
}

function gambar() {
  if (!papan && !rusak) return;
  const aktif = document.activeElement;
  const fokus = aktif?.dataset?.kunci;
  const posisiPanel = aktif?.closest(".recordpane")?.scrollTop;
  // Teks yang sedang diketik ikut dipindah ke kotak yang baru.
  const ketikan = fokus && aktif.matches('input:not([type="checkbox"]), textarea') ? [aktif.value, aktif.selectionStart, aktif.selectionEnd] : null;
  const { jenis, id } = papan ? rute() : { jenis: "cadangan" };
  const anak = isiHalaman(jenis, id).filter(Boolean);
  if (anak.length !== 1 || anak[0] !== $("isi").firstChild) $("isi").replaceChildren(...anak);
  $("isi").setAttribute("aria-busy", "false");
  $("tambah").disabled = !papan;
  const baru = fokus && document.querySelector(`[data-kunci="${CSS.escape(fokus)}"]`);
  if (baru) {
    baru.focus({ preventScroll: true });
    const panel = baru.closest(".recordpane");
    if (panel && posisiPanel != null) panel.scrollTop = posisiPanel;
    if (ketikan) { baru.value = ketikan[0]; if (ketikan[1] != null) baru.setSelectionRange(ketikan[1], ketikan[2]); }
  }
}
// Redupkan bilah kabar saat menyeret kartu.
document.addEventListener("dragstart", () => document.body.classList.add("menyeret"));
for (const s of ["dragend", "drop"]) document.addEventListener(s, () => document.body.classList.remove("menyeret"));

kait.gambar = gambar;
kait.rusak = (e) => { tinggalkanBahan(); $("kepala").hidden = false; return gambarRusak(e); };
// Di layar sempit menunya bisa digeser, jadi halaman yang aktif dibawa ke tengah.
function geserMenu() { const a = $("menu").querySelector("[aria-current]"); if (a && $("menu").scrollWidth > $("menu").clientWidth) $("menu").scrollLeft = a.offsetLeft - ($("menu").clientWidth - a.offsetWidth) / 2; }
window.addEventListener("hashchange", () => {
  $("tinjau").close();
  tutupPanel();
  gambar();
  geserMenu();
  $("area-kerja").scrollTo(0, 0);
  document.querySelector("#kepala:not([hidden]) h1, #isi h1")?.focus({ preventScroll: true });
});

// ---------- mulai ----------
$("tambah").addEventListener("click", () => { if (papan) bukaKartu(null); });
for (const t of document.querySelectorAll("[data-tutup]")) t.addEventListener("click", () => { const d = t.closest("dialog"); if (d.id === "kartu") cobaTutup(); else d.close(); });
window.addEventListener("beforeunload", (e) => { if ($("kartu").open && !bisaDitinggal()) e.preventDefault(); });

let harinya = hariIni();
async function segarkan() {
  if (document.hidden || tempat.contoh) return;
  try {
    const h = await tempat.baca();
    if ($("pita").classList.contains("putus")) pitaBiasa();
    const ganti = papan === null || h.rev !== rev || harinya !== hariIni();
    harinya = hariIni();
    if (ganti && !diangkat) terima(h);
    const gantiGudang = await muatGudang();
    if ((ganti || gantiGudang) && !diangkat) gambar();
  } catch (e) {
    if (e.kode === "putus" || e.kode === "tanpa-server") pita("Papan terputus. Buka lagi lewat file Buka Papan.", true);
    else if (papan !== null) tangani(e);
  }
}

try {
  terima(await tempat.baca());
} catch (e) {
  if (e.kode === "tanpa-server") { pakaiContoh(); terima(await tempat.baca()); } else tangani(e);
}
if (papan) { await muatGudang(); pitaBiasa(); gambar(); geserMenu(); }
if (!tempat.contoh) {
  setInterval(() => setelahAntre(segarkan), 4000);
  document.addEventListener("visibilitychange", () => setelahAntre(segarkan));
}
