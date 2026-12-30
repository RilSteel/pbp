import "dotenv/config";
import { PrismaClient, NotePosition, Gender } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import fs from "node:fs";
import path from "node:path";

const url = process.env.DATABASE_URL ?? "";
const TARGET_IS_PRODUCTION = url.includes("db.prisma.io");
const ALLOW_PRODUCTION = process.argv.includes("--allow-production");

if (TARGET_IS_PRODUCTION && !ALLOW_PRODUCTION) {
  console.error("🛑 DATABASE_URL mengarah ke production.");
  console.error(
    "   Kalau memang mau menulis ke production, jalankan dengan --allow-production.",
  );
  process.exit(1);
}

if (TARGET_IS_PRODUCTION) {
  console.log(
    "⚠️  MODE PRODUCTION: script ini akan menulis ke database online.\n",
  );
}

const adapter = new PrismaPg({ connectionString: url });
const prisma = new PrismaClient({ adapter });
const DRY_RUN = process.argv.includes("--dry-run");

const DEFAULT_EMOJI = "🧴";
const DEFAULT_BG_GRADIENT = "linear-gradient(135deg, #E8D5C0, #D4B896)";
const DEFAULT_STOCK = 10;

type RawItem = {
  name: string;
  brand: string;
  gender: string;
  concentration?: string;
  description: string;
  notes: { top: string[]; middle: string[]; base: string[] };
  accords: string[];
};

const POSITION_MAP = {
  top: NotePosition.TOP,
  middle: NotePosition.MIDDLE,
  base: NotePosition.BASE,
} as const;

const NOTE_ALIAS: Record<string, string | null> = {
  "Black Currant": "Black Currant",
  Blackcurrant: "Black Currant",
  Apple: "Green Apple",
  "Moroccan Jasmine": "Jasmine",
  "Oak Moss": "Oakmoss",
  Cedarwood: "Cedar",
  Vervain: null,
  "Violet Leaf": null,
  "Mandarin Orange": "Mandarin",
  "Green Tea": null,
  Petitgrain: null,
  Galbanum: null,
  Violet: "White Flowers",
  Styrax: null,
  Peach: null,
  Lilac: "White Flowers",
  "Ylang-Ylang": "White Flowers",
  "Calabrian Bergamot": "Bergamot",
  "Sicilian Lemon": "Lemon",
  Grass: null,
  Citruses: null,
  Peony: "White Flowers",
  "Vanilla Bean": "Vanilla",
  Clove: null,
  "Elemi Resin": "Elemi",
  "Green Pear": "Pear",
  "Lily-of-the-Valley": "White Flowers",
  Marigold: null,
  Leather: "Suede",
  Driftwood: "Dry Woods",
  Coriander: "Coriander",
  "Jasmine Sambac": "Jasmine",
  Citron: "Lemon",
  "Tunisian Neroli": "Neroli",
  "Nigerian Ginger": "Ginger",
  "Ceylon Cinnamon": "Cinnamon",
  "Chinese Black Tea": null,
  Olibanum: "Incense",
  "Water Notes": "Sea Notes",
  "Watery Notes": "Sea Notes",
  "Aquatic Notes": "Sea Notes",
  Sage: null,
  Geranium: "Geranium",
  Mint: "Mint",
  Apricot: "Apricot",
  Basil: "Basil",
  "Carrot Seeds": null,
  "May Rose": "Rose",
  Fig: "Fig",
  Dates: null,
  Ambrette: null,
  Magnolia: "White Flowers",
  "Orris Root": "Iris",
  Raspberry: "Raspberry",
  Benzoin: "Benzoin",
  "Blood Orange": "Orange",
  Rhubarb: null,
  "Red Currant": null,
  Almond: "Bitter Almond",
  Coffee: "Coffee",
  Tonka: "Tonka Bean",
  "Absolute Tonka Bean": "Tonka Bean",
  Milk: "Milk",
  Hazelnut: null,
  "Almond Blossom": "White Flowers",
  Orchid: "White Flowers",
  Pepper: "Black Pepper",
  Ambermax: "Amber",
  Coumarin: null,
  Litchi: null,
  "Turkish Rose": "Rose",
  Petalia: null,
  "Haitian Vetiver": "Vetiver",
  Pepperwood: null,
  "Tobacco Leaf": null,
  Osmanthus: "Osmanthus",
  "Iso E Super": null,
  "Cypriol Oil": null,
  Hedione: null,
  "Balsam Fir": null,
  Clearwood: "Cedar",
  Davana: null,
  Opoponax: "Labdanum",
  "Juniper Berries": null,
  Licorice: null,
  "Cashmere Wood": "Cedar",
  "Tunisian Orange Blossom": "Orange Blossom",
  Ambrofix: "Ambroxan",
  "Bourbon Vanilla": "Vanilla",
  "Madagascar Vanilla": "Vanilla",
  "Tiare Flower": null,
  "Solar Accord": null,
};

function resolveNote(raw: string): string | null {
  return raw in NOTE_ALIAS ? NOTE_ALIAS[raw] : raw;
}

