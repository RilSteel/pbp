
export type NoteItem = {
  label: string;
  emoji: string;
  category: string;
  description: string;
  color: string;
  accent: string;
};

export const notesData: NoteItem[] = [
  {
    label: "Rose",
    emoji: "🌹",
    category: "Floral",
    description:
      "Aroma bunga mawar yang romantis dan feminin, dari yang segar hingga yang intens dan berduri.",
    color: "bg-pink-50 border-pink-200",
    accent: "#D4736A",
  },
  {
    label: "Jasmine",
    emoji: "🌸",
    category: "Floral",
    description:
      "Bunga melati yang harum dan sensual — salah satu note floral paling banyak dipakai di dunia.",
    color: "bg-pink-50 border-pink-100",
    accent: "#C4A0B0",
  },
  {
    label: "Iris",
    emoji: "🪷",
    category: "Floral",
    description:
      "Aroma powdery yang elegan dan sedikit earthy, khas dari bunga iris atau orris root.",
    color: "bg-purple-50 border-purple-100",
    accent: "#9B8EC4",
  },
  {
    label: "Neroli",
    emoji: "🍊",
    category: "Floral",
    description:
      "Bunga jeruk yang segar dan sedikit bitter — sangat populer dalam parfum Mediterranean.",
    color: "bg-orange-50 border-orange-100",
    accent: "#D4924A",
  },
  {
    label: "Orange Blossom",
    emoji: "🌸",
    category: "Floral",
    description:
      "Bunga jeruk yang fresh-floral dan sedikit honeyed — lebih lembut dan manis dibanding neroli.",
    color: "bg-pink-50 border-pink-100",
    accent: "#D4B49A",
  },
  {
    label: "Freesia",
    emoji: "🌸",
    category: "Floral",
    description:
      "Bunga freesia yang fresh-floral dan sedikit fruity-green — ringan, ceria, dan feminin.",
    color: "bg-pink-50 border-pink-100",
    accent: "#C4A0C4",
  },
  {
    label: "White Flowers",
    emoji: "🌸",
    category: "Floral",
    description:
      "Campuran bunga putih (melati, tuberose, dll) yang creamy dan intens — floral yang terasa mewah.",
    color: "bg-pink-50 border-pink-100",
    accent: "#D4A0B0",
  },
  {
    label: "Powdery Notes",
    emoji: "🌸",
    category: "Floral",
    description:
      "Aksen powdery yang lembut dan sedikit vintage — mengingatkan pada bedak yang elegan.",
    color: "bg-purple-50 border-purple-100",
    accent: "#B4A0C4",
  },
  {
    label: "Geranium",
    emoji: "🌸",
    category: "Floral",
    description:
      "Bunga geranium yang rosy, sedikit minty, dan herbal — jembatan yang sering dipakai antara floral dan green.",
    color: "bg-pink-50 border-pink-100",
    accent: "#C4849A",
  },
  {
    label: "Osmanthus",
    emoji: "🌼",
    category: "Floral",
    description:
      "Bunga osmanthus yang fruity-floral, honeyed, dan sedikit apricot — manis dan hangat, dengan karakter yang unik.",
    color: "bg-amber-50 border-amber-100",
    accent: "#D4A24A",
  },

  {
    label: "Oud",
    emoji: "🪵",
    category: "Woody",
    description:
      "Resin dari pohon gaharu yang terinfeksi — salah satu bahan parfum paling berharga di dunia.",
    color: "bg-amber-50 border-amber-200",
    accent: "#8B5E3C",
  },
  {
    label: "Sandalwood",
    emoji: "🫚",
    category: "Woody",
    description:
      "Kayu cendana yang creamy, hangat, dan smooth — base note yang paling banyak dipakai.",
    color: "bg-yellow-50 border-yellow-100",
    accent: "#C4944A",
  },
  {
    label: "Cedar",
    emoji: "🌲",
    category: "Woody",
    description:
      "Aroma kayu cedar yang kering dan sedikit spicy — memberikan karakter maskulin yang clean.",
    color: "bg-green-50 border-green-100",
    accent: "#6B8C6B",
  },
  {
    label: "Vetiver",
    emoji: "🌿",
    category: "Woody",
    description:
      "Akar rumput vetiver yang earthy, smoky, dan sedikit woody — sangat unik dan kompleks.",
    color: "bg-lime-50 border-lime-100",
    accent: "#7A9A5A",
  },
  {
    label: "Guaiac Wood",
    emoji: "🪵",
    category: "Woody",
    description:
      "Kayu guaiac yang smoky dan sedikit rosy — base note woody yang unik dan modern.",
    color: "bg-amber-50 border-amber-100",
    accent: "#9A6A4A",
  },
  {
    label: "Dry Woods",
    emoji: "🪵",
    category: "Woody",
    description:
      "Campuran kayu kering yang hangat dan clean — memberikan fondasi woody yang netral.",
    color: "bg-stone-50 border-stone-200",
    accent: "#8A7A6A",
  },
  {
    label: "Woodsy Notes",
    emoji: "🌲",
    category: "Woody",
    description:
      "Aksen kayu-kayuan umum yang hangat dan natural — sering jadi backbone base note maskulin.",
    color: "bg-green-50 border-green-100",
    accent: "#7A9A6A",
  },
  {
    label: "Birch",
    emoji: "🌲",
    category: "Woody",
    description:
      "Kayu birch yang smoky dan sedikit leathery — memberikan karakter maskulin yang tegas.",
    color: "bg-stone-50 border-stone-100",
    accent: "#7A6A5A",
  },
  {
    label: "Oakmoss",
    emoji: "🌲",
    category: "Woody",
    description:
      "Lumut kayu ek yang earthy dan sedikit chypre — bahan klasik yang memberikan kedalaman dry-down.",
    color: "bg-green-50 border-green-200",
    accent: "#6A7A5A",
  },

  {
    label: "Bergamot",
    emoji: "🍋",
    category: "Citrus",
    description:
      "Jeruk bergamot dari Italia yang segar dan sedikit floral — top note paling populer di dunia.",
    color: "bg-yellow-50 border-yellow-200",
    accent: "#C4B44A",
  },
  {
    label: "Lemon",
    emoji: "🍋",
    category: "Citrus",
    description:
      "Kesegaran lemon yang clean dan energik — sempurna untuk parfum musim panas.",
    color: "bg-yellow-50 border-yellow-100",
    accent: "#D4C44A",
  },
  {
    label: "Grapefruit",
    emoji: "🍊",
    category: "Citrus",
    description:
      "Citrus yang segar dengan sedikit bitter yang unik — modern dan sporty.",
    color: "bg-orange-50 border-orange-100",
    accent: "#D4844A",
  },
  {
    label: "Mandarin",
    emoji: "🍊",
    category: "Citrus",
    description:
      "Jeruk mandarin yang manis dan lembut — versi citrus paling ramah dan mudah disukai.",
    color: "bg-orange-50 border-orange-200",
    accent: "#D4A24A",
  },
  {
    label: "Orange",
    emoji: "🍊",
    category: "Citrus",
    description:
      "Jeruk manis yang cerah dan juicy — lebih bulat dan manis dibanding bergamot atau lemon.",
    color: "bg-orange-50 border-orange-100",
    accent: "#D4924A",
  },
  {
    label: "Sicilian Orange",
    emoji: "🍊",
    category: "Citrus",
    description:
      "Varietas jeruk asal Sisilia yang lebih intens dan sedikit bittersweet dibanding jeruk biasa.",
    color: "bg-orange-50 border-orange-100",
    accent: "#C48A3A",
  },
  {
    label: "Aldehydes",
    emoji: "✨",
    category: "Citrus",
    description:
      "Molekul sintetis yang memberikan efek sparkling dan sedikit soapy di top note — ciri khas parfum klasik.",
    color: "bg-slate-50 border-slate-100",
    accent: "#AAB4C4",
  },

  {
    label: "Black Currant",
    emoji: "🫐",
    category: "Fruity",
    description:
      "Black currant yang tart, juicy, dan sedikit beri-berian — sering jadi top note fruity yang tajam dan berkarakter.",
    color: "bg-purple-50 border-purple-100",
    accent: "#6A4A7A",
  },
  {
    label: "Pineapple",
    emoji: "🍍",
    category: "Fruity",
    description:
      "Nanas tropis yang manis dan sedikit tajam — memberikan pembuka yang playful dan segar.",
    color: "bg-yellow-50 border-yellow-100",
    accent: "#D4A94A",
  },
  {
    label: "Green Apple",
    emoji: "🍏",
    category: "Fruity",
    description:
      "Apel hijau yang crisp dan sedikit tart — top note populer buat kesan muda dan energik.",
    color: "bg-lime-50 border-lime-100",
    accent: "#8AAA4A",
  },
  {
    label: "Pear",
    emoji: "🍐",
    category: "Fruity",
    description:
      "Buah pir yang juicy dan lembut manis — memberikan kehangatan buah tanpa terlalu tajam.",
    color: "bg-lime-50 border-lime-200",
    accent: "#9ABA5A",
  },
  {
    label: "Watermelon",
    emoji: "🍉",
    category: "Fruity",
    description:
      "Semangka segar yang ringan dan sedikit manis-berair — khas parfum musim panas modern.",
    color: "bg-red-50 border-red-100",
    accent: "#D46A6A",
  },
  {
    label: "Coconut",
    emoji: "🥥",
    category: "Fruity",
    description:
      "Kelapa creamy yang hangat dan tropis — sering dipasangkan dengan citrus buat vibe liburan pantai.",
    color: "bg-stone-50 border-stone-100",
    accent: "#C4A97A",
  },
  {
    label: "Sweet Notes",
    emoji: "🍬",
    category: "Fruity",
    description:
      "Aksen manis buah generik yang menyeimbangkan note lain — sering muncul di parfum fruity modern.",
    color: "bg-pink-50 border-pink-100",
    accent: "#D49AAA",
  },
  {
    label: "Raspberry",
    emoji: "🍓",
    category: "Fruity",
    description:
      "Raspberry yang sweet-tart dan juicy — buah beri yang sering jadi top note fruity.",
    color: "bg-red-50 border-red-100",
    accent: "#C4546A",
  },
  {
    label: "Apricot",
    emoji: "🍑",
    category: "Fruity",
    description:
      "Aprikot yang lembut, juicy, dan sedikit creamy — memberi kesan buah yang hangat dan manis.",
    color: "bg-orange-50 border-orange-100",
    accent: "#D4945A",
  },
  {
    label: "Fig",
    emoji: "🟤",
    category: "Fruity",
    description:
      "Buah ara yang creamy, green, dan sedikit milky — sering jadi base note yang lembut.",
    color: "bg-amber-50 border-amber-100",
    accent: "#8A6A4A",
  },

  {
    label: "Saffron",
    emoji: "🧄",
    category: "Spicy",
    description:
      "Rempah saffron yang kaya, hangat, dan sedikit metallic — populer dalam parfum Middle Eastern.",
    color: "bg-red-50 border-red-100",
    accent: "#C4744A",
  },
  {
    label: "Black Pepper",
    emoji: "🌶️",
    category: "Spicy",
    description:
      "Lada hitam yang memberikan karakter spicy yang kering dan maskulin tanpa rasa panas.",
    color: "bg-stone-50 border-stone-200",
    accent: "#6B5A4A",
  },
  {
    label: "Cardamom",
    emoji: "🌱",
    category: "Spicy",
    description:
      "Rempah kapulaga yang hangat dan sedikit minty — memberikan dimensi exotic yang menarik.",
    color: "bg-green-50 border-green-100",
    accent: "#5A8A6A",
  },
  {
    label: "Cinnamon",
    emoji: "🟤",
    category: "Spicy",
    description:
      "Kayu manis yang hangat dan sedikit pedas-manis — memberikan kehangatan gourmand-spicy.",
    color: "bg-red-50 border-red-100",
    accent: "#B4643A",
  },
  {
    label: "Ginger",
    emoji: "🫚",
    category: "Spicy",
    description:
      "Jahe yang tajam, segar, dan sedikit pedas — memberikan energi di top note.",
    color: "bg-yellow-50 border-yellow-100",
    accent: "#C4943A",
  },
  {
    label: "Nutmeg",
    emoji: "🌰",
    category: "Spicy",
    description:
      "Pala yang hangat, woody, dan sedikit manis — rempah klasik untuk nuansa oriental.",
    color: "bg-amber-50 border-amber-100",
    accent: "#A4743A",
  },
  {
    label: "Pink Pepper",
    emoji: "🌶️",
    category: "Spicy",
    description:
      "Lada pink yang lembut, fruity, dan sedikit segar — lebih ringan dibanding black pepper.",
    color: "bg-red-50 border-red-100",
    accent: "#C4746A",
  },
  {
    label: "Incense",
    emoji: "🕯️",
    category: "Spicy",
    description:
      "Kemenyan/dupa yang smoky, resinous, dan spiritual — memberikan kedalaman misterius.",
    color: "bg-stone-50 border-stone-200",
    accent: "#7A6A6A",
  },
  {
    label: "Elemi",
    emoji: "🌿",
    category: "Spicy",
    description:
      "Resin elemi yang segar, sedikit pedas-lemony — jarang dipakai tapi memberikan twist yang unik.",
    color: "bg-green-50 border-green-100",
    accent: "#8A9A5A",
  },
  {
    label: "Coriander",
    emoji: "🌿",
    category: "Spicy",
    description:
      "Ketumbar yang segar, citrusy, dan sedikit pedas-herbal — memberikan kesan bersih dan sedikit misterius di top note.",
    color: "bg-green-50 border-green-100",
    accent: "#7A9A5A",
  },

  {
    label: "Vanilla",
    emoji: "🍦",
    category: "Gourmand",
    description:
      "Vanilla yang creamy dan warm — base note yang membuat parfum terasa cozy dan mewah.",
    color: "bg-amber-50 border-amber-100",
    accent: "#C4944A",
  },
  {
    label: "Tonka Bean",
    emoji: "🌰",
    category: "Gourmand",
    description:
      "Biji tonka yang sweet, almond-like, dan sedikit spicy — sangat addictive.",
    color: "bg-stone-50 border-stone-200",
    accent: "#8B6A4A",
  },
  {
    label: "Praline",
    emoji: "🍫",
    category: "Gourmand",
    description:
      "Praline manis dan nutty — memberikan kesan dessert yang mewah dan addictive.",
    color: "bg-amber-50 border-amber-200",
    accent: "#A4744A",
  },
  {
    label: "Caramel",
    emoji: "🍮",
    category: "Gourmand",
    description:
      "Karamel yang manis, creamy, dan sedikit smoky — base note gourmand yang hangat.",
    color: "bg-amber-50 border-amber-100",
    accent: "#B4844A",
  },
  {
    label: "Cacao",
    emoji: "🍫",
    category: "Gourmand",
    description:
      "Cokelat mentah yang bitter-sweet dan earthy — nuansa gourmand yang lebih dewasa dari vanilla biasa.",
    color: "bg-stone-50 border-stone-100",
    accent: "#6A4A3A",
  },
  {
    label: "Bitter Almond",
    emoji: "🌰",
    category: "Gourmand",
    description:
      "Almond pahit yang marzipan-like dan sedikit cherry — unik dan sedikit vintage.",
    color: "bg-stone-50 border-stone-200",
    accent: "#9A7A5A",
  },
  {
    label: "Coffee",
    emoji: "☕",
    category: "Gourmand",
    description:
      "Kopi yang roasted, pahit-manis, dan sedikit smoky — memberikan kesan gourmand yang hangat dan dewasa.",
    color: "bg-stone-50 border-stone-200",
    accent: "#6A4A3A",
  },
  {
    label: "Milk",
    emoji: "🥛",
    category: "Gourmand",
    description:
      "Susu yang creamy dan lembut — memberikan tekstur soft dan kesan gourmand yang menenangkan.",
    color: "bg-stone-50 border-stone-100",
    accent: "#CFC6B8",
  },

  {
    label: "Ambergris",
    emoji: "🌊",
    category: "Aquatic",
    description:
      "Amber dari laut yang hangat, earthy, dan sedikit animalistic — memperkuat semua note lain.",
    color: "bg-blue-50 border-blue-100",
    accent: "#5A8AAA",
  },
  {
    label: "Musk",
    emoji: "🌬️",
    category: "Aquatic",
    description:
      "Musk sintetis yang clean, soft, dan dekat dengan kulit — sering jadi base note utama.",
    color: "bg-slate-50 border-slate-100",
    accent: "#8A9AAA",
  },
  {
    label: "Amber",
    emoji: "🟠",
    category: "Aquatic",
    description:
      "Accord amber yang hangat, resinous, dan sedikit manis — salah satu base note paling ikonik.",
    color: "bg-orange-50 border-orange-100",
    accent: "#B4784A",
  },
  {
    label: "Amberwood",
    emoji: "🪵",
    category: "Aquatic",
    description:
      "Kombinasi amber dan kayu yang hangat dan modern — signature banyak parfum niche kontemporer.",
    color: "bg-amber-50 border-amber-100",
    accent: "#A4744A",
  },
  {
    label: "Ambroxan",
    emoji: "🌊",
    category: "Aquatic",
    description:
      "Molekul amber sintetis yang clean, musky, dan sangat tahan lama — favorit parfum modern.",
    color: "bg-blue-50 border-blue-100",
    accent: "#8A9AAA",
  },
  {
    label: "Cashmeran",
    emoji: "🌫️",
    category: "Aquatic",
    description:
      "Musk sintetis yang creamy dan sedikit woody — memberikan tekstur lembut seperti kashmir.",
    color: "bg-slate-50 border-slate-100",
    accent: "#9AA4B4",
  },
  {
    label: "Sea Notes",
    emoji: "🌊",
    category: "Aquatic",
    description:
      "Aksen laut yang segar dan sedikit ozonic — memberikan kesan bersih ala udara pantai.",
    color: "bg-blue-50 border-blue-100",
    accent: "#6A9ABA",
  },
  {
    label: "Suede",
    emoji: "🧥",
    category: "Aquatic",
    description:
      "Aroma kulit suede yang lembut, musky, dan sedikit powdery — memberikan tekstur mewah.",
    color: "bg-stone-50 border-stone-200",
    accent: "#8A6A5A",
  },

  {
    label: "Benzoin",
    emoji: "🪵",
    category: "Resinous",
    description:
      "Resin benzoin yang hangat, balsamic, dan sedikit manis — base note yang lembut dan cozy.",
    color: "bg-amber-50 border-amber-200",
    accent: "#9A7A4A",
  },
  {
    label: "Patchouli",
    emoji: "🌱",
    category: "Resinous",
    description:
      "Akar patchouli yang earthy, sweet, dan sedikit musky — backbone banyak parfum oriental.",
    color: "bg-green-50 border-green-200",
    accent: "#6A8A5A",
  },
  {
    label: "Labdanum",
    emoji: "🫐",
    category: "Resinous",
    description:
      "Resin cistus yang balsamic, warm, dan sedikit animalic — memberikan kedalaman yang kaya.",
    color: "bg-purple-50 border-purple-100",
    accent: "#7A6A9A",
  },
  {
    label: "Myrrh",
    emoji: "🪵",
    category: "Resinous",
    description:
      "Resin myrrh yang balsamic, earthy, dan sedikit medicinal — bahan kuno yang dalam dan misterius.",
    color: "bg-amber-50 border-amber-200",
    accent: "#8A6A4A",
  },

  {
    label: "Mint",
    emoji: "🌿",
    category: "Aromatic",
    description:
      "Mint yang segar dan cool — memberi kesan clean dan menyegarkan di top note.",
    color: "bg-green-50 border-green-100",
    accent: "#6A9A7A",
  },
  {
    label: "Basil",
    emoji: "🌿",
    category: "Aromatic",
    description:
      "Basil yang herbal, segar, dan sedikit peppery — jembatan hijau yang sering muncul di heart note.",
    color: "bg-green-50 border-green-200",
    accent: "#5A8A5A",
  },

  {
    label: "Lavender",
    emoji: "💜",
    category: "Aromatic",
    description:
      "Bunga lavender yang aromatic, sedikit herbal dan menenangkan — klasik dalam parfum fougère.",
    color: "bg-purple-50 border-purple-100",
    accent: "#9A8ABA",
  },
  {
    label: "Rosemary",
    emoji: "🌿",
    category: "Aromatic",
    description:
      "Herba rosemary yang segar, herbal, dan sedikit kamper — memberikan kesan clean dan maskulin.",
    color: "bg-green-50 border-green-100",
    accent: "#6A9A6A",
  },
];

export const noteCategories = [
  "Semua",
  "Floral",
  "Woody",
  "Citrus",
  "Fruity",
  "Spicy",
  "Gourmand",
  "Aquatic",
  "Resinous",
  "Aromatic",
];
