// Halaman Referensi dan Sortir.
import * as A from "./aturan.js";
import { alamatBedah, isiBedahan } from "./bahan.js";
import * as F from "./flsr.js";
import { berkasGudang, galat, gudang, ubahGudang } from "./gudang.js";
import { $, el, hantu, hariIni, jalankan, kabar, kait, panggil, papan, pilar, tangani, tempat, tgl, tunggu } from "./inti.js";
import { buatIsian } from "./isian.js";
import { bukaKartu } from "./kartu.js";
import { bukaCadangan } from "./cadangan.js";
import { ikon, meter, nomor } from "./tampilan.js";
import { aksi, bilah, cariTeks, kosong, panel, periksa, pilih, tab, tinjau, tombol, tutupPanel } from "./panel.js";

const angka = (n) => (n === null ? "–" : n.toLocaleString("id-ID"));
const pilihanPilar = A.PILAR.map((p) => [String(p.id), p.nama]);
const apaAdanya = (daftar) => daftar.map((x) => [x, x]);
const keTeks = (x) => Object.fromEntries(Object.entries(x).map(([n, v]) => [n, v === null ? "" : typeof v === "number" ? (n === "pilar" ? String(v) : angka(v)) : v]));
function dariTeks(isi) {
  const h = { ...isi };
  if ("pilar" in h) h.pilar = Number(h.pilar);
  for (const n of ["angka", "rata"]) if (n in h) h[n] = F.bacaAngka(h[n]);
  return h;
}
const salahAngka = (isi, nama, label) => {
  const n = F.bacaAngka(isi[nama]);
  if (n === undefined) return [`${label} tidak bisa dibaca. Contoh: 52300 atau 52,3 rb.`, nama];
  if (nama === "rata" && n === 0) return [`${label} harus di atas 0. Kosongkan kalau belum tahu.`, nama];
  return null;
};
const cocokAkun = (nama, platform) => gudang.akun.find((a) => a.nama.toLowerCase() === nama.toLowerCase() && a.platform === platform);

