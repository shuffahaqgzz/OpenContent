# Ikut membantu

Laporan masalah dan perbaikan kecil diterima. Untuk perubahan besar, buat issue dulu supaya arahnya disepakati.

## Menjalankan

```bash
npm start        # buka papan
npm test         # semua tes otomatis
```

Tidak ada paket yang perlu dipasang. Supaya data sendiri tidak tersentuh saat mencoba, arahkan `PAPAN_DATA` ke file lain.

## Susunan

| Tempat | Isi |
|---|---|
| `public/aturan.js` | Aturan data. Dipakai halaman, server, dan perintah agen |
| `public/` | Halaman, tampilan, dan data contoh |
| `lib/simpan.mjs` | Baca, simpan, dan cadangan |
| `lib/alat.mjs` | Sambungan ke alat produksi |
| `server.mjs` | Server di laptop |
| `papan.mjs` | Perintah untuk agen dan terminal |

## Yang dijaga

- Tanpa paket tambahan dan tanpa memuat apa pun dari internet.
- Server tetap hanya di `127.0.0.1`.
- Perubahan pada aturan, penyimpanan, atau server disertai tes.
- Data versi lama harus tetap bisa dibuka.
- Teks di layar memakai Bahasa Indonesia sehari-hari.
- Bisa dipakai dengan keyboard dan di layar kecil.

## Sebelum mengirim

Pastikan `npm test` lulus dan tidak ada `papan.json`, kunci, atau data pribadi yang ikut, termasuk di tangkapan layar. Celah keamanan dilaporkan lewat [SECURITY.md](SECURITY.md), bukan issue.

Kiriman lo dilisensikan dengan [MIT](LICENSE), sama seperti proyek ini.
