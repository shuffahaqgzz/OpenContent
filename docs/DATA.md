# Data

Papan menyimpan semuanya di satu file JSON.

## Lokasi

Dipilih dengan urutan ini:
1. Variabel `PAPAN_DATA`, kalau diisi.
2. `konten/papan.json` di folder kerja, kalau repo ini berada dua tingkat di dalamnya (misalnya `<folder kerja>/repos/OpenContent`) dan `konten/posts/` ada.
3. `data/papan.json` di dalam repo ini. Folder `data/` tidak ikut ke git.

Cadangan ada di folder `papan-cadangan/` di sebelah file datanya. Kalau memakai pilihan 1 atau 2, pastikan lokasi itu tidak ikut terbit ke repo publik.

Port bawaan 4178. Ganti lewat `PAPAN_PORT`.

## Isi

| Bagian | Isi |
|---|---|
| `versi` | Versi susunan data, sekarang 2. Versi 1 dinaikkan otomatis |
| `idTerakhir` | Nomor kartu terakhir. Nomor tidak dipakai ulang |
| `kartu` | Semua konten. Urutannya menentukan prioritas ide |
| `mingguan` | Kunjungan profil, pengikut baru, dan anggota channel per minggu |
| `riwayat` | Catatan perubahan, dari halaman atau dari agen |

Isi satu kartu: `id`, `judul`, `pilar`, `format`, `status`, `tanggal`, `sumber`, `folder`, `catatan`, `cek`, `hasil`, `ulang`, `tautan`, dan `asal`. Aturan lengkapnya di `periksaKartu` dalam [public/aturan.js](../public/aturan.js).

## Kalau file rusak

Papan tidak menimpa file yang rusak. Halaman menampilkan daftar cadangan untuk dipulihkan. File yang diunduh lewat menu **Cadangan** juga bisa dipakai.
