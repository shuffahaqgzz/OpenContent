import * as A from "./aturan.js";
import { papanContoh } from "./contoh.js";

export const $ = (id) => document.getElementById(id);
export const el = (tag, isi = {}, ...anak) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(isi)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "kelas") n.className = v;
    else if (k in n && k !== "draggable") n[k] = v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...anak.flat(Infinity).filter((a) => a !== null && a !== undefined && a !== false));
  return n;
};

export const hariIni = () => A.keTanggal(new Date());
export const tgl = (t, gaya = { weekday: "short", day: "numeric", month: "short" }) => new Intl.DateTimeFormat("id-ID", gaya).format(A.dariTanggal(t)).replace(",", "");
export const pilar = (id) => A.PILAR.find((p) => p.id === id);
export const namaStatus = (id) => A.STATUS.find((s) => s.id === id).nama;

// ---------- tempat data: server di laptop, atau contoh di memori ----------
export class Salah extends Error { constructor(kode, isi) { super(isi.pesan); this.kode = kode; this.isi = isi; } }

export async function panggil(jalan, metode = "GET", kirim) {
  let r;
  try {
    r = await fetch(`api/${jalan}`, {
      method: metode, cache: "no-store",
      headers: { "x-papan": "1", ...(kirim && { "content-type": "application/json" }) },
      body: kirim && JSON.stringify(kirim),
    });
  } catch { throw new Salah("putus", { pesan: "Papan terputus. Buka lagi lewat file Buka Papan." }); }
  const json = r.headers.get("content-type")?.includes("application/json");
  if (r.status === 404 || !json) throw new Salah("tanpa-server", { pesan: "Server papan tidak ditemukan." });
  const isi = await r.json();
  if (!r.ok) throw new Salah(isi.kode ?? "gagal", isi);
  return isi;
}

const laptop = {
  baca: () => panggil("papan"),
  simpan: (papan, rev) => panggil("papan", "PUT", { papan, rev }),
  cadangan: (untuk = "papan") => panggil(`cadangan?untuk=${untuk}`),
  pulihkan: (isi) => panggil("pulihkan", "POST", isi),
};
function contoh() {
  let kini = { papan: papanContoh(hariIni()), rev: "0" };
  return {
    contoh: true,
    baca: async () => kini,
    simpan: async (papan) => { kini = { papan, rev: String(Number(kini.rev) + 1) }; return kini; },
    cadangan: async () => ({ cadangan: [], rev: kini.rev }),
    pulihkan: async ({ papan }) => { kini = { papan, rev: String(Number(kini.rev) + 1) }; return kini; },
  };
}

// ---------- keadaan ----------
export let tempat = laptop;
export let papan = null;
export let rev = null;
export let berkas = "";
export let agen = { cli: "papan.mjs", skill: false, video: false, bedahVideo: false, pustaka: [] };
export const kait = { gambar: () => {}, rusak: () => {} }; // diisi app.js

export function pakaiContoh() { tempat = contoh(); }
export function kosongkan(b) { papan = null; if (b) berkas = b; }
export const cariKartu = (id) => papan?.kartu.find((k) => k.id === id);
export function terima(h) { papan = h.papan; rev = h.rev; if (h.berkas) berkas = h.berkas; if (h.agen) agen = h.agen; }

export function pita(teks, putus = false) {
  $("pita").hidden = !teks;
  $("pita").textContent = teks ?? "";
  $("pita").classList.toggle("putus", putus);
}
export const pitaBiasa = () => pita(tempat.contoh ? "Versi contoh. Isinya karangan, dan perubahan di sini hilang saat halaman dimuat ulang." : null);

let waktuKabar;
export function kabar(teks, { urung, gagal } = {}) {
  clearTimeout(waktuKabar);
  $("kabar").classList.toggle("gagal", Boolean(gagal));
  $("kabar").replaceChildren(el("span", {}, teks), ...(urung ? [el("button", { kelas: "hantu", type: "button", onclick: urung }, "Urungkan")] : []));
  $("kabar").hidden = false;
  waktuKabar = setTimeout(() => { $("kabar").hidden = true; }, gagal ? 12000 : urung ? 10000 : 5000);
}

