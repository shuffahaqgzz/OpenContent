// Satu-satunya jalan membaca dan menulis file papan dan file referensi.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bandingkan, naikkan, papanKosong, periksaPapan } from "../public/aturan.js";
import { bandingkanGudang, gudangKosong, periksaGudang } from "../public/flsr.js";
import { perubahanVersi, ringkasan } from "../public/ringkasan.js";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RIWAYAT_MAKS = 1000;
const CADANGAN_BARU = 30;
const CADANGAN_HARI = 60;
const cadanganUntuk = (awalan) => new RegExp(`^${awalan}-(\\d{4}-\\d{2}-\\d{2})-(\\d{6})-(\\d{3})(?:-(\\d+))?\\.json$`);

// Dua file dengan penjagaan yang sama. Referensi terpisah supaya susunan papan.json tidak perlu berubah.
const PAPAN = { awalan: "papan", sebut: "papan", kosong: papanKosong, naikkan, periksa: periksaPapan, bandingkan, jumlah: (p) => p.kartu.length };
export const REFERENSI = { awalan: "referensi", sebut: "referensi", kosong: gudangKosong, naikkan: (g) => g, periksa: periksaGudang, bandingkan: bandingkanGudang, jumlah: (g) => g.referensi.length };

export class Gagal extends Error {
  constructor(kode, pesan, detail) { super(pesan); this.kode = kode; this.detail = detail; }
}

export function lokasiBawaan(env = process.env) {
  if (env.PAPAN_DATA) return path.resolve(env.PAPAN_DATA);
  const konten = path.resolve(AKAR, "..", "..", "konten");
  return fs.existsSync(path.join(konten, "posts")) ? path.join(konten, "papan.json") : path.join(AKAR, "data", "papan.json");
}