// ---------- dialog referensi ----------
const isianReferensi = buatIsian($("isian-referensi"), {
  kelompok: [
    { bidang: [
      { nama: "judul", label: "Judul atau ide", lebar: true, maks: F.TEKS.judul },
      { nama: "tautan", label: "Tautan", lebar: true, maks: F.TEKS.tautan, contoh: "https://" },
      { nama: "akun", label: "Akun", maks: F.TEKS.akun, daftar: "daftar-akun" },
      { nama: "platform", label: "Platform", pilihan: apaAdanya(F.PLATFORM) },
      { nama: "pilar", label: "Pilar", pilihan: pilihanPilar },
      { nama: "format", label: "Format buatan sendiri", pilihan: [["", "Belum diputuskan"], ...apaAdanya(A.FORMAT)] },
      { nama: "angka", label: "Angka kontennya", mode: "decimal", contoh: "52,3 rb" },
      { nama: "rata", label: "Rata-rata akunnya", mode: "decimal", contoh: "10 rb" },
      { nama: "ukuran", label: "Yang dihitung", pilihan: apaAdanya(F.UKURAN) },
      { nama: "tanggal", label: "Tanggal tayang", jenis: "date" },
    ] },
    { bidang: [
      { nama: "hook", label: "Hook tiga detik pertama", lebar: true, baris: 2, maks: F.TEKS.hook },
      { nama: "masalah", label: "Masalah yang dibahas", lebar: true, maks: F.TEKS.masalah },
      { nama: "bentuk", label: "Bentuk dan durasi", lebar: true, maks: F.TEKS.bentuk, contoh: "Video 34 detik, bicara ke kamera" },
      { nama: "pola", label: "Pola yang membuatnya berhasil", lebar: true, baris: 2, maks: F.TEKS.pola },
      { nama: "pembeda", label: "Pembeda versi sendiri, satu kalimat", lebar: true, maks: F.TEKS.pembeda },
    ] },
    { judul: "Bedahan lengkap", bidang: [
      { nama: "sampul", label: "Sampul", lebar: true, maks: F.TEKS.sampul },
      { nama: "visual", label: "Visual", lebar: true, maks: F.TEKS.visual },
      { nama: "audio", label: "Audio", lebar: true, maks: F.TEKS.audio },
      { nama: "alur", label: "Alur naskah", lebar: true, baris: 3, maks: F.TEKS.alur },
      { nama: "gaya", label: "Gaya bicara", lebar: true, maks: F.TEKS.gaya },
      { nama: "ajakan", label: "Ajakan penutup", lebar: true, maks: F.TEKS.ajakan },
    ] },
  ],
  periksa: (isi) => (!isi.judul ? ["Judul wajib diisi.", "judul"]
    : isi.tautan && !/^https?:\/\/\S+$/.test(isi.tautan) ? ["Tautan harus diawali https://", "tautan"]
      : salahAngka(isi, "angka", "Angka kontennya") ?? salahAngka(isi, "rata", "Rata-ratanya")),
  simpan: (id, isi, tambahan) => {
    let nomor = id;
    return ubahGudang((g) => {
      if (id) return F.ubahReferensi(g, id, dariTeks(isi));
      const h = F.tambahReferensi(g, { ...tambahan, ...dariTeks(isi) });
      nomor = h.id;
      return h.gudang;
    }, () => (id ? `${id} disimpan.` : `${nomor} ditambahkan ke Referensi.`));
  },
  hapus: (id) => ubahGudang((g) => F.hapusReferensi(g, id), `${id} dihapus.`),
  sesuaikan: (isi, f, mengetik) => {
    const a = mengetik && gudang && isi.akun && cocokAkun(isi.akun, isi.platform);
    if (a?.rata && !isi.rata && document.activeElement !== f.rata) { f.rata.value = angka(a.rata); f.ukuran.value = a.ukuran; return hitungan({ ...isi, rata: f.rata.value }); }
    return hitungan(isi);
  },
});
function hitungan(isi) {
  const [n, r] = [F.bacaAngka(isi.angka), F.bacaAngka(isi.rata)];
  const x = n !== undefined && r ? F.rasio({ angka: n, rata: r }) : null;
  return el("p", { kelas: "redup", role: "status" }, x === null ? "Isi angka konten dan rata-rata akunnya untuk menghitung rasio."
    : `Rasio ${angka(x)}. ${x >= F.LAYAK_BEDAH ? "Layak dibedah." : x >= F.LAYAK_LIHAT ? "Layak dilihat." : "Belum menonjol dibandingkan konten lain di akun itu."}`);
}

export function bukaReferensi(id, isi, fokus) {
  if (!gudang) return kabar(galat?.pesan ?? "Referensi belum termuat.", { gagal: true });
  $("daftar-akun").replaceChildren(...gudang.akun.map((a) => el("option", { value: a.nama })));
  const r = id ? gudang.referensi.find((x) => x.id === id) : F.referensiBaru(isi);
  if (!r) return undefined;
  const kartu = papan.kartu.find((k) => k.id === r.kartu);
  const { lalu } = isianReferensi;
  return isianReferensi.buka(id, keTeks(r), {
    judul: id ? `Referensi ${id}` : "Referensi baru", fokus, tambahan: isi,
    tombol: id ? [
      r.tautan && el("a", { kelas: "hantu", href: r.tautan, target: "_blank", rel: "noopener noreferrer" }, "Buka tautan"),
      !tempat.contoh && alamatBedah(r.tautan) && hantu("Bedah isinya", lalu(() => bedahReferensi(id))),
      kartu && hantu(`Lihat ${kartu.id}`, lalu(() => bukaKartu(kartu.id))),
      !kartu && (r.arsip ? hantu("Kembalikan ke Sortir", lalu(() => arsipkan(id, false))) : hantu("Nilai di Sortir", lalu(() => keSortir(id)))),
    ].filter(Boolean) : [],
  });
}
const arsipkan = (id, arsip) => ubahGudang((g) => F.ubahReferensi(g, id, { arsip }), arsip ? `${id} disimpan sebagai referensi saja.` : `${id} kembali jadi kandidat.`);

