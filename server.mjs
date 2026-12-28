// Server kecil untuk laptop ini saja. Tidak menerima sambungan dari perangkat lain.
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Alat } from "./lib/alat.mjs";
import { miniatur } from "./lib/miniatur.mjs";
import { rujukanKartu } from "./public/flsr.js";
import { berkasReferensi, Gagal, lokasiBawaan, REFERENSI, Simpanan } from "./lib/simpan.mjs";

const PUBLIK = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const TIPE = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
};
const TIPE_MEDIA = { ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".wav": "audio/wav", ".jpg": "image/jpeg" };
const KODE = { bentrok: 409, alat: 400, "tidak-sah": 400, rusak: 422, hilang: 422 };
const MAKS = 4 * 1024 * 1024;

async function badan(req) {
  const potongan = [];
  let besar = 0;
  for await (const p of req) {
    besar += p.length;
    if (besar > MAKS) throw new Gagal("tidak-sah", "Data yang dikirim terlalu besar.");
    potongan.push(p);
  }
  try { return JSON.parse(Buffer.concat(potongan).toString("utf8")); }
  catch { throw new Gagal("tidak-sah", "Data yang dikirim tidak bisa dibaca."); }
}

// Video dikirim sepotong-sepotong supaya bisa digeser tanpa memuat semuanya.
function alirkan(req, res, berkas) {
  const besar = fs.statSync(berkas).size;
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
  let [awal, akhir] = [0, besar - 1];
  if (m && (m[1] || m[2])) {
    awal = m[1] ? Number(m[1]) : Math.max(0, besar - Number(m[2]));
    if (m[1] && m[2]) akhir = Math.min(Number(m[2]), besar - 1);
    if (awal > akhir) { res.writeHead(416, { "content-range": `bytes */${besar}` }); return res.end(); }
  }
  res.writeHead(m ? 206 : 200, {
    "content-type": TIPE_MEDIA[path.extname(berkas).toLowerCase()] ?? "application/octet-stream", "content-length": akhir - awal + 1, "accept-ranges": "bytes",
    ...(m && { "content-range": `bytes ${awal}-${akhir}/${besar}` }), "cache-control": "no-store", "x-content-type-options": "nosniff", "cross-origin-resource-policy": "same-origin",
  });
  if (besar === 0) return res.end();
  const aliran = fs.createReadStream(berkas, { start: awal, end: akhir });
  aliran.on("error", () => res.destroy());
  res.on("close", () => aliran.destroy());
  return aliran.pipe(res);
}

