import * as A from "./aturan.js";
import { bukaBahan } from "./bahan.js";
import { bacaBrief, judulTampil, penilaian, tautanSumber } from "./brief.js";
import { rujukanKartu } from "./flsr.js";
import { gudang } from "./gudang.js";
import { el, hantu, namaStatus, pilar, salin, tempat, tgl } from "./inti.js";
import { bukaKartu } from "./kartu.js";
import { ikon, jejak, kepala, meter, nomor, tabulasi, tombolIkon } from "./tampilan.js";

function metrik(s) {
  if (!s) return null;
  return el("section", { kelas: "assessment" },
    el("div", { kelas: "spread" }, el("h3", {}, s.judul), el("code", {}, s.total ?? "–", el("span", { kelas: "muted" }, "/10"))),
    ["Performa", "Pilar", "Bukti", "Pengerjaan", "Pembeda"].map((n, i) =>
      el("div", { kelas: "scoreline" }, n, meter(s.nilai[i], 2), el("code", {}, `${s.nilai[i] ?? "–"}/2`))),
    el("p", { kelas: "meterlabel" }, s.catatan));
}

function ringkasan(k, b) {
  const data = [
    [b.judul && b.judul !== k.judul ? "Judul riset" : "Judul kartu", k.judul], ["Status", namaStatus(k.status)], ["Pilar", `${k.pilar} · ${pilar(k.pilar).nama}`],
    ["Format", k.format], [k.status === "tayang" ? "Tayang" : "Target tayang", k.tanggal ? tgl(k.tanggal, { dateStyle: "full" }) : "Belum terjadwal"],
    ["Target utama", b.target], ["Persetujuan", b.judul && "Brief disetujui"], ["Sumber", k.sumber], ["Folder kerja", k.folder],
    ["Sudah jadi", A.cekUntuk(k.format).filter((c) => k.cek[c.id]).map((c) => c.nama).join(", ") || "Belum ada"],
    ["Postingan", k.tautan && el("a", { href: k.tautan, target: "_blank", rel: "noopener noreferrer" }, "Lihat postingan")],
  ];
  return [
    el("dl", { kelas: "detailslist" }, data.filter(([, v]) => v).map(([n, v]) =>
      el("div", { kelas: "kv" }, el("dt", {}, n), el("dd", {}, v)))),
    b.batasan && [el("h2", {}, "Batasan"), el("p", {}, b.batasan)],
    k.catatan && [el("h2", {}, "Catatan lengkap"), el("p", { kelas: "catatan" }, k.catatan)],
  ];
}

function sumber(urls, b) {
  return [el("h2", {}, "Sumber dan pembaruan"),
    b.fakta && el("p", {}, b.fakta),
    urls.map((url) => {
      const u = new URL(url);
      return el("div", { kelas: "sourceitem" },
        el("a", { href: url, target: "_blank", rel: "noopener noreferrer" },
          el("div", {}, u.hostname, " ", ikon("open")), el("small", {}, u.pathname + u.search + u.hash)),
        tombolIkon("copy", "Salin tautan " + u.hostname, () => salin(url, "Tautan")));
    })];
}

function langkah(k, b, pilih, adaSumber, aktif, kembali) {
  const aksi = (judul, jalan) => hantu([judul, ikon("right")], jalan, undefined, { kelas: "primary" });
  const lihat = (id, label) => aktif === id && id !== kembali
    ? aksi(kembali === "brief" ? "Kembali ke brief" : "Ringkasan", () => pilih(kembali))
    : aksi(label, () => pilih(id));
  const ingat = k.status !== "tayang" && b.pengingat;
  const cetak = (label, judul, teks, tombol) => el("section", { kelas: "nextstep" },
    el("div", { kelas: "inline" }, ikon(ingat ? "time" : "clip"), label),
    el("h3", {}, judul), el("p", {}, teks), tombol);
  if (ingat) return cetak(ingat.tanggal, ingat.judul, ingat.isi,
    adaSumber ? lihat("sumber", "Lihat sumber") : lihat("ringkasan", "Ringkasan"));
  if (k.status === "tayang") return cetak("Tayang", k.hasil ? "Hasil tercatat" : "Hasil setelah 72 jam",
    `Mulai ${tgl(A.tambahHari(k.tanggal, A.HARI_CATAT))}.`, aksi(k.hasil ? "Lihat hasil" : "Catat hasil", () => bukaKartu(k.id, "saves")));
  if (k.status === "ide" && b.outline.length) return cetak("Sebelum produksi", "Tinjau outline",
    b.batasan || "Periksa urutan slide dan sumber.", lihat("outline", "Lihat outline"));
  const kurang = A.cekKurang(k);
  return cetak(namaStatus(k.status), !k.tanggal ? "Belum terjadwal" : k.format === "Reels" ? "Persiapan Reels" : "Persiapan konten",
    !k.tanggal ? "Pilih target tayang di kartu." : kurang.length ? `Belum lengkap. Periksa ${kurang.join(", ")}.` : "Periksa bahan sebelum unggah.",
    !k.tanggal || tempat.contoh ? aksi("Edit kartu", () => bukaKartu(k.id)) : aksi("Buka bahan", () => bukaBahan(k.id)));
}

