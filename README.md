# OpenContent

Papan konten mingguan yang jalan di laptop sendiri. Tanpa akun, tanpa database online, tanpa paket tambahan.

*A local-first weekly content board for one creator. Plain HTML/CSS/JS and a small Node.js server, no dependencies. The interface and docs are in Indonesian.*

[![Uji](https://github.com/shuffahaqgzz/OpenContent/actions/workflows/uji.yml/badge.svg)](https://github.com/shuffahaqgzz/OpenContent/actions/workflows/uji.yml) [![Lisensi MIT](https://img.shields.io/badge/lisensi-MIT-24292f)](LICENSE)

**[Coba versi contohnya di browser](https://shuffahaqgzz.github.io/OpenContent/)**. Isinya karangan, dan tidak ada yang disimpan.

![Papan dengan jadwal minggu ini dan empat kolom status](docs/gambar/papan.png)

Dibuat untuk [BeginNerd](https://github.com/shuffahaqgzz/BeginNerd): satu orang, tiga konten Instagram per minggu. Statusnya masih versi awal (0.3.0) dan baru dicoba di Windows 11.

## Mulai

1. Pasang [Node.js](https://nodejs.org) 22 atau lebih baru.
2. Ambil kodenya:
   ```bash
   git clone https://github.com/shuffahaqgzz/OpenContent.git
   cd OpenContent
   ```
3. Jalankan `npm start`. Di Windows bisa juga klik dua kali `Buka Papan.cmd`.

Papan muncul di browser. Biarkan jendela terminalnya terbuka selama papan dipakai. Tidak perlu `npm install`.

## Isinya

| Halaman | Isi | Butuh folder kerja |
|---|---|---|
| Papan | Jadwal Senin, Rabu, Jumat dan empat kolom: Ide, Dikerjakan, Siap tayang, Tayang. Ada pengingat mencatat hasil tiga hari setelah tayang | Tidak |
| Kalender | Satu bulan. Seret konten ke tanggal lain untuk memindah jadwal | Tidak |
| Video | 34 gaya cahaya untuk orang bicara ke kamera, lengkap dengan prompt video AI dan cara menirunya dengan lampu sungguhan. Ada juga teleprompter dan perintah siap tempel untuk sepuluh alat gerak dan animasi | Tidak |
| Referensi | Akun pantauan dan konten orang lain yang terbukti berhasil: rasio performa, hook, pola, dan pembeda versi sendiri | Tidak |
| Sortir | Nilai tiap referensi, lalu jadikan tiga teratas kartu | Tidak |
| Hasil | Hitungan menuju 12 konten, angka per minggu, dan rata-rata per pilar. Angkanya diisi sendiri, dan hasilnya bisa dikirim balik ke Referensi | Tidak |
| Bahan | Carousel: slide, caption, pinned comment, dan alt text, disalin sekali klik. Reels: dari naskah sampai video siap unggah | Ya |
| Inbox | Bahan RSS dari [Karakeep](https://github.com/karakeep-app/karakeep), bisa dijadikan ide | Ya |
| Alat | Status alat produksi di laptop | Ya |

**Folder kerja** adalah folder produksi konten berisi template, skrip render, dan skrip Karakeep. Semua itu **tidak ikut di repo ini**. Susunan yang dibutuhkan ada di [docs/ALAT-PRODUKSI.md](docs/ALAT-PRODUKSI.md). Tanpa folder itu, papan, kalender, dan hasil tetap jalan penuh.

Papan ini tidak mengunggah ke Instagram dan tidak masuk ke akun mana pun.

![Kalender satu bulan](docs/gambar/kalender.png)

## Dari referensi sampai jadi kartu

Alurnya memakai FLSR (Finding, Listing, Sorting, Recreating), metode dari Oka Pangestu (BukanCumaPosting).

1. **Finding:** catat akun pantauan dan rata-rata angkanya, atau simpan bahan dari Inbox jadi referensi.
2. **Listing:** isi angka, hook, dan polanya. Rasio dihitung dari angka konten dibagi rata-rata akunnya. Tautan Instagram, YouTube, dan TikTok bisa dibedah otomatis kalau reel-read terpasang.
3. **Sorting:** beri nilai 0–2 untuk pilar, bukti, kemudahan, dan pembeda. Performa dinilai dari rasionya. Yang lolos bernilai 7 ke atas dari 10, dan pilar, bukti, serta pembeda tidak boleh 0.
4. **Recreating:** jadikan kartu. Pola dan pembedanya ikut tertulis di `brief.md`.

Skor dan batas angkanya buatan papan ini, bukan aturan FLSR. Ubah di bagian atas [public/flsr.js](public/flsr.js). Yang dipakai ulang adalah polanya, bukan kalimat, gambar, atau video orang lain.

## Reels, dari naskah sampai siap unggah

Taruh rekaman (MP4, MOV, atau WebM) di folder kontennya, lalu buka **Bahan** di kartunya.

1. **Naskah** dibaca dari `brief.md`, dengan perkiraan waktu baca per bagian dan teleprompter.
2. **Rekaman** diperiksa: ukuran, durasi, keras suara, serta lokasi dan nama perangkat yang ikut tersimpan. Gambar yang sedang tampil bisa dijadikan sampul.
3. **Subtitle** dibuat dari ucapan, lalu dibetulkan langsung di halaman yang sama.
4. **File siap unggah** dirakit ke `out/reels-siap.mp4`: 1080×1920, suara diratakan ke sekitar -14 LUFS, subtitle ditempel di zona aman, dan data pribadi dihapus. Rekaman aslinya tidak diubah.

Yang wajib hanya [ffmpeg](https://ffmpeg.org). Subtitle otomatis dan suara sementara butuh Python, dan cara memasangnya ada di [docs/ALAT-PRODUKSI.md](docs/ALAT-PRODUKSI.md). Semuanya diproses di laptop.

## Data lo

- Semua tersimpan di dua file, `papan.json` dan `referensi.json`. Lokasinya ditulis di terminal dan di menu **Cadangan**.
- Bawaannya di `data/papan.json`, yang tidak ikut ke git. Lokasi lain: isi variabel `PAPAN_DATA`.
- Tiap perubahan membuat cadangan: 30 terbaru, ditambah satu per hari untuk 60 hari.
- Cadangan itu ada di laptop yang sama. Unduh sesekali lewat menu **Cadangan** dan simpan di tempat lain.

Rinciannya di [docs/DATA.md](docs/DATA.md).

## Sesuaikan

Nama pilar, hari tayang, dan target jumlah konten ada di bagian atas [public/aturan.js](public/aturan.js) (`PILAR`, `JADWAL`, `TUJUAN`). Jalankan `npm test` setelah mengubahnya. Sebagian tes memakai pilar bawaan, jadi ikut disesuaikan.

## Untuk agen AI

```bash
node papan.mjs            # daftar perintah
node papan.mjs daftar
node papan.mjs ubah "#06" status=siap brief=ya visual=ya caption=ya
```

Kerjakan Reels: `node papan.mjs reels "#06" periksa`, lalu `transkrip` dan `rakit`. Baca dan betulkan `subtitle.srt` sebelum merakit.

Referensi: `node papan.mjs referensi` untuk daftarnya, `node papan.mjs sortir` untuk urutan nilainya, lalu `node papan.mjs referensi kartu R01` untuk menjadikannya kartu.

Prompt gaya cahaya: `node papan.mjs cahaya` untuk daftarnya, lalu `node papan.mjs cahaya rembrandt ucapan="..."`.

Jangan menyunting `papan.json` atau `referensi.json` langsung. Perintah ini memeriksa isian dan membuat cadangan.

## Versi contoh

Versi contoh ada di [shuffahaqgzz.github.io/OpenContent](https://shuffahaqgzz.github.io/OpenContent/). GitHub, sebagai penyedia hosting, mencatat alamat IP pengunjung.

Untuk mencobanya sendiri, buka folder `public/` tanpa server papan, misalnya dengan `python -m http.server -d public`. Isinya otomatis memakai data karangan, dan perubahan hilang saat halaman dimuat ulang.

## Lainnya

- Keamanan dan cara melapor: [SECURITY.md](SECURITY.md)
- Ikut membantu: [CONTRIBUTING.md](CONTRIBUTING.md)
- Riwayat versi: [CHANGELOG.md](CHANGELOG.md)
- Alat di halaman Video dibuat orang lain dan tidak ikut di repo ini. Lisensinya ditulis di halaman itu. Daftar nama gaya cahaya terinspirasi [Reels @noa.vegaart](https://www.instagram.com/reel/DhSEb_Uo4en/). Penjelasan, prompt, dan gambarnya dibuat sendiri.
- Lisensi kode: [MIT](LICENSE). Font Unbounded, Inter, dan 0xProto memakai SIL Open Font License 1.1, teksnya ada di `public/font/`. Huruf subtitle di `lib/font/` adalah Inter Bold yang dibuat dari berkas Inter yang sama.
