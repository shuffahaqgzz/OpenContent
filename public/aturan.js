// Aturan papan: dipakai halaman, server, dan perintah agen. Tanpa akses file atau layar.

export const VERSI = 2;

export const STATUS = [
  { id: "ide", nama: "Ide" },
  { id: "dikerjakan", nama: "Dikerjakan" },
  { id: "siap", nama: "Siap tayang" },
  { id: "tayang", nama: "Tayang" },
];

export const PILAR = [
  { id: 1, nama: "AI Engineering & Coding Agents", pendek: "AI" },
  { id: 2, nama: "Cybersecurity & Privacy", pendek: "Cybersec" },
  { id: 3, nama: "Open-Source Gems", pendek: "Open-source" },
  { id: 4, nama: "Linux, Self-Hosting & Networking", pendek: "Self-host" },
  { id: 5, nama: "Workflow Automation", pendek: "Automation" },
  { id: 6, nama: "Free Labs & Creative Tech", pendek: "Free labs" },
];

export const FORMAT = ["Carousel", "Reels", "Carousel atau Reels"];

// hari: 1 = Senin
export const JADWAL = [
  { hari: 1, nama: "Senin", pilar: [3, 5], format: "Carousel" },
  { hari: 3, nama: "Rabu", pilar: [2, 4], format: "Reels demo atau carousel" },
  { hari: 5, nama: "Jumat", pilar: [1, 6], format: "Reels tampil wajah atau carousel" },
];

export const CEK = [
  { id: "brief", nama: "Brief" },
  { id: "visual", nama: "Visual" },
  { id: "naskah", nama: "Naskah" },
  { id: "rekam", nama: "Rekam" },
  { id: "edit", nama: "Edit" },
  { id: "caption", nama: "Caption" },
];
const CEK_REELS = ["naskah", "rekam", "edit", "caption"];
const CEK_CAROUSEL = ["brief", "visual", "caption"];
export const cekUntuk = (format) => CEK.filter((c) => (format === "Reels" ? CEK_REELS : CEK_CAROUSEL).includes(c.id));

export const ANGKA_MINGGU = [
  { id: "kunjungan", nama: "Kunjungan profil" },
  { id: "pengikut", nama: "Pengikut baru" },
  { id: "channel", nama: "Masuk channel" },
];

export const TUJUAN = 12; // konten tayang sebelum naik ke alat Fase 2

// Tag Karakeep ke pilar. Yang lebih khusus menang atas yang umum.
const TAG = [
  [2, ["cybersec", "security-engineering", "red-team", "web-security", "osint", "threat", "vulnerability-cve", "malware-analysis", "blue-team"]],
  [6, ["learning-resources", "design-media", "ai-video-image", "web-design"]],
  [4, ["selfhost-tools", "networking-vpn", "linux", "homelab", "devops"]],
  [5, ["productivity-research", "file-sharing", "forms-automation"]],
  [1, ["coding-agents", "prompt-engineering", "mcp", "skills-agent", "hermes-agent", "openclaw", "data-engineering", "ai"]],
  [3, ["opensource", "windows", "android", "software-engineering"]],
];
export const tebakPilar = (tag) => TAG.find(([, daftar]) => daftar.some((t) => tag.includes(t)))?.[0] ?? null; // null = tidak bisa ditebak

export const HARI_CATAT = 3; // 72 jam setelah tayang

const BATAS = { judul: 200, sumber: 500, folder: 300, catatan: 4000, tautan: 500 };
const KUNCI = ["id", "judul", "pilar", "format", "status", "tanggal", "sumber", "folder", "catatan", "cek", "hasil", "ulang", "tautan", "asal"];

export const papanKosong = () => ({ versi: VERSI, idTerakhir: 0, kartu: [], mingguan: {}, riwayat: [] });

// File dari versi lama dinaikkan saat dibaca, isinya tidak ada yang dibuang.
export function naikkan(p) {
  if (p?.versi !== 1 || !Array.isArray(p.kartu)) return p;
  return {
    ...p, versi: 2, mingguan: {},
    kartu: p.kartu.map((k) => ({ ...k, tautan: "", asal: "", cek: { ...Object.fromEntries(CEK.map((c) => [c.id, false])), ...k?.cek } })),
  };
}