// ---------- bedah ----------
async function bedahReferensi(id, ulang = false) {
  const kotak = $("isi-bedah");
  $("judul-bedah").textContent = `Isi ${id}`;
  kotak.replaceChildren(el("p", { kelas: "redup" }, "Membaca hasil bedah…"));
  if (!$("bedah").open) $("bedah").showModal();
  const tampil = (hasil, terisi) => kotak.replaceChildren(el("div", { kelas: "tumpuk" },
    terisi && el("p", {}, terisi), isiBedahan(hasil), el("div", { kelas: "jejer" }, hantu("Lanjut mengisi referensi", () => { $("bedah").close(); bukaReferensi(id, null, "pola"); }), !terisi && hantu("Ambil ulang", () => bedahReferensi(id, true)))));
  try {
    const { hasil } = ulang ? { hasil: null } : await panggil(`bedahan?id=${id}`);
    if (hasil) return tampil(hasil);
    kotak.replaceChildren(el("div", { kelas: "tumpuk" }, el("p", {}, "Mengambil video atau slide dan menulis transkripnya. Bisa beberapa menit."), el("p", { kelas: "redup" }, "Dialog ini boleh ditutup. Hasilnya diberi tahu kalau sudah selesai.")));
    await panggil("bedah", "POST", { id });
    const h = await tunggu("bedah", id);
    if (!h) return undefined;
    if (!h.ok) throw new Error(`Sumbernya tidak bisa dibaca. ${h.hasil.baris.join(" ")}`);
    let terisi = [];
    await ubahGudang((g) => {
      const r = g.referensi.find((x) => x.id === id);
      const isi = r ? F.dariBedah(r, h.hasil) : {};
      terisi = Object.keys(isi);
      return terisi.length ? F.ubahReferensi(g, id, isi) : g;
    });
    if ($("judul-bedah").textContent === `Isi ${id}`) tampil(h.hasil, terisi.length ? `Terisi otomatis: ${terisi.join(", ")}. Isian yang sudah ada tidak diubah.` : "Tidak ada isian kosong yang bisa diisi otomatis.");
    if (!$("bedah").open) kabar(`Isi ${id} sudah siap. Buka lagi lewat Bedah isinya.`);
  } catch (e) {
    kotak.replaceChildren(el("p", { kelas: "salah" }, e.message));
    if (!$("bedah").open) tangani(e);
  }
  return undefined;
}

// ---------- dialog akun ----------
const isianAkun = buatIsian($("isian-akun"), {
  kelompok: [{ bidang: [
    { nama: "nama", label: "Nama akun", lebar: true, maks: F.TEKS.akun, contoh: "@namaakun" },
    { nama: "platform", label: "Platform", pilihan: apaAdanya(F.PLATFORM) },
    { nama: "pilar", label: "Pilar", pilihan: pilihanPilar },
    { nama: "rata", label: "Rata-rata 10–20 konten terakhir", mode: "decimal", contoh: "10 rb" },
    { nama: "ukuran", label: "Yang dihitung", pilihan: apaAdanya(F.UKURAN) },
  ] }],
  periksa: (isi) => (!isi.nama ? ["Nama akun wajib diisi.", "nama"] : salahAngka(isi, "rata", "Rata-ratanya")),
  simpan: (id, isi) => {
    const h = dariTeks(isi);
    if (h.rata) h.dicek = hariIni();
    return ubahGudang((g) => (id ? F.ubahAkun(g, id, h) : F.tambahAkun(g, h).gudang), id ? `${id} disimpan.` : `${isi.nama} ditambahkan.`);
  },
  hapus: (id) => ubahGudang((g) => F.hapusAkun(g, id), `${id} dihapus.`),
});
function bukaAkun(id) {
  const a = id ? gudang.akun.find((x) => x.id === id) : F.akunBaru();
  if (a) isianAkun.buka(id, keTeks(a), { judul: id ? `Akun ${id}` : "Akun pantauan baru" });
}

