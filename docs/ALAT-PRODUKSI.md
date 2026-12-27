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
  .agents/skills/beginnerd-video/SKILL.md   opsional, disebut di perintah video
  repos/pustaka-video/<nama>/       opsional, ditandai "Ada di laptop" di halaman Video
  repos/OpenContent/                repo ini
```

Folder dianggap folder kerja kalau file datanya ada di folder bernama `konten` yang berisi `posts/`. Alat yang tidak ditemukan ditandai di halaman **Alat**, dan sisanya tetap jalan.

## Yang dipanggil

| Alat | Panggilan | Yang diharapkan |
|---|---|---|
| Render | `node scripts/render.mjs slides <slides.html> <folder out>` | Membuat `slide-01.png`, `slide-02.png`, dan seterusnya. Gagal berarti kode keluar selain 0 |
| Pemeriksa | `node …/check.mjs <folder konten>` | Hasil ditulis baris per baris. Kode keluar 0 berarti lolos |
| Karakeep | `node …/karakeep.mjs search "<kata cari>" 40` | Format di bawah. Skrip ini yang memegang kunci API |
| reel-read | `python ~/.local/share/reel-reader/reel_read.py <tautan>`, dengan Python di `.venv` folder yang sama | JSON berisi `ok`, `out` (folder hasil), dan `info.description`. Untuk mengisi referensi: `info.uploader`, `info.duration`, dan `info.upload_date` (tahunbulanhari), boleh tidak ada. Transkrip di `transcript.txt` dalam folder hasil |

Kalau template brief punya baris `- **Pola yang dipakai ulang` dan `- **Pembeda`, isinya diambil dari referensi yang dijadikan kartu.

Keluaran Karakeep:

```text
2 hasil
2026-12-26 | id-bahan | Judul bahan
    https://example.com/bahan
    Ringkasan satu baris
    tag: self-hosting, docker
```

Kalau masih ada hasil lain, baris pertamanya memuat `masih ada lagi`.

## Alat video

| Alat | Untuk | Dicari di |
|---|---|---|
| ffmpeg dan ffprobe | Periksa, sampul, rakit. Butuh versi dengan libass | `PATH` |
| Python dengan `faster-whisper` | Subtitle otomatis | `OPENCONTENT_PYTHON`, lalu `repos/pustaka-video/.venv` di folder kerja, lalu `python/.venv` di repo ini |
| Model Whisper `large-v3-turbo` | Subtitle otomatis | `OPENCONTENT_WHISPER`, lalu folder model reel-reader, lalu cache bawaan Hugging Face |
| Python dengan `piper-tts` dan suara `id_*.onnx` | Suara sementara | `OPENCONTENT_SUARA`, lalu `repos/pustaka-video/model/piper`, lalu `python/model` |

Memasangnya di repo ini, dengan Python 3.12:

```bash
python -m venv python/.venv
python/.venv/bin/python -m pip install -r python/requirements.txt
python/.venv/bin/python python/transkrip.py rekaman.mp4 hasil.json --unduh
```

Di Windows, ganti `bin/python` dengan `Scripts/python.exe`. Perintah ketiga mengunduh model sekitar 1,6 GB sekali saja. Papan sendiri tidak pernah mengunduh apa pun. Tutup dan buka lagi papannya setelah memasang.

Suara Indonesia `id_ID-news_tts-medium` ada di [koleksi Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/id/id_ID/news_tts/medium). Data latihnya berlisensi **CC BY-NC-SA 4.0**, jadi pakai untuk mengukur waktu naskah saja, bukan untuk konten yang tayang.

Berkas yang dibuat di folder konten: `transkrip.json`, `subtitle.srt`, `subtitle-lama.srt` (versi sebelum dibuat ulang), `suara-sementara.wav`, `out/sampul.jpg`, dan `out/reels-siap.mp4`.

## Isi brief.md

- **Naskah Reels:** baris tabel berisi waktu (`00:00–00:03`), visual, teks di layar, dan ucapan. Isi `...` dianggap kosong.
- **Caption:** blok kode pertama setelah `## Caption`.
- **Pinned comment:** blok kode pertama setelah `## Pinned Comment` atau `**Pinned Comment:**`.
- **Alt text:** daftar bernomor di bawah `## Alt Text`, satu nomor per slide.

Saat membuat folder baru, papan mengisi judul dan baris `**ID Queue:**`, `**Pilar:**`, `**Target Tayang:**`, dan `**Sumber Karakeep / URL:**` di template. Folder yang sudah ada tidak pernah ditimpa.