export function buatServer(simpanan, alat = new Alat(simpanan.berkas)) {
  const gudang = new Simpanan(berkasReferensi(simpanan.berkas), { jenis: REFERENSI });
  const untuk = (jenis) => (jenis === "referensi" ? gudang : simpanan);
  const referensi = (id) => {
    const r = gudang.baca().papan.referensi.find((x) => x.id === id);
    if (!r) throw new Gagal("tidak-sah", "Referensi itu tidak ada.");
    return r;
  };
  // File referensi yang rusak tidak boleh menghalangi pembuatan folder.
  const rujukan = (id) => { try { return rujukanKartu(gudang.baca().papan, id); } catch { return null; } };
  const kartu = (id) => {
    const k = simpanan.baca().papan.kartu.find((x) => x.id === id);
    if (!k) throw new Gagal("tidak-sah", "Kartu itu tidak ada.");
    return k;
  };
  const server = http.createServer(async (req, res) => {
    const kirim = (kode, isi, tipe = "application/json; charset=utf-8") => {
      res.writeHead(kode, {
        "content-type": tipe, "cache-control": "no-store", "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer", "cross-origin-resource-policy": "same-origin",
        "content-security-policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      });
      res.end(typeof isi === "string" || Buffer.isBuffer(isi) ? isi : JSON.stringify(isi));
    };
    try {
      const { port } = server.address();
      // Situs lain yang mengarahkan namanya ke 127.0.0.1 berhenti di sini.
      if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) return kirim(403, { pesan: "Alamat ditolak." });
      const url = new URL(req.url, `http://${req.headers.host}`);
      if (url.pathname.startsWith("/api/")) {
        // Permintaan dari situs lain tidak bisa membawa penanda ini tanpa izin server.
        if (req.headers["x-papan"] !== "1") return kirim(403, { pesan: "Permintaan ditolak." });
        const rute = `${req.method} ${url.pathname}`;
        if (rute === "GET /api/papan") return kirim(200, { ...simpanan.baca(), berkas: simpanan.berkas, agen: alat.agen });
        if (rute === "PUT /api/papan") { const b = await badan(req); return kirim(200, simpanan.simpan(b?.papan, b?.rev)); }
        if (rute === "GET /api/referensi") return kirim(200, { ...gudang.baca(), berkas: gudang.berkas });
        if (rute === "PUT /api/referensi") { const b = await badan(req); return kirim(200, gudang.simpan(b?.papan, b?.rev)); }
        if (rute === "GET /api/bedahan") return kirim(200, { hasil: alat.bedahan(referensi(url.searchParams.get("id"))) });
        if (rute === "GET /api/cadangan") {
          const s = untuk(url.searchParams.get("untuk"));
          return kirim(200, { rev: s.revisi(), cadangan: s.cadangan() });
        }
        if (rute === "POST /api/pulihkan") {
          const b = await badan(req);
          const s = untuk(b?.untuk);
          if (b?.rev !== undefined && b.rev !== s.revisi()) throw new Gagal("bentrok", "Isi berubah sejak dibandingkan. Tinjau ulang sebelum memulihkan.");
          return kirim(200, b?.papan ? s.gantiSemua(b.papan, "pulihkan dari file unduhan") : s.pulihkan(b?.nama, b?.versi));
        }
        if (rute === "GET /api/alat") return kirim(200, alat.daftar());
        if (rute === "GET /api/kerja") return kirim(200, { kerja: alat.kerja });
        if (rute === "GET /api/inbox") return kirim(200, await alat.inbox(url.searchParams.get("cari") ?? ""));
        if (rute === "GET /api/bahan") return kirim(200, alat.bahan(kartu(url.searchParams.get("id"))));
        if (req.method === "POST" && ["/api/siapkan", "/api/buka", "/api/render", "/api/bedah", "/api/periksa", "/api/transkrip", "/api/subtitle", "/api/suara", "/api/rakit", "/api/sampul"].includes(url.pathname)) {
          const { id, ...isi } = (await badan(req)) ?? {};
          if (url.pathname === "/api/siapkan") return kirim(200, alat.siapkan(kartu(id), rujukan(id)));
          if (url.pathname === "/api/bedah" && /^R/.test(id ?? "")) return kirim(200, alat.bedahReferensi(referensi(id)));
          return kirim(200, await alat[url.pathname.slice(5)](kartu(id), isi));
        }
        return kirim(404, { pesan: "Tidak ada." });
      }
      if (req.method !== "GET") return kirim(405, { pesan: "Tidak didukung." });
      const gambar = /^\/slide\/(\d{2,6})\/([\w-]+\.png)$/.exec(url.pathname);
      if (gambar) {
        // <img> tidak bisa membawa penanda, jadi asalnya dicek dari kepala browser.
        if (!["same-origin", "none", undefined].includes(req.headers["sec-fetch-site"])) return kirim(403, "Ditolak.", "text/plain; charset=utf-8");
        const isi = alat.slide(kartu(`#${gambar[1]}`), gambar[2]);
        if (!isi) return kirim(404, "Tidak ada.", "text/plain; charset=utf-8");
        return kirim(200, url.searchParams.get("mini") === "1" ? await miniatur(isi) : isi, "image/png");
      }
      const media = /^\/media\/(\d{2,6})\/([^/]+)$/.exec(url.pathname);
      if (media) {
        if (!["same-origin", "none", undefined].includes(req.headers["sec-fetch-site"])) return kirim(403, "Ditolak.", "text/plain; charset=utf-8");
        const f = alat.media(kartu(`#${media[1]}`), decodeURIComponent(media[2]));
        return f ? alirkan(req, res, f) : kirim(404, "Tidak ada.", "text/plain; charset=utf-8");
      }
      const minta = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
      const berkas = path.join(PUBLIK, minta);
      const tipe = TIPE[path.extname(berkas)];
      if (!berkas.startsWith(PUBLIK + path.sep) || !tipe || !fs.existsSync(berkas)) return kirim(404, "Tidak ada.", "text/plain; charset=utf-8");
      return kirim(200, fs.readFileSync(berkas), tipe);
    } catch (e) {
      if (e instanceof Gagal) return kirim(KODE[e.kode] ?? 500, { kode: e.kode, pesan: e.message, detail: e.detail, berkas: untuk(/^\/api\/referensi/.test(req.url) ? "referensi" : "").berkas });
      if (e instanceof URIError) return kirim(400, { pesan: "Alamat tidak bisa dibaca." });
      console.error(e);
      return kirim(500, { kode: "gagal", pesan: "Gagal membaca atau menulis file. Cek apakah disknya penuh atau filenya sedang dikunci." });
    }
  });
  return server;
}

const dengar = (server, port) => new Promise((ya, tidak) => {
  server.once("error", tidak);
  server.listen(port, "127.0.0.1", () => { server.off("error", tidak); ya(server.address().port); });
});

async function papanYangSama(port, berkas) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/papan`, { headers: { "x-papan": "1" }, signal: AbortSignal.timeout(1500) });
    const isi = await r.json();
    return isi.berkas === berkas;
  } catch { return false; }
}

function bukaBrowser(alamat) {
  const [prog, arg] = process.platform === "win32" ? ["cmd", ["/c", "start", "", alamat]]
    : process.platform === "darwin" ? ["open", [alamat]] : ["xdg-open", [alamat]];
  spawn(prog, arg, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

async function utama() {
  const buka = process.argv.includes("--buka");
  const simpanan = new Simpanan(lokasiBawaan());
  const awal = Number(process.env.PAPAN_PORT ?? 4178);
  for (let port = awal; port < awal + 10; port += 1) {
    const server = buatServer(simpanan);
    try {
      await dengar(server, port);
      const alamat = `http://127.0.0.1:${port}/`;
      console.log(`\n  Papan Konten jalan di ${alamat}\n  Data: ${simpanan.berkas}\n\n  Biarkan jendela ini terbuka. Tutup jendela ini kalau sudah selesai.\n`);
      if (buka) bukaBrowser(alamat);
      return;
    } catch (e) {
      if (e.code !== "EADDRINUSE") throw e;
      if (await papanYangSama(port, simpanan.berkas)) {
        console.log("\n  Papan sudah terbuka. Halamannya dibuka lagi di browser.\n");
        if (buka) bukaBrowser(`http://127.0.0.1:${port}/`);
        return;
      }
    }
  }
  console.error("Tidak ada nomor port yang kosong. Tutup program lain, lalu coba lagi.");
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await utama();
