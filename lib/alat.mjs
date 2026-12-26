// Penghubung ke alat produksi BeginNerd di laptop. Hanya menjalankan skrip yang sudah ada
// di folder kerja, tanpa shell, dan hanya menyentuh folder di dalam konten/posts.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PILAR } from "../public/aturan.js";
import { Gagal } from "./simpan.mjs";

const NAMA_SLIDE = /^slide-\d{2}\.png$/;
const VIDEO = /\.(mp4|mov|webm)$/i;
const SKILL = [".agents", "skills", "beginnerd-carousel"];
const MENIT = 60 * 1000;
const CLI = fileURLToPath(new URL("../papan.mjs", import.meta.url));
const PEMBUKA = { win32: "explorer.exe", darwin: "open" }[process.platform] ?? "xdg-open";

const ada = (...p) => fs.existsSync(path.join(...p));
const baca = (berkas) => { try { return fs.readFileSync(berkas, "utf8").replace(/\r\n/g, "\n"); } catch { return null; } };

export function slug(judul) {
  const s = judul.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (s.length > 48 ? s.slice(0, 49).replace(/-[^-]*$/, "") : s) || "konten";
}

// Ambil isi blok ``` pertama setelah judul bagian.
function blok(md, judul) {
  const i = md.search(judul);
  if (i < 0) return "";
  const m = /```[^\n]*\n([\s\S]*?)\n?```/.exec(md.slice(i));
  const teks = m?.[1].trim() ?? "";
  return /\[(Baris 1|1 kalimat|2-3 baris)/.test(teks) ? "" : teks; // masih isian contoh dari template
}

export function uraikanBrief(md) {
  const alt = /^## Alt Text[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(md)?.[1] ?? "";
  return {
    caption: blok(md, /^## Caption|^\*\*Caption:\*\*/m),
    pinned: blok(md, /^## Pinned Comment|^\*\*Pinned Comment:\*\*/m),
    alt: [...alt.matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => m[1].trim()).filter((t) => t !== "`...`"),
  };
}

export function uraikanKarakeep(teks) {
  const hasil = [];
  for (const baris of teks.split(/\r?\n/)) {
    const kepala = /^(\d{4}-\d{2}-\d{2}) \| ([\w-]+) \| (.*)$/.exec(baris);
    if (kepala) hasil.push({ tanggal: kepala[1], id: kepala[2], judul: kepala[3].trim(), url: "", ringkas: "", tag: [], _n: 0 });
    else if (hasil.length && baris.startsWith("    ")) {
      const b = hasil.at(-1);
      const isi = baris.trim();
      if (b._n === 0) b.url = /^https?:\/\//.test(isi) ? isi : "";
      else if (b._n === 1) b.ringkas = isi;
      else if (isi.startsWith("tag:")) b.tag = isi.slice(4).split(",").map((t) => t.trim()).filter(Boolean);
      b._n += 1;
    }
  }
  return hasil.map(({ _n, ...b }) => b);
}

export function alamatBedah(sumber) {
  const url = /https?:\/\/[^\s)]+/.exec(sumber)?.[0];
  if (url && /^https?:\/\/(www\.)?(instagram\.com|youtube\.com|youtu\.be|tiktok\.com|vt\.tiktok\.com)\//.test(url)) return url;
  const kode = /\bIG (?:Reel|Carousel|Post) ([\w-]{8,15})\b/i.exec(sumber)?.[1];
  return kode ? `https://www.instagram.com/p/${kode}/` : null;
}

export class Alat {
  constructor(berkasPapan, { rumah = os.homedir(), bukaFolder } = {}) {
    this.konten = path.dirname(path.resolve(berkasPapan));
    this.akar = path.dirname(this.konten);
    this.posts = path.join(this.konten, "posts");
    this.rumah = rumah;
    this.bukaFolder = bukaFolder ?? ((d) => { spawn(PEMBUKA, [d], { stdio: "ignore", detached: true }).on("error", () => {}).unref(); });
    this.kerja = null;
    this.karakeepTerakhir = null;
  }

  get aktif() { return path.basename(this.konten) === "konten" && fs.existsSync(this.posts); }
  #jalur(nama) {
    return {
      render: path.join(this.akar, "scripts", "render.mjs"),
      cek: path.join(this.akar, ...SKILL, "scripts", "check.mjs"),
      karakeep: path.join(this.akar, ...SKILL, "scripts", "karakeep.mjs"),
      slide: path.join(this.akar, ...SKILL, "assets", "slides-template.html"),
      reel: path.join(this.rumah, ".local", "share", "reel-reader", "reel_read.py"),
      python: path.join(this.rumah, ".local", "share", "reel-reader", ".venv", ...(process.platform === "win32" ? ["Scripts", "python.exe"] : ["bin", "python"])),
    }[nama];
  }
  #perlu(nama, pesan) { if (!this.aktif || !fs.existsSync(this.#jalur(nama))) throw new Gagal("alat", pesan); return this.#jalur(nama); }

  daftar() {
    const d = (nama) => this.aktif && fs.existsSync(this.#jalur(nama));
    return {
      aktif: this.aktif, akar: this.akar,
      template: this.aktif && ada(this.konten, "_templates", "carousel-brief.md") && ada(this.konten, "_templates", "reels-brief.md"),
      render: d("render"), cek: d("cek"), karakeep: d("karakeep"), karakeepTerakhir: this.karakeepTerakhir,
      reel: d("reel") && d("python"), obsidian: this.aktif && ada(this.akar, ".obsidian"),
    };
  }

  // Bahan untuk perintah yang disalin ke agen: letak papan.mjs dari folder tempat agen dibuka.
  get agen() {
    const cli = this.aktif ? path.relative(this.akar, CLI) : "papan.mjs";
    return { cli: cli.split(path.sep).join("/"), skill: this.aktif && fs.existsSync(this.#jalur("cek")) };
  }

  // Folder kerja harus anak langsung konten/posts, bukan pintasan ke tempat lain.
  folder(kartu) {
    if (!this.aktif) throw new Gagal("alat", "Folder kerja BeginNerd tidak ditemukan di dekat papan ini.");
    if (!kartu.folder.trim()) throw new Gagal("alat", `Kartu ${kartu.id} belum punya folder kerja.`);
    const tuju = path.resolve(this.akar, kartu.folder.trim());
    if (path.dirname(tuju) !== this.posts) throw new Gagal("alat", "Folder kerja harus berada langsung di dalam konten/posts.");
    if (!fs.existsSync(tuju)) throw new Gagal("alat", `Folder ${kartu.folder} tidak ditemukan.`);
    if (!fs.statSync(tuju).isDirectory() || fs.realpathSync(tuju) !== path.join(fs.realpathSync(this.posts), path.basename(tuju))) throw new Gagal("alat", "Folder kerja itu bukan folder biasa.");
    return tuju;
  }

  bahan(kartu) {
    const dir = this.folder(kartu);
    const out = path.join(dir, "out");
    const slide = (fs.existsSync(out) ? fs.readdirSync(out) : []).filter((n) => NAMA_SLIDE.test(n)).sort()
      .map((nama) => ({ nama, waktu: Math.round(fs.statSync(path.join(out, nama)).mtimeMs) }));
    const html = path.join(dir, "slides.html");
    const md = baca(path.join(dir, "brief.md"));
    return {
      jalur: dir, brief: md !== null, html: fs.existsSync(html), slide,
      basi: slide.length > 0 && fs.existsSync(html) && fs.statSync(html).mtimeMs > Math.min(...slide.map((s) => s.waktu)) + 1000,
      video: fs.readdirSync(dir).filter((n) => VIDEO.test(n)),
      ...uraikanBrief(md ?? ""),
    };
  }

  slide(kartu, nama) {
    if (!NAMA_SLIDE.test(nama)) return null;
    const f = path.join(this.folder(kartu), "out", nama);
    return fs.existsSync(f) ? fs.readFileSync(f) : null;
  }

  siapkan(kartu) {
    if (!this.aktif) throw new Gagal("alat", "Folder kerja BeginNerd tidak ditemukan di dekat papan ini.");
    if (kartu.folder.trim()) { this.folder(kartu); return { folder: kartu.folder.trim(), baru: false }; }
    if (!kartu.tanggal) throw new Gagal("alat", "Isi target tayang dulu. Nama foldernya memakai tanggal itu.");
    const reels = kartu.format === "Reels";
    const templat = baca(path.join(this.konten, "_templates", reels ? "reels-brief.md" : "carousel-brief.md"));
    const slideTemplat = reels ? null : baca(this.#jalur("slide"));
    if (templat === null || (!reels && slideTemplat === null)) throw new Gagal("alat", "Template brief atau slide tidak ditemukan.");
    const nama = `${kartu.tanggal}-${slug(kartu.judul)}`;
    const dir = path.join(this.posts, nama);
    if (fs.existsSync(dir)) return { folder: `konten/posts/${nama}/`, baru: false };
    const p = PILAR.find((x) => x.id === kartu.pilar);
    const ganti = (md, pola, isi) => md.replace(pola, () => isi);
    let brief = ganti(templat, /^# .*$/m, `# ${kartu.judul}`);
    brief = ganti(brief, /^- \*\*ID Queue:\*\*.*$/m, `- **ID Queue:** \`${kartu.id}\``);
    brief = ganti(brief, /^- \*\*Pilar:\*\*.*$/m, `- **Pilar:** \`${p.id}. ${p.nama}\``);
    brief = ganti(brief, /^- \*\*Target Tayang:\*\*.*$/m, `- **Target Tayang:** \`${kartu.tanggal}\``);
    brief = ganti(brief, /^- \*\*Sumber Karakeep \/ URL:\*\*.*$/m, `- **Sumber Karakeep / URL:** ${kartu.sumber || "belum diisi"}`);
    if (kartu.catatan) brief = ganti(brief, /\n---\n/, `\n## Catatan dari papan\n\n${kartu.catatan}\n\n---\n`);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, "brief.md"), brief, "utf8");
    if (!reels) fs.writeFileSync(path.join(dir, "slides.html"), slideTemplat, "utf8");
    return { folder: `konten/posts/${nama}/`, baru: true };
  }

  buka(kartu) { this.bukaFolder(this.folder(kartu)); return { ok: true }; }

  // ---------- pekerjaan yang makan waktu ----------
  #jalankan(program, arg, batas) {
    return new Promise((ya) => {
      const anak = spawn(program, arg, { cwd: this.akar, windowsHide: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" } });
      const teks = { out: "", err: "" };
      const kumpul = (n) => (d) => { teks[n] = (teks[n] + d).slice(-400000); };
      anak.stdout.setEncoding("utf8").on("data", kumpul("out"));
      anak.stderr.setEncoding("utf8").on("data", kumpul("err"));
      let habis = false;
      const jam = setTimeout(() => { habis = true; anak.kill(); }, batas);
      anak.on("error", () => { clearTimeout(jam); ya({ ok: false, out: "", err: "Programnya tidak bisa dijalankan." }); });
      anak.on("close", (kode) => { clearTimeout(jam); ya({ ok: kode === 0 && !habis, out: teks.out, err: habis ? "Terlalu lama, jadi dihentikan." : teks.err }); });
    });
  }

  #mulai(jenis, id, jalan) {
    if (this.kerja && !this.kerja.selesai) throw new Gagal("alat", `Masih mengerjakan ${this.kerja.jenis} untuk ${this.kerja.id}. Tunggu sampai selesai.`);
    const kerja = { jenis, id, mulai: Date.now(), selesai: false, ok: null, hasil: null };
    this.kerja = kerja;
    this.menunggu = jalan().then((h) => Object.assign(kerja, h), (e) => { console.error(e); Object.assign(kerja, { ok: false, hasil: { baris: ["Gagal dijalankan."] } }); }).finally(() => { kerja.selesai = true; });
    return kerja;
  }

  render(kartu) {
    const dir = this.folder(kartu);
    const render = this.#perlu("render", "Skrip render tidak ditemukan.");
    const html = path.join(dir, "slides.html");
    if (!fs.existsSync(html)) throw new Gagal("alat", "slides.html belum ada di folder kerja.");
    return this.#mulai("render", kartu.id, async () => {
      const r = await this.#jalankan(process.execPath, [render, "slides", html, path.join(dir, "out")], 3 * MENIT);
      if (!r.ok) return { ok: false, hasil: { baris: [...`${r.err}\n${r.out}`.split(/\r?\n/).filter((b) => b.trim()).slice(-12)] } };
      const cek = this.#jalur("cek");
      if (!fs.existsSync(cek)) return { ok: true, hasil: { baris: ["Slide selesai dirender. Pemeriksa slide tidak ditemukan."] } };
      const c = await this.#jalankan(process.execPath, [cek, dir], 3 * MENIT);
      return { ok: c.ok, hasil: { baris: `${c.out}\n${c.ok ? "" : c.err}`.split(/\r?\n/).filter((b) => b.trim()).slice(-60) } };
    });
  }

  bedah(kartu) {
    const alamat = alamatBedah(kartu.sumber);
    if (!alamat) throw new Gagal("alat", "Sumber kartu ini bukan tautan Instagram, YouTube, atau TikTok.");
    this.#perlu("reel", "reel-read tidak ditemukan di laptop ini.");
    const python = this.#perlu("python", "reel-read tidak ditemukan di laptop ini.");
    return this.#mulai("bedah", kartu.id, async () => {
      const r = await this.#jalankan(python, [this.#jalur("reel"), alamat], 15 * MENIT);
      let isi = null;
      try { isi = JSON.parse(r.out); } catch { /* dijelaskan di bawah */ }
      if (!isi?.ok) return { ok: false, hasil: { baris: [isi?.error ?? r.err.split(/\r?\n/).filter((b) => b.trim()).at(-1) ?? "Sumbernya tidak bisa dibaca."] } };
      const out = typeof isi.out === "string" ? isi.out : "";
      return { ok: true, hasil: { alamat, folder: out, caption: String(isi.info?.description ?? "").slice(0, 6000), transkrip: (out && baca(path.join(out, "transcript.txt")))?.trim().slice(0, 20000) ?? "" } };
    });
  }

  async inbox(cari = "") {
    const skrip = this.#perlu("karakeep", "Skrip Karakeep tidak ditemukan.");
    const tanya = `source:rss -is:archived ${String(cari).slice(0, 200)}`.trim();
    const r = await this.#jalankan(process.execPath, [skrip, "search", tanya, "40"], MENIT);
    this.karakeepTerakhir = r.ok;
    if (!r.ok) throw new Gagal("alat", "Karakeep tidak bisa dibaca. Cek apakah servernya nyala dan laptop ini terhubung.");
    return { bahan: uraikanKarakeep(r.out), lagi: r.out.split("\n")[0].includes("masih ada lagi") };
  }
}
