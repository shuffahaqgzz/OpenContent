// Data karangan untuk versi contoh. Bukan rencana konten BeginNerd.
import { gudangKosong, KRITERIA, tambahAkun, tambahReferensi } from "./flsr.js";
import { catatMinggu, kartuBaru, papanKosong, seninDari, tambah, tambahHari } from "./aturan.js";

export function papanContoh(hariIni) {
  const senin = seninDari(hariIni);
  const h = (n) => tambahHari(senin, n);
  const semua = { brief: true, visual: true, caption: true };
  const papan = [
    { judul: "Contoh: 5 aplikasi catatan gratis buat mahasiswa", pilar: 3, status: "tayang", tanggal: h(-14), cek: semua, hasil: { tayangan: 5200, saves: 48, shares: 12, dm: 3 }, ulang: "ya" },
    { judul: "Contoh: Cara cek password lo pernah bocor", pilar: 2, status: "tayang", tanggal: h(-5), cek: semua },
    { judul: "Contoh: Rapikan folder Download otomatis", pilar: 5, status: "siap", tanggal: h(7), cek: semua, sumber: "https://example.com/rapikan-download" },
    { judul: "Contoh: Bikin server rumahan dari laptop lama", pilar: 4, format: "Reels", status: "dikerjakan", tanggal: h(9), cek: { naskah: true }, catatan: "Rekam layar waktu pemasangan." },
    { judul: "Contoh: Belajar prompt dari nol dalam 10 menit", pilar: 1, format: "Carousel atau Reels" },
    { judul: "Contoh: 3 lab gratis buat latihan jaringan", pilar: 6 },
    { judul: "Contoh: Pindah dari spreadsheet ke database", pilar: 5 },
    { judul: "Contoh: Bedanya VPN, proxy, dan DNS", pilar: 4 },
  ].reduce((p, isi) => tambah(p, { ...isi, cek: { ...kartuBaru().cek, ...isi.cek } }).papan, papanKosong());
  return catatMinggu(papan, h(-14), { kunjungan: 210, pengikut: 34, channel: 5 });
}

export function gudangContoh(hariIni) {
  const nilai = (...n) => Object.fromEntries(KRITERIA.map((k, i) => [k.id, n[i] ?? null]));
  const akun = [
    { nama: "@contoh.linux", pilar: 4, rata: 9000, dicek: tambahHari(hariIni, -3) },
    { nama: "Contoh Keamanan", platform: "YouTube", pilar: 2, rata: 21000, dicek: tambahHari(hariIni, -41) },
  ].reduce((g, isi) => tambahAkun(g, isi).gudang, gudangKosong());
  return [
    { judul: "Contoh: Laptop lama jadi server rumahan", akun: "@contoh.linux", pilar: 4, format: "Reels", angka: 61000, rata: 9000, hook: "Laptop ini mau dibuang. Sekarang dia nyimpen semua foto keluarga gue.", bentuk: "Video 41 detik, rekam layar dan tangan", masalah: "Bayar penyimpanan awan tiap bulan", pola: "Buka dengan barang yang dianggap tidak berguna, lalu tunjukkan hasilnya sebelum caranya.", nilai: nilai(2, 2, 1, 2), pembeda: "Pakai laptop RAM 4 GB dan tunjukkan pemakaian listriknya sebulan." },
    { judul: "Contoh: Tiga setelan browser yang lupa dimatikan", akun: "Contoh Keamanan", platform: "YouTube", pilar: 2, angka: 78000, rata: 21000, hook: "Setelan nomor dua ini nyala dari pabriknya.", pola: "Daftar pendek, yang paling mengejutkan ditaruh di tengah.", nilai: nilai(2, 2, 2, 1) },
    { judul: "Contoh: Rilis baru alat otomatisasi", platform: "Lainnya", pilar: 5, tautan: "https://example.com/rilis" },
  ].reduce((g, isi) => tambahReferensi(g, isi).gudang, akun);
}
