# Keamanan

## Melaporkan celah

1. Buka tab **Security** di repo ini. Kalau ada tombol **Report a vulnerability**, pakai itu. Laporannya hanya terlihat oleh pengelola.
2. Kalau tombolnya tidak ada, buat issue berisi satu kalimat: lo menemukan celah dan butuh jalur pribadi. **Jangan tulis rinciannya di issue.**

Sertakan versi atau commit, langkah mengulanginya, dan dampaknya. Jangan kirim `papan.json`, kunci API, atau data pribadi. Proyek ini dikelola satu orang, jadi tidak ada janji waktu balasan.

Yang diperbaiki hanya versi terbaru di `main`.

## Yang dijaga

| Risiko | Penjagaan |
|---|---|
| Perangkat lain di jaringan membuka papan | Server hanya mendengarkan di `127.0.0.1` |
| Situs lain membaca atau mengubah data lewat browser | Nama host diperiksa, permintaan API wajib membawa kepala khusus, serta gambar dan video ditolak untuk situs lain |
| Skrip asing jalan di halaman | Content Security Policy `default-src 'self'`, dan semua isian ditampilkan sebagai teks |
| Data tertimpa atau rusak | Simpan ditolak kalau file sudah berubah, file rusak tidak ditimpa, dan ada cadangan di tiap perubahan |
| Alat produksi menyentuh folder lain | Hanya folder langsung di dalam `konten/posts/`. Pintasan ke tempat lain ditolak |
| Isian jadi perintah terminal | Program dijalankan tanpa shell |
| Kunci Karakeep bocor | Papan tidak pernah membaca kuncinya. Skrip Karakeep milik pengguna yang memegangnya |

## Yang tidak dijaga

- Siapa pun yang bisa memakai akun laptop lo bisa membuka datanya. File tidak dienkripsi dan tidak ada login.
- Program lain yang jalan di laptop yang sama bisa memanggil server ini.
- Rekaman dibuka dengan ffmpeg dan Whisper yang ada di laptop lo. Perbarui keduanya, dan jangan proses video dari orang yang tidak dikenal.
- Skrip di folder kerja (`render.mjs`, `check.mjs`, `karakeep.mjs`, reel-read) dijalankan dengan izin akun lo. Pakai hanya skrip yang lo percaya.
- Judul dari Inbox berasal dari orang lain. Baca dulu perintah yang disalin sebelum diberikan ke agen AI.
- Jangan mengubah server supaya bisa dibuka dari internet atau jaringan. Papan ini tidak dirancang untuk itu.