// ---------- halaman Referensi ----------
const saring = { cari: "", pilar: "", rasio: "" };
const bermasalah = () => [el("section", { kelas: "bagian tumpuk" }, el("h2", {}, "Referensi belum bisa dibuka"), el("p", { kelas: "salah" }, galat?.pesan ?? "Referensi belum termuat."),
  galat?.bisaPulih && el("p", {}, "Filenya tidak diubah. Pilih cadangan untuk memulihkannya."), galat?.bisaPulih && el("div", {}, hantu("Buka Cadangan", () => bukaCadangan("referensi"))), berkasGudang && el("p", { kelas: "jalur" }, berkasGudang))];


let daftarAkun = false;
const rasio = (r) => F.rasio(r) === null ? "–" : `${angka(F.rasio(r))}×`;

function keSortir(id) {
  kandidat = id;
  kelompok = "semua";
  if (location.hash === "#sortir") periksa("sortir-" + id);
  else {
    window.addEventListener("hashchange", () => periksa("sortir-" + id), { once: true });
    location.hash = "#sortir";
  }
}

function rincian(r) {
  const lanjut = (fn) => () => { d.close(); fn(); };
  const d = tinjau(`Referensi ${r.id}`,
    el("h3", {}, r.judul), el("p", { kelas: "muted" }, [r.akun, r.platform, pilar(r.pilar).nama].filter(Boolean).join(" · ")),
    el("div", { kelas: "miniroll" }, [[r.ukuran, angka(r.angka)], ["Rata-rata akun", angka(r.rata)], ["Rasio", rasio(r)]].map(([nama, nilai]) =>
      el("div", {}, el("small", {}, nama), el("b", {}, nilai)))),
    [["Hook", r.hook], ["Pola", r.pola], ["Pembeda", r.pembeda]].map(([nama, isi]) =>
      el("div", {}, el("h3", {}, nama), el("p", { kelas: "redup" }, isi || "Belum ditulis."))),
    el("div", { kelas: "jejer" },
      r.tautan && el("a", { kelas: "bare", href: r.tautan, target: "_blank", rel: "noopener noreferrer" }, "Buka sumber", ikon("open")),
      !tempat.contoh && alamatBedah(r.tautan) && tombol("Bedah isinya", lanjut(() => bedahReferensi(r.id)), "bedah-" + r.id, "bare")),
    el("div", { kelas: "jejer" },
      tombol("Edit referensi", lanjut(() => bukaReferensi(r.id)), "edit-" + r.id),
      F.terpakai(r, papan) ? tombol(`Lihat ${r.kartu}`, lanjut(() => bukaKartu(r.kartu)), "kartu-ref", "primary") :
        r.arsip ? tombol("Kembalikan ke Sortir", lanjut(() => arsipkan(r.id, false)), "pulih-ref", "primary") :
          tombol(["Nilai di Sortir", ikon("right")], lanjut(() => keSortir(r.id)), "nilai-ref", "primary")));
}

function barisRef(r) {
  const s = F.skor(r);
  const status = F.terpakai(r, papan) ? `Di ${r.kartu}` : r.arsip ? "Diarsipkan" : !s.lengkap ? "Belum dinilai" : s.lolos ? "Lolos" : "Ditinjau";
  return tombol([
    el("span", { kelas: "combo" }, el("code", {}, r.id), el("span", {}, el("b", {}, r.judul),
      el("small", {}, [r.akun, r.platform, r.ukuran !== "Tayangan" && r.ukuran].filter(Boolean).join(" · ")))),
    el("span", {}, pilar(r.pilar).pendek), el("span", { title: r.ukuran }, angka(r.angka)), el("span", {}, angka(r.rata)),
    el("span", { kelas: "factor" }, el("b", {}, rasio(r)), el("progress", { value: Math.min(F.rasio(r) || 0, 8), max: 8, "aria-hidden": "true" })),
    el("span", {}, status), ikon("chev"),
  ], () => rincian(r), `ref-${r.id}`, "tableline");
}

