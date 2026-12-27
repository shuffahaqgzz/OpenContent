// Halaman Referensi dan Sortir.
import * as A from "./aturan.js";
import { alamatBedah, isiBedahan } from "./bahan.js";
import * as F from "./flsr.js";
import { berkasGudang, galat, gudang, ubahGudang } from "./gudang.js";
import { $, el, hantu, hariIni, jalankan, kabar, kait, panggil, papan, pilar, tangani, tempat, tgl, tunggu } from "./inti.js";
import { buatIsian } from "./isian.js";
import { bukaKartu } from "./kartu.js";
import { bukaCadangan } from "./cadangan.js";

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
      !kartu && (r.arsip ? hantu("Kembalikan ke Sortir", lalu(() => arsipkan(id, false))) : hantu("Nilai di Sortir", lalu(() => { location.hash = "#sortir"; }))),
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
  galat?.bisaPulih && el("p", {}, "Filenya tidak diubah. Pilih cadangan untuk memulihkannya."), galat?.bisaPulih && el("div", {}, hantu("Buka Cadangan", bukaCadangan)), berkasGudang && el("p", { kelas: "jalur" }, berkasGudang))];

const teksRasio = (r) => { const n = F.rasio(r); return n === null ? "Tanpa rasio" : `Rasio ${angka(n)}`; };
const keadaan = (r) => (F.terpakai(r, papan) ? `Dipakai di ${r.kartu}` : r.arsip ? "Referensi saja" : "Kandidat");

export function tampilReferensi(kini) {
  if (!gudang) return bermasalah();
  const cocok = F.cariReferensi(gudang, { cari: saring.cari, pilar: saring.pilar, rasioMin: Number(saring.rasio) }).reverse();
  const pilih = (nama, label, isi) => el("select", { "aria-label": label, "data-kunci": `ref-${nama}`, onchange: (e) => { saring[nama] = e.target.value; kait.gambar(); } }, isi.map(([v, t]) => el("option", { value: v, selected: saring[nama] === v }, t)));
  const kotak = el("input", { type: "search", placeholder: "Cari hook, pola, atau akun", "aria-label": "Cari referensi", value: saring.cari, "data-kunci": "ref-cari", oninput: (e) => { saring.cari = e.target.value; kait.gambar(); } });
  return [
    el("section", { kelas: "bagian", "aria-labelledby": "judul-daftar-referensi" },
      el("div", { kelas: "kepala-bagian" }, el("h2", { id: "judul-daftar-referensi" }, "Referensi"), el("span", { kelas: "angka" }, String(cocok.length)),
        el("div", { kelas: "kanan" }, hantu("Tambah referensi", () => bukaReferensi(null), "tambah-referensi"))),
      el("div", { kelas: "kanan saring baris-saring" }, pilih("pilar", "Saring pilar", [["", "Semua pilar"], ...A.PILAR.map((p) => [String(p.id), p.pendek])]),
          pilih("rasio", "Saring rasio", [["", "Semua rasio"], ["3", "Rasio 3 ke atas"], ["5", "Rasio 5 ke atas"]]), kotak),
      el("p", { kelas: "redup petunjuk" }, "Rasio adalah angka konten dibagi rata-rata akunnya. 3 layak dilihat, 5 ke atas layak dibedah."),
      cocok.length ? el("ul", { kelas: "baris-daftar" }, cocok.map((r) => el("li", {}, el("div", {},
        el("button", { type: "button", kelas: "judul-tombol", "data-kunci": `ref-${r.id}`, onclick: () => bukaReferensi(r.id) }, r.judul),
        el("p", { kelas: "meta" }, `${r.id}, ${pilar(r.pilar).pendek}${r.akun ? `, ${r.akun} di ${r.platform}` : ""}. ${keadaan(r)}.`),
        r.pola ? el("p", { kelas: "ringkas" }, `Pola: ${r.pola}`) : r.hook && el("p", { kelas: "ringkas" }, `Hook: ${r.hook}`)),
      el("span", { kelas: `angka${(F.rasio(r) ?? 0) >= F.LAYAK_BEDAH ? " menonjol" : ""}` }, teksRasio(r)))))
        : el("p", { kelas: "redup" }, gudang.referensi.length ? "Tidak ada yang cocok." : "Belum ada referensi. Tambahkan satu, atau simpan bahan dari Inbox.")),
    el("section", { kelas: "bagian", "aria-labelledby": "judul-akun" },
      el("div", { kelas: "kepala-bagian" }, el("h2", { id: "judul-akun" }, "Akun pantauan"), el("div", { kelas: "kanan" }, hantu("Tambah akun", () => bukaAkun(null), "tambah-akun"))),
      el("p", { kelas: "redup petunjuk" }, "Pantau 5–10 akun. Rata-ratanya dipakai otomatis saat nama akunnya dipilih di referensi."),
      gudang.akun.length ? el("ul", { kelas: "baris-daftar" }, gudang.akun.map((a) => {
        const basi = a.dicek && A.selisihHari(a.dicek, kini) > F.HARI_CEK_AKUN;
        return el("li", {}, el("div", {}, el("button", { type: "button", kelas: "judul-tombol", "data-kunci": `akun-${a.id}`, onclick: () => bukaAkun(a.id) }, a.nama),
          el("p", { kelas: "meta" }, `${a.platform}, ${pilar(a.pilar).pendek}. `, a.rata === null ? el("span", { kelas: "awas" }, "Rata-ratanya belum diisi.") : `Rata-rata ${angka(a.rata)} ${a.ukuran.toLowerCase()}, dicek ${tgl(a.dicek || kini, { day: "numeric", month: "short" })}.`, basi && el("span", { kelas: "awas" }, " Sudah lebih dari sebulan, hitung lagi."))),
        hantu("Tambah referensi", () => bukaReferensi(null, { akun: a.nama, platform: a.platform, pilar: a.pilar, ukuran: a.ukuran, rata: a.rata }), `dari-${a.id}`, { "aria-label": `Tambah referensi dari ${a.nama}` }));
      })) : el("p", { kelas: "redup" }, "Belum ada akun pantauan.")),
  ];
}

