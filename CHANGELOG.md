# Riwayat versi

## 0.3.0 (27 Desember 2026)

Metode FLSR (Finding, Listing, Sorting, Recreating) dari referensi sampai jadi kartu.

- Halaman Referensi: akun pantauan, angka dan rasio performa, hook, pola, dan pembeda. Bisa dicari dan disaring.
- Halaman Sortir: nilai tiap kandidat di lima kriteria, lalu jadikan tiga teratas kartu. Pembedanya wajib ditulis dulu.
- Bedah tautan referensi dengan reel-read. Akun, tanggal, hook, dan durasi yang masih kosong terisi otomatis.
- Pola dan pembeda ikut tertulis di `brief.md` saat folder kerja disiapkan.
- Tayangan di hasil konten, rasio terhadap konten sendiri, dan tombol Kirim ke Referensi.
- Perintah `node papan.mjs referensi`, `sortir`, dan `akun`.
- Referensi disimpan di `referensi.json` dengan cadangannya sendiri. Susunan `papan.json` tetap versi 2, dengan satu isian baru yang boleh kosong: `hasil.tayangan`.

Batasan yang diketahui: angka performa dan rata-rata akun diisi sendiri. Alurnya baru dicoba dengan data contoh di Windows 11.

## 0.2.0 (27 Desember 2026)

Reels dari naskah sampai file siap unggah.

- Versi contoh bisa dicoba di GitHub Pages.
- Halaman Video: 34 gaya cahaya dengan gambar contoh, prompt video AI, dan perintah untuk alat gerak dan animasi. Gaya yang dipilih disimpan di catatan kartu, jadi bentuk file papan tidak berubah.
- Alur Reels di Bahan: naskah dari brief dengan perkiraan waktu baca, teleprompter, periksa rekaman, zona aman, ambil sampul, subtitle otomatis yang bisa dibetulkan, dan perakitan `out/reels-siap.mp4`. Butuh ffmpeg. Subtitle otomatis butuh Whisper, suara sementara butuh Piper, dan keduanya jalan di laptop.
- Teleprompter juga ada di halaman Video, untuk teks apa pun.
- Hitungan panjang caption, tagar, dan baris pertama.
- Perintah `node papan.mjs cahaya` dan `node papan.mjs reels`.

Batasan yang diketahui: alur Reels baru dicoba di Windows 11 dengan klip dan suara contoh. Perakitan masih memakai CPU, jadi video panjang butuh waktu.

## 0.1.0 (27 Desember 2026)

Versi publik pertama.

- Papan empat kolom dengan jadwal Senin, Rabu, Jumat, dan pengingat mencatat hasil.
- Kalender satu bulan dan urutan ide.
- Rekap hasil per minggu, pilar, dan format.
- Bahan unggah, Inbox Karakeep, dan sambungan alat produksi untuk yang punya folder kerja.
- Cadangan otomatis, unduh, dan pulihkan.
- Perintah terminal untuk agen AI.
- Versi contoh dengan data karangan.

Batasan yang diketahui: baru dicoba langsung di Windows 11. Di Linux baru tes otomatisnya, dan macOS belum dicoba.
