// Aturan FLSR: referensi, akun pantauan, dan skor. Tanpa akses file atau layar.
// Metodenya dari Oka Pangestu (BukanCumaPosting). Skor dan batas angkanya buatan papan ini.
import { dariTanggal, FORMAT, PILAR, seninDari } from "./aturan.js";

export const VERSI_GUDANG = 1;
export const PLATFORM = ["Instagram", "TikTok", "YouTube", "X", "Lainnya"];
export const UKURAN = ["Tayangan", "Suka dan komentar"];
export const LAYAK_LIHAT = 3;
export const LAYAK_BEDAH = 5;
export const LOLOS = 7;
export const TOTAL = 10;
export const AMBIL = 3; // referensi yang dijadikan kartu per minggu
export const HARI_CEK_AKUN = 30;

export const KRITERIA = [
  { id: "pilar", nama: "Cocok dengan pilar", wajib: true, arti: ["Di luar enam pilar", "Bersinggungan", "Tepat di satu pilar"] },
  { id: "bukti", nama: "Bisa dibuktikan", wajib: true, arti: ["Hanya klaim orang", "Ada sumber resmi", "Bisa dicoba dan direkam sendiri"] },
  { id: "kerja", nama: "Bisa dikerjakan", wajib: false, arti: ["Butuh alat yang belum ada", "Muat dalam seminggu", "Muat dalam satu sesi"] },
  { id: "beda", nama: "Pembeda", wajib: true, arti: ["Sama dengan aslinya", "Sudut pandang baru", "Ada uji atau konteks sendiri"] },
];

export const TEKS = {
  judul: 200, tautan: 500, akun: 100, hook: 500, bentuk: 200, masalah: 500, pola: 500, pembeda: 300,
  sampul: 500, visual: 500, audio: 500, alur: 1000, gaya: 500, ajakan: 500,
};
const KUNCI = [...Object.keys(TEKS), "id", "platform", "pilar", "format", "tanggal", "ukuran", "angka", "rata", "nilai", "kartu", "dipilih", "arsip", "dari"];
const KUNCI_AKUN = ["id", "nama", "platform", "pilar", "ukuran", "rata", "dicek"];

export const gudangKosong = () => ({ versi: VERSI_GUDANG, idTerakhir: 0, akun: [], referensi: [], riwayat: [] });
export const referensiBaru = (isi = {}) => ({
  ...Object.fromEntries(Object.keys(TEKS).map((n) => [n, ""])), platform: "Instagram", pilar: 3, format: "", tanggal: "", ukuran: UKURAN[0], angka: null, rata: null,
  nilai: Object.fromEntries(KRITERIA.map((k) => [k.id, null])), kartu: "", dipilih: "", arsip: false, dari: "", ...isi,
});
export const akunBaru = (isi = {}) => ({ nama: "", platform: "Instagram", pilar: 3, ukuran: UKURAN[0], rata: null, dicek: "", ...isi });

