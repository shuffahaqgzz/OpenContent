// Komponen halaman yang memakai daftar dan panel rincian.
import { $, el, hantu, kait } from "./inti.js";
import { ikon, tombolIkon } from "./tampilan.js";

function aksi(...anak) {
  const tempat = $("aksi-halaman");
  tempat.replaceChildren(...anak.filter(Boolean));
  tempat.hidden = !tempat.childElementCount;
}

const tombol = (isi, klik, kunci, kelas = "ghost", lain = {}) => hantu(isi, klik, kunci, { kelas, ...lain });
const tanda = (nama, judul, gaya = "") => el("span", { kelas: `inline status ${gaya}` }, ikon(nama), judul);
const bilah = (kiri, ...kanan) => el("div", { kelas: "spread toolbar" }, kiri, el("div", { kelas: "row actrow" }, kanan));
const kosong = (judul, ...anak) => el("div", { kelas: "noitems" }, el("b", {}, judul), anak);
const pilih = (kunci, label, nilai, daftar, ubah) => el("select", {
  kelas: "drop", "aria-label": label, "data-kunci": kunci, onchange: (e) => ubah(e.target.value),
}, daftar.map(([id, nama]) => el("option", { value: id, selected: String(nilai) === String(id) }, nama)));
const cariTeks = (kunci, label, nilai, ubah) => el("label", { kelas: "search" }, ikon("search"),
  el("input", { type: "search", "aria-label": label, placeholder: label, value: nilai, "data-kunci": kunci, oninput: (e) => ubah(e.target.value) }));

function tab(kunci, label, nilai, daftar, ubah) {
  return el("nav", { kelas: "tabs xtabs", "aria-label": label }, daftar.map(([id, nama, n]) =>
    tombol([nama, n != null && el("code", {}, n)], () => ubah(id), `${kunci}-${id}`, "tab", { "aria-pressed": String(id === nilai) })));
}

let kembali = null;
function tutupPanel() { kembali = null; }
function periksa(kunci) {
  kembali = kunci;
  kait.gambar();
  if (matchMedia("(max-width: 760px)").matches) {
    $("area-kerja").scrollTo(0, 0);
    document.querySelector(".recordpane .kembali")?.focus({ preventScroll: true });
  }
}
function panel(kelas, daftar, rincian, gaya = "", label = "Kembali ke daftar") {
  const balik = tombol([ikon("back"), label], () => {
    const asal = kembali;
    tutupPanel();
    kait.gambar();
    document.querySelector(`[data-kunci="${CSS.escape(asal)}"]`)?.focus();
  }, "kembali-" + kelas, "bare kembali");
  return el("div", { kelas: `dual ${kelas}${kembali ? " inspect" : ""}` }, daftar,
    el("section", { kelas: `recordpane ${gaya}` }, balik, rincian));
}

// Hanya untuk rincian singkat. Formulir dengan perubahan tetap memakai isian.js.
function tinjau(judul, ...anak) {
  const d = $("tinjau");
  d.replaceChildren(el("div", { kelas: "kepala-dialog" }, el("h2", { id: "judul-tinjau" }, judul),
    tombolIkon("close", "Tutup", () => d.close())), el("div", { kelas: "tumpuk isi-tinjau" }, anak));
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  return d;
}

export { aksi, tombol, tanda, bilah, kosong, pilih, cariTeks, tab, tutupPanel, periksa, panel, tinjau };