function barisAkun(a, kini) {
  const basi = a.dicek && A.selisihHari(a.dicek, kini) > F.HARI_CEK_AKUN;
  return el("div", { kelas: "tableline" },
    el("div", {}, tombol(a.nama, () => bukaAkun(a.id), `akun-${a.id}`, "jobtitle"),
      el("small", { kelas: basi || !a.rata ? "warn" : "" }, !a.rata ? "Rata-rata belum diisi" :
        `${a.ukuran} · ${basi ? "Hitung lagi" : a.dicek ? "Dicek " + tgl(a.dicek) : "Belum dicek"}`)),
    el("span", {}, a.platform), el("span", {}, pilar(a.pilar).pendek), el("span", {}, angka(a.rata)),
    tombol([ikon("plus"), "Referensi"], () => bukaReferensi(null, {
      akun: a.nama, platform: a.platform, pilar: a.pilar, ukuran: a.ukuran, rata: a.rata,
    }), `dari-${a.id}`, "ghost", { "aria-label": `Tambah referensi dari ${a.nama}` }));
}

function tampilReferensi(kini) {
  if (!gudang) return bermasalah();
  const akun = daftarAkun;
  const reset = () => { Object.assign(saring, { cari: "", pilar: "", rasio: "" }); kait.gambar(); };
  const ubah = (nama) => (v) => { saring[nama] = v; kait.gambar(); };
  const daftar = akun ? gudang.akun.filter((a) =>
    (!saring.pilar || a.pilar === Number(saring.pilar)) && [a.nama, a.platform].join(" ").toLowerCase().includes(saring.cari.trim().toLowerCase())) :
    F.cariReferensi(gudang, { cari: saring.cari, pilar: saring.pilar, rasioMin: Number(saring.rasio) }).reverse();
  const kepala = akun ? ["Akun", "Platform", "Pilar", "Rata-rata", ""] : ["Judul dan akun", "Pilar", "Angka", "Rata-rata", "Rasio", "Status", ""];
  aksi(akun ? tombol([ikon("plus"), "Tambah akun"], () => bukaAkun(null), "tambah-akun", "primary") :
    tombol([ikon("plus"), "Tambah referensi"], () => bukaReferensi(null), "tambah-referensi", "primary"));
  const ada = akun ? gudang.akun.length : gudang.referensi.length;
  return [
    bilah(tab("gudang", "Daftar riset", akun ? "akun" : "ref", [["ref", "Referensi", gudang.referensi.length], ["akun", "Akun pantauan", gudang.akun.length]],
      (v) => { daftarAkun = v === "akun"; reset(); }),
    cariTeks("ref-cari", akun ? "Cari akun" : "Cari pola atau judul", saring.cari, ubah("cari")),
    pilih("ref-pilar", "Saring pilar", saring.pilar, [["", "Semua pilar"], ...A.PILAR.map((p) => [p.id, p.pendek])], ubah("pilar")),
    !akun && pilih("ref-rasio", "Saring rasio", saring.rasio, [["", "Semua rasio"], ["3", "Minimal 3×"], ["5", "Minimal 5×"]], ubah("rasio"))),
    daftar.length ? el("div", { kelas: "tabular " + (akun ? "acctable" : "sourceTable") },
      el("div", { kelas: "tableline thead2" }, kepala.map((t) => el("span", {}, t))),
      daftar.map((x) => akun ? barisAkun(x, kini) : barisRef(x))) :
      ada ? kosong("Tidak ada yang cocok.", tombol("Hapus filter", reset)) :
        kosong(akun ? "Belum ada akun pantauan." : "Belum ada referensi.", !akun && el("a", { href: "#inbox", kelas: "ghost" }, "Buka Inbox", ikon("right"))),
    el("div", { kelas: "spread footline" }, el("small", {}, `${daftar.length} ${akun ? "akun" : "referensi"}`),
      el("small", {}, akun ? "Pantau 5–10 akun. Rata-rata terisi otomatis saat memilih akun di referensi." :
        "Rasio membandingkan angka konten dengan rata-rata akun. Mulai 3× layak dilihat, 5× layak dibedah.")),
  ];
}