// ---------- pemeriksaan ----------
const objek = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const bulat = (x) => Number.isInteger(x) && x >= 0;
const tanggalBoleh = (t) => t === "" || dariTanggal(t) !== null;
const nomorKartu = (t) => t === "" || (typeof t === "string" && /^#\d{2,6}$/.test(t));

function periksaUmum(x, catat) {
  if (!PLATFORM.includes(x.platform)) catat("platform tidak dikenal");
  if (!PILAR.some((p) => p.id === x.pilar)) catat("pilar tidak dikenal");
  if (!UKURAN.includes(x.ukuran)) catat("ukuran tidak dikenal");
  if (x.rata !== null && !(bulat(x.rata) && x.rata > 0)) catat("rata-rata harus angka bulat di atas 0");
}

export function periksaReferensi(r) {
  if (!objek(r)) return ["Referensi harus berupa objek."];
  const salah = [];
  const catat = (pesan) => salah.push(`${typeof r.id === "string" ? r.id : "referensi tanpa nomor"}: ${pesan}`);
  if (typeof r.id !== "string" || !/^R\d{2,6}$/.test(r.id)) catat("nomor referensi tidak dikenal");
  for (const [n, maks] of Object.entries(TEKS)) {
    if (typeof r[n] !== "string") catat(`${n} harus berupa teks`);
    else if (r[n].length > maks) catat(`${n} terlalu panjang, maksimal ${maks} huruf`);
  }
  if (typeof r.judul === "string" && !r.judul.trim()) catat("judul wajib diisi");
  if (typeof r.tautan === "string" && r.tautan !== "" && !/^https?:\/\/\S+$/.test(r.tautan)) catat("tautan harus diawali https://");
  periksaUmum(r, catat);
  if (r.format !== "" && !FORMAT.includes(r.format)) catat("format tidak dikenal");
  if (!tanggalBoleh(r.tanggal) || !tanggalBoleh(r.dipilih)) catat("tanggal harus ditulis tahun-bulan-hari, misalnya 2026-12-28");
  if (r.angka !== null && !bulat(r.angka)) catat("angka harus bulat, minimal 0");
  if (!objek(r.nilai) || Object.keys(r.nilai).length !== KRITERIA.length || !KRITERIA.every((k) => [null, 0, 1, 2].includes(r.nilai[k.id]))) catat("nilai harus 0, 1, atau 2");
  if (!nomorKartu(r.kartu) || !nomorKartu(r.dari)) catat("nomor kartu tidak dikenal");
  if (typeof r.arsip !== "boolean") catat("tanda arsip tidak dikenal");
  for (const n of Object.keys(r)) if (!KUNCI.includes(n)) catat(`isian "${n}" tidak dikenal`);
  return salah;
}

export function periksaAkun(a) {
  if (!objek(a)) return ["Akun harus berupa objek."];
  const salah = [];
  const catat = (pesan) => salah.push(`${typeof a.id === "string" ? a.id : "akun tanpa nomor"}: ${pesan}`);
  if (typeof a.id !== "string" || !/^A\d{2,6}$/.test(a.id)) catat("nomor akun tidak dikenal");
  if (typeof a.nama !== "string" || !a.nama.trim()) catat("nama akun wajib diisi");
  else if (a.nama.length > TEKS.akun) catat(`nama akun terlalu panjang, maksimal ${TEKS.akun} huruf`);
  periksaUmum(a, catat);
  if (!tanggalBoleh(a.dicek)) catat("tanggal harus ditulis tahun-bulan-hari, misalnya 2026-12-28");
  for (const n of Object.keys(a)) if (!KUNCI_AKUN.includes(n)) catat(`isian "${n}" tidak dikenal`);
  return salah;
}

export function periksaGudang(g) {
  if (!objek(g)) return ["Isi file bukan daftar referensi."];
  if (g.versi !== VERSI_GUDANG) return ["Versi file referensi tidak dikenal."];
  if (!Array.isArray(g.akun) || !Array.isArray(g.referensi) || !Array.isArray(g.riwayat) || !bulat(g.idTerakhir)) return ["Bagian file referensi ada yang hilang."];
  const salah = [...g.akun.flatMap(periksaAkun), ...g.referensi.flatMap(periksaReferensi)];
  const nomor = [...g.akun, ...g.referensi].map((x) => x?.id);
  const ganda = nomor.filter((n, i) => nomor.indexOf(n) !== i);
  if (ganda.length) salah.push(`Nomor dobel: ${[...new Set(ganda)].join(", ")}`);
  if (nomor.some((n) => Number(String(n).slice(1)) > g.idTerakhir)) salah.push("Nomor terakhir lebih kecil dari nomor yang ada.");
  return salah;
}

// ---------- perubahan, selalu menghasilkan data baru ----------
const nomorBaru = (g, huruf) => `${huruf}${String(g.idTerakhir + 1).padStart(2, "0")}`;
const perlu = (daftar, id) => { if (!daftar.some((x) => x.id === id)) throw new Error(`${id} tidak ada.`); };
const ganti = (daftar, id, isi) => { perlu(daftar, id); return daftar.map((x) => (x.id === id ? { ...x, ...isi, id } : x)); };

export function tambahReferensi(g, isi) {
  const id = nomorBaru(g, "R");
  return { gudang: { ...g, idTerakhir: g.idTerakhir + 1, referensi: [...g.referensi, { id, ...referensiBaru(isi) }] }, id };
}
export const ubahReferensi = (g, id, isi) => ({ ...g, referensi: ganti(g.referensi, id, isi) });
export const hapusReferensi = (g, id) => { perlu(g.referensi, id); return { ...g, referensi: g.referensi.filter((r) => r.id !== id) }; };
export function nilai(g, id, kriteria, angka) {
  const r = g.referensi.find((x) => x.id === id);
  return ubahReferensi(g, id, { nilai: { ...r?.nilai, [kriteria]: angka } });
}

export function tambahAkun(g, isi) {
  const id = nomorBaru(g, "A");
  return { gudang: { ...g, idTerakhir: g.idTerakhir + 1, akun: [...g.akun, { id, ...akunBaru(isi) }] }, id };
}
export const ubahAkun = (g, id, isi) => ({ ...g, akun: ganti(g.akun, id, isi) });
export const hapusAkun = (g, id) => { perlu(g.akun, id); return { ...g, akun: g.akun.filter((a) => a.id !== id) }; };

export function bandingkanGudang(lama, baru) {
  const aksi = [];
  for (const bagian of ["akun", "referensi"]) {
    const dulu = new Map(lama[bagian].map((x) => [x.id, JSON.stringify(x)]));
    for (const x of baru[bagian]) {
      if (!dulu.has(x.id)) aksi.push({ id: x.id, aksi: "tambah" });
      else if (dulu.get(x.id) !== JSON.stringify(x)) aksi.push({ id: x.id, aksi: "ubah" });
    }
    const kini = new Set(baru[bagian].map((x) => x.id));
    for (const id of dulu.keys()) if (!kini.has(id)) aksi.push({ id, aksi: "hapus" });
  }
  return aksi;
}

// ---------- bacaan ----------
// "52.300", "52,3 rb", "1,2jt", atau "12.5K" jadi angka bulat. undefined = tidak bisa dibaca.
export function bacaAngka(teks) {
  const t = String(teks).trim().toLowerCase().replace(/\s+/g, "");
  if (t === "") return null;
  const m = /^([\d.,]+)(rb|ribu|k|jt|juta|m)?$/.exec(t);
  if (!m) return undefined;
  const kali = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6, m: 1e6 }[m[2]];
  if (kali) return /^\d+([.,]\d+)?$/.test(m[1]) ? Math.round(Number(m[1].replace(",", ".")) * kali) : undefined;
  if (/^\d{1,12}$/.test(m[1])) return Number(m[1]);
  return /^\d{1,3}(\.\d{3})+$|^\d{1,3}(,\d{3})+$/.test(m[1]) ? Number(m[1].replace(/[.,]/g, "")) : undefined;
}