let terakhir;
export function tinggalkanDetail() { terakhir = null; }

function tampilDetail(k) {
  const b = bacaBrief(k.catatan);
  const r = rujukanKartu(gudang, k.id);
  const urls = tautanSumber(k, b, r);
  const bagian = [["Hook", b.hook || r?.hook], ["Pola FLSR", b.pola || r?.pola], ["Pembeda", b.pembeda || r?.pembeda]].filter(([, isi]) => isi);
  const jumlah = b.outline.length;
  const pilihan = [["ringkasan", "Ringkasan"], bagian.length && ["brief", "Brief"], jumlah && ["outline", "Outline", jumlah],
    (urls.length || b.fakta) && ["sumber", "Sumber", urls.length]].filter(Boolean);
  const kembali = bagian.length ? "brief" : "ringkasan";
  const awal = terakhir?.id === k.id && pilihan.some(([id]) => id === terakhir.tab) ? terakhir.tab : kembali;
  const sisi = el("aside", { kelas: "sideinfo" });
  const isi = el("div", { kelas: "reading" });
  const baca = (id) => {
    terakhir = { id: k.id, tab: id };
    sisi.replaceChildren(langkah(k, b, pilih, urls.length || b.fakta, id, kembali));
    const nilai = metrik(penilaian(b, r));
    if (nilai) sisi.append(nilai);
    const anak = id === "ringkasan" ? ringkasan(k, b) : id === "sumber" ? sumber(urls, b) :
      id === "outline" ? [el("h2", {}, "Outline carousel"),
        b.outline.map((o, i) => el("details", { kelas: "outline", open: i === 0 },
          el("summary", {}, el("code", {}, nomor(i + 1)), o.judul, ikon("down")), el("p", {}, o.isi))),
        b.batasan && [el("h2", {}, "Batasan"), el("p", {}, b.batasan)]] :
        [bagian.map(([judul, teks]) => {
          const [utama, ...lain] = teks.split("\n");
          return [el("h2", {}, judul), judul === "Hook" ? el("div", { kelas: "pitch" }, el("b", {}, utama),
            lain.length > 0 && el("p", {}, lain.join("\n"))) : el("p", {}, teks)];
        }), jumlah > 0 && el("div", { kelas: "spread more" }, el("span", { kelas: "muted small" }, `${jumlah} slide dalam outline`),
          hantu(["Baca outline", ikon("right")], () => pilih("outline"), undefined, { kelas: "ghost" }))];
    isi.replaceChildren(...anak.flat(Infinity).filter(Boolean));
  };
  const tab = tabulasi("Bagian kartu", pilihan, awal, baca);
  const pilih = (id) => {
    tab.pilih(id);
    tab.baris.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    tab.baris.scrollIntoView({ block: "nearest" });
  };
  baca(awal);
  const teks = b.hook || b.pola || b.pembeda ? k.catatan
    : [...bagian.map(([judul, t]) => `${judul}\n${t}`), k.catatan].filter(Boolean).join("\n\n");
  return [
    jejak(k, "kartu",
      teks && hantu([ikon("copy"), bagian.length ? "Salin brief" : "Salin catatan"], () => salin(teks, "Catatan"), undefined, { kelas: "bare" }),
      !tempat.contoh && hantu([ikon("layers"), "Bahan"], () => bukaBahan(k.id), undefined, { kelas: "bare" }),
      hantu([ikon("edit"), "Edit kartu"], () => bukaKartu(k.id), undefined, { kelas: "ghost" })),
    kepala(k, judulTampil(k, b), [pilar(k.pilar).nama, k.format, jumlah ? `${jumlah} slide` : ""]),
    el("div", { kelas: "detailgrid" }, el("section", { kelas: "naskah-kartu" }, tab.baris, isi), sisi),
  ];
}

export { tampilDetail };
