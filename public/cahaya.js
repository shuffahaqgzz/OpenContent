// Gaya cahaya untuk orang bicara ke kamera, baik video buatan AI maupun rekaman sendiri.
// Daftar namanya terinspirasi Reels @noa.vegaart. Penjelasan, prompt, dan gambarnya dibuat sendiri.

export const TAHAN = [
  { id: "lama", nama: "Bicara lama", arti: "Wajah tetap jelas. Aman dari hook sampai penutup." },
  { id: "singkat", nama: "Hook dan aksen", arti: "Kuat untuk beberapa detik. Melelahkan kalau dipakai sepanjang video." },
  { id: "pendukung", nama: "Adegan pendukung", arti: "Wajah sulit dibaca. Pakai di sela ucapan, bukan saat menjelaskan." },
];

const g = (id, nama, tahan, arti, pakai, lampu, prompt, lain = {}) => ({ id, nama, tahan, arti, pakai, lampu, prompt, gerak: false, merek: false, awas: "", ...lain });

export const CAHAYA = [
  g("high-key", "High key", "lama", "Terang merata, latar hampir putih, bayangan nyaris hilang.", "Tutorial ramah, pengumuman, materi untuk pemula.",
    "Dua lampu lembut di kiri dan kanan depan, ditambah satu lampu ke tembok putih.",
    "high-key lighting, bright even soft light from the front, near-white background, very low contrast, faint soft shadows", { awas: "Teks putih tidak terbaca di latar ini." }),
  g("low-key", "Low key", "lama", "Sebagian besar gambar gelap, cahaya hanya jatuh di wajah.", "Topik keamanan, cerita, opini serius.",
    "Satu lampu lembut dari samping depan. Matikan lampu ruangan dan jauhkan diri dari tembok.",
    "low-key lighting, one soft key light from the front left, dark background falling to near black, rich shadows, face clearly readable", { merek: true }),
  g("rembrandt", "Rembrandt", "lama", "Ada segitiga cahaya kecil di pipi yang gelap.", "Opini, analisis, cerita pengalaman.",
    "Lampu 45 derajat ke samping dan lebih tinggi dari mata. Geser sampai segitiganya muncul di pipi seberang.",
    "Rembrandt lighting, key light 45 degrees to the left and above eye level, small triangle of light on the shadowed cheek, soft falloff, dark neutral background", { merek: true }),
  g("butterfly", "Butterfly", "lama", "Lampu tepat di depan atas, meninggalkan bayangan kecil di bawah hidung.", "Bicara langsung ke kamera dengan kesan rapi.",
    "Lampu di atas kamera, mengarah turun ke wajah. Taruh kertas putih di bawah dagu untuk mengisi bayangan.",
    "butterfly lighting, key light directly in front and above the face, small symmetrical shadow under the nose, gentle fill from below"),
  g("split", "Split light", "singkat", "Separuh wajah terang, separuhnya gelap.", "Hook dua sisi: mitos lawan fakta, sebelum dan sesudah.",
    "Satu lampu tepat di samping wajah, setinggi mata.",
    "split lighting, single light exactly from the left side at eye level, one half of the face lit and the other half in deep shadow, dark background", { merek: true }),
  g("loop", "Loop light", "lama", "Bayangan hidung kecil dan miring ke pipi. Natural untuk hampir semua wajah.", "Pilihan awal kalau belum tahu mau pakai yang mana.",
    "Lampu 30 sampai 45 derajat ke samping, sedikit di atas mata.",
    "loop lighting, soft key light 35 degrees to the left and slightly above eye level, small slanted nose shadow, natural contrast, mid-dark background"),
  g("broad", "Broad light", "lama", "Wajah menoleh sedikit, dan sisi yang dekat kamera yang terang.", "Obrolan santai. Wajah terlihat lebih lebar.",
    "Hadapkan badan menyerong, lalu taruh lampu di sisi yang menghadap kamera.",
    "broad lighting, head turned slightly away, the side of the face nearest the camera is lit, the far side falls into soft shadow"),
  g("short", "Short light", "lama", "Wajah menoleh sedikit, dan sisi yang jauh dari kamera yang terang.", "Bicara serius. Wajah terlihat lebih tirus dan berdimensi.",
    "Hadapkan badan menyerong, lalu taruh lampu di sisi yang menjauhi kamera.",
    "short lighting, head turned slightly, the side of the face farthest from the camera is lit, the near side in soft shadow, sculpted look", { merek: true }),
  g("chiaroscuro", "Chiaroscuro", "singkat", "Beda terang dan gelap yang ekstrem, seperti lukisan lama.", "Kalimat pembuka yang berat, kutipan, titik balik cerita.",
    "Satu lampu kecil dari samping atas, tanpa pengisi. Latar kain hitam.",
    "chiaroscuro lighting, single strong directional light from the upper left, extreme contrast between light and dark, black background, painterly shadows", { merek: true }),
  g("silhouette", "Silhouette", "pendukung", "Hanya bentuk badan yang terlihat di depan latar terang.", "Menjaga identitas, kisah korban penipuan, pembuka misterius.",
    "Terangi latarnya saja. Jangan ada lampu di depan wajah.",
    "silhouette lighting, strong warm backlight behind the person, the figure fully dark with a clean outline, no light on the face", { awas: "Gerak bibir tidak terlihat, jadi pakai sebagai pengantar atau suara di belakang." }),
  g("rim", "Rim light", "singkat", "Garis cahaya di tepi rambut dan bahu memisahkan orang dari latar.", "Aksen di atas gaya lain, terutama untuk latar hitam.",
    "Lampu kecil di belakang samping, di luar gambar. Tambah lampu depan yang redup supaya wajah terbaca.",
    "rim lighting, thin bright edge light on hair and shoulders from behind on both sides, dim soft fill on the face, black background", { merek: true }),
  g("hard", "Hard light", "singkat", "Bayangan bertepi tajam, juga di tembok.", "Gaya berani, komedi, promo produk.",
    "Lampu kecil tanpa penutup, atau matahari siang langsung. Berdiri dekat tembok.",
    "hard light, small bare source from the upper left, crisp sharp-edged shadows on the face and on the wall behind", { awas: "Tekstur kulit dan keringat ikut menonjol." }),
  g("soft", "Soft light", "lama", "Cahaya lebar dengan peralihan bayangan yang halus.", "Penjelasan panjang dan seri rutin.",
    "Lampu besar dengan kain putih, atau jendela berawan. Makin dekat makin lembut.",
    "soft light, large diffused source close to the face from the front left, smooth gradual shadows, natural skin, calm neutral background"),
  g("bounce", "Bounce light", "lama", "Cahaya dipantulkan dulu ke tembok atau papan putih.", "Rekam di kamar kecil tanpa lampu studio.",
    "Arahkan lampu ke tembok atau styrofoam putih, bukan ke wajah.",
    "bounced light, light reflected off a white wall beside the person, very soft warm fill, low contrast, natural indoor look"),
  g("top", "Top light", "singkat", "Lampu tepat dari atas, rongga mata jadi gelap.", "Suasana interogasi, bahas kasus kebocoran data.",
    "Lampu gantung tepat di atas kepala.",
    "top lighting, single light directly overhead, shadowed eye sockets and bright forehead, dark surroundings", { awas: "Mata mudah hilang. Minta sedikit cahaya pengisi." }),
  g("under", "Underlight", "singkat", "Cahaya dari bawah dagu, terasa janggal.", "Humor horor, cerita malware dan penipuan.",
    "Lampu kecil atau senter dari bawah dagu.",
    "underlighting, light from below the chin pointing up, shadows cast upward on the face, dark background, eerie mood", { merek: true }),
  g("golden-hour", "Golden hour", "lama", "Matahari rendah yang hangat, sering dari belakang.", "Cerita pribadi, video luar ruang, penutup.",
    "Rekam satu jam setelah matahari terbit atau sebelum terbenam. Matahari di belakang samping.",
    "golden hour light, low warm sun from behind right, glowing rim on hair, soft warm fill on the face, hazy orange background"),
  g("blue-hour", "Blue hour", "lama", "Biru lembut sesaat setelah matahari terbenam.", "Renungan, pembuka perjalanan, topik kota.",
    "Rekam 10 sampai 25 menit setelah matahari terbenam. Tambah satu lampu hangat kecil di latar.",
    "blue hour light, soft ambient blue dusk, low contrast, a few small warm lights far in the background"),
  g("day-for-night", "Day for night", "pendukung", "Direkam siang, dibuat terlihat malam.", "Adegan cerita malam tanpa rekaman malam.",
    "Rekam siang dengan matahari dari samping, lalu gelapkan dan birukan saat menyunting.",
    "day-for-night look, underexposed blue-tinted scene, hard moon-like light from above, clear shadows, desaturated colors"),
  g("moonlight", "Moonlight", "pendukung", "Tepi biru pucat dari atas belakang, wajah redup.", "Adegan malam, kerja lembur, jeda dramatis.",
    "Lampu putih kebiruan dari atas belakang. Pengisi depan sangat redup.",
    "moonlight, pale cool light from above and behind, faint blue fill on the face, deep night shadows"),
  g("window", "Window light", "lama", "Cahaya jendela dari satu sisi, lembut dan jujur.", "Rekam di kamar tanpa beli lampu.",
    "Duduk menyamping dari jendela. Matikan lampu kamar supaya warnanya tidak campur.",
    "window light, soft natural daylight from a large window on the left, gentle falloff across the face, dim room behind"),
  g("practical", "Practical light", "lama", "Lampu yang terlihat di gambar ikut menerangi.", "Suasana meja kerja dan homelab.",
    "Taruh lampu meja atau lampu rak di dalam gambar, lalu samakan warnanya dengan lampu wajah.",
    "practical lighting, a visible warm desk lamp in the background motivates the light on the face, cozy dark workspace", { merek: true }),
  g("firelight", "Firelight", "singkat", "Jingga dari bawah dan berkedip pelan.", "Cerita malam, dongeng teknologi, humor.",
    "Lampu jingga rendah di depan. Goyangkan kain di depannya supaya berkedip.",
    "firelight, warm orange light from low in front, subtle irregular flicker, dark surroundings", { gerak: true }),
  g("blinds", "Venetian blinds", "singkat", "Garis bayangan tirai melintang di wajah dan tembok.", "Gaya detektif: investigasi, OSINT, bongkar penipuan.",
    "Lampu keras melewati tirai, atau kardus yang dipotong bergaris.",
    "venetian blind shadows, hard light through window blinds casting parallel stripes across the face and wall, film noir mood", { merek: true, awas: "Garisnya sering bergeser sendiri di video AI. Periksa tiap detik." }),
  g("dappled", "Dappled light", "singkat", "Bercak cahaya seperti menembus daun.", "Luar ruang, topik santai.",
    "Duduk di bawah pohon, atau taruh ranting di depan lampu.",
    "dappled light, sunlight through leaves making irregular soft patches on the face and background, gentle outdoor feel"),
  g("volumetric", "Volumetric light", "singkat", "Berkas cahaya terlihat di udara berdebu atau berkabut.", "Pembuka seri, pengungkapan produk atau repo.",
    "Lampu keras dari belakang samping, ditambah sedikit kabut buatan.",
    "volumetric light, visible beams of light through light haze from the upper left, dark room, soft fill on the face", { awas: "Kabut mudah berkedip di video AI. Buat klipnya pendek." }),
  g("flat", "Flat light", "lama", "Rata dari depan, hampir tanpa bayangan.", "Video cepat yang penuh teks dan rekam layar.",
    "Lampu cincin atau dua lampu sama kuat dari depan.",
    "flat frontal lighting, even light from the camera position, almost no shadows, plain mid-tone background", { awas: "Wajah terlihat datar. Bantu dengan warna baju yang kontras." }),
  g("neon", "Neon light", "singkat", "Dua warna menyala dari dua sisi.", "Hook bertema malam, game, budaya internet.",
    "Dua lampu RGB, satu di kiri dan satu di kanan.",
    "neon lighting, magenta light from the left and cyan light from the right, dark background, colored reflections on skin", { awas: "Ungu dan biru di luar warna BeginNerd. Untuk merek sendiri, ganti jadi merah dan putih hangat." }),
  g("teal-orange", "Teal and orange", "lama", "Wajah jingga hangat di depan latar hijau kebiruan.", "Kesan film untuk video penjelasan.",
    "Lampu hangat ke wajah, lampu hijau kebiruan ke tembok.",
    "teal and orange color contrast, warm key light on the face, teal light on the background wall, cinematic color separation"),
  g("mono-red", "Monochrome red", "singkat", "Semua cahaya merah.", "Peringatan keamanan, hook BeginNerd, layar judul.",
    "Satu lampu RGB merah. Tidak ada lampu lain.",
    "monochrome red lighting, a single saturated red light source, everything in shades of red and black", { merek: true, awas: "Jangan lebih dari beberapa detik. Merah penuh cepat melelahkan mata." }),
  g("screen-glow", "Screen glow", "lama", "Wajah diterangi layar di ruangan gelap.", "Coding malam, demo terminal, cerita debugging.",
    "Buka halaman putih di laptop dan matikan lampu kamar. Naikkan kecerahan layar.",
    "screen glow, cool white light from a computer monitor in front and slightly below, dark room, faint reflections in the eyes", { merek: true }),
  g("passing", "Passing light", "pendukung", "Cahaya lewat menyapu wajah, seperti di mobil malam.", "Peralihan antar bagian, adegan di jalan.",
    "Gerakkan lampu melewati wajah, atau rekam di mobil malam sebagai penumpang.",
    "passing light, bands of warm light sweep slowly across the face from left to right as if from passing cars, dark interior", { gerak: true }),
  g("strobe", "Strobe light", "pendukung", "Kilatan putih dingin yang mendadak.", "Satu kilatan di pergantian adegan.",
    "Pakai kilatan saat menyunting, bukan lampu kedip sungguhan.",
    "a single cold white flash, hard frontal light, overexposed for a moment, then back to darkness", { gerak: true, awas: "Kedipan cepat bisa memicu kejang pada penonton yang peka. Jangan lebih dari tiga kilatan per detik." }),
  g("theatrical", "Theatrical light", "singkat", "Sorot bulat dari atas di panggung gelap.", "Pembuka, pengumuman, komedi tunggal.",
    "Satu lampu sorot dari atas depan di ruangan gelap.",
    "theatrical spotlight, single round spotlight from above on a dark stage, visible pool of light behind the person, black surroundings", { merek: true }),
];

