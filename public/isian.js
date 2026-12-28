// Dialog isian dari daftar bidang, dengan penjagaan yang sama seperti kartu: isian yang belum disimpan tidak hilang diam-diam.
import { el } from "./inti.js";

export function buatIsian(dialog, { kelompok, periksa, simpan, hapus, sesuaikan = () => {} }) {
  const bidang = kelompok.flatMap((k) => k.bidang);
  const f = {};
  const buat = (b) => {
    const umum = { name: b.nama, autocomplete: "off", ...(b.maks && { maxLength: b.maks }), ...(b.contoh && { placeholder: b.contoh }) };
    const n = b.pilihan ? el("select", { name: b.nama }, b.pilihan.map(([v, t]) => el("option", { value: v }, t)))
      : b.baris ? el("textarea", { ...umum, rows: b.baris }) : el("input", { ...umum, ...(b.jenis && { type: b.jenis }), ...(b.mode && { inputmode: b.mode }) });
    if (b.daftar) n.setAttribute("list", b.daftar); // di elemen, "list" hanya bisa dibaca
    f[b.nama] = n;
    return el("label", { kelas: `isian${b.lebar ? " lebar" : ""}` }, b.label, n);
  };
  const kepala = el("h2", { id: `${dialog.id}-judul` });
  const alat = el("div", { kelas: "lebar jejer" });
  const info = el("div", { kelas: "lebar" });
  const pesan = el("p", { kelas: "salah", role: "alert", id: `${dialog.id}-salah`, hidden: true });
  const tombolHapus = hapus && el("button", { type: "button", kelas: "hantu bahaya", onclick: async () => { if (await hapus(dibuka.id)) tutup(); } }, "Hapus");
  const buang = el("button", { type: "button", kelas: "hantu", onclick: () => tutup() }, "Buang perubahan");
  const belum = el("div", { kelas: "kaki-dialog belum-simpan", role: "alert", hidden: true }, el("p", {}, "Perubahan di sini belum disimpan."), buang, el("button", { type: "submit", kelas: "utama" }, "Simpan"));
  const form = el("form", { novalidate: true, id: "form-" + dialog.id },
    el("div", { kelas: "kepala-dialog" }, kepala, el("button", { type: "button", kelas: "hantu", onclick: () => cobaTutup() }, "Tutup")), alat,
    kelompok.map((k, i) => {
      const isi = k.bidang.map(buat);
      return k.judul ? el("details", { kelas: "lebar lipat" }, el("summary", {}, k.judul), el("div", { kelas: "dalam-lipat" }, isi)) : [isi, i === 0 && info];
    }),
    el("div", { kelas: "lebar tempel" }, pesan, el("div", { kelas: "kaki-dialog" }, tombolHapus, el("button", { type: "submit", kelas: "utama" }, "Simpan")), belum));
  dialog.setAttribute("aria-labelledby", kepala.id);
  dialog.replaceChildren(form);

  let dibuka = null; // { id | null, awal }
  const baca = () => Object.fromEntries(bidang.map((b) => [b.nama, f[b.nama].value.trim()]));
  const berubah = () => dibuka !== null && JSON.stringify(baca()) !== JSON.stringify(dibuka.awal);
  function tutup() { dibuka = null; dialog.close(); }
  function cobaTutup() {
    if (!berubah()) return tutup();
    belum.hidden = false;
    belum.scrollIntoView({ block: "nearest" });
    buang.focus();
  }
  function salah(teks, nama) {
    for (const n of Object.values(f)) { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-describedby"); }
    pesan.hidden = !teks;
    pesan.textContent = teks ?? "";
    if (nama) { const n = f[nama]; const lipat = n.closest("details"); if (lipat) lipat.open = true; n.setAttribute("aria-invalid", "true"); n.setAttribute("aria-describedby", pesan.id); n.focus(); }
  }
  const segarkan = (mengetik) => info.replaceChildren(...[sesuaikan(baca(), f, mengetik)].flat().filter(Boolean));
  form.addEventListener("input", () => { belum.hidden = true; segarkan(true); });
  window.addEventListener("beforeunload", (e) => { if (dialog.open && berubah()) e.preventDefault(); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const isi = baca();
    const tidakLengkap = bidang.find((b) => f[b.nama].validity.badInput);
    if (tidakLengkap) return salah(`${tidakLengkap.label} belum lengkap.`, tidakLengkap.nama);
    const [teks, nama] = periksa(isi) ?? [];
    if (teks) return salah(teks, nama);
    salah();
    // Hanya isian yang diubah yang dikirim, supaya perubahan dari agen di isian lain tidak tertimpa.
    const beda = Object.fromEntries(Object.entries(isi).filter(([n, v]) => v !== dibuka.awal[n]));
    if (dibuka.id && Object.keys(beda).length === 0) return tutup();
    if (await simpan(dibuka.id, dibuka.id ? beda : isi, dibuka.tambahan)) tutup(); else salah("Belum tersimpan. Isian ini tetap di sini, coba simpan lagi.");
  });
  dialog.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); cobaTutup(); } });
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); cobaTutup(); });
  dialog.addEventListener("close", () => { if (berubah()) { dialog.showModal(); cobaTutup(); } });

  return {
    berubah,
    // Alat di dalam dialog memakai isi yang sudah tersimpan, jadi dialognya ditutup dulu.
    lalu: (jalan) => () => { if (berubah()) return cobaTutup(); tutup(); return jalan(); },
    buka(id, nilai, { judul, tombol = [], fokus, tambahan } = {}) {
      form.reset();
      for (const b of bidang) f[b.nama].value = nilai[b.nama] ?? "";
      for (const d of form.querySelectorAll("details")) d.open = [...d.querySelectorAll("input, textarea")].some((n) => n.value);
      kepala.textContent = judul;
      alat.hidden = tombol.length === 0;
      alat.replaceChildren(...tombol);
      if (tombolHapus) tombolHapus.hidden = !id;
      belum.hidden = true;
      salah();
      dibuka = { id, awal: baca(), tambahan };
      segarkan(false);
      dialog.showModal();
      dialog.scrollTop = 0;
      f[fokus ?? bidang[0].nama].focus();
    },
  };
}
