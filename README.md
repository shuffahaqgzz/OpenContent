# OpenContent

Papan konten mingguan yang jalan di laptop sendiri. Tanpa akun, tanpa database online, tanpa paket tambahan.

*A local-first weekly content board for one creator. Plain HTML/CSS/JS and a small Node.js server, no dependencies. The interface and docs are in Indonesian.*

[![Uji](https://github.com/shuffahaqgzz/OpenContent/actions/workflows/uji.yml/badge.svg)](https://github.com/shuffahaqgzz/OpenContent/actions/workflows/uji.yml) [![Lisensi MIT](https://img.shields.io/badge/lisensi-MIT-24292f)](LICENSE)

**[Coba versi contohnya di browser](https://shuffahaqgzz.github.io/OpenContent/)**. Isinya karangan, dan tidak ada yang disimpan.

![Papan dengan jadwal minggu ini dan empat kolom status](docs/gambar/papan.png)

Dibuat untuk [BeginNerd](https://github.com/shuffahaqgzz/BeginNerd): satu orang, tiga konten Instagram per minggu. Statusnya masih versi awal (0.1.0) dan baru dicoba di Windows 11.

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
| Hasil | Hitungan menuju 12 konten, angka per minggu, dan rata-rata per pilar. Angkanya diisi sendiri | Tidak |
| Bahan | Slide, caption, pinned comment, dan alt text dari satu konten, disalin sekali klik | Ya |
| Inbox | Bahan RSS dari [Karakeep](https://github.com/karakeep-app/karakeep), bisa dijadikan ide | Ya |
| Alat | Status alat produksi di laptop | Ya |

**Folder kerja** adalah folder produksi konten berisi template, skrip render, dan skrip Karakeep. Semua itu **tidak ikut di repo ini**. Susunan yang dibutuhkan ada di [docs/ALAT-PRODUKSI.md](docs/ALAT-PRODUKSI.md). Tanpa folder itu, papan, kalender, dan hasil tetap jalan penuh.

Papan ini tidak mengunggah ke Instagram dan tidak masuk ke akun mana pun.

![Kalender satu bulan](docs/gambar/kalender.png)

## Data lo

- Semua tersimpan di satu file, `papan.json`. Lokasinya ditulis di terminal dan di menu **Cadangan**.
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

Jangan menyunting `papan.json` langsung. Perintah ini memeriksa isian dan membuat cadangan.

## Versi contoh

Versi contoh ada di [shuffahaqgzz.github.io/OpenContent](https://shuffahaqgzz.github.io/OpenContent/). GitHub, sebagai penyedia hosting, mencatat alamat IP pengunjung.

Untuk mencobanya sendiri, buka folder `public/` tanpa server papan, misalnya dengan `python -m http.server -d public`. Isinya otomatis memakai data karangan, dan perubahan hilang saat halaman dimuat ulang.

## Lainnya

- Keamanan dan cara melapor: [SECURITY.md](SECURITY.md)
- Ikut membantu: [CONTRIBUTING.md](CONTRIBUTING.md)
- Riwayat versi: [CHANGELOG.md](CHANGELOG.md)
- Lisensi kode: [MIT](LICENSE). Font Unbounded, Inter, dan 0xProto memakai SIL Open Font License 1.1, teksnya ada di `public/font/`.
