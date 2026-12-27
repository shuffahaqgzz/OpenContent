import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import * as A from "../public/aturan.js";
import { Alat, alamatBedah, slug, uraikanBrief, uraikanKarakeep } from "../lib/alat.mjs";
import { Simpanan } from "../lib/simpan.mjs";
import { buatServer } from "../server.mjs";

const PNG = Buffer.from("89504e470d0a1a0a", "hex");
function kerja(t, { karakeep = "", render = "", cek = "" } = {}) {
  const akar = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "alat-")));
  t.after(() => fs.rmSync(akar, { recursive: true, force: true, maxRetries: 5 }));
  const tulis = (f, isi) => { const p = path.join(akar, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, isi); };
  const skill = ".agents/skills/beginnerd-carousel";
  fs.mkdirSync(path.join(akar, "konten", "posts"), { recursive: true });
  tulis("konten/_templates/carousel-brief.md", "# Carousel\n\n- **ID Queue:** `#XX`\n- **Pilar:** `[1. AI]`\n- **Target Tayang:** `YYYY-MM-DD`\n- **Sumber Karakeep / URL:** `...`\n\n---\n\n## Caption Instagram & Pinned Comment\n\n**Caption:**\n```text\n[Baris 1: Hook]\n```\n\n**Pinned Comment:**\n```text\nTulis di bawah\n```\n\n## Alt Text\n\n1. `...`\n");
  tulis("konten/_templates/reels-brief.md", "# Reels\n\n- **ID Queue:** `#XX`\n\n---\n\n## Caption Instagram\n```text\n[1 kalimat hook]\n```\n");
  tulis(`${skill}/assets/slides-template.html`, "<html>templat</html>");
  tulis(`${skill}/scripts/karakeep.mjs`, karakeep);
  tulis(`${skill}/scripts/check.mjs`, cek);
  tulis("scripts/render.mjs", render);
  const s = new Simpanan(path.join(akar, "konten", "papan.json"));
  const dibuka = [];
  return { akar, s, tulis, dibuka, alat: new Alat(s.berkas, { rumah: akar, bukaFolder: (d) => dibuka.push(d) }) };
}
const kartu = (isi) => ({ ...A.kartuBaru({ judul: "Judul $& Contoh: Déjà vu!", ...isi }), id: "#07" });

test("folder kerja dibuat dari template dan tidak menimpa yang sudah ada", (t) => {
  const { akar, alat } = kerja(t);
  assert.throws(() => alat.siapkan(kartu()), /target tayang/);
  const k = kartu({ tanggal: "2026-12-30", pilar: 2, sumber: "https://a.b", catatan: "ingat $1" });
  const h = alat.siapkan(k);
  assert.deepEqual(h, { folder: "konten/posts/2026-12-30-judul-contoh-deja-vu/", baru: true });
  const brief = fs.readFileSync(path.join(akar, h.folder, "brief.md"), "utf8");
  for (const x of ["# Judul $& Contoh: Déjà vu!", "`#07`", "`2. Cybersecurity & Privacy`", "`2026-12-30`", "https://a.b", "ingat $1"]) assert.ok(brief.includes(x), x);
  assert.ok(fs.existsSync(path.join(akar, h.folder, "slides.html")));
  fs.writeFileSync(path.join(akar, h.folder, "brief.md"), "punya gue");
  assert.equal(alat.siapkan(k).baru, false);
  assert.equal(fs.readFileSync(path.join(akar, h.folder, "brief.md"), "utf8"), "punya gue");
  const r = alat.siapkan(kartu({ tanggal: "2027-01-01", format: "Reels" }));
  assert.equal(fs.existsSync(path.join(akar, r.folder, "slides.html")), false);
});

test("folder di luar konten/posts ditolak", (t) => {
  const { akar, alat } = kerja(t);
  fs.mkdirSync(path.join(akar, "konten", "posts", "a", "b"), { recursive: true });
  fs.mkdirSync(path.join(akar, "rahasia"));
  fs.symlinkSync(path.join(akar, "rahasia"), path.join(akar, "konten", "posts", "pintas"), "junction");
  assert.equal(alat.folder(kartu({ folder: "konten/posts/a/" })), path.join(akar, "konten", "posts", "a"));
  for (const folder of ["", "konten/posts", "konten/posts/../../rahasia", "rahasia", akar, "C:\\Windows", "konten/posts/a/b", "konten/posts/tidak-ada", "konten/posts/pintas"]) {
    assert.throws(() => alat.folder(kartu({ folder })), { kode: "alat" }, folder);
  }
});