export const cariCahaya = (id) => CAHAYA.find((c) => c.id === id) ?? null;

export const BINGKAI = [
  { id: "dekat", nama: "Dekat, wajah dan bahu", prompt: "close-up, head and shoulders" },
  { id: "sedang", nama: "Sedang, sampai dada", prompt: "medium close-up, head to chest" },
  { id: "lebar", nama: "Lebar, sampai pinggang", prompt: "medium shot, head to waist" },
];

const rapi = (t) => String(t ?? "").replace(/\s+/g, " ").trim().replace(/[.,;]+$/, "");

// Prompt berbahasa Inggris karena alat pembuat video paling patuh di bahasa itu. Ucapannya tetap bahasa Indonesia.
export function promptWajah(cahaya, { orang = "", tempat = "", bingkai = "sedang", ucapan = "" } = {}) {
  const b = BINGKAI.find((x) => x.id === bingkai) ?? BINGKAI[1];
  const kata = String(ucapan ?? "").replace(/\s+/g, " ").trim().replaceAll('"', "'");
  const bicara = cahaya.tahan !== "pendukung" || kata;
  return [
    `Vertical 9:16 video, ${b.prompt} of ${rapi(orang) || "one adult presenter in a plain dark t-shirt"}${bicara ? ", talking directly to the camera" : ", facing the camera and not speaking"}.`,
    `Setting: ${rapi(tempat) || "a simple room with an uncluttered background"}.`,
    `Lighting: ${cahaya.prompt}.`,
    "Camera locked off at eye level. Natural blinking and small head movements.",
    kata && `The presenter says in Indonesian: "${kata}"`,
    `Keep the same face, hair, clothes and background in every frame. ${cahaya.gerak ? "Only the light changes, exactly as described." : "The light does not change during the shot."}`,
    "Natural skin texture, realistic catchlights in the eyes.",
    "Leave clear space above the head and below the chest for titles and captions.",
    "No on-screen text, no logos, no watermark.",
  ].filter(Boolean).join("\n");
}

// Satu baris "Cahaya:" di catatan kartu. Memilih gaya lain mengganti baris itu, bukan menambah.
export function catatCahaya(catatan, cahaya) {
  const baris = `Cahaya: ${cahaya.nama} (${cahaya.id})`;
  const lama = /^Cahaya: .*$/m;
  return lama.test(catatan) ? catatan.replace(lama, () => baris) : [catatan.trimEnd(), baris].filter(Boolean).join("\n");
}
export const cahayaKartu = (kartu) => cariCahaya(/^Cahaya: .*\(([a-z-]+)\)$/m.exec(kartu?.catatan ?? "")?.[1]);
