import * as A from "./aturan.js";
import { $, berkas, el, hariIni, kabar, kait, kosongkan, papan, pitaBiasa, tangani, tempat, terima, tgl, tombolYakin } from "./inti.js";

// ---------- cadangan ----------
async function pulihkan(isi) {
  try {
    terima(await tempat.pulihkan(isi));
    $("cadangan").close();
    pitaBiasa();
    kait.gambar();
    kabar("Papan dipulihkan. Isi sebelumnya tetap ada di daftar Cadangan.");
  } catch (e) { $("cadangan").close(); tangani(e); }
}

const daftarCadangan = (daftar) => el("ul", { kelas: "baris-daftar" }, daftar.map((c) => el("li", {},
  el("div", {}, `${tgl(c.tanggal, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, ${c.jam}`,
    el("p", { kelas: "meta" }, c.jumlah === null ? "Tidak bisa dibaca." : `${c.jumlah} kartu.${c.terakhir ? ` Perubahan terakhir: ${c.terakhir}.` : ""}`, c.sekarang && " Sama dengan isi sekarang.")),
  c.jumlah !== null && !c.sekarang && tombolYakin("Pulihkan", "Ya, ganti isi papan", () => pulihkan({ nama: c.nama })))));

function pilihBerkas() {
  const kabarnya = el("div", { role: "status" });
  const masukan = el("input", { type: "file", accept: ".json,application/json", "aria-label": "Pulihkan dari file unduhan" });
  masukan.addEventListener("change", async () => {
    const file = masukan.files[0];
    if (!file) return;
    let isi;
    try { isi = JSON.parse(await file.text()); } catch { isi = null; }
    isi = A.naikkan(isi);
    const salah = A.periksaPapan(isi);
    kabarnya.replaceChildren(salah.length
      ? el("p", { kelas: "salah" }, "File itu bukan cadangan papan yang utuh. Isi papan tidak diubah.")
      : el("div", { kelas: "jejer" }, el("span", {}, `${file.name}: ${isi.kartu.length} kartu.`), tombolYakin("Pulihkan file ini", "Ya, ganti isi papan", () => pulihkan({ papan: isi }))));
    masukan.value = "";
  });
  return [el("label", { kelas: "hantu berkas" }, "Pulihkan dari file", masukan), kabarnya];
}

function unduh() {
  const url = URL.createObjectURL(new Blob([`${JSON.stringify(papan, null, 2)}\n`], { type: "application/json" }));
  const a = el("a", { href: url, download: `papan-konten-${hariIni()}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function bukaCadangan() {
  let daftar;
  try { daftar = await tempat.cadangan(); } catch (e) { tangani(e); return; }
  const [tombolFile, kabarFile] = pilihBerkas();
  $("isi-cadangan").replaceChildren(el("div", { kelas: "tumpuk" },
    el("p", {}, tempat.contoh ? "Di laptop, papan ini menyimpan cadangan otomatis tiap kali ada perubahan. Versi contoh tidak menyimpan apa pun."
      : "Cadangan dibuat otomatis tiap kali ada perubahan, di laptop ini. Unduh sesekali dan simpan di tempat lain, supaya aman kalau laptopnya rusak."),
    el("div", { kelas: "jejer" }, el("button", { type: "button", kelas: "hantu", onclick: unduh }, "Unduh cadangan"), tombolFile),
    kabarFile,
    !tempat.contoh && (daftar.length ? daftarCadangan(daftar) : el("p", { kelas: "redup" }, "Belum ada cadangan.")),
    berkas && el("p", { kelas: "jalur" }, berkas)));
  $("cadangan").showModal();
}

export async function gambarRusak(e) {
  let daftar = [];
  try { daftar = await tempat.cadangan(); } catch { /* daftar kosong */ }
  kosongkan(e.isi.berkas);
  $("tambah").disabled = true;
  $("buka-cadangan").disabled = true;
  $("isi").setAttribute("aria-busy", "false");
  $("isi").replaceChildren(el("section", { kelas: "bagian tumpuk" },
    el("h2", {}, e.message),
    el("p", {}, "File yang sekarang tidak diubah. Pilih cadangan untuk memulihkan papan."),
    e.isi.detail?.length > 0 && el("ul", { kelas: "redup" }, e.isi.detail.slice(0, 5).map((d) => el("li", {}, d))),
    daftar.length ? daftarCadangan(daftar) : el("p", {}, "Tidak ada cadangan otomatis. Pakai file yang pernah diunduh."),
    el("div", { kelas: "tumpuk" }, pilihBerkas()),
    el("p", { kelas: "jalur" }, berkas)));
}

