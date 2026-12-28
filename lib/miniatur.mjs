// Miniatur di memori untuk PNG RGB/RGBA 8-bit dari perender slide.
// Format lain tetap memakai gambar asli. Tidak ada file tambahan di folder konten.
import { createHash } from "node:crypto";
import { promisify } from "node:util";
import * as zlib from "node:zlib";

const buka = promisify(zlib.inflate);
const simpan = promisify(zlib.deflate);
const tanda = Buffer.from("89504e470d0a1a0a", "hex");
const cache = new Map();

function potongan(nama, data) {
  const b = Buffer.alloc(data.length + 12);
  b.writeUInt32BE(data.length);
  b.write(nama, 4);
  data.copy(b, 8);
  b.writeUInt32BE(zlib.crc32(b.subarray(4, -4)), b.length - 4);
  return b;
}

// Prediktor Paeth, filter nomor 4 dalam spesifikasi PNG.
function paeth(a, b, c) {
  const x = Math.abs(b - c), y = Math.abs(a - c), z = Math.abs(a + b - c - c);
  if (x <= y && x <= z) return a;
  return y <= z ? b : c;
}

async function perkecil(png) {
  const header = Buffer.from(png.subarray(16, 29));
  const lebar = header.readUInt32BE(0), tinggi = header.readUInt32BE(4);
  const kanal = header[9] === 2 ? 3 : header[9] === 6 ? 4 : 0;
  if (lebar <= 144 || !tinggi || lebar * tinggi > 5000000 || tinggi > lebar * 3 ||
      !kanal || header[8] !== 8 || header[10] || header[11] || header[12]) return null;
  const blok = [];
  for (let i = 8; i + 12 <= png.length;) {
    const n = png.readUInt32BE(i);
    if (n + 12 > png.length - i) return null;
    const jenis = png.toString("ascii", i + 4, i + 8);
    if (jenis === "IEND") break;
    if (jenis === "IDAT") blok.push(png.subarray(i + 8, i + 8 + n));
    i += n + 12;
  }
  const baris = 1 + lebar * kanal;
  const data = await buka(Buffer.concat(blok), { maxOutputLength: baris * tinggi });
  if (data.length !== baris * tinggi) return null;

  // Balik filter per baris sambil merata-ratakan warna setiap blok piksel.
  const langkah = Math.ceil(lebar / 144);
  const w = Math.ceil(lebar / langkah), h = Math.ceil(tinggi / langkah);
  const kecil = Buffer.alloc(h * (1 + w * kanal));
  const jumlah = new Uint32Array(w * kanal);
  for (let y = 0; y < tinggi; y++) {
    const awal = y * baris;
    const filter = data[awal];
    if (filter > 4) return null;
    for (let x = 0; x < lebar; x++) {
      const kolom = Math.floor(x / langkah) * kanal;
      for (let k = 0; k < kanal; k++) {
        const i = awal + 1 + x * kanal + k;
        const a = x ? data[i - kanal] : 0, b = y ? data[i - baris] : 0;
        if (filter === 1) data[i] += a;
        if (filter === 2) data[i] += b;
        if (filter === 3) data[i] += (a + b) >> 1;
        if (filter === 4) data[i] += paeth(a, b, x && y ? data[i - baris - kanal] : 0);
        jumlah[kolom + k] += data[i];
      }
    }
    if ((y + 1) % langkah && y + 1 < tinggi) continue;
    const tujuan = Math.floor(y / langkah) * (1 + w * kanal) + 1;
    for (let x = 0; x < w; x++) {
      const luas = Math.min(langkah, lebar - x * langkah) * (y % langkah + 1);
      for (let k = x * kanal; k < (x + 1) * kanal; k++) kecil[tujuan + k] = Math.round(jumlah[k] / luas);
    }
    jumlah.fill(0);
  }
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  return Buffer.concat([tanda, potongan("IHDR", header), potongan("IDAT", await simpan(kecil)), potongan("IEND", Buffer.alloc(0))]);
}

export async function miniatur(png) {
  if (png.length < 45 || png.length > 20000000 || !png.subarray(0, 8).equals(tanda)) return png;
  const id = createHash("sha256").update(png).digest("hex");
  if (!cache.has(id)) {
    if (cache.size >= 36) cache.delete(cache.keys().next().value);
    cache.set(id, perkecil(png).catch(() => null));
  }
  const hasil = await cache.get(id);
  return hasil && hasil.length < png.length ? hasil : png;
}