export { tampilReferensi };

// ---------- halaman Sortir ----------
async function jadikanKartu(r) {
  let isi;
  try { isi = F.isiKartu(r); } catch (e) { return kabar(e.message, { gagal: true }); }
  let nomor;
  if (!await jalankan((p) => { const h = A.tambah(p, isi); nomor = h.id; return h.papan; }, () => `${nomor} dibuat di kolom Ide.`)) return undefined;
  if (!await ubahGudang((g) => F.ubahReferensi(g, r.id, { kartu: nomor, dipilih: hariIni() }))) kabar(`${nomor} sudah dibuat, tapi ${r.id} belum tertaut. Hapus ${nomor}, lalu coba lagi.`, { gagal: true });
  return undefined;
}


let kandidat = "";
let kelompok = "semua";
const label = { pilar: "Pilar", bukti: "Bukti", kerja: "Pengerjaan", beda: "Pembeda" };

function aturan() {
  tinjau("Aturan FLSR", el("p", {}, `Minimal ${F.LOLOS} dari ${F.TOTAL}. Pilar, Bukti, dan Pembeda wajib lebih dari nol. Pilih dari tiga teratas dan tulis pembedanya sebelum membuat kartu.`),
    el("div", {}, el("h3", {}, "Performa"), el("p", {}, "Tanpa angka atau di bawah 3× mendapat 0. Mulai 3× mendapat 1. Mulai 5× mendapat 2.")),
    F.KRITERIA.map((k) => el("div", {}, el("h3", {}, k.nama), k.arti.map((t, i) => el("p", { kelas: "redup" }, `${i} · ${t}`)))));
}

function nilai(r, k) {
  const n = r.nilai[k.id];
  return el("div", { kelas: "pointrow" }, el("span", {}, el("b", {}, label[k.id]), el("small", {}, k.arti[n] ?? "Belum dinilai")),
    el("div", { kelas: "seg", role: "group", "aria-label": k.nama }, k.arti.map((t, i) => {
      const judul = `${label[k.id]} ${i} · ${t}` + (n === i ? " · Tekan lagi untuk mengosongkan" : "");
      return tombol(String(i), () => {
        ubahGudang((g) => F.nilai(g, r.id, k.id, n === i ? null : i)).then((ok) => {
          if (!ok || location.hash !== "#sortir" || kelompok === "semua") return;
          // Nilai terakhir bisa memindahkan kandidat keluar dari filter aktif.
          if (!document.querySelector(`[data-kunci="sortir-${r.id}"]`)) {
            tutupPanel();
            kait.gambar();
            document.querySelector(`[data-kunci="skor-${kelompok}"]`)?.focus();
            kabar(kelompok === "cek" ? `${r.id} lolos. Lihat di Kandidat.` : `${r.id} keluar dari tiga teratas.`);
          }
        });
      }, `nilai-${k.id}-${r.id}-${i}`, "i", { title: judul, "aria-label": judul, "aria-pressed": String(i === n) });
    })));
}

function skorTampil(r, s) {
  const mulai = F.KRITERIA.some(({ id }) => r.nilai[id] !== null);
  return { angka: mulai ? String(s.total) : "–", tahap: s.lengkap ? "Final" : mulai ? "Sementara" : "Belum dinilai" };
}