// Semua perubahan antre di sini dan dijalankan di atas isi file yang terbaru.
export let antre = Promise.resolve();
export function jalankan(perubahan, pesan) {
  const kerja = async () => {
    for (let coba = 0; ; coba += 1) {
      const sebelum = { kartu: papan.kartu, mingguan: papan.mingguan };
      const baru = perubahan(papan);
      try {
        terima(await tempat.simpan(baru, rev));
        const revSetelah = rev;
        pitaBiasa();
        kait.gambar();
        kabar(typeof pesan === "function" ? pesan() : pesan, { urung: () => urungkan(sebelum, revSetelah) });
        return true;
      } catch (e) {
        if (e.kode === "bentrok" && coba < 3) { terima(await tempat.baca()); continue; }
        throw e;
      }
    }
  };
  const hasil = antre.then(kerja);
  antre = hasil.catch(() => {});
  return hasil.catch((e) => { tangani(e); return false; });
}

function urungkan(sebelum, revSetelah) {
  if (rev !== revSetelah) { kabar("Tidak bisa diurungkan karena papan sudah berubah lagi. Pakai menu Cadangan.", { gagal: true }); return; }
  jalankan((p) => {
    if (rev !== revSetelah) throw new Error("Papan sudah berubah lagi. Pakai menu Cadangan.");
    return { ...p, ...sebelum };
  }, "Diurungkan.");
}

export function tangani(e) {
  if (e.kode === "putus") pita(`${e.message} Perubahan terakhir belum tersimpan.`, true);
  else if (e.kode === "rusak" || e.kode === "hilang") kait.rusak(e);
  else kabar(e.message, { gagal: true });
}

export function setelahAntre(kerja) { antre = antre.then(kerja, kerja); return antre; }

export async function salin(teks, nama, tombol) {
  const d = tombol?.closest("dialog[open]") ?? document.activeElement?.closest("dialog[open]");
  function lapor(pesan, gagal = false) {
    if (!d?.open) return kabar(pesan, { gagal });
    let n = d.querySelector(".status-salin");
    if (!n) {
      n = el("p", { kelas: "status-salin", role: "status" });
      d.append(n);
      d.addEventListener("close", () => n.remove(), { once: true });
    }
    n.classList.toggle("salah", gagal);
    n.textContent = pesan;
    n.scrollIntoView({ block: "nearest" });
  }
  try {
    await navigator.clipboard.writeText(teks);
    if (!tombol || d) return lapor(`${nama} disalin.`);
    const label = tombol.lastChild;
    if (label.textContent === "Tersalin") return;
    const awal = label.textContent;
    label.textContent = "Tersalin";
    setTimeout(() => { label.textContent = awal; }, 1800);
  }
  catch { lapor("Gagal menyalin. Pilih teksnya lalu gunakan Salin atau Ctrl+C.", true); }
}

const tidur = (ms) => new Promise((r) => { setTimeout(r, ms); });
export async function tunggu(jenis, id) {
  for (;;) {
    const { kerja } = await panggil("kerja");
    if (!kerja || kerja.jenis !== jenis || kerja.id !== id) return null;
    if (kerja.selesai) return kerja;
    await tidur(1200);
  }
}
export const hantu = (teks, jalan, kunci, lain = {}) => el("button", { type: "button", kelas: "hantu", onclick: jalan, "data-kunci": kunci, ...lain }, teks);

// Tombol dua langkah: tekan sekali untuk ditanya, sekali lagi untuk jalan.
export function tombolYakin(teks, yakin, jalan) {
  let siap = false;
  const n = el("button", { type: "button", kelas: "hantu" }, teks);
  n.addEventListener("click", () => { if (siap) jalan(); else { siap = true; n.textContent = yakin; n.classList.add("bahaya"); } });
  n.addEventListener("blur", () => { siap = false; n.textContent = teks; n.classList.remove("bahaya"); });
  return n;
}
