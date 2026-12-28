import { judulTampil } from "./brief.js";
import * as A from "./aturan.js";
import { $, el, hariIni, jalankan, namaStatus, papan, pilar, salin, tempat, tgl } from "./inti.js";
import { alamatBedah, bedah, bukaBahan, perintahAgen } from "./bahan.js";
import { bacaAngka, rujukanKartu } from "./flsr.js";
import { gudang } from "./gudang.js";
import { bukaReferensi } from "./referensi.js";
import { arahkan } from "./video.js";

// ---------- dialog kartu ----------
const form = $("form-kartu");
const f = form.elements;
let dibuka = null; // { id | null, awal }

f.pilar.append(...A.PILAR.map((p) => el("option", { value: String(p.id) }, p.nama)));
f.format.append(...A.FORMAT.map((x) => el("option", { value: x }, x)));
f.status.append(...A.STATUS.map((s) => el("option", { value: s.id }, s.nama)));
$("isian-cek").append(...A.CEK.map((c) => el("label", { kelas: "centang", id: `label-cek-${c.id}` }, el("input", { type: "checkbox", name: `cek-${c.id}` }), c.nama)));

const bulat = (t) => (/^\d{1,9}$/.test(t) ? Number(t) : null);
function bacaForm() {
  const tayangan = f.tayangan.value.trim();
  const angka = ["saves", "shares", "dm"].map((n) => f[n].value.trim());
  const tayang = f.status.value === "tayang";
  return {
    judul: f.judul.value.trim(), pilar: Number(f.pilar.value), format: f.format.value, status: f.status.value, tanggal: f.tanggal.value,
    sumber: f.sumber.value.trim(), folder: f.folder.value.trim(), tautan: f.tautan.value.trim(), catatan: f.catatan.value.trim(),
    cek: Object.fromEntries(A.CEK.map((c) => [c.id, f[`cek-${c.id}`].checked])),
    hasil: tayang && (angka.some(Boolean) || tayangan) ? { ...Object.fromEntries(["saves", "shares", "dm"].map((n, i) => [n, bulat(angka[i])])), ...(tayangan && { tayangan: bacaAngka(tayangan) ?? null }) } : null,
    ulang: tayang ? f.ulang.value : "",
  };
}

export function bukaKartu(id, fokus, isi) {
  const k = id ? papan.kartu.find((x) => x.id === id) : { ...A.kartuBaru(isi) };
  if (!k) return;
  form.reset();
  for (const n of ["judul", "format", "status", "tanggal", "sumber", "folder", "catatan", "ulang", "tautan"]) f[n].value = k[n];
  f.pilar.value = String(k.pilar);
  for (const c of A.CEK) f[`cek-${c.id}`].checked = k.cek[c.id];
  for (const n of ["saves", "shares", "dm", "tayangan"]) f[n].value = k.hasil?.[n] ?? "";
  $("judul-kartu").textContent = id ? `Kartu ${id}` : "Ide baru";
  $("hapus-kartu").hidden = !id;
  $("belum-simpan").hidden = true;
  $("alat-kartu").hidden = !id || tempat.contoh;
  $("alat-kartu").replaceChildren(...(id && !tempat.contoh ? tombolAlat(k) : []));
  salahKartu();
  sesuaikan();
  dibuka = { id, awal: bacaForm(), tanggalAwal: f.tanggal.value };
  $("kartu").showModal();
  $("kartu").scrollTop = 0;
  f[fokus ?? "judul"].focus();
}

function sesuaikan() {
  const tayang = f.status.value === "tayang";
  $("label-tanggal").textContent = tayang ? "Tanggal tayang" : "Target tayang";
  $("isian-hasil").hidden = !tayang;
  $("isian-tautan").hidden = !tayang;
  const dipakai = new Set(A.cekUntuk(f.format.value).map((c) => c.id));
  for (const c of A.CEK) $(`label-cek-${c.id}`).hidden = !dipakai.has(c.id);
  const url = /https?:\/\/[^\s)]+/.exec(f.sumber.value)?.[0];
  $("tautan-sumber").hidden = !url;
  $("tautan-sumber").replaceChildren(...(url ? [el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, "Buka sumbernya")] : []));
}

