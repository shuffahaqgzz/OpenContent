// Menjalankan program lain tanpa shell, dengan batas waktu.
import { spawn } from "node:child_process";

export function jalankan(program, arg, { batas, cwd } = {}) {
  return new Promise((ya) => {
    const anak = spawn(program, arg, { cwd, windowsHide: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" } });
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
