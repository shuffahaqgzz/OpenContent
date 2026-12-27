#!/usr/bin/env node
// Perintah untuk agen dan terminal. Memakai aturan dan cadangan yang sama dengan halaman papan.
import { CEK, FORMAT, PILAR, kartuBaru, STATUS, hapus, keTanggal, pindah, tambah, ubah } from "./public/aturan.js";
import { CAHAYA, cariCahaya, promptWajah, TAHAN } from "./public/cahaya.js";
import { Alat } from "./lib/alat.mjs";
import { periksaVideo } from "./public/naskah.js";
import { BANTUAN_FLSR, perintahFlsr } from "./lib/perintah-flsr.mjs";
import { berkasReferensi, Gagal, lokasiBawaan, REFERENSI, Simpanan } from "./lib/simpan.mjs";
import { rujukanKartu } from "./public/flsr.js";

const BANTUAN = `Pakai:
  node papan.mjs daftar [status]
  node papan.mjs lihat "#06"
  node papan.mjs tambah judul="..." pilar=3 format=Carousel sumber="..."
  node papan.mjs ubah "#06" status=siap tanggal=2026-12-28 brief=ya visual=ya caption=ya
  node papan.mjs hapus "#06"
  node papan.mjs reels "#06" periksa|transkrip|rakit|suara [video=nama.mp4] [subtitle=tidak]
${BANTUAN_FLSR}
  node papan.mjs cahaya [gaya] [orang="..."] [tempat="..."] [bingkai=dekat|sedang|lebar] [ucapan="..."]

Isian: judul, pilar (1-6), format (${FORMAT.join(" | ")}), status (${STATUS.map((s) => s.id).join(" | ")}),
tanggal (tahun-bulan-hari, kosong untuk menghapus), sumber, folder, catatan,
brief/visual/caption untuk carousel, naskah/rekam/edit/caption untuk Reels (ya | tidak),
tautan (alamat postingan), saves/shares/dm (angka, isi ketiganya), tayangan (angka, boleh kosong), ulang (ya | tidak)`;

function uraikan(arg, lama) {
  const isi = {};
  for (const a of arg) {
    const i = a.indexOf("=");
    if (i < 1) throw new Gagal("tidak-sah", `Tidak dimengerti: ${a}`);
    const [f, v] = [a.slice(0, i), a.slice(i + 1)];
    if (f === "pilar") isi.pilar = Number(v);
    else if (CEK.some((c) => c.id === f)) {
      if (!["ya", "tidak"].includes(v)) throw new Gagal("tidak-sah", `${f} harus ya atau tidak.`);
      isi.cek = { ...kartuBaru().cek, ...lama?.cek, ...isi.cek, [f]: v === "ya" };
    } else if (["saves", "shares", "dm"].includes(f)) {
      isi.hasil = { ...lama?.hasil, ...isi.hasil, [f]: v === "" ? NaN : Number(v) };
    } else if (f === "tayangan") {
      isi.hasil = { ...lama?.hasil, ...isi.hasil, tayangan: v === "" ? undefined : Number(v) };
    } else if (["judul", "format", "status", "tanggal", "sumber", "folder", "catatan", "ulang", "tautan"].includes(f)) isi[f] = v;
    else throw new Gagal("tidak-sah", `Isian "${f}" tidak dikenal.`);
  }
  return isi;
}

const baris = (k) => `${k.id}  ${k.status.padEnd(10)}  ${k.tanggal || "tanpa tgl "}  ${PILAR.find((p) => p.id === k.pilar).pendek.padEnd(11)}  ${k.judul}`;