function salahKartu(pesan, nama) {
  for (const n of form.querySelectorAll("[aria-invalid]")) { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-describedby"); }
  $("salah-kartu").hidden = !pesan;
  $("salah-kartu").textContent = pesan ?? "";
  if (nama) { f[nama].setAttribute("aria-invalid", "true"); f[nama].setAttribute("aria-describedby", "salah-kartu"); f[nama].focus(); }
}

f.status.addEventListener("change", () => {
  // Saat ditandai tayang, tanggalnya jadi hari ini kecuali sudah diisi sendiri.
  if (f.status.value === "tayang" && dibuka.awal.status !== "tayang" && f.tanggal.value === dibuka.tanggalAwal) f.tanggal.value = hariIni();
  else if (f.status.value !== "tayang" && dibuka.awal.status !== "tayang" && f.tanggal.value === hariIni()) f.tanggal.value = dibuka.tanggalAwal;
  sesuaikan();
});
f.sumber.addEventListener("input", sesuaikan);
f.format.addEventListener("change", sesuaikan);

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const isi = bacaForm();
  if (!isi.judul) return salahKartu("Judul wajib diisi.", "judul");
  if (f.tanggal.validity.badInput) return salahKartu("Tanggalnya belum lengkap.", "tanggal");
  if (isi.status === "tayang" && !isi.tanggal) return salahKartu("Isi tanggal tayangnya.", "tanggal");
  if (isi.status === "tayang" && isi.tanggal > hariIni()) return salahKartu("Tanggal tayangnya belum lewat. Pilih Siap tayang kalau belum diunggah.", "tanggal");
  if (isi.tautan && !/^https:\/\/\S+$/.test(isi.tautan)) return salahKartu("Tautan postingan harus diawali https://", "tautan");
  const kosong = isi.hasil && ["saves", "shares", "dm"].find((n) => isi.hasil[n] === null);
  if (kosong) return salahKartu("Isi saves, shares, dan DM dengan angka. Tulis 0 kalau tidak ada.", kosong);
  if (isi.hasil?.tayangan === null) return salahKartu("Tayangan tidak bisa dibaca. Contoh: 5200 atau 5,2 rb. Boleh dikosongkan.", "tayangan");
  salahKartu();
  const { id, awal } = dibuka;
  // Hanya isian yang diubah yang dikirim, supaya perubahan dari agen di isian lain tidak tertimpa.
  const beda = Object.fromEntries(Object.entries(isi).filter(([n, v]) => JSON.stringify(v) !== JSON.stringify(awal[n])));
  if (id && Object.keys(beda).length === 0) return tutupKartu();
  let nomor = id;
  const ok = await jalankan((p) => {
    if (id) return A.ubah(p, id, beda);
    const h = A.tambah(p, isi);
    nomor = h.id;
    return h.papan;
  }, () => (id ? `${id} disimpan.` : `${nomor} ditambahkan ke ${namaStatus(isi.status)}.`));
  if (ok) tutupKartu(); else salahKartu("Belum tersimpan. Isian ini tetap di sini, coba simpan lagi.");
});

