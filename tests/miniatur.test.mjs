import assert from "node:assert/strict";
import test from "node:test";
import { crc32, deflateSync, inflateSync } from "node:zlib";
import { miniatur } from "../lib/miniatur.mjs";

function blok(nama, isi) {
  const hasil = Buffer.alloc(isi.length + 12);
  hasil.writeUInt32BE(isi.length);
  hasil.write(nama, 4);
  isi.copy(hasil, 8);
  hasil.writeUInt32BE(crc32(hasil.subarray(4, -4)), hasil.length - 4);
  return hasil;
}

function contoh(kanal) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(288, 0);
  header.writeUInt32BE(10, 4);
  header[8] = 8;
  header[9] = kanal === 3 ? 2 : 6;
  // Sepasang baris untuk setiap jenis filter. Piksel sama pada setiap baris.
  const piksel = Buffer.from(Array.from({ length: 288 * kanal }, (_, i) => (i * 17 + (i % 7) ** 3) % 256));
  const baris = [];
  for (let y = 0; y < 10; y++) {
    const filter = y >> 1;
    const isi = Buffer.alloc(piksel.length + 1);
    isi[0] = filter;
    for (let i = 0; i < piksel.length; i++) {
      const kiri = piksel[i - kanal] ?? 0, atas = piksel[i];
      isi[i + 1] = piksel[i] - [0, kiri, atas, (kiri + atas) >> 1, atas][filter];
    }
    baris.push(isi);
  }
  const isi = deflateSync(Buffer.concat(baris));
  return { piksel, png: Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), blok("IHDR", header),
    blok("IDAT", isi.subarray(0, 8)), blok("IDAT", isi.subarray(8)), blok("IEND", Buffer.alloc(0))]) };
}

test("miniatur RGB dan RGBA mengecilkan slide tanpa mengubah piksel asli", async () => {
  for (const kanal of [3, 4]) {
    const { png, piksel } = contoh(kanal);
    const asli = Buffer.from(png);
    const mini = await miniatur(png);
    assert.deepEqual(png, asli);
    assert.ok(mini.length < asli.length);
    assert.equal(mini.readUInt32BE(16), 144);
    assert.equal(mini.readUInt32BE(20), 5);
    const data = inflateSync(mini.subarray(41, 41 + mini.readUInt32BE(33)));
    for (let y = 0; y < 5; y++) {
      const awal = y * (1 + 144 * kanal);
      assert.equal(data[awal], 0);
      for (let i = 0; i < 144 * kanal; i++) {
        const k = 2 * i - i % kanal;
        assert.equal(data[awal + 1 + i], Math.round((piksel[k] + piksel[k + kanal]) / 2));
      }
    }
    assert.deepEqual(await miniatur(png), mini);
  }
});

test("gambar kecil, tidak didukung, atau terpotong tetap diteruskan apa adanya", async () => {
  const { png } = contoh(3);
  const mini = await miniatur(png);
  for (const data of [mini, Buffer.from("contoh"), png.subarray(0, 56)]) assert.equal(await miniatur(data), data);
});