export const rasio = (r) => (r.angka !== null && r.rata ? Math.round((r.angka / r.rata) * 10) / 10 : null);

export function skor(r) {
  const n = rasio(r);
  const performa = n === null || n < LAYAK_LIHAT ? 0 : n < LAYAK_BEDAH ? 1 : 2;
  const belum = KRITERIA.filter((k) => r.nilai[k.id] === null);
  const nol = KRITERIA.filter((k) => k.wajib && r.nilai[k.id] === 0);
  const total = performa + KRITERIA.reduce((t, k) => t + (r.nilai[k.id] ?? 0), 0);
  const alasan = belum.length ? `Belum dinilai: ${belum.map((k) => k.nama.toLowerCase()).join(", ")}.`
    : nol.length ? `Tidak lolos karena nilainya 0: ${nol.map((k) => k.nama.toLowerCase()).join(", ")}.`
      : total < LOLOS ? `Tidak lolos. Totalnya di bawah ${LOLOS}.` : "";
  return { performa, total, lengkap: belum.length === 0, lolos: alasan === "", alasan };
}

// Kartu yang sudah dihapus tidak dihitung, jadi referensinya kembali jadi kandidat.
export const terpakai = (r, papan) => r.kartu !== "" && papan.kartu.some((k) => k.id === r.kartu);
export const kandidat = (g, papan) => g.referensi.filter((r) => !r.arsip && !terpakai(r, papan));
export const teratas = (g, papan) => kandidat(g, papan).map((r) => ({ r, s: skor(r) })).filter((x) => x.s.lolos)
  .sort((a, b) => b.s.total - a.s.total || (rasio(b.r) ?? 0) - (rasio(a.r) ?? 0)).slice(0, AMBIL);