let tersimpan = null;
function penilaian(r, s, lolos) {
  const skor = skorTampil(r, s);
  const beda = el("textarea", { rows: 2, maxLength: F.TEKS.pembeda, value: r.pembeda, "data-kunci": `beda-${r.id}`, placeholder: "Tulis pembeda konten lo" });
  const pesan = el("p", { kelas: "subtle", role: "status" });
  const status = el("div", { kelas: "savehint", role: "status" });
  if (tersimpan?.id === r.id && tersimpan.teks === r.pembeda) {
    const { sebelum, teks } = tersimpan;
    status.append("Tersimpan", tombol("Urungkan", () => {
      tersimpan = null;
      ubahGudang((g) => {
        if (g.referensi.find((x) => x.id === r.id)?.pembeda !== teks) throw new Error("Pembeda sudah berubah. Periksa lagi sebelum mengedit.");
        return F.ubahReferensi(g, r.id, { pembeda: sebelum });
      });
    }, "urung-beda-" + r.id, "bare"));
  }
  let berubah = false;
  let proses;
  function simpan() {
    if (!berubah) return proses;
    berubah = false;
    const v = beda.value.trim();
    const sebelum = gudang?.referensi.find((x) => x.id === r.id)?.pembeda;
    if (v !== sebelum) {
      status.textContent = "Menyimpan…";
      tersimpan = { id: r.id, teks: v, sebelum };
      proses = ubahGudang((g) => F.ubahReferensi(g, r.id, { pembeda: v })).then((ok) => {
        if (!ok) { berubah = true; status.textContent = "Belum tersimpan. Tekan Enter untuk mencoba lagi."; }
        return ok;
      });
    } else {
      status.textContent = "";
    }
    return proses;
  }
  const ambil = tombol(["Jadikan kartu", ikon("right")], () => {
    const d = tinjau("Jadikan kartu ide", el("h3", {}, r.judul), el("p", {}, `${pilar(r.pilar).nama} · ${r.format || "Carousel"} · Belum terjadwal`),
      el("div", {}, el("h3", {}, "Pola"), el("p", {}, r.pola || "Belum ditulis.")),
      el("div", {}, el("h3", {}, "Pembeda"), el("p", {}, beda.value.trim())),
      el("div", { kelas: "jejer" }, tombol("Batal", () => d.close()), tombol("Buat kartu", async (e) => {
        e.currentTarget.disabled = true;
        d.close();
        await simpan();
        const item = gudang && F.teratas(gudang, papan).find((x) => x.r.id === r.id)?.r;
        if (!item || item.pembeda !== beda.value.trim()) return kabar("Data berubah. Tinjau lagi nilai dan pembeda.", { gagal: true });
        tutupPanel();
        await jadikanKartu(item);
      }, "buat-kartu", "primary")));
  }, "ambil-" + r.id, "primary");
  const sesuaikan = () => {
    ambil.disabled = !lolos || !beda.value.trim();
    pesan.textContent = !s.lolos ? s.alasan : !lolos ? "Lolos FLSR, di luar tiga teratas." :
      !beda.value.trim() ? "Tulis pembeda sebelum membuat kartu." : "Lolos FLSR dan masuk tiga teratas.";
  };
  sesuaikan();
  beda.addEventListener("input", () => { berubah = true; status.textContent = "Enter untuk menyimpan"; sesuaikan(); });
  // Tunda penggambaran ulang agar klik di luar kolom tetap diterima.
  beda.addEventListener("blur", () => setTimeout(simpan, 200));
  beda.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); simpan(); } });
  return [
    el("div", { kelas: "spread" }, el("small", {}, `${r.id} · ${r.akun || pilar(r.pilar).pendek}`),
      el("div", { kelas: "inline" }, el("small", {}, skor.tahap), el("code", { kelas: "bigscore" }, skor.angka, el("small", {}, `/${F.TOTAL}`)))),
    el("h2", {}, tombol([r.judul, ikon("open")], () => bukaReferensi(r.id), "detail-" + r.id, "judul-ref")),
    el("div", { kelas: "pointrow" }, el("span", {}, el("b", {}, "Performa"), el("small", {}, `Rasio ${rasio(r)} · otomatis`)),
      el("div", { kelas: "row" }, meter(s.performa, 2), el("code", {}, `${s.performa}/2`))),
    F.KRITERIA.map((k) => nilai(r, k)), el("label", { kelas: "diff" }, "Pembeda, satu kalimat", beda), status,
    el("div", { kelas: "spread endactions" },
      tombol("Arsipkan", () => { tutupPanel(); arsipkan(r.id, true); }, "arsip-" + r.id, "bare", { title: "Simpan sebagai referensi saja" }), ambil), pesan,
  ];
}

