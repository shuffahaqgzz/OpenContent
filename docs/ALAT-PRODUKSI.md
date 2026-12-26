# Alat produksi

Halaman Bahan, Inbox, dan Alat memanggil skrip yang sudah ada di laptop. Skripnya **tidak ikut di repo ini**. Dokumen ini menjelaskan susunan yang dicari papan, supaya lo bisa menyediakan versi sendiri.

## Susunan folder kerja

```text
<folder kerja>/
  konten/
    papan.json
    posts/<tanggal>-<judul>/        brief.md, slides.html, out/slide-01.png ...
    _templates/carousel-brief.md
    _templates/reels-brief.md
  scripts/render.mjs
  .agents/skills/beginnerd-carousel/
    assets/slides-template.html
    scripts/check.mjs
    scripts/karakeep.mjs
  repos/OpenContent/                repo ini
```

Folder dianggap folder kerja kalau file datanya ada di folder bernama `konten` yang berisi `posts/`. Alat yang tidak ditemukan ditandai di halaman **Alat**, dan sisanya tetap jalan.

## Yang dipanggil

| Alat | Panggilan | Yang diharapkan |
|---|---|---|
| Render | `node scripts/render.mjs slides <slides.html> <folder out>` | Membuat `slide-01.png`, `slide-02.png`, dan seterusnya. Gagal berarti kode keluar selain 0 |
| Pemeriksa | `node …/check.mjs <folder konten>` | Hasil ditulis baris per baris. Kode keluar 0 berarti lolos |
| Karakeep | `node …/karakeep.mjs search "<kata cari>" 40` | Format di bawah. Skrip ini yang memegang kunci API |
| reel-read | `python ~/.local/share/reel-reader/reel_read.py <tautan>`, dengan Python di `.venv` folder yang sama | JSON berisi `ok`, `out` (folder hasil), dan `info.description`. Transkrip di `transcript.txt` dalam folder hasil |

Keluaran Karakeep:

```text
2 hasil
2026-12-26 | id-bahan | Judul bahan
    https://example.com/bahan
    Ringkasan satu baris
    tag: self-hosting, docker
```

Kalau masih ada hasil lain, baris pertamanya memuat `masih ada lagi`.

## Isi brief.md

- **Caption:** blok kode pertama setelah `## Caption`.
- **Pinned comment:** blok kode pertama setelah `## Pinned Comment` atau `**Pinned Comment:**`.
- **Alt text:** daftar bernomor di bawah `## Alt Text`, satu nomor per slide.

Saat membuat folder baru, papan mengisi judul dan baris `**ID Queue:**`, `**Pilar:**`, `**Target Tayang:**`, dan `**Sumber Karakeep / URL:**` di template. Folder yang sudah ada tidak pernah ditimpa.
