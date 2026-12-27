// Naskah, subtitle, dan pemeriksaan video. Tanpa akses file atau layar, supaya bisa dites sendiri.

export const KATA_PER_MENIT = 145; // laju bicara santai untuk video pendek
export const CAPTION_MAKS = 2200;
export const BARIS_PERTAMA = 125; // kira-kira yang terlihat sebelum "selengkapnya"

export const hitungKata = (t) => (String(t ?? "").match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu) ?? []).length;
export const hitungDetik = (t, laju = KATA_PER_MENIT) => Math.round((hitungKata(t) / laju) * 60);

const isi = (t) => { const x = t.trim().replace(/^`([\s\S]*)`$/, "$1").replaceAll("**", "").trim(); return /^(\.\.\.|…)?$/.test(x) ? "" : x; };
const detik = (t) => { const m = /(\d{1,2}):(\d{2})/.exec(t); return m ? +m[1] * 60 + +m[2] : null; };

// Baris tabel storyboard di brief Reels: waktu, visual, teks di layar, ucapan.
export function uraikanNaskah(md) {
  const hasil = [];
  for (const baris of String(md ?? "").split(/\r?\n/)) {
    if (!/^\s*\|/.test(baris)) continue;
    const kolom = baris.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((k) => k.replaceAll("\\|", "|"));
    const jam = kolom[0]?.match(/\d{1,2}:\d{2}/g);
    if (kolom.length < 4 || jam?.length !== 2) continue;
    hasil.push({ mulai: detik(jam[0]), selesai: detik(jam[1]), nama: /\(([^)]+)\)/.exec(kolom[0])?.[1] ?? "", visual: isi(kolom[1]), teks: isi(kolom[2]), ucapan: isi(kolom[3]) });
  }
  return hasil;
}
export const ucapanPenuh = (naskah) => naskah.map((n) => n.ucapan).filter(Boolean).join("\n\n");

// ---------- subtitle ----------
// Potongan pendek yang nyaman dibaca di HP: berhenti di tanda baca, jeda, atau saat barisnya penuh.
export function jadiSubtitle(kata, { huruf = 26, maksKata = 5, jeda = 0.45 } = {}) {
  const grup = [];
  const teksnya = (g) => g.map((k) => k.teks).join(" ");
  const selesaiKalimat = (g) => /[.!?…,:;]$/.test(g.at(-1).teks);
  for (const k of kata) {
    const kini = { teks: String(k.text ?? "").trim(), start: k.start, end: k.end };
    if (!kini.teks) continue;
    const g = grup.at(-1);
    if (!g || `${teksnya(g)} ${kini.teks}`.length > huruf || g.length >= maksKata || kini.start - g.at(-1).end > jeda || selesaiKalimat(g)) grup.push([kini]);
    else g.push(kini);
  }
  // Satu kata yang tersisa sendirian ditemani kata terakhir dari baris sebelumnya.
  for (let i = 1; i < grup.length; i += 1) {
    const [lalu, g] = [grup[i - 1], grup[i]];
    if (g.length === 1 && lalu.length >= 3 && !selesaiKalimat(lalu) && g[0].start - lalu.at(-1).end <= jeda && `${lalu.at(-1).teks} ${g[0].teks}`.length <= huruf) g.unshift(lalu.pop());
  }
  return grup.map((g, i) => {
    const [mulai, batas] = [g[0].start, grup[i + 1]?.[0].start ?? Infinity];
    return { mulai, selesai: Math.max(mulai + 0.1, Math.min(batas, Math.max(g.at(-1).end + 0.12, mulai + 0.5))), teks: teksnya(g) };
  });
}

const dua = (n, p = 2) => String(n).padStart(p, "0");
export function jamSrt(d) {
  const ms = Math.max(0, Math.round(d * 1000));
  return `${dua(Math.floor(ms / 3600000))}:${dua(Math.floor(ms / 60000) % 60)}:${dua(Math.floor(ms / 1000) % 60)},${dua(ms % 1000, 3)}`;
}
export const tulisSrt = (cue) => cue.map((c, i) => `${i + 1}\n${jamSrt(c.mulai)} --> ${jamSrt(c.selesai)}\n${c.teks}\n`).join("\n");

