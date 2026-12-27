import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { BINGKAI, CAHAYA, cahayaKartu, cariCahaya, catatCahaya, promptWajah, TAHAN } from "../public/cahaya.js";
import { cariPustaka, JENIS_VIDEO, PUSTAKA } from "../public/pustaka.js";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("34 gaya cahaya lengkap, unik, dan punya gambar", () => {
  assert.equal(CAHAYA.length, 34);
  assert.equal(new Set(CAHAYA.map((c) => c.id)).size, 34);
  for (const c of CAHAYA) {
    for (const f of ["nama", "arti", "pakai", "lampu", "prompt"]) assert.ok(c[f].trim(), `${c.id} ${f}`);
    assert.match(c.id, /^[a-z-]+$/);
    assert.ok(TAHAN.some((t) => t.id === c.tahan), c.id);
    const isi = fs.readFileSync(path.join(AKAR, "public", "cahaya", `${c.id}.webp`));
    assert.equal(isi.toString("latin1", 8, 12), "WEBP", c.id);
  }
  assert.equal(fs.readdirSync(path.join(AKAR, "public", "cahaya")).length, 34);
});

test("prompt memuat cahaya, jarak, dan ucapan tanpa merusak tanda kutip", () => {
  const p = promptWajah(cariCahaya("rembrandt"), { orang: "a man in a black shirt.", bingkai: "dekat", ucapan: 'Password "aman"\nitu mitos.' });
  assert.match(p, /Rembrandt lighting/);
  assert.ok(p.includes(BINGKAI[0].prompt));
  assert.ok(p.includes('says in Indonesian: "Password \'aman\' itu mitos."'));
  assert.ok(!p.includes(".."), "titik dobel");
  assert.ok(!promptWajah(CAHAYA[0]).includes("Indonesian"));
});

test("gaya yang bergerak dan gaya pendukung ditulis berbeda", () => {
  assert.match(promptWajah(cariCahaya("passing")), /Only the light changes/);
  assert.match(promptWajah(cariCahaya("passing")), /not speaking/);
  assert.match(promptWajah(cariCahaya("soft")), /light does not change/);
  assert.match(cariCahaya("strobe").awas, /tiga kilatan per detik/);
});

test("catatan kartu hanya menyimpan satu gaya dan isi lain tetap", () => {
  const satu = catatCahaya("Bahas $& dulu.", cariCahaya("soft"));
  assert.equal(satu, "Bahas $& dulu.\nCahaya: Soft light (soft)");
  const dua = catatCahaya(satu, cariCahaya("mono-red"));
  assert.equal(dua, "Bahas $& dulu.\nCahaya: Monochrome red (mono-red)");
  assert.equal(cahayaKartu({ catatan: dua }).id, "mono-red");
  assert.equal(cahayaKartu({ catatan: "Cahaya: karangan (tidak-ada)" }), null);
  assert.equal(cahayaKartu(null), null);
});

test("tiap jenis video menunjuk pustaka yang ada, dan semua pustaka terpakai", () => {
  assert.equal(PUSTAKA.length, 10);
  for (const j of JENIS_VIDEO) for (const p of j.pakai) assert.ok(cariPustaka(p), `${j.id} ${p}`);
  for (const p of PUSTAKA) {
    assert.match(p.url, /^https:\/\/github\.com\/[\w-]+\/[\w-]+$/);
    assert.ok(JENIS_VIDEO.some((j) => j.pakai.includes(p.id)), p.id);
  }
});

test("perintah cahaya jalan tanpa membaca atau membuat file papan", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "papan-cahaya-"));
  try {
    const env = { ...process.env, PAPAN_DATA: path.join(dir, "papan.json") };
    const jalan = (...a) => execFileSync(process.execPath, [path.join(AKAR, "papan.mjs"), "cahaya", ...a], { env, encoding: "utf8" });
    assert.equal(jalan().trim().split("\n").length, 34);
    assert.match(jalan("split", "ucapan=a=b"), /"a=b"/);
    assert.deepEqual(fs.readdirSync(dir), []);
    for (const a of [["ngawur"], ["split", "warna=merah"], ["split", "dekat"]]) {
      const r = spawnSync(process.execPath, [path.join(AKAR, "papan.mjs"), "cahaya", ...a], { env, encoding: "utf8" });
      assert.equal(r.status, 1);
      assert.match(r.stderr, /tidak dikenal/);
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
