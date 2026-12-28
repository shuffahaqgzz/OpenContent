import { skor } from "./flsr.js";

// Nama berkas juga membedakan dua salinan yang dibuat pada milidetik yang sama.
export function jamVersi({ nama, jam }) {
  const m = /-(\d{2})(\d{2})(\d{2})-(\d{3})(?:-(\d+))?\.json$/.exec(nama);
  return m ? `${m[1]}.${m[2]}.${m[3]},${m[4]}` + (m[5] ? ` · salinan ${m[5]}` : "") : jam;
}

// Arah perbandingan selalu dari isi sekarang ke isi setelah pemulihan.
// Kirim penanda dan nama bidang saja, tanpa menyalin catatan dari setiap versi.
export function perubahanVersi(sekarang, tujuan) {
  if (!sekarang) return null;
  const hasil = [];
  const sama = (a, b) => a === b || Boolean(a && b && typeof a === "object" && typeof b === "object"
    && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => Object.hasOwn(b, k) && sama(a[k], b[k])));
  function banding(pengenal, awal, akhir) {
    if (!awal || !akhir) hasil.push({ id: pengenal, aksi: awal ? "dihapus" : "ditambahkan" });
    else {
      const bidang = [...new Set([...Object.keys(awal), ...Object.keys(akhir)])].filter((k) => !sama(awal[k], akhir[k]));
      if (bidang.length) hasil.push({ id: pengenal, aksi: "diubah", bidang });
    }
  }
  for (const bagian of tujuan.kartu ? ["kartu"] : ["referensi", "akun"]) {
    const dulu = new Map(sekarang[bagian].map((x) => [x.id, x]));
    const nanti = new Map(tujuan[bagian].map((x) => [x.id, x]));
    for (const id of new Set([...dulu.keys(), ...nanti.keys()])) banding(id, dulu.get(id), nanti.get(id));
    const urutan = (a, b) => [...a.keys()].filter((id) => b.has(id)).join();
    if (urutan(dulu, nanti) !== urutan(nanti, dulu)) hasil.push({ id: "Urutan " + bagian, aksi: "diubah" });
  }
  if (tujuan.kartu) {
    for (const t of new Set([...Object.keys(sekarang.mingguan), ...Object.keys(tujuan.mingguan)])) {
      banding("Minggu " + t, sekarang.mingguan[t], tujuan.mingguan[t]);
    }
  }
  return hasil;
}

// Satu perhitungan untuk cadangan otomatis di server dan file yang dipilih di browser.
export function ringkasan(data) {
  if (Array.isArray(data.referensi)) return {
    Referensi: data.referensi.length,
    "Akun pantauan": data.akun.length,
    "Sudah dinilai": data.referensi.filter((r) => skor(r).lengkap).length,
  };
  return {
    Konten: data.kartu.length,
    Terjadwal: data.kartu.filter((k) => k.tanggal && k.status !== "tayang").length,
    "Siap tayang": data.kartu.filter((k) => k.status === "siap").length,
    Tayang: data.kartu.filter((k) => k.status === "tayang").length,
  };
}
