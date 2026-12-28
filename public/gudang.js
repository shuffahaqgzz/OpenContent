// Keadaan daftar referensi di halaman. Terpisah dari papan, jadi kalau filenya bermasalah papan tetap jalan.
import { hariIni, kabar, kait, panggil, pita, Salah, tempat } from "./inti.js";
import { gudangContoh } from "./contoh.js";

export let gudang = null;
export let galat = null; // { pesan, bisaPulih }
export let berkasGudang = "";
export let rev = null;
let kini = null; // hanya untuk versi contoh

const simpanan = {
  baca: () => (tempat.contoh ? (kini ??= { papan: gudangContoh(hariIni()), rev: "0" }) : panggil("referensi")),
  simpan: (isi, r) => (tempat.contoh ? (kini = { papan: isi, rev: String(Number(kini.rev) + 1) }) : panggil("referensi", "PUT", { papan: isi, rev: r })),
};
const terima = (h) => { gudang = h.papan; rev = h.rev; galat = null; if (h.berkas) berkasGudang = h.berkas; };

// Mengembalikan true kalau ada yang berubah sejak terakhir dibaca.
export async function muatGudang() {
  const sebelum = `${rev}|${galat?.pesan}`;
  try { terima(await simpanan.baca()); } catch (e) {
    if (e.kode === "putus") return false; // pita di atas sudah menjelaskan
    gudang = null; rev = null;
    if (e.isi?.berkas) berkasGudang = e.isi.berkas;
    galat = e.kode === "tanpa-server" ? { pesan: "Papan yang sedang jalan masih versi lama. Tutup jendela papannya, lalu buka lagi." } : { pesan: e.message, bisaPulih: ["rusak", "hilang"].includes(e.kode) };
  }
  return sebelum !== `${rev}|${galat?.pesan}`;
}

let antre = Promise.resolve();
export function ubahGudang(perubahan, pesan) {
  const kerja = async () => {
    for (let coba = 0; ; coba += 1) {
      if (!gudang) throw new Salah("gagal", { pesan: galat?.pesan ?? "Referensi belum termuat." });
      const { akun, referensi } = gudang;
      try {
        terima(await simpanan.simpan(perubahan(gudang), rev));
        const setelah = rev;
        kait.gambar();
        if (pesan) kabar(typeof pesan === "function" ? pesan() : pesan, { urung: () => {
          if (rev !== setelah) kabar("Tidak bisa diurungkan karena referensi sudah berubah lagi. Pakai menu Cadangan.", { gagal: true });
          else ubahGudang((g) => ({ ...g, akun, referensi }), "Diurungkan.");
        } });
        return true;
      } catch (e) {
        if (e.kode === "bentrok" && coba < 3) { terima(await simpanan.baca()); continue; }
        throw e;
      }
    }
  };
  const hasil = antre.then(kerja);
  antre = hasil.catch(() => {});
  return hasil.catch((e) => {
    if (e.kode === "putus") pita(`${e.message} Perubahan terakhir belum tersimpan.`, true); else kabar(e.message, { gagal: true });
    return false;
  });
}