type Layer = keyof typeof POSITION_MAP;
const LAYERS = Object.keys(POSITION_MAP) as Layer[];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll(/[^a-z0-9\s-]/g, "")
    .trim()
    .replaceAll(/\s+/g, "-");
}

function genderToEnum(g: string): Gender {
  if (g === "PRIA") return Gender.PRIA;
  if (g === "WANITA") return Gender.WANITA;
  return Gender.UNISEX;
}

async function findMissingNotes(items: RawItem[]): Promise<string[]> {
  const wanted = new Set<string>();
  for (const item of items) {
    for (const layer of LAYERS) {
      for (const raw of item.notes[layer]) {
        const label = resolveNote(raw);
        if (label) wanted.add(label);
      }
    }
  }
  const existing = new Set(
    (await prisma.note.findMany({ select: { label: true } })).map(
      (n) => n.label,
    ),
  );
  return [...wanted].filter((label) => !existing.has(label));
}

const dropped: string[] = [];

async function main() {
  const jsonPath = path.join(__dirname, "..", "import-multi-brand.json");
  const items: RawItem[] = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

  console.log(
    `📦 ${items.length} parfum dibaca dari JSON${DRY_RUN ? " (DRY RUN)" : ""}\n`,
  );

  const missing = await findMissingNotes(items);
  if (missing.length > 0) {
    console.log(
      `🛑 ${missing.length} nama note tidak ada di database. Tidak ada data yang ditulis:`,
    );
    missing.forEach((n) => console.log(`   - ${n}`));
    console.log(
      "\nSamakan nama di JSON dengan label di tabel Note, atau tambahkan note-nya dulu.",
    );
    process.exitCode = 1;
    return;
  }

  if (DRY_RUN) {
    console.log(
      "✅ Semua nama note cocok. Jalankan tanpa --dry-run untuk mulai import.",
    );
    return;
  }

  const brandIds = new Map<string, string>();
  for (const name of new Set(items.map((i) => i.brand))) {
    const brand = await prisma.brand.upsert({
      where: { name },
      update: {},
      create: { name, slug: slugify(name) },
    });
    brandIds.set(name, brand.id);
  }

  const noteIds = new Map<string, string>();
  for (const n of await prisma.note.findMany({
    select: { id: true, label: true },
  })) {
    noteIds.set(n.label, n.id);
  }

  const created: string[] = [];
  const skipped: string[] = [];
  const failed: { name: string; error: string }[] = [];

  for (const item of items) {
    const slug = slugify(item.name);
    try {
      const exists = await prisma.parfum.findUnique({ where: { slug } });
      if (exists) {
        skipped.push(item.name);
        continue;
      }

      const seen = new Set<string>();
      const noteConnections: { noteId: string; position: NotePosition }[] = [];
      for (const layer of LAYERS) {
        for (const raw of item.notes[layer]) {
          const label = resolveNote(raw);
          if (!label) {
            dropped.push(`${item.name}: ${raw}`);
            continue;
          }
          const noteId = noteIds.get(label)!;
          const key = `${noteId}-${layer}`;
          if (seen.has(key)) continue;
          seen.add(key);
          noteConnections.push({ noteId, position: POSITION_MAP[layer] });
        }
      }

      const accordConnections: { tagId: string; order: number }[] = [];
      for (const [index, name] of item.accords.entries()) {
        const tag = await prisma.accordTag.upsert({
          where: { name },
          update: {},
          create: { name },
        });
        accordConnections.push({ tagId: tag.id, order: index + 1 });
      }

      await prisma.$transaction(async (tx) => {
        const parfum = await tx.parfum.create({
          data: {
            name: item.name,
            slug,
            brandId: brandIds.get(item.brand)!,
            emoji: DEFAULT_EMOJI,
            bgGradient: DEFAULT_BG_GRADIENT,
            concentration: item.concentration ?? null,
            sillage: null,
            projection: null,
            longevityLabel: null,
            gender: genderToEnum(item.gender),
            description: item.description,
            stock: DEFAULT_STOCK,
            notes: { create: noteConnections },
            accords: { create: accordConnections },
          },
        });
        await tx.stockMovement.create({
          data: {
            parfumId: parfum.id,
            parfumName: parfum.name,
            delta: DEFAULT_STOCK,
            stockAfter: DEFAULT_STOCK,
            type: "OPENING_BALANCE",
            reason: "Stok awal",
          },
        });
      });

      created.push(item.name);
    } catch (e) {
      failed.push({
        name: item.name,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  console.log(`✅ Berhasil dibuat: ${created.length}`);
  created.forEach((n) => console.log(`   - ${n}`));
  console.log(`\n⏭️  Di-skip (slug sudah ada): ${skipped.length}`);
  skipped.forEach((n) => console.log(`   - ${n}`));
  console.log(`\n❌ Gagal: ${failed.length}`);
  failed.forEach((f) => console.log(`   - ${f.name}: ${f.error}`));
  console.log(`\n✂️  Note dibuang (tanpa padanan): ${dropped.length}`);
  dropped.forEach((d) => console.log(`   - ${d}`));

  if (failed.length > 0) process.exitCode = 1;
}

main()
  .catch((e) => {
    console.error("❌ Import gagal total:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
