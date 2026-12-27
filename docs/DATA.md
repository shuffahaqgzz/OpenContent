# Data

Papan menyimpan kontennya di `papan.json`, dan referensi di `referensi.json` di folder yang sama.

## Lokasi

Dipilih dengan urutan ini:
1. Variabel `PAPAN_DATA`, kalau diisi.
2. `konten/papan.json` di folder kerja, kalau repo ini berada dua tingkat di dalamnya (misalnya `<folder kerja>/repos/OpenContent`) dan `konten/posts/` ada.
3. `data/papan.json` di dalam repo ini. Folder `data/` tidak ikut ke git.

Cadangan keduanya ada di folder `papan-cadangan/` di sebelah file datanya. Hasil bedah tautan disimpan di `referensi-bedah/`, tanpa cadangan karena bisa diambil ulang. Kalau memakai pilihan 1 atau 2, pastikan lokasi itu tidak ikut terbit ke repo publik.

Port bawaan 4178. Ganti lewat `PAPAN_PORT`.

## Isi papan.json

| Bagian | Isi |
|---|---|
| `versi` | Versi susunan data, sekarang 2. Versi 1 dinaikkan otomatis |
| `idTerakhir` | Nomor kartu terakhir. Nomor tidak dipakai ulang |
| `kartu` | Semua konten. Urutannya menentukan prioritas ide |
| `mingguan` | Kunjungan profil, pengikut baru, dan anggota channel per minggu |
| `riwayat` | Catatan perubahan, dari halaman atau dari agen |

Isi satu kartu: `id`, `judul`, `pilar`, `format`, `status`, `tanggal`, `sumber`, `folder`, `catatan`, `cek`, `hasil`, `ulang`, `tautan`, dan `asal`. Aturan lengkapnya di `periksaKartu` dalam [public/aturan.js](../public/aturan.js).

`hasil` berisi `saves`, `shares`, `dm`, dan `tayangan` yang boleh tidak ada.

## Isi referensi.json

| Bagian | Isi |
|---|---|
| `versi` | Versi susunan data, sekarang 1 |
| `idTerakhir` | Nomor terakhir, dipakai bersama oleh akun dan referensi |
| `akun` | Akun pantauan: `nama`, `platform`, `pilar`, `ukuran`, `rata`, dan `dicek` |
| `referensi` | Konten yang dicatat, beserta nilai sortirnya |
| `riwayat` | Catatan perubahan |

Referensi yang sudah dijadikan kartu menyimpan nomor kartunya di `kartu`. Kalau kartunya dihapus, referensinya kembali jadi kandidat. Aturan lengkapnya di `periksaReferensi` dalam [public/flsr.js](../public/flsr.js).

## Kalau file rusak

File yang rusak tidak menghalangi file lainnya. Papan tidak menimpa file yang rusak. Halaman menampilkan daftar cadangan untuk dipulihkan. File yang diunduh lewat menu **Cadangan** juga bisa dipakai.