const berubah = () => dibuka && JSON.stringify(bacaForm()) !== JSON.stringify(dibuka.awal);
function tutupKartu() { dibuka = null; $("kartu").close(); }
export const bisaDitinggal = () => !berubah();
export function cobaTutup() {
  if (!berubah()) return tutupKartu();
  $("belum-simpan").hidden = false;
  $("belum-simpan").scrollIntoView({ block: "nearest" });
  $("buang").focus();
}
$("buang").addEventListener("click", tutupKartu);
$("form-kartu").addEventListener("input", () => { $("belum-simpan").hidden = true; });
// Browser mengabaikan pencegahan "cancel" kalau Esc ditekan berulang, jadi Esc ditangani sendiri.
$("kartu").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); cobaTutup(); } });
$("kartu").addEventListener("cancel", (e) => { e.preventDefault(); cobaTutup(); });
$("kartu").addEventListener("close", () => { if (berubah()) { $("kartu").showModal(); cobaTutup(); } });
$("hapus-kartu").addEventListener("click", async () => {
  const { id } = dibuka;
  if (await jalankan((p) => A.hapus(p, id), `${id} dihapus.`)) tutupKartu();
});


// Alat di kartu memakai isi yang sudah tersimpan, jadi kartunya ditutup dulu.
function tombolAlat(k) {
  const lalu = (jalan) => () => { if (berubah()) return cobaTutup(); tutupKartu(); return jalan(); };
  const hantu = (teks, jalan) => el("button", { type: "button", kelas: "hantu", onclick: jalan }, teks);
  const r = rujukanKartu(gudang, k.id);
  return [
    hantu("Bahan dan folder", lalu(() => bukaBahan(k.id))),
    alamatBedah(k.sumber) && hantu("Bedah sumber", lalu(() => bedah(k.id))),
    k.format !== "Carousel" && k.status !== "tayang" && hantu("Arah video", lalu(() => arahkan(k.id))),
    r && hantu(`Lihat ${r.id}`, lalu(() => bukaReferensi(r.id))),
    hantu("Salin perintah agen", () => salin(perintahAgen(k), "Perintah")),
    k.status === "ide" && papan.kartu.find((x) => x.status === "ide")?.id !== k.id
      && hantu("Taruh paling atas", lalu(() => jalankan((p) => A.urutkan(p, k.id, p.kartu.find((x) => x.status === "ide" && x.id !== k.id)?.id ?? null), `${k.id} jadi ide teratas.`))),
  ].filter(Boolean);
}

// ---------- isi slot ----------
export function bukaPilih(s) {
  const cocok = papan.kartu.filter((k) => ["ide", "dikerjakan", "siap"].includes(k.status) && (!k.tanggal || k.tanggal < hariIni()));
  cocok.sort((a, b) => Number(s.pilar.includes(b.pilar)) - Number(s.pilar.includes(a.pilar)) );
  $("judul-pilih").textContent = `Isi slot ${tgl(s.tanggal, { weekday: "long", day: "numeric", month: "long" })}`;
  $("daftar-pilih").replaceChildren(el("div", { kelas: "tumpuk" },
    el("p", { kelas: "redup" }, `Rotasi hari ini: ${s.pilar.map((p) => pilar(p).nama).join(" atau ")}.`),
    cocok.length > 0 ? el("ul", { kelas: "baris-daftar" }, cocok.map((k) => el("li", {},
      el("div", {}, judulTampil(k), el("p", { kelas: "meta" }, `${k.id}, ${pilar(k.pilar).pendek}`, !s.pilar.includes(k.pilar) && ", di luar rotasi")),
      el("button", { type: "button", kelas: "hantu", "aria-label": `Pakai ${judulTampil(k)}`, onclick: async () => {
        $("pilih").close();
        await jalankan((p) => A.ubah(p, k.id, { tanggal: s.tanggal }), `${k.id} dijadwalkan ${tgl(s.tanggal)}.`);
      } }, "Pakai")))) : el("p", {}, "Belum ada ide yang belum terjadwal."),
    el("div", {}, el("button", { type: "button", kelas: "hantu", onclick: () => { $("pilih").close(); bukaKartu(null, "judul", { tanggal: s.tanggal, pilar: s.pilar[0] }); } }, "Tulis ide baru untuk slot ini"))));
  $("pilih").showModal();
}