// ---------- halaman Sortir ----------
async function jadikanKartu(r) {
  let isi;
  try { isi = F.isiKartu(r); } catch (e) { return kabar(e.message, { gagal: true }); }
  let nomor;
  if (!await jalankan((p) => { const h = A.tambah(p, isi); nomor = h.id; return h.papan; }, () => `${nomor} dibuat di kolom Ide.`)) return undefined;
  if (!await ubahGudang((g) => F.ubahReferensi(g, r.id, { kartu: nomor, dipilih: hariIni() }))) kabar(`${nomor} sudah dibuat, tapi ${r.id} belum tertaut. Hapus ${nomor}, lalu coba lagi.`, { gagal: true });
  return undefined;
}

function pembeda(r) {
  const n = el("input", { value: r.pembeda, maxlength: F.TEKS.pembeda, autocomplete: "off", "data-kunci": `beda-${r.id}`, placeholder: "Apa yang bakal beda dari aslinya?" });
  const simpan = () => { const v = n.value.trim(); const kiniRef = gudang?.referensi.find((x) => x.id === r.id); if (kiniRef && kiniRef.pembeda !== v) ubahGudang((g) => F.ubahReferensi(g, r.id, { pembeda: v }), `Pembeda ${r.id} disimpan.`); };
  // Jeda sebentar: menyimpan menggambar ulang halaman, dan klik yang sedang berjalan tidak boleh hilang.
  n.addEventListener("blur", () => setTimeout(simpan, 250));
  n.addEventListener("keydown", (e) => { if (e.key === "Enter") simpan(); });
  return el("label", { kelas: "isian lebar" }, "Pembeda, satu kalimat", n);
}

