import { tampilAlat, tampilInbox } from "./alat.js";
import { bukaCadangan, gambarRusak } from "./cadangan.js";
import { $, hariIni, kait, pakaiContoh, papan, pita, pitaBiasa, rev, setelahAntre, tangani, tempat, terima } from "./inti.js";
import { bisaDitinggal, bukaKartu, cobaTutup } from "./kartu.js";
import { tampilHasil, tampilKalender } from "./laporan.js";
import { diangkat, tampilPapan } from "./papan.js";
import { tampilVideo } from "./video.js";

const HALAMAN = { papan: tampilPapan, kalender: tampilKalender, inbox: tampilInbox, video: tampilVideo, hasil: tampilHasil, alat: tampilAlat };
const halaman = () => (HALAMAN[location.hash.slice(1)] ? location.hash.slice(1) : "papan");

function gambar() {
  if (!papan) return;
  const fokus = document.activeElement?.dataset?.kunci;
  $("isi").replaceChildren(...HALAMAN[halaman()](hariIni()).filter(Boolean));
  $("isi").setAttribute("aria-busy", "false");
  for (const id of ["tambah", "buka-cadangan"]) $(id).disabled = false;
  for (const a of $("menu").querySelectorAll("a")) {
    if (a.hash.slice(1) === halaman()) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  if (fokus) document.querySelector(`[data-kunci="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
}
// Kabar di bawah layar tidak boleh menutupi tempat menaruh kartu.
document.addEventListener("dragstart", () => document.body.classList.add("menyeret"));
for (const s of ["dragend", "drop"]) document.addEventListener(s, () => document.body.classList.remove("menyeret"));

kait.gambar = gambar;
kait.rusak = gambarRusak;
window.addEventListener("hashchange", () => { gambar(); window.scrollTo(0, 0); });

// ---------- mulai ----------
$("buka-cadangan").addEventListener("click", () => { if (papan) bukaCadangan(); });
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
    if (ganti && !diangkat) { terima(h); gambar(); }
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
if (papan) { pitaBiasa(); gambar(); }
if (!tempat.contoh) {
  setInterval(() => setelahAntre(segarkan), 4000);
  document.addEventListener("visibilitychange", () => setelahAntre(segarkan));
}