test("bahan unggah dibaca dari brief dan folder out", (t) => {
  const { alat, tulis } = kerja(t);
  const k = kartu({ folder: "konten/posts/x/" });
  tulis("konten/posts/x/brief.md", "# J\r\n\r\n## Caption\r\n\r\n```text\r\nBaris satu\r\n\r\n#tagar\r\n```\r\n\r\n## Pinned Comment\r\n\r\n```text\r\nPin\r\n```\r\n\r\n## Alt Text (IG)\r\n\r\n1. Satu\r\n2. Dua\r\n\r\n## Verifikasi\r\n\r\n1. bukan alt\r\n");
  tulis("konten/posts/x/out/slide-02.png", PNG); tulis("konten/posts/x/out/slide-01.png", PNG); tulis("konten/posts/x/out/lain.txt", "x");
  tulis("konten/posts/x/hasil.MP4", "v");
  const b = alat.bahan(k);
  assert.deepEqual([b.caption, b.pinned, b.alt, b.slide.map((s) => s.nama), b.video, b.basi], ["Baris satu\n\n#tagar", "Pin", ["Satu", "Dua"], ["slide-01.png", "slide-02.png"], ["hasil.MP4"], false]);
  tulis("konten/posts/x/slides.html", "baru");
  const nanti = new Date(Date.now() + 60000);
  fs.utimesSync(path.join(alat.posts, "x", "slides.html"), nanti, nanti);
  assert.equal(alat.bahan(k).basi, true);
  for (const n of ["lain.txt", "../brief.md", "slide-1.png"]) assert.equal(alat.slide(k, n), null);
});

test("isian contoh dari template tidak dianggap caption", (t) => {
  const { alat } = kerja(t);
  const h = alat.siapkan(kartu({ tanggal: "2026-12-30" }));
  const b = alat.bahan(kartu({ folder: h.folder }));
  assert.deepEqual([b.caption, b.pinned, b.alt], ["", "Tulis di bawah", []]);
  assert.deepEqual(uraikanBrief(""), { caption: "", pinned: "", alt: [] });
});

test("render lalu periksa, hanya satu pekerjaan sekaligus", async (t) => {
  const { alat, tulis } = kerja(t, {
    render: `import fs from "node:fs"; const [,, , html, out] = process.argv; if (fs.readFileSync(html, "utf8") === "rusak") { console.error("RENDER ERROR: meluber"); process.exit(1); } fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(out + "/slide-01.png", "x");`,
    cek: `console.log("CEK    satu"); console.log("LOLOS, 1 CEK.");`,
  });
  const k = kartu({ folder: "konten/posts/x y/" });
  tulis("konten/posts/x y/brief.md", "x");
  assert.throws(() => alat.render(k), /slides.html/);
  tulis("konten/posts/x y/slides.html", "ok");
  alat.render(k);
  assert.throws(() => alat.render(k), /Masih mengerjakan/);
  await alat.menunggu;
  assert.deepEqual([alat.kerja.ok, alat.kerja.selesai, alat.kerja.hasil.baris], [true, true, ["CEK    satu", "LOLOS, 1 CEK."]]);
  tulis("konten/posts/x y/slides.html", "rusak");
  alat.render(k); await alat.menunggu;
  assert.equal(alat.kerja.ok, false);
  assert.match(alat.kerja.hasil.baris.join(), /meluber/);
});

