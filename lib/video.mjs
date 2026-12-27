// Pekerjaan video lewat ffmpeg, Whisper, dan Piper di laptop. Tidak ada yang dikirim ke internet.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bacaSrt, jadiSubtitle, tulisAss, tulisSrt } from "../public/naskah.js";
import { jalankan } from "./proses.mjs";

const SINI = path.dirname(fileURLToPath(import.meta.url));
const PY = path.join(SINI, "..", "python");
const MENIT = 60 * 1000;
const TARGET = { I: -14, TP: -1.5, LRA: 11 };
const HDR = ["smpte2084", "arib-std-b67"];

const punya = (() => { const ingat = new Map(); return (p) => { if (!ingat.has(p)) ingat.set(p, spawnSync(p, ["-version"], { stdio: "ignore", windowsHide: true }).status === 0); return ingat.get(p); }; })();
const python = (venv) => path.join(venv, ...(process.platform === "win32" ? ["Scripts", "python.exe"] : ["bin", "python"]));
const pertama = (daftar) => daftar.find((f) => f && fs.existsSync(f)) ?? null;
const paket = (py, nama) => {
  const venv = path.resolve(py, "..", "..");
  const lib = process.platform === "win32" ? [path.join(venv, "Lib")] : (() => { try { return fs.readdirSync(path.join(venv, "lib")).map((d) => path.join(venv, "lib", d)); } catch { return []; } })();
  return lib.some((d) => fs.existsSync(path.join(d, "site-packages", nama)));
};

// Letak alat yang dicari, berurutan. Variabel lingkungan menang.
export function temukan({ akar, rumah = os.homedir(), env = process.env }) {
  const pustaka = path.join(akar, "repos", "pustaka-video");
  const py = [env.OPENCONTENT_PYTHON, python(path.join(pustaka, ".venv")), python(path.join(PY, ".venv"))].filter((f) => f && fs.existsSync(f));
  const suara = (() => {
    if (env.OPENCONTENT_SUARA) return pertama([env.OPENCONTENT_SUARA]);
    for (const d of [path.join(pustaka, "model", "piper"), path.join(PY, "model")]) {
      try { const n = fs.readdirSync(d).find((x) => /^id_.*\.onnx$/.test(x)); if (n) return path.join(d, n); } catch { /* folder tidak ada */ }
    }
    return null;
  })();
  return {
    ffmpeg: punya("ffmpeg") && punya("ffprobe"),
    whisper: py.find((p) => paket(p, "faster_whisper")) ?? null,
    folderModel: env.OPENCONTENT_WHISPER || pertama([path.join(rumah, ".local", "share", "reel-reader", "models")]),
    piper: suara ? py.find((p) => paket(p, "piper")) ?? null : null, suara,
  };
}

const akhir = (r) => `${r.err}\n${r.out}`.split(/\r?\n/).map((b) => b.trim()).filter(Boolean).at(-1) ?? "Tidak ada penjelasan.";
const gagal = (pesan, r) => ({ ok: false, hasil: { baris: [pesan, ...(r ? [akhir(r).slice(0, 400)] : [])] } });

export async function info(berkas) {
  const r = await jalankan("ffprobe", ["-v", "error", "-show_entries",
    "stream=codec_type,codec_name,width,height,avg_frame_rate,color_transfer:stream_tags:stream_side_data=rotation:format=duration,size:format_tags", "-of", "json", berkas], { batas: MENIT });
  let d = null;
  try { d = JSON.parse(r.out); } catch { /* dijelaskan di bawah */ }
  const v = d?.streams?.find((s) => s.codec_type === "video" && s.width);
  if (!r.ok || !v) return null;
  const putar = Math.abs(Number(v.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? 0)) % 180 === 90;
  const [a, b] = String(v.avg_frame_rate).split("/").map(Number);
  const tag = Object.keys(Object.assign({}, d.format?.tags, ...d.streams.map((s) => s.tags))).map((t) => t.toLowerCase());
  return {
    lebar: putar ? v.height : v.width, tinggi: putar ? v.width : v.height, durasi: Number(d.format?.duration ?? 0), ukuran: Number(d.format?.size ?? 0),
    fps: b ? Math.round((a / b) * 100) / 100 : 0, suara: d.streams.some((s) => s.codec_type === "audio"), hdr: HDR.includes(v.color_transfer),
    jejak: [tag.some((t) => /location|gps|xyz/.test(t)) && "lokasi", tag.some((t) => /(^|[.\-_])(make|model)$|manufacturer|android\.version|quicktime\.software/.test(t)) && "nama perangkat"].filter(Boolean),
  };
}

// Pengukuran keras suara sekaligus bahan untuk meratakannya.
export async function ukurSuara(berkas) {
  const r = await jalankan("ffmpeg", ["-hide_banner", "-nostats", "-i", berkas, "-vn", "-af", `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=${TARGET.LRA}:print_format=json`, "-f", "null", "-"], { batas: 5 * MENIT });
  const m = /\{[^{}]*"input_i"[^{}]*\}/.exec(r.err);
  if (!r.ok || !m) return null;
  const j = JSON.parse(m[0]);
  return Number.isFinite(Number(j.input_i)) ? j : { ...j, hening: true };
}

export async function periksa(berkas) {
  const v = await info(berkas);
  if (!v) return null;
  if (!v.suara) return v;
  const s = await ukurSuara(berkas);
  return { ...v, keras: !s || s.hening ? null : Math.round(Number(s.input_i) * 10) / 10 };
}

