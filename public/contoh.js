// Data karangan untuk versi contoh. Bukan rencana konten BeginNerd.
import { catatMinggu, kartuBaru, papanKosong, seninDari, tambah, tambahHari } from "./aturan.js";

export function papanContoh(hariIni) {
  const senin = seninDari(hariIni);
  const h = (n) => tambahHari(senin, n);
  const semua = { brief: true, visual: true, caption: true };
  const papan = [
    { judul: "Contoh: 5 aplikasi catatan gratis buat mahasiswa", pilar: 3, status: "tayang", tanggal: h(-14), cek: semua, hasil: { saves: 48, shares: 12, dm: 3 }, ulang: "ya" },
    { judul: "Contoh: Cara cek password lo pernah bocor", pilar: 2, status: "tayang", tanggal: h(-5), cek: semua },
    { judul: "Contoh: Rapikan folder Download otomatis", pilar: 5, status: "siap", tanggal: h(7), cek: semua, sumber: "https://example.com/rapikan-download" },
    { judul: "Contoh: Bikin server rumahan dari laptop lama", pilar: 4, format: "Reels", status: "dikerjakan", tanggal: h(9), cek: { naskah: true }, catatan: "Rekam layar waktu pemasangan." },
    { judul: "Contoh: Belajar prompt dari nol dalam 10 menit", pilar: 1, format: "Carousel atau Reels" },
    { judul: "Contoh: 3 lab gratis buat latihan jaringan", pilar: 6 },
    { judul: "Contoh: Pindah dari spreadsheet ke database", pilar: 5 },
    { judul: "Contoh: Bedanya VPN, proxy, dan DNS", pilar: 4 },
  ].reduce((p, isi) => tambah(p, kartuBaru(isi)).papan, papanKosong());
  return catatMinggu(papan, h(-14), { kunjungan: 210, pengikut: 34, channel: 5 });
}
