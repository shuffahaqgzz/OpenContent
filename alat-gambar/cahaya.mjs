// Menggambar ulang contoh gaya cahaya di public/cahaya/. Hanya untuk pengembang, papan tidak membutuhkannya.
// Pakai: node alat-gambar/cahaya.mjs [id ...]   LEBAR=1080 KELUAR=<folder> untuk ukuran lain. Butuh paket playwright-core dan Edge atau Chrome.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const sini = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR ?? process.cwd(), "x.js"))("playwright-core");
const br = await chromium.launch({ channel: process.env.SALURAN ?? "msedge", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
try {
  const h = await br.newPage();
  h.on("pageerror", (e) => { console.error(e.message); process.exitCode = 1; });
  await h.goto(pathToFileURL(path.join(sini, "cahaya.html")).href);
  const semua = await h.evaluate(() => window.ID);
  // Gambar awal bisa cacat selama kartu grafis menyiapkan shadernya, jadi dipanaskan dulu.
  for (let i = 0; i < 8; i += 1) { await h.evaluate((x) => window.gambar(x), semua[i]); await h.waitForTimeout(700); }
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : semua) {
    const data = await h.evaluate((x) => window.gambar(...x), [id, Number(process.env.LEBAR ?? 360)]);
    fs.writeFileSync(path.join(process.env.KELUAR ?? path.join(sini, "..", "public", "cahaya"), `${id}.webp`), Buffer.from(data.split(",")[1], "base64"));
  }
} finally { await br.close(); }
