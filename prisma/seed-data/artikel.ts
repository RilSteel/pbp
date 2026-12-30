
export type ArtikelContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "callout"; text: string };

export type ArtikelItem = {
  title: string;
  tag: string;
  author: string;
  readTime: string;
  date: string;
  emoji: string;
  bgGradient: string;
  slug: string;
  excerpt: string;
  large: boolean;
  content: ArtikelContentBlock[];
};

export const artikelData: ArtikelItem[] = [
  {
    title:
      "Mengenal Top Notes, Middle Notes, dan Base Notes: Panduan Lengkap untuk Pemula",
    tag: "Panduan Pemula",
    author: "Tim Redaksi",
    readTime: "8 menit baca",
    date: "20 Mei 2026",
    emoji: "🌿",
    bgGradient: "linear-gradient(135deg, #D4B896, #C4A570)",
    slug: "mengenal-struktur-notes-parfum",
    excerpt:
      "Setiap parfum memiliki tiga lapisan aroma yang berkembang seiring waktu. Memahami struktur ini akan membantumu memilih parfum yang benar-benar cocok dengan kulitmu.",
    large: true,
    content: [
      {
        type: "paragraph",
        text: "Kalau kamu pernah mencium parfum dan menyadari aromanya berubah setelah beberapa jam — itu bukan imajinasi. Parfum memang dirancang untuk berkembang seiring waktu, dan perubahan ini disebut 'dry down'. Struktur di baliknya terdiri dari tiga lapisan: top notes, middle notes, dan base notes.",
      },
      { type: "heading", text: "Top Notes — Kesan Pertama" },
      {
        type: "paragraph",
        text: "Top notes adalah aroma pertama yang kamu cium segera setelah parfum disemprotkan. Biasanya berlangsung 15–30 menit sebelum menguap. Karena molekulnya ringan, top notes menguap paling cepat. Contoh umum: bergamot, lemon, jeruk, atau daun mint.",
      },
      {
        type: "callout",
        text: "💡 Tips: Jangan langsung memutuskan suka atau tidak suka parfum hanya dari top notes. Tunggu minimal 30 menit untuk merasakan karakternya yang sebenarnya.",
      },
      { type: "heading", text: "Middle Notes — Jantung Parfum" },
      {
        type: "paragraph",
        text: "Middle notes (juga disebut heart notes) adalah lapisan yang muncul setelah top notes menguap. Ini adalah 'karakter utama' dari sebuah parfum — apa yang paling sering disebutkan dalam deskripsi produk. Berlangsung 30 menit hingga beberapa jam. Contoh umum: rose, jasmine, lavender, atau ylang-ylang.",
      },
      { type: "heading", text: "Base Notes — Yang Paling Bertahan" },
      {
        type: "paragraph",
        text: "Base notes adalah fondasi parfum yang paling dalam dan paling lama bertahan — bisa sampai 6 jam atau lebih di kulit. Molekulnya berat dan lambat menguap. Base notes juga yang membuat parfum 'menempel' di kulit dan pakaian. Contoh umum: sandalwood, oud, vanilla, musk, atau cedar.",
      },
      {
        type: "callout",
        text: "🎯 Kesimpulan: Ketika memilih parfum, yang paling penting adalah base notes-nya — karena itulah yang akan kamu cium sepanjang hari.",
      },
    ],
  },
  {
    title: "5 Parfum Longevity Terbaik untuk Iklim Tropis Indonesia",
    tag: "Review",
    author: "Tim Redaksi",
    readTime: "5 menit baca",
    date: "18 Mei 2026",
    emoji: "💧",
    bgGradient: "linear-gradient(135deg, #B8C8D8, #98A8C0)",
    slug: "parfum-longevity-iklim-tropis",
    excerpt:
      "Cuaca panas dan lembab Indonesia bisa membuat parfum cepat menghilang. Ini 5 pilihan yang terbukti tahan lama.",
    large: false,
    content: [
      {
        type: "paragraph",
        text: "Suhu dan kelembapan tinggi khas iklim tropis mempercepat penguapan molekul aroma, terutama top notes yang ringan. Itu sebabnya parfum yang longevity-nya bagus di negara empat musim belum tentu bertahan sama lama di Indonesia.",
      },
      { type: "heading", text: "Apa yang Membuat Parfum Tahan Lama di Cuaca Panas?" },
      {
        type: "paragraph",
        text: "Konsentrasi (Eau de Parfum ke atas), dominasi base notes berat seperti oud, amber, dan musk, serta cara aplikasi di titik pulse point yang tepat — semuanya berkontribusi pada daya tahan parfum di kulit tropis.",
      },
      {
        type: "callout",
        text: "💡 Tips: Semprot parfum di kulit yang sedikit lembab (misalnya setelah mandi), bukan di kulit yang benar-benar kering — ini membantu molekul aroma menempel lebih lama.",
      },
      { type: "heading", text: "Kategori yang Perlu Dicari" },
      {
        type: "paragraph",
        text: "Woody-amber dan oriental-spicy umumnya jauh lebih tahan lama dibanding fresh-citrus atau aquatic ringan di cuaca panas, karena molekulnya lebih berat dan tidak mudah menguap. Cek accord dan konsentrasi di halaman detail sebelum membeli.",
      },
    ],
  },
  {
    title: "Oud dalam Parfum: Memahami Liquid Gold dari Nusantara",
    tag: "Edukasi",
    author: "Tim Redaksi",
    readTime: "6 menit baca",
    date: "15 Mei 2026",
    emoji: "🌺",
    bgGradient: "linear-gradient(135deg, #D8C0D0, #C0A0B8)",
    slug: "oud-liquid-gold-nusantara",
    excerpt:
      "Oud atau gaharu adalah salah satu bahan parfum paling berharga di dunia, dan Indonesia adalah salah satu penghasil terbaiknya.",
    large: false,
    content: [
      {
        type: "paragraph",
        text: "Oud, atau di Indonesia dikenal sebagai gaharu, berasal dari resin pohon Aquilaria yang terinfeksi jamur tertentu. Proses alaminya bisa memakan waktu bertahun-tahun, yang membuat oud asli menjadi salah satu bahan baku parfum termahal di dunia.",
      },
      { type: "heading", text: "Indonesia sebagai Penghasil Gaharu" },
      {
        type: "paragraph",
        text: "Kalimantan, Sumatra, dan Papua dikenal sebagai penghasil gaharu berkualitas tinggi. Banyak rumah parfum Timur Tengah dan Eropa mengimpor bahan baku dari Nusantara sebelum diolah menjadi parfum premium.",
      },
      {
        type: "callout",
        text: "🎯 Fakta menarik: karena kelangkaannya, sebagian besar oud yang dipakai di industri parfum modern sebenarnya adalah oud sintetis — tetap wangi, tapi lebih terjangkau.",
      },
      { type: "heading", text: "Cara Mengenali Karakter Oud" },
      {
        type: "paragraph",
        text: "Oud punya karakter earthy, sedikit smoky, dan animalic yang kuat — sangat berbeda dari note lain. Bagi pemula, aroma ini bisa terasa 'berat' di awal, tapi banyak yang akhirnya jatuh cinta setelah mencobanya beberapa kali.",
      },
    ],
  },
  {
    title:
      "Panduan Lengkap Membeli Parfum Online: Hindari Tipu-tipu dan Barang KW",
    tag: "Panduan",
    author: "Tim Redaksi",
    readTime: "7 menit baca",
    date: "12 Mei 2026",
    emoji: "🛡️",
    bgGradient: "linear-gradient(135deg, #C8E0D0, #A8C8B0)",
    slug: "panduan-beli-parfum-online-aman",
    excerpt:
      "Marketplace penuh dengan parfum palsu. Ini cara membedakan yang asli dan tips berbelanja parfum online yang aman.",
    large: false,
    content: [
      {
        type: "paragraph",
        text: "Parfum menjadi salah satu kategori produk yang paling sering dipalsukan di marketplace. Sebelum checkout, ada beberapa hal yang wajib kamu cek terlebih dahulu.",
      },
      { type: "heading", text: "Cek Reputasi Penjual" },
      {
        type: "paragraph",
        text: "Pilih penjual dengan rating tinggi dan riwayat transaksi lama. Baca ulasan pembeli sebelumnya, terutama yang menyertakan foto produk asli — bukan cuma foto katalog.",
      },
      {
        type: "callout",
        text: "💡 Tips: Harga yang jauh di bawah rata-rata pasar untuk brand designer adalah red flag utama parfum KW atau reject.",
      },
      { type: "heading", text: "Perhatikan Kemasan dan Batch Code" },
      {
        type: "paragraph",
        text: "Parfum original punya batch code yang bisa dicek keasliannya lewat situs pihak ketiga. Perhatikan juga kualitas cetakan box, warna cairan, dan segel — parfum palsu biasanya punya detail yang sedikit berbeda dari aslinya.",
      },
      { type: "heading", text: "Beli dari Reseller Terpercaya untuk Niche/Lokal" },
      {
        type: "paragraph",
        text: "Untuk brand niche atau lokal Indonesia, sebisa mungkin beli langsung dari official store brand tersebut atau reseller resmi yang terverifikasi, bukan hanya dari marketplace umum.",
      },
    ],
  },
  {
    title: "Sillage vs Longevity: Apa Bedanya dan Mana yang Lebih Penting?",
    tag: "Edukasi",
    author: "Tim Redaksi",
    readTime: "4 menit baca",
    date: "10 Mei 2026",
    emoji: "🌬️",
    bgGradient: "linear-gradient(135deg, #E0D8F0, #C8C0D8)",
    slug: "sillage-vs-longevity-perbedaan",
    excerpt:
      "Dua istilah yang sering membingungkan pemula — ini penjelasan singkat dan cara memilih berdasarkan kebutuhanmu.",
    large: false,
    content: [
      {
        type: "paragraph",
        text: "Dua istilah ini sering tertukar padahal mengukur hal yang berbeda. Longevity mengukur berapa lama parfum bisa tercium di kulitmu sendiri, sementara sillage mengukur seberapa jauh dan seberapa kuat jejak aromanya tercium oleh orang di sekitarmu.",
      },
      { type: "heading", text: "Longevity Tinggi, Sillage Rendah" },
      {
        type: "paragraph",
        text: "Ada parfum yang bisa kamu cium sendiri seharian penuh (longevity tinggi), tapi orang di sebelahmu nyaris tidak menyadarinya kecuali berjarak sangat dekat (sillage rendah). Cocok untuk lingkungan formal seperti kantor.",
      },
      { type: "heading", text: "Sillage Tinggi, Longevity Sedang" },
      {
        type: "paragraph",
        text: "Sebaliknya, ada parfum yang 'meledak' begitu disemprotkan dan tercium jauh oleh orang lain, tapi setelah beberapa jam justru sudah menghilang dari kulitmu sendiri. Cocok untuk acara malam atau kondisi ingin lebih menonjol.",
      },
      {
        type: "callout",
        text: "🎯 Kesimpulan: Tidak ada yang lebih baik — semua tergantung kebutuhan dan situasi pemakaian. Cek kedua metrik ini di halaman detail parfum sebelum memutuskan membeli.",
      },
    ],
  },
  {
    title: "Review: Baccarat Rouge 540 — Layakkah Harganya yang Selangit?",
    tag: "Review",
    author: "Tim Redaksi",
    readTime: "9 menit baca",
    date: "8 Mei 2026",
    emoji: "👑",
    bgGradient: "linear-gradient(135deg, #F0E0C0, #D8C8A0)",
    slug: "review-baccarat-rouge-540",
    excerpt:
      "BR540 disebut-sebut sebagai salah satu parfum terbaik abad ini. Tapi apakah benar sepadan dengan harganya? Kami coba selama 30 hari.",
    large: false,
    content: [
      {
        type: "paragraph",
        text: "Baccarat Rouge 540 dari Maison Francis Kurkdjian mungkin adalah parfum niche paling ikonik dalam satu dekade terakhir — dipuji, dipalsukan secara masif, dan dijadikan acuan untuk ratusan 'dupe' dari brand lain. Kami mencobanya setiap hari selama 30 hari untuk melihat apakah reputasinya sepadan.",
      },
      { type: "heading", text: "Kesan Pertama" },
      {
        type: "paragraph",
        text: "Begitu disemprotkan, jasmine dan saffron muncul lebih dulu — segar namun sedikit metallic, sebuah kombinasi yang jarang ditemui di parfum mainstream. Beberapa menit kemudian, amberwood mulai terasa dan aromanya jadi jauh lebih hangat.",
      },
      { type: "heading", text: "Dry Down yang Bikin Ketagihan" },
      {
        type: "paragraph",
        text: "Setelah 2-3 jam, ambergris dan fir resin mengambil alih, menciptakan aroma manis-woody yang sangat khas dan sulit dijelaskan dengan kata-kata — inilah yang membuat orang rela membayar mahal untuk parfum ini.",
      },
      {
        type: "callout",
        text: "💡 Tips: Cukup 1-2 semprotan saja. BR540 sangat kuat, terlalu banyak semprotan justru bisa terasa overwhelming.",
      },
      { type: "heading", text: "Kesimpulan: Worth It?" },
      {
        type: "paragraph",
        text: "Untuk yang mencari signature scent dengan karakter unik dan longevity di atas rata-rata, harganya cukup masuk akal. Tapi bagi yang budget terbatas, banyak alternatif 'dupe' lokal dengan komposisi mirip yang jauh lebih terjangkau.",
      },
    ],
  },
  {
    title: "10 Parfum Lokal Indonesia yang Wajib Kamu Coba di 2026",
    tag: "Rekomendasi",
    author: "Tim Redaksi",
    readTime: "6 menit baca",
    date: "5 Mei 2026",
    emoji: "🇮🇩",
    bgGradient: "linear-gradient(135deg, #E8C8B0, #D0A888)",
    slug: "parfum-lokal-indonesia-2026",
    excerpt:
      "Brand parfum lokal Indonesia semakin berkualitas dan berani bersaing dengan brand internasional. Ini pilihan terbaik kami.",
    large: false,
    content: [
      {
        type: "paragraph",
        text: "Industri parfum lokal Indonesia berkembang pesat dalam beberapa tahun terakhir. Kualitas bahan baku, kemasan, dan komposisi aroma kini semakin bisa disandingkan dengan brand internasional — dengan harga yang jauh lebih ramah di kantong.",
      },
      { type: "heading", text: "Kenapa Parfum Lokal Layak Dilirik?" },
      {
        type: "paragraph",
        text: "Selain harga, banyak brand lokal justru punya keunggulan memahami selera dan kondisi iklim Indonesia — formulanya sering dirancang khusus supaya lebih tahan terhadap cuaca panas dan lembap.",
      },
      {
        type: "callout",
        text: "🎯 Tips: Cek dulu review dan rating komunitas sebelum membeli brand lokal baru — kualitas antar brand masih cukup bervariasi.",
      },
      { type: "heading", text: "Yang Perlu Diperhatikan" },
      {
        type: "paragraph",
        text: "Perhatikan konsentrasi (EDT vs EDP), longevity, dan proyeksi yang dilaporkan komunitas — karena beberapa brand lokal masih dalam tahap menyempurnakan formula longevity mereka dibanding brand yang sudah mapan.",
      },
    ],
  },
];


const ID_MONTHS: Record<string, number> = {
  januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5,
  juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11,
};

export function parseIndonesianDate(dateStr: string): number {
  const [day, monthName, year] = dateStr.toLowerCase().split(" ");
  const month = ID_MONTHS[monthName] ?? 0;
  const time = new Date(Number(year), month, Number(day)).getTime();
  return Number.isNaN(time) ? 0 : time;
}