try {
  const [perintah, ...arg] = process.argv.slice(2);
  const s = new Simpanan(lokasiBawaan());
  const { rev, papan } = perintah && !["bantuan", "cahaya"].includes(perintah) ? s.baca() : {};
  const cari = (id) => papan.kartu.find((k) => k.id === id) ?? (() => { throw new Gagal("tidak-sah", `Kartu ${id ?? ""} tidak ada.`); })();
  if (["referensi", "sortir", "akun"].includes(perintah)) await perintahFlsr(perintah, arg, s, new Simpanan(berkasReferensi(s.berkas), { jenis: REFERENSI }));
  else if (perintah === "cahaya") {
    if (!arg[0]) console.log(CAHAYA.map((c) => `${c.id.padEnd(14)}  ${TAHAN.find((t) => t.id === c.tahan).nama.padEnd(16)}  ${c.arti}`).join("\n"));
    else {
      const c = cariCahaya(arg[0]);
      if (!c) throw new Gagal("tidak-sah", `Gaya cahaya "${arg[0]}" tidak dikenal. Lihat daftarnya dengan: node papan.mjs cahaya`);
      const isi = Object.fromEntries(arg.slice(1).map((a) => { const i = a.indexOf("="); return [a.slice(0, Math.max(i, 0)), a.slice(i + 1)]; }));
      const asing = Object.keys(isi).find((n) => !["orang", "tempat", "bingkai", "ucapan"].includes(n));
      if (asing !== undefined) throw new Gagal("tidak-sah", `Isian "${asing}" tidak dikenal.`);
      console.log(`${c.nama}: ${c.arti}\nCocok untuk: ${c.pakai}\nLampu sungguhan: ${c.lampu}${c.awas ? `\nAwas: ${c.awas}` : ""}\n\n${promptWajah(c, isi)}`);
    }
  } else if (perintah === "daftar") {
    if (arg[0] && !STATUS.some((x) => x.id === arg[0])) throw new Gagal("tidak-sah", `Status "${arg[0]}" tidak dikenal.`);
    console.log(papan.kartu.filter((k) => !arg[0] || k.status === arg[0]).map(baris).join("\n") || "Kosong.");
  } else if (perintah === "lihat") {
    const k = cari(arg[0]);
    let r = null;
    try { r = rujukanKartu(new Simpanan(berkasReferensi(s.berkas), { jenis: REFERENSI }).baca().papan, k.id); } catch (e) { console.error(e.message); }
    console.log(JSON.stringify(r ? { ...k, referensi: { id: r.id, tautan: r.tautan, pola: r.pola, pembeda: r.pembeda } } : k, null, 2));
  }
  else if (perintah === "tambah") {
    const h = tambah(papan, uraikan(arg));
    console.log(baris(s.simpan(h.papan, rev, "agen").papan.kartu.find((k) => k.id === h.id)));
  } else if (perintah === "ubah") {
    const lama = cari(arg[0]);
    const isi = uraikan(arg.slice(1), lama);
    let baru = papan;
    if (isi.status) baru = pindah(baru, lama.id, isi.status, keTanggal(new Date()));
    baru = ubah(baru, lama.id, isi);
    console.log(baris(s.simpan(baru, rev, "agen").papan.kartu.find((k) => k.id === lama.id)));
  } else if (perintah === "reels") {
    const [k, kerja, alat] = [cari(arg[0]), arg[1], new Alat(s.berkas)];
    if (!["periksa", "transkrip", "rakit", "suara"].includes(kerja)) throw new Gagal("tidak-sah", "Pilih periksa, transkrip, rakit, atau suara.");
    const isi = Object.fromEntries(arg.slice(2).map((a) => { const i = a.indexOf("="); return [a.slice(0, Math.max(i, 0)), a.slice(i + 1)]; }));
    const b = alat.bahan(k);
    const nama = isi.video ?? b.video[0];
    if (kerja !== "suara" && !nama) throw new Gagal("alat", "Belum ada video di folder kerja kartu ini.");
    if (kerja !== "suara" && !isi.video && b.video.length > 1) throw new Gagal("alat", `Ada beberapa video. Pilih satu: ${b.video.map((v) => `video="${v}"`).join(" ")}`);
    alat[kerja](k, { nama, subtitle: isi.subtitle ? isi.subtitle === "ya" : b.subtitle !== "" });
    await alat.menunggu;
    const { ok, hasil } = alat.kerja;
    for (const x of hasil.baris) console.log(x);
    for (const x of hasil.periksa ? periksaVideo(hasil.periksa) : []) console.log(`${x.ok ? "baik" : "CEK "}  ${x.nama}: ${x.teks}`);
    if (!ok) process.exitCode = 1;
  } else if (perintah === "hapus") { cari(arg[0]); s.simpan(hapus(papan, arg[0]), rev, "agen"); console.log(`${arg[0]} dihapus. Cadangan sebelumnya ada di ${s.folderCadangan}`); }
  else console.log(BANTUAN);
} catch (e) {
  if (!(e instanceof Gagal)) throw e;
  console.error(`Gagal: ${e.message}`);
  for (const d of e.detail?.slice(1) ?? []) console.error(`  ${d}`);
  process.exitCode = 1;
}
