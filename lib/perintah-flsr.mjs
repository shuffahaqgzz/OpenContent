// Perintah referensi, sortir, dan akun untuk papan.mjs.
import { PILAR, kartuBaru, keTanggal, tambah } from "../public/aturan.js";
import * as F from "../public/flsr.js";
import { Alat } from "./alat.mjs";
import { Gagal } from "./simpan.mjs";

export const BANTUAN_FLSR = `  node papan.mjs referensi [kata cari]
  node papan.mjs referensi lihat|bedah|kartu|hapus R01
  node papan.mjs referensi tambah judul="..." tautan=... akun=... pilar=3 angka=52rb rata=10rb hook="..." pola="..."
  node papan.mjs referensi ubah R01 nilai-pilar=2 nilai-bukti=2 nilai-kerja=1 nilai-beda=2 pembeda="..."
  node papan.mjs sortir
  node papan.mjs akun [tambah nama=... rata=... | ubah A01 ... | hapus A01]`;

function uraikan(arg, { teks, lama, nilai }) {
  const isi = {};
  for (const a of arg) {
    const i = a.indexOf("=");
    if (i < 1) throw new Gagal("tidak-sah", `Tidak dimengerti: ${a}`);
    const [f, v] = [a.slice(0, i), a.slice(i + 1)];
    const k = nilai && F.KRITERIA.find((x) => f === `nilai-${x.id}`);
    if (k) {
      if (!["", "0", "1", "2"].includes(v)) throw new Gagal("tidak-sah", `${f} harus 0, 1, atau 2.`);
      isi.nilai = { ...F.referensiBaru().nilai, ...lama?.nilai, ...isi.nilai, [k.id]: v === "" ? null : Number(v) };
    } else if (f === "pilar") isi.pilar = Number(v);
    else if (f === "rata" || (nilai && f === "angka")) {
      const n = F.bacaAngka(v);
      if (n === undefined) throw new Gagal("tidak-sah", `${f} tidak bisa dibaca. Contoh: 52300 atau 52,3rb.`);
      isi[f] = n;
    } else if (nilai && f === "arsip") {
      if (!["ya", "tidak"].includes(v)) throw new Gagal("tidak-sah", "arsip harus ya atau tidak.");
      isi.arsip = v === "ya";
    } else if (teks.includes(f)) isi[f] = v;
    else throw new Gagal("tidak-sah", `Isian "${f}" tidak dikenal.`);
  }
  return isi;
}

const pendek = (id) => PILAR.find((p) => p.id === id).pendek;
const angka = (n) => (n === null ? "-" : n.toLocaleString("id-ID"));
const baris = (r) => `${r.id}  ${`rasio ${angka(F.rasio(r))}`.padEnd(11)}  ${pendek(r.pilar).padEnd(11)}  ${r.judul}${r.kartu ? `  (${r.kartu})` : ""}`;

