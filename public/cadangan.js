import * as A from "./aturan.js";
import { periksaGudang } from "./flsr.js";
import { berkasGudang, galat, gudang, muatGudang, rev as revGudang } from "./gudang.js";
import { $, berkas, el, hariIni, kabar, kait, kosongkan, panggil, papan, pitaBiasa, rev, setelahAntre, tempat, terima, tgl } from "./inti.js";
import { ikon } from "./tampilan.js";
import { aksi, bilah, kosong, panel, periksa, tab, tanda, tinjau, tombol, tutupPanel } from "./panel.js";
import { jamVersi, perubahanVersi, ringkasan } from "./ringkasan.js";

function unduh(isi, nama) {
  const url = URL.createObjectURL(new Blob([`${JSON.stringify(isi, null, 2)}\n`], { type: "application/json" }));
  const a = el("a", { href: url, download: `${nama}-${hariIni()}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


let jenis = "papan";
let pilihan = "";
let riwayat = null;
let unggahan = null;
let salahImpor = "";
let rusak = null;
const kini = () => jenis === "papan" ? papan : gudang;
const revisi = () => jenis === "papan" ? papan && rev : revGudang;
const unit = () => jenis === "papan" ? "kartu" : "referensi";
const judul = (c) => c.papan ? c.nama : `${tgl(c.tanggal, { day: "numeric", month: "short", year: "numeric" })} · ${jamVersi(c)}`;

function rincianPerubahan(c) {
  const daftar = c.papan ? perubahanVersi(kini(), c.papan) : c.perubahan;
  if (!kini()) return el("p", { kelas: "warn" }, "Isi sekarang tidak terbaca. Periksa tanggal dan jumlah sebelum memulihkan.");
  if (!daftar) return el("p", { kelas: "warn" }, "Perbedaan per catatan belum tersedia. Mulai ulang server untuk melihat rinciannya.");
  if (!daftar.length) return el("p", {}, "Tidak ada perubahan isi atau urutan.");
  const nama = { cek: "daftar cek", tanggal: "tanggal tayang", nilai: "skor FLSR", rata: "rata-rata", ulang: "pemakaian ulang", dipilih: "tanggal dipilih" };
  const baris = ({ id, aksi, bidang }) => el("li", {}, el("b", {}, id), " · ",
    bidang ? bidang.map((n) => nama[n] ?? n).join(", ") + " berubah" : aksi);
  return el("div", { kelas: "diffversi" }, el("ul", {}, daftar.slice(0, 4).map(baris)),
    daftar.length > 4 && el("details", {}, el("summary", {}, `Lihat ${daftar.length - 4} perubahan lain`), el("ul", {}, daftar.slice(4).map(baris))));
}

function ganti(v) {
  tutupPanel();
  jenis = v;
  salahImpor = "";
  riwayat = null;
  pilihan = "";
  unggahan = null;
}
window.addEventListener("hashchange", () => {
  if (location.hash !== "#cadangan" && !rusak) ganti("papan");
});

function bukaCadangan(untuk = "papan") {
  ganti(untuk);
  if (location.hash === "#cadangan") kait.gambar();
  else location.hash = "#cadangan";
}

function gambarRusak(e) {
  kosongkan(e.isi.berkas);
  rusak = e;
  for (const d of document.querySelectorAll("dialog[open]")) d.close();
  ganti("papan");
  kait.gambar();
}

function muat() {
  // Abaikan jawaban lama kalau pengguna berganti tab atau revisi saat menunggu.
  const permintaan = { sumber: revisi(), daftar: [], sibuk: true };
  riwayat = permintaan;
  tempat.cadangan(jenis).then(({ cadangan, rev }) => {
    permintaan.daftar = cadangan;
    permintaan.rev = rev;
  }).catch((e) => { permintaan.salah = e.message; }).finally(() => {
    permintaan.sibuk = false;
    if (permintaan === riwayat) kait.gambar();
  });
}

function pulihkan(c) {
  const untuk = jenis;
  const versi = riwayat;
  const cek = el("input", { type: "checkbox", onchange: () => { lanjut.disabled = !cek.checked; } });
  const lanjut = tombol(`Ya, ganti isi ${untuk}`, () => {
    if (!cek.checked || lanjut.disabled) return;
    lanjut.disabled = true;
    dialog.close();
    setelahAntre(async () => {
      try {
        if (versi !== riwayat || versi.sumber !== revisi()) throw new Error("Isi berubah. Tinjau lagi sebelum memulihkan.");
        // Server terdahulu belum mengirim rev saat membaca daftar cadangan.
        if (versi.rev === undefined && versi.sumber != null && !tempat.contoh) {
          const terbaru = untuk === "papan" ? await tempat.baca() : await panggil("referensi");
          if (terbaru.rev !== versi.sumber) throw new Error("Isi berubah. Tinjau lagi sebelum memulihkan.");
        }
        const isi = c.papan ? { papan: c.papan } : { nama: c.nama, versi: c.versi };
        const h = await tempat.pulihkan({ untuk, rev: versi.rev ?? versi.sumber ?? undefined, ...isi });
        if (untuk === "papan") { terima(h); rusak = null; }
        await muatGudang();
        ganti(untuk);
        pitaBiasa();
        if (location.hash !== "#cadangan") location.hash = "#cadangan";
        kait.gambar();
        kabar(tempat.contoh ? "Contoh dipulihkan di memori." : "Pemulihan selesai. Isi sebelumnya tetap ada di Cadangan.");
      } catch (e) {
        riwayat = null;
        kait.gambar();
        kabar(e.message, { gagal: true });
      }
    });
  }, "pulihkan", "primary", { disabled: true });
  const dialog = tinjau("Konfirmasi pemulihan", el("p", {}, `${judul(c)} akan menggantikan isi ${untuk} dengan ${c.jumlah} ${unit()}.`),
    rincianPerubahan(c),
    el("p", { kelas: "redup" }, untuk === "papan" ? "Referensi tetap utuh." : "Papan tetap utuh."),
    el("label", { kelas: "inline" }, cek, "Gue sudah meninjau cadangan ini."),
    el("div", { kelas: "jejer" }, tombol("Batal", () => dialog.close()), lanjut));
}

function pilihBerkas() {
  const kolom = el("input", { type: "file", accept: ".json,application/json", "aria-label": "Pulihkan dari file unduhan" });
  kolom.addEventListener("change", async () => {
    const file = kolom.files[0];
    if (!file) return;
    kolom.value = "";
    try {
      const teks = await file.text();
      if (!kolom.isConnected) return;
      const data = JSON.parse(teks.replace(/^\uFEFF/, ""));
      const ref = Array.isArray(data?.referensi);
      const isi = ref ? data : A.naikkan(data);
      if ((ref ? periksaGudang(isi) : A.periksaPapan(isi)).length) throw new Error();
      if (ref && (tempat.contoh || !papan || !(gudang || galat?.bisaPulih))) throw new Error("referensi");
      const tujuan = ref ? "referensi" : "papan";
      if (jenis !== tujuan) ganti(tujuan);
      unggahan = { nama: file.name, papan: isi, jumlah: ref ? isi.referensi.length : isi.kartu.length, rincian: ringkasan(isi) };
      salahImpor = "";
      pilihan = "unggahan";
      periksa("file-cadangan");
    } catch (e) {
      if (!kolom.isConnected) return;
      unggahan = null;
      pilihan = null;
      salahImpor = e.message === "referensi" ? "Pemulihan referensi tidak tersedia di sini." : "File tidak terbaca atau isinya tidak lengkap.";
      tutupPanel();
      kait.gambar();
      $("galat-impor")?.focus();
    }
  });
  return el("label", { kelas: "ghost berkas" }, ikon("open"), "Pulihkan dari file", kolom);
}

function bandingkan(c) {
  const sekarang = kini() && ringkasan(kini());
  const rincian = c.rincian ?? { [jenis === "papan" ? "Konten" : "Referensi"]: c.jumlah };
  const baris = Object.entries(rincian);
  const beda = sekarang && baris.filter(([k, v]) => sekarang[k] !== v);
  const usang = sekarang && riwayat.rev != null && riwayat.rev !== revisi();
  return [
    tanda("swap", "Bandingkan versi"), el("h2", {}, judul(c)),
    c.jumlah == null ? el("p", { kelas: "warn" }, "Cadangan ini tidak bisa dibaca. Pilih versi lain.") : [
      el("table", {}, el("thead", {}, el("tr", {}, ["Data", "Sekarang", "Cadangan"].map((n) => el("th", { scope: "col" }, n)))),
        el("tbody", {}, baris.map(([k, v]) => el("tr", {}, el("th", { scope: "row" }, k), el("td", {}, String(sekarang?.[k] ?? "–")),
          el("td", { kelas: sekarang && sekarang[k] !== v ? "warn" : "" }, String(v)))))),
      el("h3", {}, c.sekarang ? "Sama dengan isi sekarang" : "Jika dipulihkan"),
      usang ? el("p", { kelas: "warn" }, "Data berubah. Tunggu versi terbaru.") :
        c.sekarang ? el("p", {}, "Tidak perlu memulihkan versi ini.") : [
          beda?.length > 0 && el("p", {}, beda.map(([k, v]) => `${k} berubah dari ${sekarang[k]} menjadi ${v}.`).join(" ")),
          rincianPerubahan(c)],
      !c.sekarang && tombol(["Tinjau pemulihan", ikon("right")], () => pulihkan(c), "tinjau-pulih", "ghost wide", { disabled: Boolean(usang || riwayat.sibuk) }),
      el("p", { kelas: "subtle" }, jenis === "papan" ? "Referensi tidak ikut dipulihkan." : "Papan tidak ikut dipulihkan."),
    ],
  ];
}

function selesaiPulih() { rusak = null; ganti("papan"); }

function tampilCadangan() {
  if (!riwayat || riwayat.sumber !== revisi()) muat();
  const daftar = unggahan ? [unggahan, ...riwayat.daftar] : riwayat.daftar;
  const c = pilihan === "" ? daftar.find((x) => !x.sekarang && x.jumlah !== null) ?? daftar[0] :
    daftar.find((x) => (x.papan ? "unggahan" : x.nama) === pilihan);
  const nama = jenis === "papan" ? "papan-konten" : "referensi";
  const sumber = jenis === "papan" ? berkas : berkasGudang;
  const galatFile = jenis === "papan" ? rusak?.message : galat?.pesan;
  aksi(pilihBerkas(), kini() && tombol([ikon("download"), "Unduh " + jenis], () => unduh(kini(), nama), "unduh-" + jenis, "primary"));
  const jenisData = [["papan", "Papan"]];
  if (papan && (gudang || galat?.bisaPulih)) jenisData.push(["referensi", "Referensi"]);
  const daftarIsi = el("div", { kelas: "indexpane history" }, el("h2", {}, "Riwayat otomatis"),
    daftar.map((x) => {
      const kunci = x.papan ? "file-cadangan" : "versi-" + x.nama;
      const info = [x.papan ? "Dari file" : x.sekarang ? "Saat ini" : "", x.jumlah == null ? "Tidak terbaca" : `${x.jumlah} ${unit()}`, x.terakhir].filter(Boolean);
      return tombol([el("span", { kelas: "timeline" }, ikon(x.papan ? "doc" : "time")), el("span", {}, el("b", {}, judul(x)), el("small", {}, info.join(" · "))), ikon("chev")],
        () => { salahImpor = ""; pilihan = x.papan ? "unggahan" : x.nama; periksa(kunci); }, kunci, "entry backuprow", { "aria-pressed": String(x === c) });
    }));
  return [
    bilah(tab("salinan", "Jenis cadangan", jenis, jenisData, (v) => { ganti(v); kait.gambar(); }),
      tanda("archive", tempat.contoh ? "Di memori" : `${riwayat.daftar.length} versi · Lokal`, "muted")),
    galatFile && el("p", { kelas: "salah" }, galatFile, " File saat ini tidak diubah. Pilih cadangan untuk memulihkan."),
    rusak?.isi?.detail?.length && el("ul", { kelas: "redup" }, rusak.isi.detail.slice(0, 5).map((t) => el("li", {}, t))),
    riwayat.salah && kosong(riwayat.salah, tombol("Coba lagi", () => { muat(); kait.gambar(); })),
    salahImpor && el("p", { id: "galat-impor", kelas: "salah", role: "alert", tabIndex: -1 }, salahImpor, " Data sekarang tetap utuh. Pilih file atau versi lain."),
    daftar.length ? panel("backupdesk", daftarIsi, c ? bandingkan(c) : el("p", {}, "Pilih versi untuk membandingkan isinya."), "recovery") :
      riwayat.sibuk ? el("p", { kelas: "muat", role: "status" }, "Membaca cadangan…") :
        !riwayat.salah && kosong(tempat.contoh ? "Versi contoh tidak menyimpan cadangan." : "Belum ada cadangan otomatis.",
          el("p", {}, "Di laptop, tiap perubahan membuat cadangan. Lo juga bisa memilih file yang pernah diunduh.")),
    sumber && el("p", { kelas: "jalur subtle" }, sumber),
  ];
}

export { bukaCadangan, gambarRusak, tampilCadangan, rusak, selesaiPulih };