// ---------- tanggal, selalu waktu lokal ----------
const dua = (n) => String(n).padStart(2, "0");
export const keTanggal = (d) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;

export function dariTanggal(teks) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(teks ?? "");
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return keTanggal(d) === teks ? d : null;
}

export function tambahHari(teks, n) {
  const d = dariTanggal(teks);
  return keTanggal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

export function seninDari(teks) {
  const d = dariTanggal(teks);
  return tambahHari(teks, -((d.getDay() + 6) % 7));
}

export const selisihHari = (awal, akhir) => Math.round((dariTanggal(akhir) - dariTanggal(awal)) / 86400000);

// ---------- pemeriksaan ----------
const objek = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const bulat = (x) => Number.isInteger(x) && x >= 0;

export function periksaKartu(k) {
  if (!objek(k)) return ["Kartu harus berupa objek."];
  const salah = [];
  const nama = typeof k.id === "string" ? k.id : "kartu tanpa nomor";
  const catat = (pesan) => salah.push(`${nama}: ${pesan}`);
  if (typeof k.id !== "string" || !/^#\d{2,6}$/.test(k.id)) catat("nomor kartu tidak dikenal");
  if (typeof k.judul !== "string" || !k.judul.trim()) catat("judul wajib diisi");
  for (const [f, maks] of Object.entries(BATAS)) {
    if (typeof k[f] !== "string") { if (f !== "judul") catat(`${f} harus berupa teks`); }
    else if (k[f].length > maks) catat(`${f} terlalu panjang, maksimal ${maks} huruf`);
  }
  if (!PILAR.some((p) => p.id === k.pilar)) catat("pilar tidak dikenal");
  if (!FORMAT.includes(k.format)) catat("format tidak dikenal");
  if (!STATUS.some((s) => s.id === k.status)) catat("status tidak dikenal");
  if (k.tanggal !== "" && !dariTanggal(k.tanggal)) catat("tanggal harus ditulis tahun-bulan-hari, misalnya 2026-12-28");
  if (k.status === "tayang" && k.tanggal === "") catat("konten yang tayang harus punya tanggal");
  if (!objek(k.cek) || CEK.some((c) => typeof k.cek[c.id] !== "boolean")) catat("checklist tidak lengkap");
  if (k.hasil !== null && (!objek(k.hasil) || !["saves", "shares", "dm"].every((f) => bulat(k.hasil[f])))) {
    catat("hasil tayang harus berupa angka bulat, minimal 0");
  } else if (k.hasil?.tayangan !== undefined && !bulat(k.hasil.tayangan)) catat("tayangan harus berupa angka bulat, minimal 0");
  if (typeof k.tautan === "string" && k.tautan !== "" && !/^https:\/\/\S+$/.test(k.tautan)) catat("tautan postingan harus diawali https://");
  if (k.asal !== "" && !/^#\d{2,6}$/.test(k.asal ?? "x")) catat("asal kartu tidak dikenal");
  if (!["", "ya", "tidak"].includes(k.ulang)) catat("pilihan repurpose tidak dikenal");
  for (const f of Object.keys(k)) if (!KUNCI.includes(f)) catat(`isian "${f}" tidak dikenal`);
  return salah;
}

export function periksaPapan(p) {
  if (!objek(p)) return ["Isi file bukan papan konten."];
  if (p.versi !== VERSI) return ["Versi file papan tidak dikenal."];
  if (!Array.isArray(p.kartu) || !Array.isArray(p.riwayat) || !bulat(p.idTerakhir) || !objek(p.mingguan)) return ["Bagian file papan ada yang hilang."];
  const salah = p.kartu.flatMap(periksaKartu);
  for (const [senin, m] of Object.entries(p.mingguan)) {
    if (!dariTanggal(senin) || seninDari(senin) !== senin) salah.push(`Catatan minggu ${senin} tidak dimulai hari Senin.`);
    if (!objek(m) || !ANGKA_MINGGU.every((a) => bulat(m[a.id])) || Object.keys(m).length !== ANGKA_MINGGU.length) salah.push(`Catatan minggu ${senin} harus berupa angka bulat.`);
  }
  const nomor = p.kartu.map((k) => k?.id);
  const ganda = nomor.filter((n, i) => nomor.indexOf(n) !== i);
  if (ganda.length) salah.push(`Nomor kartu dobel: ${[...new Set(ganda)].join(", ")}`);
  if (p.kartu.some((k) => Number(String(k?.id).slice(1)) > p.idTerakhir)) salah.push("Nomor terakhir lebih kecil dari nomor kartu.");
  return salah;
}

// ---------- perubahan, selalu menghasilkan papan baru ----------
export function kartuBaru(isi = {}) {
  return {
    judul: "", pilar: 3, format: "Carousel", status: "ide", tanggal: "",
    sumber: "", folder: "", catatan: "",
    cek: Object.fromEntries(CEK.map((c) => [c.id, false])), hasil: null, ulang: "", tautan: "", asal: "", ...isi,
  };
}

export function tambah(papan, isi) {
  const nomor = papan.idTerakhir + 1;
  const kartu = { id: `#${dua(nomor)}`, ...kartuBaru(isi) };
  return { papan: { ...papan, idTerakhir: nomor, kartu: [...papan.kartu, kartu] }, id: kartu.id };
}

export function ubah(papan, id, isi) {
  if (!papan.kartu.some((k) => k.id === id)) throw new Error(`Kartu ${id} tidak ada.`);
  return { ...papan, kartu: papan.kartu.map((k) => (k.id === id ? { ...k, ...isi, id } : k)) };
}

export function pindah(papan, id, status, hariIni) {
  const kartu = papan.kartu.find((k) => k.id === id);
  if (!kartu) throw new Error(`Kartu ${id} tidak ada.`);
  // Tanggal target diganti tanggal tayang sebenarnya; bisa dikoreksi di kartunya.
  const isi = status === "tayang" && kartu.status !== "tayang" ? { status, tanggal: hariIni } : { status };
  return ubah(papan, id, isi);
}

// Urutan ide adalah urutan kartunya di file: paling atas paling penting.
export function urutkan(papan, id, sebelum) {
  const kartu = papan.kartu.find((k) => k.id === id);
  if (!kartu) throw new Error(`Kartu ${id} tidak ada.`);
  if (id === sebelum) return papan;
  const sisa = papan.kartu.filter((k) => k.id !== id);
  const i = sebelum ? sisa.findIndex((k) => k.id === sebelum) : sisa.length;
  return { ...papan, kartu: sisa.toSpliced(i < 0 ? sisa.length : i, 0, kartu) };
}

export function jadikanReels(papan, id) {
  const k = papan.kartu.find((x) => x.id === id);
  if (!k) throw new Error(`Kartu ${id} tidak ada.`);
  const h = tambah(papan, { judul: k.judul, pilar: k.pilar, format: "Reels", sumber: k.sumber, asal: id, catatan: `Versi Reels dari ${id}.` });
  return { papan: ubah(h.papan, id, { ulang: "ya" }), id: h.id };
}

export const catatMinggu = (papan, senin, angka) => ({ ...papan, mingguan: { ...papan.mingguan, [senin]: angka } });

export const hapus = (papan, id) => ({ ...papan, kartu: papan.kartu.filter((k) => k.id !== id) });

// ---------- bacaan ----------
export const cekKurang = (k) => cekUntuk(k.format).filter((c) => !k.cek[c.id]).map((c) => c.nama.toLowerCase());

export const perluDicatat = (k, hariIni) =>
  k.status === "tayang" && k.hasil === null && selisihHari(k.tanggal, hariIni) >= HARI_CATAT;

export const terlambat = (k, hariIni) =>
  k.status !== "tayang" && k.tanggal !== "" && k.tanggal < hariIni;

export function minggu(papan, senin) {
  const isi = (tanggal) => papan.kartu.filter((k) => k.tanggal === tanggal);
  const slot = JADWAL.map((j) => {
    const tanggal = tambahHari(senin, j.hari - 1);
    return { ...j, tanggal, kartu: isi(tanggal) };
  });
  const tetap = new Set(slot.map((s) => s.tanggal));
  const lain = papan.kartu
    .filter((k) => k.tanggal >= senin && k.tanggal <= tambahHari(senin, 6) && !tetap.has(k.tanggal))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  return { slot, lain };
}

const jumlah = (daftar, f) => daftar.reduce((n, k) => n + k.hasil[f], 0);

export function rekap(papan) {
  const tayang = papan.kartu.filter((k) => k.status === "tayang");
  const kelompok = (daftar) => {
    const n = daftar.filter((k) => k.hasil);
    const rata = (f) => (n.length ? Math.round((jumlah(n, f) / n.length) * 10) / 10 : null);
    const t = n.filter((k) => k.hasil.tayangan !== undefined);
    return { tayang: daftar.length, dicatat: n.length, tayangan: t.length ? Math.round(jumlah(t, "tayangan") / t.length) : null, saves: rata("saves"), shares: rata("shares"), dm: rata("dm") };
  };
  const minggu = new Map(Object.keys(papan.mingguan).map((s) => [s, []]));
  for (const k of tayang) { const s = seninDari(k.tanggal); minggu.set(s, [...(minggu.get(s) ?? []), k]); }
  return {
    tayang: tayang.length,
    pilar: PILAR.map((p) => ({ id: p.id, nama: p.nama, ...kelompok(tayang.filter((k) => k.pilar === p.id)) })).filter((x) => x.tayang)
      .sort((a, b) => (b.saves ?? -1) - (a.saves ?? -1)),
    format: FORMAT.map((f) => ({ id: f, nama: f, ...kelompok(tayang.filter((k) => k.format === f)) })).filter((x) => x.tayang),
    minggu: [...minggu].sort(([a], [b]) => b.localeCompare(a)).map(([senin, daftar]) => {
      const n = daftar.filter((k) => k.hasil);
      const t = n.filter((k) => k.hasil.tayangan !== undefined);
      return { senin, tayang: daftar.length, dicatat: n.length, tayangan: t.length ? jumlah(t, "tayangan") : null, saves: jumlah(n, "saves"), shares: jumlah(n, "shares"), dm: jumlah(n, "dm"), angka: papan.mingguan[senin] ?? null };
    }),
    teratas: tayang.filter((k) => k.hasil).sort((a, b) => (b.hasil.saves + b.hasil.shares) - (a.hasil.saves + a.hasil.shares)),
  };
}

export function bulan(papan, awal) {
  const d = dariTanggal(awal);
  const mulai = seninDari(keTanggal(new Date(d.getFullYear(), d.getMonth(), 1)));
  const akhir = keTanggal(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  const hari = [];
  for (let t = mulai; t <= akhir || hari.length % 7; t = tambahHari(t, 1)) {
    hari.push({ tanggal: t, dalam: t.slice(0, 7) === awal.slice(0, 7), jadwal: JADWAL.find((j) => j.hari === dariTanggal(t).getDay()) ?? null, kartu: papan.kartu.filter((k) => k.tanggal === t) });
  }
  return hari;
}

export function bandingkan(lama, baru) {
  const dulu = new Map(lama.kartu.map((k) => [k.id, k]));
  const kini = new Map(baru.kartu.map((k) => [k.id, k]));
  const aksi = [];
  for (const [id, k] of kini) {
    const d = dulu.get(id);
    if (!d) aksi.push({ id, aksi: "tambah" });
    else if (d.status !== k.status) aksi.push({ id, aksi: `pindah ke ${k.status}` });
    else if (JSON.stringify(d) !== JSON.stringify(k)) aksi.push({ id, aksi: "ubah" });
  }
  for (const id of dulu.keys()) if (!kini.has(id)) aksi.push({ id, aksi: "hapus" });
  const sama = (a, b) => a.kartu.filter((k) => dulu.has(k.id) && kini.has(k.id)).map((k) => k.id).join() === b.kartu.filter((k) => dulu.has(k.id) && kini.has(k.id)).map((k) => k.id).join();
  if (!sama(lama, baru)) aksi.push({ id: "", aksi: "ubah urutan" });
  for (const s of new Set([...Object.keys(lama.mingguan), ...Object.keys(baru.mingguan)])) {
    if (JSON.stringify(lama.mingguan[s]) !== JSON.stringify(baru.mingguan[s])) aksi.push({ id: "", aksi: `catat minggu ${s}` });
  }
  return aksi;
}