const dua = (n) => String(n).padStart(2, "0");
function cap(d) {
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}-${dua(d.getHours())}${dua(d.getMinutes())}${dua(d.getSeconds())}-${String(d.getMilliseconds()).padStart(3, "0")}`;
}

// Antivirus dan sinkronisasi di Windows kadang mengunci file sebentar.
function gantiNama(dari, ke) {
  for (let coba = 1; ; coba += 1) {
    try { return fs.renameSync(dari, ke); } catch (e) {
      if (coba === 5 || !["EPERM", "EBUSY", "EACCES"].includes(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * coba);
    }
  }
}

export const berkasReferensi = (berkasPapan) => path.join(path.dirname(path.resolve(berkasPapan)), "referensi.json");

export class Simpanan {
  constructor(berkas, { jam = () => new Date(), jenis = PAPAN } = {}) {
    this.berkas = path.resolve(berkas);
    this.jenis = jenis;
    this.namaCadangan = cadanganUntuk(jenis.awalan);
    this.folderCadangan = path.join(path.dirname(this.berkas), "papan-cadangan");
    this.jam = jam;
  }

  #urai(teks) {
    let data;
    try { data = this.jenis.naikkan(JSON.parse(teks)); } catch { throw new Gagal("rusak", `File ${this.jenis.sebut} rusak dan tidak bisa dibaca.`); }
    const salah = this.jenis.periksa(data);
    if (salah.length) throw new Gagal("rusak", `Isi file ${this.jenis.sebut} tidak sesuai.`, salah);
    return data;
  }

  #mentah() {
    try { return fs.readFileSync(this.berkas, "utf8").replace(/^\uFEFF/, ""); }
    catch (e) { if (e.code === "ENOENT") return null; throw e; }
  }

  static rev(teks) { return teks === null ? "belum-ada" : createHash("sha256").update(teks).digest("hex").slice(0, 16); }

  baca() {
    const teks = this.#mentah();
    if (teks === null) {
      if (this.cadangan().length) throw new Gagal("hilang", `File ${this.jenis.sebut} tidak ada, tapi cadangannya masih ada.`);
      return { rev: "belum-ada", papan: this.jenis.kosong() };
    }
    return { rev: Simpanan.rev(teks), papan: this.#urai(teks) };
  }

  simpan(papan, rev, oleh = "papan") {
    const salah = this.jenis.periksa(papan);
    if (salah.length) throw new Gagal("tidak-sah", salah[0], salah);
    const lama = this.baca(); // file rusak atau hilang berhenti di sini, tidak ditimpa
    if (lama.rev !== rev) throw new Gagal("bentrok", `Isi ${this.jenis.sebut} sudah berubah di tempat lain.`);
    return this.#tulis(papan, lama.papan, oleh);
  }

  #tulis(papan, lama, oleh, tambahan = []) {
    const pada = this.jam().toISOString();
    const aksi = [...tambahan, ...this.jenis.bandingkan(lama, papan)];
    // Riwayat dan nomor terakhir dijaga di sini, bukan dari kiriman halaman.
    const baru = {
      ...papan,
      idTerakhir: Math.max(papan.idTerakhir, lama.idTerakhir),
      riwayat: [...lama.riwayat, ...aksi.map((a) => ({ pada, oleh, ...a }))].slice(-RIWAYAT_MAKS),
    };
    const teks = `${JSON.stringify(baru, null, 2)}\n`;
    fs.mkdirSync(path.dirname(this.berkas), { recursive: true });
    this.#cadangkan();
    const sementara = `${this.berkas}.${process.pid}.tmp`;
    try {
      fs.writeFileSync(sementara, teks, "utf8");
      gantiNama(sementara, this.berkas);
    } finally { fs.rmSync(sementara, { force: true }); }
    this.#cadangkan();
    return { rev: Simpanan.rev(teks), papan: baru };
  }

  // Dipanggil sebelum dan sesudah menulis: cadangan terbaru selalu sama dengan isi sekarang,
  // dan perubahan yang dibuat langsung di file juga ikut tersimpan.
  #cadangkan() {
    const kini = this.#mentah();
    if (kini === null) return;
    const terbaru = this.#namaCadangan().at(-1);
    if (terbaru && this.#bacaCadangan(terbaru) === kini) return;
    fs.mkdirSync(this.folderCadangan, { recursive: true });
    const dasar = `${this.jenis.awalan}-${cap(this.jam())}`;
    let nama = `${dasar}.json`;
    for (let i = 1; fs.existsSync(path.join(this.folderCadangan, nama)); i += 1) nama = `${dasar}-${i}.json`;
    fs.copyFileSync(this.berkas, path.join(this.folderCadangan, nama));
    this.#rapikan();
  }

  // Simpan 30 cadangan terbaru, ditambah satu cadangan pertama per hari untuk 60 hari.
  #rapikan() {
    const semua = this.#namaCadangan();
    const pakai = new Set(semua.slice(-CADANGAN_BARU));
    const perHari = new Map();
    for (const n of semua) { const h = this.namaCadangan.exec(n)[1]; if (!perHari.has(h)) perHari.set(h, n); }
    for (const n of [...perHari.values()].slice(-CADANGAN_HARI)) pakai.add(n);
    for (const n of semua) if (!pakai.has(n)) fs.rmSync(path.join(this.folderCadangan, n));
  }

  #namaCadangan() {
    let isi = [];
    try { isi = fs.readdirSync(this.folderCadangan); } catch (e) { if (e.code !== "ENOENT") throw e; }
    const urut = (n) => { const m = this.namaCadangan.exec(n); return `${m[1]}${m[2]}${m[3]}${String(m[4] ?? 0).padStart(6, "0")}`; };
    return isi.filter((n) => this.namaCadangan.test(n)).sort((a, b) => urut(a).localeCompare(urut(b)));
  }

  #bacaCadangan(nama) { return fs.readFileSync(path.join(this.folderCadangan, nama), "utf8").replace(/^\uFEFF/, ""); }

  cadangan() {
    const kini = this.#mentah();
    let asal = null;
    if (kini !== null) {
      try { asal = this.#urai(kini); } catch (e) { if (!(e instanceof Gagal)) throw e; }
    }
    return this.#namaCadangan().reverse().map((nama) => {
      const m = this.namaCadangan.exec(nama);
      const teks = this.#bacaCadangan(nama);
      let rincian = null;
      let perubahan = null;
      let jumlah = null;
      let terakhir = "";
      try {
        const p = this.#urai(teks);
        rincian = ringkasan(p);
        perubahan = perubahanVersi(asal, p);
        jumlah = this.jenis.jumlah(p);
        const r = p.riwayat.at(-1);
        if (r) terakhir = `${r.id} ${r.aksi}`.trim();
      } catch { /* ditandai tidak terbaca */ }
      return { nama, tanggal: m[1], jam: `${m[2].slice(0, 2)}.${m[2].slice(2, 4)}`, jumlah, rincian, perubahan,
        versi: Simpanan.rev(teks), terakhir, sekarang: teks === kini };
    });
  }

  revisi() { return Simpanan.rev(this.#mentah()); }

  pulihkan(nama, versi) {
    if (typeof nama !== "string" || !this.namaCadangan.test(nama)) throw new Gagal("tidak-sah", "Nama cadangan tidak dikenal.");
    let teks;
    try { teks = this.#bacaCadangan(nama); }
    catch { throw new Gagal("tidak-sah", "Cadangan itu tidak ditemukan."); }
    if (versi !== undefined && versi !== Simpanan.rev(teks)) throw new Gagal("bentrok", "Cadangan sudah berubah. Tinjau ulang sebelum memulihkan.");
    return this.gantiSemua(this.#urai(teks), `pulihkan ${nama}`);
  }

  // Dipakai untuk pulihkan: boleh jalan walau file sekarang rusak, dan file rusaknya ikut dicadangkan.
  gantiSemua(kiriman, alasan, oleh = "papan") {
    const papan = this.jenis.naikkan(kiriman);
    const salah = this.jenis.periksa(papan);
    if (salah.length) throw new Gagal("tidak-sah", salah[0], salah);
    let lama;
    try { lama = this.baca().papan; } catch (e) {
      if (!(e instanceof Gagal)) throw e;
      lama = { ...papan };
    }
    return this.#tulis(papan, lama, oleh, [{ id: "", aksi: alasan }]);
  }
}