const JAM = /^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})/;
export function bacaSrt(teks) {
  const hasil = [];
  for (const blok of String(teks ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const baris = blok.trim().split("\n");
    const i = baris.findIndex((b) => JAM.test(b));
    if (i < 0) continue;
    const m = JAM.exec(baris[i]).slice(1).map(Number);
    const isinya = baris.slice(i + 1).join("\n").trim();
    if (isinya) hasil.push({ mulai: m[0] * 3600 + m[1] * 60 + m[2] + m[3] / 1000, selesai: m[4] * 3600 + m[5] * 60 + m[6] + m[7] / 1000, teks: isinya });
  }
  return hasil;
}
export function periksaSubtitle(cue) {
  const n = cue.findIndex((c, i) => !(c.selesai > c.mulai) || (i > 0 && c.mulai < cue[i - 1].mulai));
  return n < 0 ? "" : `Waktu baris ${n + 1} tidak urut.`;
}

const jamAss = (d) => { const cs = Math.max(0, Math.round(d * 100)); return `${Math.floor(cs / 360000)}:${dua(Math.floor(cs / 6000) % 60)}:${dua(Math.floor(cs / 100) % 60)}.${dua(cs % 100)}`; };
// Letaknya di dalam zona aman Reels: tidak tertutup caption di bawah dan tombol di kanan.
export function tulisAss(cue) {
  const bersih = (t) => t.replaceAll("\\", "/").replaceAll("{", "(").replaceAll("}", ")").replace(/\n+/g, "\\N");
  return ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "WrapStyle: 0", "ScaledBorderAndShadow: yes", "", "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: Utama,Inter,72,&H00F3F3F8,&H00F3F3F8,&H000A0809,&H000A0809,-1,0,0,0,100,100,-1,0,1,5,0,2,140,140,420,1", "", "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...cue.map((c) => `Dialogue: 0,${jamAss(c.mulai)},${jamAss(c.selesai)},Utama,,0,0,0,,${bersih(c.teks)}`), ""].join("\n");
}

// ---------- pemeriksaan ----------
export function periksaVideo(v) {
  const r = [];
  const catat = (nama, ok, teks) => r.push({ nama, ok, teks });
  const tegak = Math.abs(v.lebar / v.tinggi - 9 / 16) < 0.01;
  catat("Ukuran", tegak && v.lebar >= 1080, `${v.lebar}×${v.tinggi}${!tegak ? ", bukan 9:16. Saat dirakit, sisanya diisi hitam." : v.lebar < 1080 ? ", lebih kecil dari 1080×1920. Hasilnya bisa buram." : ""}`);
  catat("Durasi", v.durasi >= 3 && v.durasi <= 90, `${Math.round(v.durasi * 10) / 10} detik${v.durasi > 90 ? ". Jauh lebih panjang dari target 45 sampai 75 detik." : v.durasi < 3 ? ". Terlalu pendek." : ""}`);
  catat("Suara", v.suara, v.suara ? "Ada" : "Tidak ada suara di file ini.");
  if (v.keras !== undefined) catat("Keras suara", v.keras !== null && v.keras >= -17 && v.keras <= -11, v.keras === null ? "Hening" : `${v.keras} LUFS${v.keras < -17 ? ", terlalu pelan" : v.keras > -11 ? ", terlalu keras" : ""}`);
  catat("Laju gambar", v.fps >= 23 && v.fps <= 61, `${v.fps} gambar per detik`);
  catat("Data pribadi", v.jejak.length === 0, v.jejak.length ? `File menyimpan ${v.jejak.join(" dan ")}. Hilang saat dirakit.` : "Tidak ada lokasi atau nama perangkat");
  return r;
}

export function periksaCaption(teks) {
  const t = String(teks ?? "").trim();
  if (!t) return null;
  const panjang = [...t].length;
  const pertama = [...t.split("\n")[0]].length;
  const tagar = (t.match(/#[\p{L}\p{N}_]+/gu) ?? []).length;
  const awas = [panjang > CAPTION_MAKS && `Kelebihan ${panjang - CAPTION_MAKS} huruf.`, pertama > BARIS_PERTAMA && "Baris pertamanya terpotong di layar."].filter(Boolean);
  return { teks: `${panjang.toLocaleString("id-ID")} dari ${CAPTION_MAKS.toLocaleString("id-ID")} huruf, ${tagar} tagar, baris pertama ${pertama} huruf.`, awas: awas.join(" ") };
}