test("inbox Karakeep: hasil diurai, kata cari tidak jadi perintah, galat tidak membocorkan isi", async (t) => {
  const { alat, tulis } = kerja(t, { karakeep: `console.log("1 hasil (masih ada lagi)"); console.log("2026-12-26 | abc123 | Judul | pakai garis"); console.log("    https://x.y/z"); console.log("    " + process.argv[3]); console.log("    tag: ai, mcp");` });
  const h = await alat.inbox('a" & calc.exe');
  assert.deepEqual(h, { lagi: true, bahan: [{ tanggal: "2026-12-26", id: "abc123", judul: "Judul | pakai garis", url: "https://x.y/z", ringkas: 'source:rss -is:archived a" & calc.exe', tag: ["ai", "mcp"] }] });
  tulis(".agents/skills/beginnerd-carousel/scripts/karakeep.mjs", `console.error("kunci-rahasia"); process.exitCode = 1;`);
  await assert.rejects(alat.inbox(), (e) => e.kode === "alat" && !e.message.includes("rahasia"));
  assert.equal(alat.daftar().karakeepTerakhir, false);
  assert.deepEqual(uraikanKarakeep("2026-12-26 | a | b\n    javascript:x\n    r\n    tag: "), [{ tanggal: "2026-12-26", id: "a", judul: "b", url: "", ringkas: "r", tag: [] }]);
});

test("alamat bedah dan nama folder", () => {
  assert.equal(alamatBedah("IG Reel AbCdEfGh123 (contoh)"), "https://www.instagram.com/p/AbCdEfGh123/");
  assert.equal(alamatBedah("lihat https://www.youtube.com/watch?v=1 ya"), "https://www.youtube.com/watch?v=1");
  for (const x of ["", "Karakeep (De4)", "https://evil.example/instagram.com/", "file:///c:/x"]) assert.equal(alamatBedah(x), null);
  assert.equal(slug("???"), "konten");
  assert.ok(slug("kata ".repeat(40)).length <= 48);
});

test("tanpa folder BeginNerd, alat mati dengan penjelasan", (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "alat-"));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  const a = new Alat(path.join(d, "data", "papan.json"));
  assert.equal(a.daftar().aktif, false);
  assert.deepEqual(a.agen, { cli: "papan.mjs", skill: false, video: false, bedahVideo: false, pustaka: [] });
  assert.throws(() => a.siapkan(kartu({ tanggal: "2026-12-30" })), { kode: "alat" });
});

test("server: alat lewat kartu saja, gambar ditolak untuk situs lain", async (t) => {
  const { s, alat, tulis, dibuka } = kerja(t);
  tulis("konten/posts/x/out/slide-01.png", PNG);
  s.simpan(A.tambah(A.papanKosong(), { judul: "Satu", folder: "konten/posts/x/" }).papan, "belum-ada");
  const server = buatServer(s, alat);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const { port } = server.address();
  const minta = (metode, jalan, kepala = {}, kirim) => new Promise((ya) => {
    const r = http.request({ host: "127.0.0.1", port, method: metode, path: jalan, headers: { host: `127.0.0.1:${port}`, ...kepala } }, (res) => { let x = ""; res.on("data", (d) => { x += d; }); res.on("end", () => ya([res.statusCode, x])); });
    r.end(kirim && JSON.stringify(kirim));
  });
  const T = { "x-papan": "1" };
  assert.equal((await minta("GET", "/slide/01/slide-01.png", { "sec-fetch-site": "same-origin" }))[0], 200);
  assert.equal((await minta("GET", "/slide/01/slide-01.png", { "sec-fetch-site": "cross-site" }))[0], 403);
  assert.equal((await minta("GET", "/slide/09/slide-01.png"))[0], 400);
  assert.equal((await minta("POST", "/api/buka", {}, { id: "#01" }))[0], 403);
  assert.equal((await minta("POST", "/api/buka", T, { id: "#01", folder: "C:\\" }))[0], 200);
  assert.deepEqual(dibuka, [path.join(alat.posts, "x")]);
  assert.equal((await minta("POST", "/api/bahan", T, { id: "#01" }))[0], 404);
  assert.equal(JSON.parse((await minta("GET", "/api/bahan?id=%2301", T))[1]).slide.length, 1);
  assert.equal(JSON.parse((await minta("GET", "/api/alat", T))[1]).aktif, true);
  const { agen } = JSON.parse((await minta("GET", "/api/papan", T))[1]);
  assert.ok(agen.cli.endsWith("papan.mjs") && !agen.cli.includes("\\") && agen.skill);
});