const ganti = (dari, ke) => { fs.rmSync(ke, { force: true }); fs.renameSync(dari, ke); };
const ruang = async (kerja) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "opencontent-"));
  try { return await kerja(d); } finally { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); }
};

export const transkrip = (alat, video, dir, konteks) => ruang(async (d) => {
  const json = path.join(d, "transkrip.json");
  fs.writeFileSync(path.join(d, "konteks.txt"), konteks, "utf8");
  const r = await jalankan(alat.whisper, ["-I", path.join(PY, "transkrip.py"), video, json, "--konteks", path.join(d, "konteks.txt"), ...(alat.folderModel ? ["--folder-model", alat.folderModel] : [])], { batas: 20 * MENIT });
  if (!r.ok) return gagal("Subtitle belum bisa dibuat.", r);
  const isi = JSON.parse(fs.readFileSync(json, "utf8"));
  if (!isi.words.length) return gagal("Tidak ada ucapan yang terdengar di video ini.");
  const srt = path.join(dir, "subtitle.srt");
  if (fs.existsSync(srt)) fs.copyFileSync(srt, path.join(dir, "subtitle-lama.srt"));
  fs.copyFileSync(json, path.join(dir, "transkrip.json"));
  fs.writeFileSync(srt, tulisSrt(jadiSubtitle(isi.words)), "utf8");
  const ragu = [...new Set(isi.words.filter((w) => w.yakin < 0.5).map((w) => w.text))].slice(0, 12);
  return { ok: true, hasil: { baris: [`${isi.words.length} kata ditulis ke subtitle.srt.`, ...(ragu.length ? [`Dengarkan lagi kata ini: ${ragu.join(", ")}`] : [])] } };
});

export const suara = (alat, dir, naskah) => ruang(async (d) => {
  const [teks, wav] = [path.join(d, "naskah.txt"), path.join(d, "suara.wav")];
  fs.writeFileSync(teks, naskah, "utf8");
  const r = await jalankan(alat.piper, ["-I", path.join(PY, "suara.py"), alat.suara, teks, wav], { batas: 5 * MENIT });
  if (!r.ok) return gagal("Suara sementara belum bisa dibuat.", r);
  fs.copyFileSync(wav, path.join(dir, "suara-sementara.wav"));
  return { ok: true, hasil: { baris: [`Durasinya ${JSON.parse(r.out.trim().split("\n").at(-1)).durasi} detik.`] } };
});

export const rakit = (video, dir, denganSubtitle) => ruang(async (d) => {
  const v = await info(video);
  if (!v) return gagal("File videonya tidak bisa dibaca.");
  const srt = path.join(dir, "subtitle.srt");
  const cue = denganSubtitle && fs.existsSync(srt) ? bacaSrt(fs.readFileSync(srt, "utf8")) : [];
  if (denganSubtitle && !cue.length) return gagal("Subtitle belum ada atau kosong.");
  const saring = [
    v.hdr && "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv",
    "scale=1080:1920:force_original_aspect_ratio=decrease:flags=lanczos,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x09080a,setsar=1,fps=30",
    cue.length && "ass=sub.ass:fontsdir=.", "format=yuv420p",
  ].filter(Boolean).join(",");
  if (cue.length) {
    fs.writeFileSync(path.join(d, "sub.ass"), tulisAss(cue), "utf8");
    fs.copyFileSync(path.join(SINI, "font", "Inter-Bold.ttf"), path.join(d, "Inter-Bold.ttf"));
  }
  const s = v.suara ? await ukurSuara(video) : null;
  const rata = s && !s.hening && ["-af", `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=${TARGET.LRA}:measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}:measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true,aresample=48000`];
  const jadi = path.join(d, "jadi.mp4");
  // Folder kerja ffmpeg adalah folder sementara, jadi nama file di filter tidak perlu diloloskan.
  const r = await jalankan("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", video, "-map", "0:v:0", "-map", "0:a:0?", "-map_metadata", "-1", "-map_chapters", "-1",
    "-vf", saring, ...(rata || []), "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-fflags", "+bitexact", "-flags:v", "+bitexact", "-flags:a", "+bitexact", "-movflags", "+faststart", jadi], { batas: 30 * MENIT, cwd: d });
  if (!r.ok) return gagal("Video belum bisa dirakit.", r);
  const out = path.join(dir, "out");
  fs.mkdirSync(out, { recursive: true });
  const tuju = path.join(out, "reels-siap.mp4");
  fs.copyFileSync(jadi, `${tuju}.baru`);
  ganti(`${tuju}.baru`, tuju);
  return { ok: true, hasil: { baris: [cue.length ? `${cue.length} baris subtitle ditempel.` : "Tanpa subtitle.", v.suara ? "Suara diratakan." : "Video ini tidak punya suara.", ...(v.hdr ? ["Warna HDR dijadikan warna biasa."] : [])], periksa: await periksa(tuju) } };
});

export async function sampul(video, dir, detik) {
  const out = path.join(dir, "out");
  fs.mkdirSync(out, { recursive: true });
  const baru = path.join(out, "sampul-baru.jpg");
  const r = await jalankan("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", String(detik), "-i", video, "-frames:v", "1", "-map_metadata", "-1",
    "-vf", "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x09080a", "-q:v", "2", baru], { batas: MENIT });
  if (!r.ok || !fs.existsSync(baru)) return false;
  ganti(baru, path.join(out, "sampul.jpg"));
  return true;
}
