# OpenContent

Papan konten mingguan buat kreator yang kerja sendiri. Atur jadwal, baca brief, cek bahan unggah, dan catat hasil di laptop. Tanpa akun atau database online.

*A local-first weekly content board for one creator. Plain HTML/CSS/JS and a small Node.js server, no dependencies. The interface and docs are in Indonesian.*

[![Uji](https://github.com/shuffahaqgzz/OpenContent/actions/workflows/uji.yml/badge.svg)](https://github.com/shuffahaqgzz/OpenContent/actions/workflows/uji.yml) [![Lisensi MIT](https://img.shields.io/badge/lisensi-MIT-24292f)](LICENSE)

**[Coba di browser](https://shuffahaqgzz.github.io/OpenContent/)** · [Mulai di laptop](#mulai-di-laptop) · [Lihat semua halaman](#halaman-dan-tangkapan-layar) · [Riwayat versi](CHANGELOG.md)

![Papan OpenContent dengan tiga jadwal tayang, satu konten siap tayang, dan empat ide yang belum terjadwal](docs/gambar/papan.png)

Versi terbaru, **[OpenContent v0.4.0](https://github.com/shuffahaqgzz/OpenContent/releases/tag/v0.4.0)**, dirilis pada 28 Desember 2026. Lo bisa mencoba desain baru di [demo online](https://shuffahaqgzz.github.io/OpenContent/) atau lewat [demo lokal](#versi-contoh).

Di versi ini, lo bisa beralih antara daftar dan Kanban, membaca brief per kartu, memeriksa slide beserta alt text, dan membandingkan cadangan sebelum memulihkan data. [Lihat semua perubahan](CHANGELOG.md).

## Mulai di laptop

Pasang [Node.js](https://nodejs.org) 22 atau lebih baru, lalu jalankan perintah berikut di terminal.

```bash
git clone https://github.com/shuffahaqgzz/OpenContent.git
cd OpenContent
npm start
```

Di Windows, lo juga bisa klik dua kali `Buka Papan.cmd` untuk menjalankan papan. Tidak perlu `npm install`. Biarkan terminal terbuka selama papan dipakai. Kalau browser tidak terbuka otomatis, buka alamat yang tertera di terminal, biasanya `http://127.0.0.1:4178/`.

### Kalau lo sudah pakai v0.3.0

Format `papan.json` dan `referensi.json` tetap sama. Data lokal yang valid bisa langsung dipakai tanpa migrasi. Setelah memperbarui kode, mulai ulang server agar miniatur slide dan perbandingan cadangan aktif. Kalau tampilan lama masih muncul atau halaman berhenti di “Memuat papan…”, muat ulang tanpa cache dengan **Ctrl+Shift+R** di Windows.

### Jadwalkan konten pertama

1. Klik **Tambah ide**. Isi judul, pilar, dan format. Kosongkan tanggal dan klik **Simpan** supaya kartu masuk ke antrean **Belum terjadwal**.
2. Pilih **Isi slot ini** di jadwal mingguan, lalu **Pakai** di samping ide tadi. Klik judul di jadwal untuk membuka **Detail kartu**.
3. Cek brief dan daftar tugas. Kalau bahan sudah siap, unggah sendiri ke Instagram. OpenContent tidak masuk ke akun atau mengunggah otomatis.
4. Setelah postingan terlihat, buka **Detail kartu → Edit kartu**. Pilih **Status → Tayang**, periksa **Tanggal tayang**, lalu klik **Simpan**. Kalau lo sedang di **Bahan**, gunakan **Tandai tayang**, cek tanggal, centang konfirmasi, lalu klik **Tandai sudah tayang**.
5. Setelah 72 jam dari waktu unggah, pilih **Catat hasil** di Papan. Lihat [angka yang perlu diisi](#setelah-tayang).

Jadwal bawaan mengikuti target [BeginNerd](https://github.com/shuffahaqgzz/BeginNerd) untuk tiga konten per minggu pada Senin, Rabu, dan Jumat. Lo bisa [mengubah jadwal dan pilar](#sesuaikan).

## Halaman dan tangkapan layar

Klik nama halaman untuk membuka gambar ukuran penuh. Semua gambar memakai data contoh, termasuk isi kartu, angka performa, status alat, dan riwayat cadangan.

| Bagian | Halaman | Yang bisa lo lakukan |
|---|---|---|
| Perencanaan | [Papan](docs/gambar/papan.png) | Cek jadwal minggu ini dan saring antrean berdasarkan pilar atau tanggal. Di [Kanban](docs/gambar/kanban.png), seret kartu antarstatus atau ubah urutan ide. |
| | [Kalender](docs/gambar/kalender.png) | Pilih tanggal untuk melihat isi pekannya. Pindahkan kartu yang belum tayang dengan menyeret judul atau lewat **Geser jadwal**. |
| Riset | [Inbox](docs/gambar/inbox.png) | Cari bahan RSS dari [Karakeep](https://github.com/karakeep-app/karakeep), baca ringkasannya, lalu simpan sebagai ide atau referensi. |
| | [Referensi](docs/gambar/referensi.png) | Catat akun pantauan, bandingkan performa dengan rata-rata akun, lalu cari pola berdasarkan judul, pilar, atau rasio. |
| | [Sortir](docs/gambar/sortir.png) | Nilai kandidat dengan FLSR, tulis pembeda, dan tinjau tiga teratas sebelum membuat kartu. |
| Produksi | [Detail kartu](docs/gambar/detail-kartu.png) | Baca ringkasan, brief, outline per slide, dan sumber yang tersedia. Lihat skor FLSR dan langkah berikutnya. |
| | [Bahan](docs/gambar/bahan.png) | Periksa slide dan teks unggahan, atau siapkan Reels dari rekaman. Setelah unggah, pilih **Tandai tayang** untuk mencatat tanggal dan tautan opsional. |
| | [Video](docs/gambar/video.png) | Bandingkan 34 gaya cahaya, lihat posisi lampu dan prompt video AI, pakai teleprompter, atau salin perintah untuk alat grafis dan animasi. |
| Evaluasi | [Hasil](docs/gambar/hasil.png) | Pantau target 12 konten. Urutkan berdasarkan tayangan, saves, shares, DM, atau **Saves + shares**. Bandingkan per minggu, pilar, dan format. |
| Sistem | [Alat](docs/gambar/alat.png) | Cari alat produksi berdasarkan nama atau fungsi. Buka **Perlu dicek** untuk melihat kendala dan langkah berikutnya. |
| | [Cadangan](docs/gambar/cadangan.png) | Unduh data, bandingkan versi, dan tinjau perubahan sebelum memulihkan papan atau referensi. |

Di [layar sempit](docs/gambar/papan-ponsel.png), geser menu atas atau buka **Semua halaman**.

**Folder kerja** diperlukan untuk membaca bahan produksi, menjalankan skrip lokal, dan mengambil isi Inbox. Template, skrip render, dan sambungan Karakeep tidak ikut di repo ini. Lihat [susunan folder dan alat produksi](docs/ALAT-PRODUKSI.md). Lo tetap bisa merencanakan konten, menilai referensi secara manual, dan mencatat hasil tanpa folder itu.

## Dari referensi sampai jadi kartu

OpenContent memakai FLSR (Finding, Listing, Sorting, Recreating), metode dari Oka Pangestu (BukanCumaPosting).

1. **Finding.** Catat akun pantauan dan rata-rata performanya, atau simpan bahan dari Inbox ke Referensi.
2. **Listing.** Isi angka konten, hook, dan pola. Misalnya, 36.000 tayangan dibanding rata-rata 9.000 berarti 4×. Kalau reel-read tersedia, lo bisa membedah tautan Instagram, YouTube, dan TikTok untuk mengisi bagian yang masih kosong.
3. **Sorting.** Beri nilai 0–2 untuk pilar, bukti, kemudahan pengerjaan, dan pembeda. Lengkapi keempatnya agar skor final muncul. Skor performa otomatis bernilai 0 jika rasio belum tersedia atau di bawah 3×, 1 untuk 3× hingga kurang dari 5×, dan 2 mulai 5×. Kandidat lolos kalau totalnya minimal **7/10** dan nilai pilar, bukti, serta pembeda masing-masing di atas 0.
4. **Recreating.** Pilih kandidat dari **Tiga teratas** dan tulis satu kalimat pembeda. Klik **Jadikan kartu** untuk meninjau judul, pilar, format, pola, dan pembeda. Klik **Batal** untuk kembali ke penilaian atau **Buat kartu** untuk menyimpan ide di **Papan → Daftar → Belum terjadwal**. Kalau template brief mendukungnya, pola dan pembeda ikut masuk ke `brief.md` saat folder kerja disiapkan.

Aturan skor ini khusus OpenContent dan bisa lo ubah di [public/flsr.js](public/flsr.js). Pakai ulang polanya dan buat sendiri tulisan, gambar, atau videonya.

## Dari brief ke bahan unggah

**Detail kartu** menampilkan bagian yang tersedia dari catatan dan referensi terkait. Di **Ringkasan**, judul riset tetap bisa lo lihat meski judul publik sudah berubah.

<details>
<summary>Contoh format Catatan untuk menampilkan Brief, Outline, dan Sumber</summary>

Di **Edit kartu**, tulis judul setiap bagian di baris terpisah. Nomori slide secara berurutan mulai dari 1. Untuk mencobanya, tempel teks berikut di kolom **Catatan** pada kartu baru.

```text
Hook
Kalau aplikasi catatan lo tutup besok, tulisan lo masih bisa dibaca?

Pola FLSR
Tunjukkan satu uji sederhana, lalu bandingkan hasilnya dengan catatan asli.

Pembeda
Uji daftar, tautan, dan gambar dalam satu catatan.

Outline carousel
1. Pilih satu catatan
Cari catatan yang punya daftar, tautan, dan gambar.
2. Ekspor ke Markdown
Simpan file .md dan folder lampirannya berdampingan.
3. Buka di editor lain
Periksa teks, tautan, dan gambar tanpa membuka aplikasi asal.

Sumber resmi
https://commonmark.org/help/
```

</details>

### Carousel

Buka **Bahan** dari kartu yang sudah punya folder produksi. Pakai tombol panah kiri dan kanan untuk berpindah slide, atau pilih **Perbesar** untuk memeriksa detail. Salin caption, komentar sematan, dan alt text dari `brief.md`. Saat tab **Alt text** terbuka, teksnya mengikuti slide yang dipilih.

![Bahan untuk satu carousel dengan enam slide, pratinjau sampul, panel caption, dan tombol Tandai tayang](docs/gambar/bahan.png)

### Reels

Taruh rekaman MP4, MOV, atau WebM di folder kontennya, lalu buka **Bahan**.

1. Baca naskah dari `brief.md` di teleprompter dan cek perkiraan waktu baca per bagian.
2. Periksa ukuran, durasi, suara, dan metadata rekaman. Pilih satu frame untuk sampul.
3. Kalau pakai subtitle, periksa dan betulkan teksnya sebelum merakit video.
4. Rakit `out/reels-siap.mp4` dengan resolusi 1080×1920, suara sekitar -14 LUFS, dan subtitle di zona aman. Proses ini membuang metadata dari hasil akhir dan menjaga rekaman asli tetap utuh.

Perakitan di laptop butuh [FFmpeg](https://ffmpeg.org). Subtitle otomatis memakai Whisper dan suara sementara memakai Piper. Lihat [panduan alat produksi](docs/ALAT-PRODUKSI.md) untuk menyiapkannya.

## Setelah tayang

Di **Papan → Catat hasil**, isi **Saves**, **Shares**, dan **DM masuk** untuk satu postingan. Hanya **Tayangan** yang boleh kosong. Kalau salah satu angka wajib belum diketahui, tunda pencatatan. Isi `0` hanya kalau nilainya memang nol.

Di **Hasil → Peringkat**, klik judul untuk melihat rincian satu postingan. Pilih **Kirim ke Referensi** untuk mempelajari polanya lagi atau **Jadikan ide Reels** kalau format asalnya selain Reels.

Untuk angka akun, pilih minggu yang sesuai di **Hasil**, lalu klik **Catat angka mingguan**. Isi **Kunjungan profil**, **Pengikut baru**, dan **Masuk channel** untuk periode Senin–Minggu itu.

## Data dan cadangan

Papan dan hasil tersimpan di `papan.json`. Referensi dan akun pantauan tersimpan di `referensi.json`. Lokasi bawaan untuk instalasi mandiri ada di `data/` yang diabaikan Git. Kalau memakai folder produksi atau `PAPAN_DATA`, cek lokasi aktif di halaman **Cadangan**. [Rincian lokasi dan format data](docs/DATA.md).

OpenContent membuat cadangan otomatis setiap kali data berubah. Selain 30 versi terbaru, OpenContent menyimpan salinan pertama setiap hari hingga 60 hari pencadangan. Sesekali unduh kedua file lewat **Cadangan** dan simpan di luar laptop. File JSON tidak memuat slide atau rekaman, jadi cadangkan file produksi secara terpisah.

### Memulihkan satu versi

1. Di **Cadangan**, pilih **Papan** atau **Referensi**. Klik versi di **Riwayat otomatis** atau pilih **Pulihkan dari file** untuk membuka JSON yang pernah diunduh.
2. Bandingkan kolom **Sekarang** dan **Cadangan**. Cek nomor kartu atau referensi serta bagian yang akan berubah, ditambahkan, atau dihapus.
3. Pilih **Tinjau pemulihan**. Centang konfirmasi dan lanjutkan hanya kalau versinya sudah benar. Kalau data berubah saat ditinjau, periksa ulang dulu.

Memulihkan papan tidak ikut memulihkan referensi, begitu juga sebaliknya.

## Sesuaikan

Atur nama pilar, hari tayang, dan target jumlah konten di bagian atas [public/aturan.js](public/aturan.js) lewat `PILAR`, `JADWAL`, dan `TUJUAN`. Jalankan `npm test` setelah mengubahnya. Sebagian tes memakai pilar bawaan, jadi sesuaikan juga tesnya.

## Untuk agen AI

Jalankan `node papan.mjs` dari folder repo untuk melihat daftar perintah. Pakai CLI supaya isian diperiksa dan perubahan dicadangkan. Hindari menyunting `papan.json` atau `referensi.json` langsung.

```bash
node papan.mjs daftar
node papan.mjs lihat "#06"
node papan.mjs referensi
node papan.mjs sortir
node papan.mjs cahaya
node papan.mjs cahaya rembrandt ucapan="..."
```

Perintah berikut mengubah data. Ganti ID sesuai kartu atau referensi yang dipilih.

```bash
node papan.mjs ubah "#06" status=siap brief=ya visual=ya caption=ya
node papan.mjs referensi kartu R01
```

Untuk Reels, jalankan `node papan.mjs reels "#06" periksa`, lalu ganti `periksa` dengan `transkrip` dan terakhir `rakit`. Baca dan betulkan `subtitle.srt` sebelum merakit.

## Versi contoh

[Demo di GitHub Pages](https://shuffahaqgzz.github.io/OpenContent/) memakai data karangan. Perubahan hilang saat halaman dimuat ulang. Bahan, Inbox, Alat, dan riwayat cadangan lokal memerlukan server di laptop. GitHub sebagai penyedia hosting mencatat alamat IP pengunjung.

File papan yang diunduh dari demo v0.3.0 bisa gagal diimpor karena daftar cek pada beberapa kartu contoh tidak lengkap. Kalau lo hanya perlu data contoh, unduh ulang dari demo terbaru. Simpan file lama kalau ada perubahan yang ingin lo pertahankan.

Untuk mencoba desain dari cabang `main` dengan data contoh, jalankan `python -m http.server 8000 --bind 127.0.0.1 -d public` dari folder repo, lalu buka `http://127.0.0.1:8000/`. Cara ini memerlukan Python dan hanya menyajikan isi folder `public/`.

## Lainnya

- Antarmuka dicoba di Windows 11. [Tes otomatis](.github/workflows/uji.yml) berjalan di Windows dan Ubuntu dengan Node.js 22 dan 24.
- [Keamanan dan cara melapor](SECURITY.md)
- [Panduan kontribusi](CONTRIBUTING.md)
- [Riwayat versi](CHANGELOG.md)
- Alat di halaman Video dibuat orang lain dan tidak ikut di repo ini. Lisensinya tertulis di halaman itu. Daftar nama gaya cahaya terinspirasi [Reels @noa.vegaart](https://www.instagram.com/reel/DhSEb_Uo4en/). Penjelasan, prompt, dan gambarnya dibuat sendiri.
- Kode memakai [lisensi MIT](LICENSE). Font Unbounded, Inter, dan 0xProto memakai SIL Open Font License 1.1. Teksnya ada di `public/font/`. Huruf subtitle di `lib/font/` adalah Inter Bold yang dibuat dari berkas Inter yang sama.
