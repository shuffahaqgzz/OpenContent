// Turunkan tampilan dari catatan. Teks asli tetap utuh untuk editor dan salin.
import { KRITERIA, rasio, skor } from "./flsr.js";

function uraikanOutline(teks) {
  const bagian = [];
  for (const baris of teks.split("\n")) {
    const nomor = /^(\d+)\.\s+(.+)/.exec(baris);
    // Contoh pertanyaan di dalam satu slide juga bisa bernomor 1, 2, dst.
    if (nomor && Number(nomor[1]) === bagian.length + 1) {
      bagian.push({ judul: nomor[2], isi: "" });
    } else if (bagian.length) bagian.at(-1).isi += baris + "\n";
    else if (baris.trim()) return [];
  }
  return bagian.map((b) => ({ ...b, isi: b.isi.trim() }));
}

function bacaBrief(catatan) {
  const teks = catatan.replace(/\r\n?/g, "\n").trim();
  const bagian = {};
  let nama = "awal";
  for (const baris of teks.split("\n")) {
    const cocok = /^(hook|pola(?: FLSR)?|pembeda|fakta per .+|outline(?: carousel)?|skor editorial FLSR\b.*|batasan|sumber resmi|catatan awal)\s*$/i.exec(baris);
    if (cocok) nama = cocok[1].split(" ")[0].toLowerCase();
    if (!cocok || ["skor", "fakta"].includes(nama)) bagian[nama] = (bagian[nama] ?? "") + baris + "\n";
  }
  for (const key of Object.keys(bagian)) bagian[key] = bagian[key].trim();
  const awal = bagian.awal ?? "";
  const judul = /^Brief disetujui[^\n]*\n([^\n]+)/im.exec(awal)?.[1]?.trim();
  const ingat = /^PENGINGAT\s*[•:]\s*([^\n]+)\n([^\n]+)/im.exec(awal);
  const outline = uraikanOutline(bagian.outline ?? "");
  return {
    ...bagian, judul, outline,
    target: /^Target utama\s*[•:]\s*(.+)$/im.exec(awal)?.[1],
    pengingat: ingat && { tanggal: ingat[1], isi: ingat[2], judul: /^cek ulang (?:status )?patch\b/i.test(ingat[2]) ? "Cek ulang patch" : "Pengingat" },
  };
}

function tautanSumber(k, brief, r) {
  const kumpulan = [brief.sumber || k.catatan, k.sumber, r?.tautan].join("\n");
  const hasil = new Set();
  for (const teks of kumpulan.match(/https?:\/\/[^\s<>"']+/gi) ?? []) {
    const alamat = teks.replace(/[.,;)\]]+$/, "");
    if (URL.canParse(alamat)) hasil.add(alamat);
  }
  return [...hasil];
}

function penilaian(brief, r) {
  if (r) {
    const s = skor(r);
    const angka = rasio(r);
    return {
      judul: "Skor FLSR " + r.id,
      nilai: [s.performa, ...KRITERIA.map((c) => r.nilai[c.id])],
      total: s.lengkap ? s.total : null,
      catatan: s.alasan || (angka === null ? "Rasio performa belum tersedia." : "Rasio performa " + angka.toLocaleString("id-ID") + "×."),
    };
  }
  const teks = brief.skor ?? "";
  const nilai = ["performa", "pilar", "bukti", "pengerjaan", "pembeda"].map((n) =>
    Number(new RegExp("\\b" + n + "\\s*:?\\s*([012])\\b", "i").exec(teks)?.[1]));
  const total = Number(/(\d+)\s*\/\s*10\b/.exec(teks)?.[1]);
  if (nilai.reduce((a, b) => a + b, 0) !== total) return null;
  return { judul: "Skor editorial FLSR", nilai, total, catatan: /belum ada rasio/i.test(teks) ? "Rasio performa belum tersedia." : "Dari catatan kartu." };
}

// Judul riset tetap tersimpan pada kartu, termasuk saat judul publik sudah disetujui.
export const judulTampil = (k, brief = bacaBrief(k.catatan || "")) => brief.judul || k.judul;
export { bacaBrief, tautanSumber, penilaian };