function tampilSortir(kini) {
  if (!gudang) return bermasalah();
  const semua = F.kandidat(gudang, papan).map((r) => ({ r, s: F.skor(r) }))
    .sort((a, b) => Number(b.s.lolos) - Number(a.s.lolos) || b.s.total - a.s.total || (F.rasio(b.r) ?? 0) - (F.rasio(a.r) ?? 0));
  const atas = F.teratas(gudang, papan).map(({ r }) => r.id);
  const daftar = semua.filter(({ r, s }) => kelompok === "atas" ? atas.includes(r.id) : kelompok !== "cek" || !s.lolos);
  const aktif = daftar.find(({ r }) => kandidat === r.id) ?? daftar[0];
  const jumlah = F.diambilMinggu(gudang, papan, kini);
  aksi(el("div", { kelas: "weekmark" }, meter(jumlah, F.AMBIL), el("span", {}, `${jumlah} dari ${F.AMBIL} dipilih minggu ini`)));
  const bilahNilai = bilah(tab("skor", "Daftar kandidat", kelompok, [["semua", "Kandidat", semua.length], ["atas", "Tiga teratas", atas.length], ["cek", "Perlu tinjauan"]],
    (v) => { kelompok = v; tutupPanel(); kait.gambar(); }), tombol([ikon("info"), "Aturan FLSR"], aturan, "aturan", "bare"));
  if (!aktif) return [bilahNilai, kosong(kelompok === "atas" ? "Belum ada yang lolos." : "Tidak ada kandidat di sini.",
    semua.length > 0 && tombol("Semua kandidat", () => { kelompok = "semua"; kait.gambar(); }),
    el("a", { kelas: "primary", href: "#referensi" }, "Buka Referensi"))];
  kandidat = aktif.r.id;
  const daftarIsi = el("div", { kelas: "indexpane sourceList" }, daftar.map((x) => {
    const { r, s } = x;
    const nol = F.KRITERIA.find((k) => k.wajib && r.nilai[k.id] === 0);
    const skor = skorTampil(r, s);
    const status = !s.lengkap ? skor.tahap : nol ? label[nol.id] + " belum cukup" : s.lolos ? "Lolos" : `Skor di bawah ${F.LOLOS}`;
    return tombol([el("code", {}, nomor(semua.indexOf(x) + 1)), el("span", {}, el("b", {}, r.judul), el("small", {}, `${r.id} · ${rasio(r)} · ${status}`)),
      el("span", { kelas: "ranknum" }, skor.angka, el("small", {}, `/${F.TOTAL}`)), ikon("chev")],
    () => { kandidat = r.id; periksa("sortir-" + r.id); }, "sortir-" + r.id, "entry rankrow" + (atas.includes(r.id) ? " finalist" : ""),
    { "aria-pressed": String(aktif === x) });
  }));
  return [bilahNilai, panel("scoredesk", daftarIsi, penilaian(aktif.r, aktif.s, atas.includes(kandidat)), "scorepanel")];
}

export { tampilSortir };