function kartuNilai(r) {
  const s = F.skor(r);
  const n = F.rasio(r);
  const mulai = F.KRITERIA.some((k) => r.nilai[k.id] !== null);
  return el("li", { kelas: "kandidat" },
    el("div", { kelas: "kepala-kandidat" }, el("div", {}, el("button", { type: "button", kelas: "judul-tombol", "data-kunci": `sortir-${r.id}`, onclick: () => bukaReferensi(r.id) }, r.judul),
      el("p", { kelas: "meta" }, `${r.id}, ${pilar(r.pilar).pendek}. Performa ${s.performa} dari 2, ${n === null ? "tanpa rasio" : `rasio ${angka(n)}`}.`)),
    el("span", { kelas: "total angka", "aria-label": `Total ${s.total} dari ${F.TOTAL}` }, `${s.total}/${F.TOTAL}`)),
    el("div", { kelas: "empat" }, F.KRITERIA.map((k) => el("label", { kelas: "isian" }, k.nama,
      el("select", { "data-kunci": `nilai-${k.id}-${r.id}`, onchange: (e) => { const v = e.target.value; ubahGudang((g) => F.nilai(g, r.id, k.id, v === "" ? null : Number(v))); } },
        el("option", { value: "", selected: r.nilai[k.id] === null }, "Belum dinilai"), k.arti.map((t, i) => el("option", { value: String(i), selected: r.nilai[k.id] === i }, `${i}. ${t}`)))))),
    pembeda(r),
    el("div", { kelas: "kaki-dialog" }, el("p", { kelas: `meta${mulai && s.lengkap && !s.lolos ? " awas" : ""}` }, s.lolos ? (r.pembeda ? "Lolos." : "Lolos. Tulis pembedanya sebelum dijadikan kartu.") : mulai ? s.alasan : "Belum dinilai."),
      hantu("Simpan sebagai referensi saja", () => arsipkan(r.id, true), `arsip-${r.id}`, { "aria-label": `Simpan ${r.id} sebagai referensi saja` })));
}

export function tampilSortir(kini) {
  if (!gudang) return bermasalah();
  const semua = F.kandidat(gudang, papan).reverse();
  const atas = F.teratas(gudang, papan);
  const sudah = F.diambilMinggu(gudang, papan, kini);
  return [
    el("section", { kelas: "bagian", "aria-labelledby": "judul-teratas-sortir" }, el("div", { kelas: "kepala-bagian" }, el("h2", { id: "judul-teratas-sortir" }, "Tiga teratas"), el("span", { kelas: "redup" }, `${sudah} dari ${F.AMBIL} sudah diambil minggu ini`)),
      atas.length ? el("ol", { kelas: "baris-daftar" }, atas.map(({ r, s }) => el("li", {}, el("div", {}, el("strong", {}, r.judul), el("p", { kelas: "meta" }, `${r.id}, nilai ${s.total} dari ${F.TOTAL}, ${teksRasio(r).toLowerCase()}.`), r.pembeda && el("p", { kelas: "ringkas" }, `Pembeda: ${r.pembeda}`)),
        r.pembeda ? hantu("Jadikan kartu", () => jadikanKartu(r), `ambil-${r.id}`, { "aria-label": `Jadikan kartu: ${r.judul}` })
          : hantu("Tulis pembeda", () => document.querySelector(`[data-kunci="beda-${r.id}"]`)?.focus(), `tulis-${r.id}`, { "aria-label": `Tulis pembeda: ${r.judul}` }))))
        : el("p", { kelas: "redup" }, `Belum ada yang lolos. Totalnya harus ${F.LOLOS} ke atas, dan nilai pilar, bukti, serta pembeda tidak boleh 0.`)),
    el("section", { kelas: "bagian", "aria-labelledby": "judul-nilai" }, el("div", { kelas: "kepala-bagian" }, el("h2", { id: "judul-nilai" }, "Nilai kandidat"), el("span", { kelas: "angka" }, String(semua.length))),
      semua.length ? el("ul", { kelas: "daftar-kandidat" }, semua.map(kartuNilai)) : el("div", { kelas: "tumpuk" }, el("p", { kelas: "redup" }, "Tidak ada kandidat. Tambahkan referensi dulu, targetnya 10–15 per minggu."), el("div", {}, hantu("Buka Referensi", () => { location.hash = "#referensi"; }, "ke-referensi")))),
  ];
}
