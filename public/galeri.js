import { el, hantu, salin } from "./inti.js";
import { periksaCaption } from "./naskah.js";
import { gambarSlide, ikon, nomor, tabulasi, tombolIkon } from "./tampilan.js";

function dialog(kelas, nama, ...isi) {
  const d = el("dialog", { kelas, "aria-label": nama }, ...isi);
  d.addEventListener("close", () => d.remove(), { once: true });
  document.body.append(d);
  d.showModal();
  return d;
}

function bacaPenuh(teks) {
  const d = dialog("longdialog", "Caption", el("div", { kelas: "kepala-dialog" },
    el("h2", {}, "Caption"), tombolIkon("close", "Tutup", () => d.close())),
  el("div", {}, el("p", { kelas: "longread", tabIndex: 0 }, teks)));
}

function panelTeks(b, carousel, bagianTayang) {
  let indeks = 0;
  let aktif = "caption";
  const cek = periksaCaption(b.caption);
  const isi = el("div", { kelas: "teks-unggah" });
  const tab = [["caption", "Caption"], ["pinned", "Komentar"]];
  if (carousel) tab.push(["alt", "Alt text", b.alt.filter(Boolean).length]);

  function tulis(jenis) {
    aktif = jenis;
    const teks = jenis === "alt" ? b.alt[indeks] : b[jenis];
    const caption = jenis === "caption";
    const judul = caption ? "Caption" : jenis === "pinned" ? "Komentar sematan" : `Alt text slide ${nomor(indeks + 1)}`;
    const aksi = caption ? "Salin caption" : jenis === "pinned" ? "Salin komentar" : `Salin alt ${nomor(indeks + 1)}`;
    const ukuran = caption && teks ? `${[...teks].length.toLocaleString("id-ID")} karakter` : judul;
    const bagan = el("div", { kelas: "txttools" },
      el("span", { kelas: "muted small" }, ukuran,
        caption && teks && hantu([ikon("zoom"), "Baca penuh"], () => bacaPenuh(teks), undefined, { kelas: "expandText" })),
      teks && hantu([ikon("copy"), aksi], (e) => salin(teks, judul, e.currentTarget), undefined, { kelas: "primary", "aria-live": "polite" }));
    isi.replaceChildren(bagan,
      el("div", { kelas: "contenttext", tabIndex: 0, "aria-label": judul, "aria-live": "polite" }, teks || `${judul} belum ditulis di brief.md.`));
    if (caption && cek) isi.append(el("p", { kelas: "meta" }, cek.teks, cek.awas && el("span", { kelas: "awas" }, ` ${cek.awas}`)));
  }
  const nav = tabulasi("Jenis teks", tab, aktif, tulis);
  tulis(aktif);
  return {
    panel: el("section", { kelas: "textpanel", "aria-label": "Teks untuk Instagram" }, nav.baris, isi, bagianTayang),
    pilih: (n) => { indeks = n; if (aktif === "alt") tulis(aktif); },
  };
}

function galeri(k, b, pilih, ukuranGambar) {
  let indeks = 0;
  const total = b.slide.length;
  const gambar = el("img", { width: 1080, height: 1350 });
  gambar.addEventListener("load", () => ukuranGambar(gambar.naturalWidth, gambar.naturalHeight));
  const judul = el("span", { kelas: "mono", "aria-live": "polite" });
  const mundur = tombolIkon("prev", "Slide sebelumnya", () => geser(indeks - 1));
  const maju = tombolIkon("chev", "Slide berikutnya", () => geser(indeks + 1));
  const mini = b.slide.map((s, i) => hantu([
    el("img", { src: gambarSlide(k.id, s, true), alt: "", loading: "lazy", decoding: "async" }), el("code", {}, nomor(i + 1)),
  ], () => geser(i), undefined, { kelas: "thumb", "aria-label": `Slide ${i + 1}` }));
  const bingkai = hantu(gambar, perbesar, undefined, { kelas: "picture", "aria-label": "Perbesar slide" });
  const strip = el("div", { kelas: "strip", role: "group", "aria-label": "Pilih slide" }, mini);
  const wadah = el("section", { kelas: "gallery", "aria-label": "Pratinjau gambar" },
    el("div", { kelas: "spread gtop" }, judul, hantu([ikon("zoom"), "Perbesar"], perbesar, undefined, { kelas: "bare" })),
    el("div", { kelas: "stage" }, mundur, bingkai, maju), strip);
  let zoom;

  function geser(n) {
    if (n < 0 || n >= total) return;
    indeks = n;
    gambar.src = gambarSlide(k.id, b.slide[n]);
    gambar.alt = b.alt[n] || `Slide ${n + 1}`;
    judul.textContent = `Slide ${nomor(n + 1)} / ${nomor(total)}`;
    for (const [i, t] of mini.entries()) t.setAttribute("aria-pressed", String(i === n));
    strip.scrollLeft = mini[n].offsetLeft - (strip.clientWidth - mini[n].offsetWidth) / 2;
    const fokus = document.activeElement;
    mundur.disabled = !n;
    maju.disabled = n === total - 1;
    if (zoom) {
      zoom.judul.textContent = judul.textContent;
      zoom.gambar.src = gambar.src;
      zoom.gambar.alt = gambar.alt;
      zoom.mundur.disabled = mundur.disabled;
      zoom.maju.disabled = maju.disabled;
      zoom.gambar.parentElement.scrollTo(0, 0);
      if (fokus?.disabled) (zoom.maju.disabled ? zoom.mundur : zoom.maju).focus();
    } else if (wadah.contains(fokus) && (fokus.disabled || mini.includes(fokus))) mini[n].focus({ preventScroll: true });
    pilih(n);
  }

  function perbesar() {
    const foto = el("img", { src: gambar.src, alt: gambar.alt });
    const bidang = el("figure", {}, foto);
    const ukuran = hantu("Ukuran asli", () => {
      ukuran.textContent = bidang.classList.toggle("full") ? "Sesuaikan" : "Ukuran asli";
    }, undefined, { kelas: "bare" });
    zoom = { gambar: foto, judul: judul.cloneNode(true), mundur: tombolIkon("prev", "Slide sebelumnya", () => geser(indeks - 1)),
      maju: tombolIkon("chev", "Slide berikutnya", () => geser(indeks + 1)) };
    zoom.mundur.disabled = mundur.disabled;
    zoom.maju.disabled = maju.disabled;
    const d = dialog("zoom", "Pratinjau slide", el("div", { kelas: "spread" }, zoom.judul,
      el("div", { kelas: "ctrl" }, zoom.mundur, zoom.maju, ukuran, tombolIkon("close", "Tutup", () => d.close()))), bidang);
    d.addEventListener("close", () => { zoom = null; });
  }

  function panah(e) {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.target.closest("input,select,textarea,video,audio,[contenteditable]")) return;
    const modal = document.querySelector("dialog[open]");
    if (modal && (!modal.classList.contains("zoom") || modal.querySelector(".full"))) return;
    if (!["ArrowLeft", "ArrowRight"].includes(e.key) || e.shiftKey) return;
    e.preventDefault();
    geser(indeks + (e.key === "ArrowLeft" ? -1 : 1));
  }
  geser(0);
  return { wadah, panah };
}

export { galeri, panelTeks, dialog };
