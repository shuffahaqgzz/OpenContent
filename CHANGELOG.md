# Riwayat versi

## 0.4.0 (28 Desember 2026)

Desain baru OpenContent menghubungkan jadwal mingguan, brief, bahan unggah, dan hasil tayang. Halaman Cadangan kini memperlihatkan dampak pemulihan sebelum lo mengganti data.

### Tampilan dan alur kerja

- Navigasi dikelompokkan menjadi Perencanaan, Riset, Produksi, Evaluasi, dan Sistem. Di layar sempit, semua halaman bisa dibuka dari satu menu.
- **Papan** menampilkan kesiapan tiap slot minggu ini dan daftar ide yang belum terjadwal. Saat lo beralih antara Daftar dan Kanban, masing-masing tampilan mempertahankan pencarian dan filternya.
- **Kalender** menampilkan rincian pekan pilihan dan ide yang belum terjadwal. Tombol **Geser jadwal** bisa dipakai untuk mengubah atau melepas tanggal tanpa menyeret kartu.
- **Detail kartu** memisahkan ringkasan, brief, outline, dan sumber sesuai isi kartu. Judul publik, pengingat, dan skor FLSR bisa tampil tanpa mengubah catatan asli.
- **Bahan** menampilkan galeri slide berdampingan dengan caption, komentar sematan, dan alt text. Alt text mengikuti slide aktif. Slide bisa diperbesar dan dipilih dengan tombol panah. Server menyiapkan miniatur PNG tanpa mengubah gambar asli.
- **Inbox** menampilkan pratinjau bahan dan status penyimpanan. **Referensi** memisahkan daftar konten dari akun pantauan. Di **Sortir**, skor sementara dan final dibedakan, pembeda bisa diedit dan diurungkan, dan kandidat ditinjau sebelum menjadi kartu.
- **Video** memisahkan gaya cahaya, teleprompter, grafis dan animasi, serta pustaka. **Alat** bisa dicari berdasarkan nama atau fungsi dan menunjukkan langkah berikutnya untuk alat yang perlu dicek.
- **Hasil** menambahkan filter minggu dan grafik peringkat untuk tayangan, saves, shares, DM, atau gabungan saves dan shares. Buka satu hasil untuk meninjau angka, membuat ide Reels dari carousel, atau mengirimnya ke Referensi.
- Formulir angka mingguan di **Hasil** meminta konfirmasi saat ditutup dengan perubahan yang belum disimpan. Angka yang belum dicatat ditandai terpisah dari nilai nol.

### Cadangan dan pemulihan

- **Cadangan** menjadi halaman tersendiri dengan tab Papan dan Referensi. Pilih versi otomatis atau file unduhan untuk membandingkan jumlah, urutan, dan bidang yang akan berubah sebelum mengonfirmasi pemulihan.
- Waktu versi tampil hingga milidetik. Salinan dengan waktu yang sama punya nomor pembeda.
- Pemulihan memerlukan konfirmasi dan berhenti jika data aktif atau cadangan otomatis yang dipilih berubah sejak ditinjau. File impor yang tidak valid tidak langsung mengalihkan pilihan ke versi lain.
- File papan yang diunduh dari demo baru bisa diimpor kembali. Impor file dari demo v0.3.0 masih bisa gagal jika daftar cek kartu contoh tidak lengkap.

### Catatan pembaruan

- Format `papan.json` dan `referensi.json` tetap sama. Data lokal yang valid dari v0.3.0 tidak perlu dimigrasikan.
- Mulai ulang server setelah memperbarui kode agar perbandingan cadangan dan miniatur slide aktif. Kalau halaman berhenti di “Memuat papan…” karena skrip lama masih tersimpan di browser, muat ulang tanpa cache.
- [Tes otomatis untuk desain baru](https://github.com/shuffahaqgzz/OpenContent/actions/runs/52232332044) lulus di Windows dan Ubuntu dengan Node.js 22 dan 24. Pengujian dengan konten sungguhan belum mencakup satu siklus FLSR penuh sampai hasil tayang dicatat setelah 72 jam.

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
