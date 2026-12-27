// Pustaka gerak dan video dari pembuat lain. Di sini hanya nama, tautan, dan lisensinya, tanpa menyalin isinya.
// `folder` adalah nama foldernya kalau diunduh di sebelah papan, di repos/pustaka-video/.

export const PUSTAKA = [
  { id: "bang-motion", nama: "Bang Motion", url: "https://github.com/bangtutorial/bang-motion", lisensi: "MIT", isi: "Panduan berbahasa Indonesia untuk edit orang bicara, penjelasan bergambar, dan pembuka." },
  { id: "motion-skills", nama: "Motion Skills", url: "https://github.com/iart-ai/motion-skills", lisensi: "MIT", isi: "Grafis di atas orang bicara, grafik bergerak, dan nama pembicara." },
  { id: "claude-animation-skills", nama: "Claude Animation Skills", url: "https://github.com/artemnovitckii/claude-animation-skills", lisensi: "MIT", isi: "Animasi pendek dari satu berkas isian: peta, grafik, kolase, orang lidi." },
  { id: "brag", nama: "Brag", url: "https://github.com/latent-spaces/brag", lisensi: "MIT", isi: "Video 15 sampai 25 detik yang memamerkan satu proyek atau situs." },
  { id: "video-shotcraft", nama: "Video Shotcraft", url: "https://github.com/Vincentwei1021/video-shotcraft", lisensi: "Apache-2.0", isi: "124 kartu gerakan kamera untuk halaman dan aplikasi. Dokumennya berbahasa Mandarin." },
  { id: "motionmaxxing", nama: "Motionmaxxing", url: "https://github.com/Tejashmakwana/motionmaxxing", lisensi: "Apache-2.0", isi: "Arahan gerak dan pemeriksa hasil supaya animasinya tidak generik." },
  { id: "html-video", nama: "html-video", url: "https://github.com/nexu-io/html-video", lisensi: "Apache-2.0", isi: "Template siap isi untuk judul, angka, dan penutup." },
  { id: "lemo-opuscar", nama: "Lemo-Opuscar", url: "https://github.com/lemomo-ai/lemo-opuscar", lisensi: "MIT untuk kode, CC BY-NC 4.0 untuk panduan gaya", isi: "99 gaya film. Filmnya boleh dipakai, panduan gayanya jangan disebar ulang." },
  { id: "openfilm", nama: "OpenFilm", url: "https://github.com/openfilm/openfilm", lisensi: "MIT", isi: "Editor video di browser yang bisa dikerjakan bareng agen." },
  { id: "openmotion", nama: "OpenMotion", url: "https://github.com/nexu-io/openmotion", lisensi: "Apache-2.0", isi: "287 contoh gerakan sebagai bahan ide. Studio lengkapnya lewat akun online." },
];

export const cariPustaka = (id) => PUSTAKA.find((p) => p.id === id) ?? null;

// Urutan `pakai`: pilihan pertama dulu, sisanya cadangan.
export const JENIS_VIDEO = [
  { id: "bicara", nama: "Orang bicara, ditambah teks dan grafis", pakai: ["bang-motion", "motion-skills"], perlu: "Rekaman atau klip AI yang ucapannya sudah final." },
  { id: "jelaskan", nama: "Penjelasan bergambar tanpa wajah", pakai: ["bang-motion", "claude-animation-skills"], perlu: "Naskah final dan suara." },
  { id: "demo", nama: "Demo repo, aplikasi, atau situs", pakai: ["brag", "video-shotcraft", "motionmaxxing"], perlu: "Tangkapan layar asli atau alamat situsnya." },
  { id: "angka", nama: "Angka dan perbandingan", pakai: ["motion-skills", "claude-animation-skills"], perlu: "Angka beserta sumbernya." },
  { id: "judul", nama: "Pembuka, judul, dan penutup", pakai: ["html-video", "bang-motion"], perlu: "Satu kalimat per layar." },
  { id: "film", nama: "Film pendek bergaya khusus", pakai: ["lemo-opuscar", "openmotion"], perlu: "Topik dan satu gaya yang dipilih." },
  { id: "sunting", nama: "Menyunting sendiri di browser", pakai: ["openfilm"], perlu: "Klip dan suara yang sudah ada." },
];