export const diambilMinggu = (g, papan, hariIni) => g.referensi.filter((r) => terpakai(r, papan) && r.dipilih && seninDari(r.dipilih) === seninDari(hariIni)).length;
export const rujukanKartu = (g, id) => g?.referensi.find((r) => r.kartu === id) ?? null;

export function cariReferensi(g, { cari = "", pilar = "", rasioMin = 0 } = {}) {
  const kata = cari.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return g.referensi.filter((r) => {
    if (pilar && r.pilar !== Number(pilar)) return false;
    if (rasioMin && (rasio(r) ?? 0) < rasioMin) return false;
    const isi = [r.id, r.platform, ...Object.keys(TEKS).map((n) => r[n])].join("\n").toLowerCase();
    return kata.every((k) => isi.includes(k));
  });
}

export function isiKartu(r) {
  const s = skor(r);
  if (!s.lolos) throw new Error(s.alasan);
  if (!r.pembeda.trim()) throw new Error("Tulis pembedanya dulu, cukup satu kalimat.");
  return { judul: r.judul, pilar: r.pilar, format: r.format || "Carousel", sumber: r.tautan || `Referensi ${r.id}` };
}

// Hasil bedah hanya mengisi yang masih kosong.
export function dariBedah(r, h) {
  const teks = (h.transkrip ?? "").split(/\r?\n/).map((b) => b.replace(/^\s*\[[^\]]*\]\s*/, "").trim()).filter(Boolean).join(" ");
  const kalimat = /^.{8,}?[.!?](?=\s|$)/.exec(teks)?.[0] ?? teks.slice(0, 200);
  const caption = (h.caption ?? "").split(/\r?\n/).map((b) => b.trim()).find(Boolean) ?? "";
  const usul = {
    akun: h.akun ?? "", tanggal: dariTanggal(h.tanggal) ? h.tanggal : "", hook: kalimat || caption,
    bentuk: h.durasi ? `Video ${Math.round(h.durasi)} detik` : "",
  };
  return Object.fromEntries(Object.entries(usul).filter(([n, v]) => v && r[n] === "").map(([n, v]) => [n, TEKS[n] ? v.slice(0, TEKS[n]) : v]));
}

// Konten sendiri dibandingkan dengan rata-rata 20 konten lain yang tayangannya dicatat.
export function rasioSendiri(papan, kartu) {
  if (typeof kartu.hasil?.tayangan !== "number") return null;
  const lain = papan.kartu.filter((k) => k.id !== kartu.id && k.status === "tayang" && typeof k.hasil?.tayangan === "number")
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 20);
  if (lain.length < 3) return null;
  const rata = Math.round(lain.reduce((n, k) => n + k.hasil.tayangan, 0) / lain.length);
  return rata > 0 ? { rata, rasio: Math.round((kartu.hasil.tayangan / rata) * 10) / 10 } : null;
}

export const dariHasil = (papan, k) => referensiBaru({
  judul: k.judul, tautan: k.tautan, akun: "Akun sendiri", pilar: k.pilar, format: k.format, tanggal: k.tanggal, dari: k.id,
  angka: k.hasil?.tayangan ?? null, rata: rasioSendiri(papan, k)?.rata ?? null,
});
