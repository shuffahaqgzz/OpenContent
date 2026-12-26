#!/usr/bin/env node
// Perintah untuk agen dan terminal. Memakai aturan dan cadangan yang sama dengan halaman papan.
import { CEK, FORMAT, PILAR, kartuBaru, STATUS, hapus, keTanggal, pindah, tambah, ubah } from "./public/aturan.js";
import { Gagal, lokasiBawaan, Simpanan } from "./lib/simpan.mjs";

const BANTUAN = `Pakai:
  node papan.mjs daftar [status]
  node papan.mjs lihat "#06"
  node papan.mjs tambah judul="..." pilar=3 format=Carousel sumber="..."
  node papan.mjs ubah "#06" status=siap tanggal=2026-12-28 brief=ya visual=ya caption=ya
  node papan.mjs hapus "#06"

Isian: judul, pilar (1-6), format (${FORMAT.join(" | ")}), status (${STATUS.map((s) => s.id).join(" | ")}),
tanggal (tahun-bulan-hari, kosong untuk menghapus), sumber, folder, catatan,
brief/visual/caption untuk carousel, naskah/rekam/edit/caption untuk Reels (ya | tidak),
tautan (alamat postingan), saves/shares/dm (angka, isi ketiganya), ulang (ya | tidak)`;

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
    } else if (["judul", "format", "status", "tanggal", "sumber", "folder", "catatan", "ulang", "tautan"].includes(f)) isi[f] = v;
    else throw new Gagal("tidak-sah", `Isian "${f}" tidak dikenal.`);
  }
  return isi;
}

const baris = (k) => `${k.id}  ${k.status.padEnd(10)}  ${k.tanggal || "tanpa tgl "}  ${PILAR.find((p) => p.id === k.pilar).pendek.padEnd(11)}  ${k.judul}`;

try {
  const [perintah, ...arg] = process.argv.slice(2);
  const s = new Simpanan(lokasiBawaan());
  const { rev, papan } = perintah && perintah !== "bantuan" ? s.baca() : {};
  const cari = (id) => papan.kartu.find((k) => k.id === id) ?? (() => { throw new Gagal("tidak-sah", `Kartu ${id ?? ""} tidak ada.`); })();
  if (perintah === "daftar") {
    if (arg[0] && !STATUS.some((x) => x.id === arg[0])) throw new Gagal("tidak-sah", `Status "${arg[0]}" tidak dikenal.`);
    console.log(papan.kartu.filter((k) => !arg[0] || k.status === arg[0]).map(baris).join("\n") || "Kosong.");
  } else if (perintah === "lihat") console.log(JSON.stringify(cari(arg[0]), null, 2));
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
  } else if (perintah === "hapus") { cari(arg[0]); s.simpan(hapus(papan, arg[0]), rev, "agen"); console.log(`${arg[0]} dihapus. Cadangan sebelumnya ada di ${s.folderCadangan}`); }
  else console.log(BANTUAN);
} catch (e) {
  if (!(e instanceof Gagal)) throw e;
  console.error(`Gagal: ${e.message}`);
  for (const d of e.detail?.slice(1) ?? []) console.error(`  ${d}`);
  process.exitCode = 1;
}