export async function perintahFlsr(perintah, arg, papan, gudang) {
  const { rev, papan: g } = gudang.baca();
  const [kerja, id, ...sisa] = arg;
  const simpan = (baru) => gudang.simpan(baru, rev, "agen").papan;
  const cari = (daftar, nama) => daftar.find((x) => x.id === id) ?? (() => { throw new Gagal("tidak-sah", `${nama} ${id ?? ""} tidak ada.`); })();
  const hariIni = keTanggal(new Date());

  if (perintah === "akun") {
    const teks = ["nama", "platform", "ukuran", "dicek"];
    const cetak = (a) => console.log(`${a.id}  ${a.platform.padEnd(9)}  ${pendek(a.pilar).padEnd(11)}  ${a.nama}  rata-rata ${angka(a.rata)} ${a.ukuran.toLowerCase()}${a.dicek ? `, dicek ${a.dicek}` : ""}`);
    const isi = (arg, lama) => { const h = uraikan(arg, { teks, lama }); return h.rata && h.dicek === undefined ? { ...h, dicek: hariIni } : h; };
    if (!kerja) { if (g.akun.length) g.akun.forEach(cetak); else console.log("Belum ada akun pantauan."); return; }
    if (kerja === "tambah") { const h = F.tambahAkun(g, isi(arg.slice(1))); cetak(simpan(h.gudang).akun.find((a) => a.id === h.id)); return; }
    const a = cari(g.akun, "Akun");
    if (kerja === "ubah") return cetak(simpan(F.ubahAkun(g, a.id, isi(sisa, a))).akun.find((x) => x.id === a.id));
    if (kerja === "hapus") { simpan(F.hapusAkun(g, a.id)); console.log(`${a.id} dihapus. Cadangan sebelumnya ada di ${gudang.folderCadangan}`); return; }
    throw new Gagal("tidak-sah", "Pilih tambah, ubah, atau hapus.");
  }

  if (perintah === "sortir") {
    const p = papan.baca().papan;
    const semua = F.kandidat(g, p).map((r) => ({ r, s: F.skor(r) })).sort((a, b) => Number(b.s.lolos) - Number(a.s.lolos) || b.s.total - a.s.total);
    console.log(`Minggu ini sudah diambil ${F.diambilMinggu(g, p, hariIni)} dari ${F.AMBIL}. Lolos: total ${F.LOLOS} ke atas.`);
    console.log(semua.map(({ r, s }) => `${String(s.total).padStart(2)}/${F.TOTAL}  ${baris(r)}\n       ${s.alasan || (r.pembeda ? `Lolos. Pembeda: ${r.pembeda}` : "Lolos, tapi pembedanya belum ditulis.")}`).join("\n") || "Tidak ada kandidat.");
    return;
  }

  const teks = [...Object.keys(F.TEKS), "platform", "format", "tanggal", "ukuran"];
  if (kerja === "tambah") { const h = F.tambahReferensi(g, uraikan(arg.slice(1), { teks, nilai: true })); console.log(baris(simpan(h.gudang).referensi.find((r) => r.id === h.id))); return; }
  if (!["lihat", "ubah", "bedah", "kartu", "hapus"].includes(kerja)) {
    console.log(F.cariReferensi(g, { cari: arg.join(" ") }).map(baris).join("\n") || "Tidak ada referensi yang cocok.");
    return;
  }
  const r = cari(g.referensi, "Referensi");
  if (kerja === "lihat") console.log(JSON.stringify({ ...r, rasio: F.rasio(r), skor: F.skor(r), bedahan: new Alat(papan.berkas).bedahan(r) }, null, 2));
  else if (kerja === "ubah") console.log(baris(simpan(F.ubahReferensi(g, r.id, uraikan(sisa, { teks, lama: r, nilai: true }))).referensi.find((x) => x.id === r.id)));
  else if (kerja === "hapus") { simpan(F.hapusReferensi(g, r.id)); console.log(`${r.id} dihapus. Cadangan sebelumnya ada di ${gudang.folderCadangan}`); }
  else if (kerja === "bedah") {
    const alat = new Alat(papan.berkas);
    alat.bedahReferensi(r);
    await alat.menunggu;
    const { ok, hasil } = alat.kerja;
    if (!ok) throw new Gagal("alat", hasil.baris.join(" "));
    // Bedah bisa beberapa menit, jadi isi terbaru dibaca lagi sebelum disimpan.
    const kini = gudang.baca();
    const lama = kini.papan.referensi.find((x) => x.id === r.id);
    if (!lama) throw new Gagal("tidak-sah", `Referensi ${r.id} sudah dihapus.`);
    const isi = F.dariBedah(lama, hasil);
    if (Object.keys(isi).length) gudang.simpan(F.ubahReferensi(kini.papan, r.id, isi), kini.rev, "agen");
    console.log(`${r.id} selesai dibedah. ${Object.keys(isi).length ? `Terisi: ${Object.keys(isi).join(", ")}.` : "Tidak ada isian kosong yang bisa diisi."}\nLihat isinya: node papan.mjs referensi lihat ${r.id}`);
  } else {
    const p = papan.baca();
    if (F.terpakai(r, p.papan)) throw new Gagal("tidak-sah", `${r.id} sudah dipakai di ${r.kartu}.`);
    let isi;
    try { isi = F.isiKartu(r); } catch (e) { throw new Gagal("tidak-sah", e.message); }
    const h = tambah(p.papan, kartuBaru(isi));
    papan.simpan(h.papan, p.rev, "agen");
    simpan(F.ubahReferensi(g, r.id, { kartu: h.id, dipilih: hariIni }));
    console.log(`${h.id} dibuat dari ${r.id}: ${r.judul}`);
  }
}
