
import "dotenv/config";
import { PrismaClient, NotePosition, Gender } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import fs from "node:fs";
import path from "node:path";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DEFAULT_EMOJI = "🧴";
const DEFAULT_BG_GRADIENT = "linear-gradient(135deg, #E8D5C0, #D4B896)";
const DEFAULT_STOCK = 10;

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

type ImportItem = {
  name: string;
  brand: string;
  concentration: string;
  sillage: string;
  projection: string;
  longevityLabel: string;
  gender: string;
  description: string;
  notes: { label: string; position: "TOP" | "MIDDLE" | "BASE" }[];
  accords: { name: string; order: number }[];
  tingkatKeyakinan: string;
};

async function main() {
  const jsonPath = path.join(__dirname, "..", "afnan-import-data.json");
  const items: ImportItem[] = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

  console.log(`📦 Mulai import ${items.length} parfum AFNAN...\n`);

  const skippedExisting: string[] = [];
  const created: string[] = [];
  const failed: { name: string; error: string }[] = [];
  const lowConfidence: string[] = [];

  const brand = await prisma.brand.upsert({
    where: { name: "AFNAN" },
    update: {},
    create: { name: "AFNAN", slug: slugify("AFNAN") },
  });

  for (const item of items) {
    const slug = slugify(item.name);
    try {
      const exists = await prisma.parfum.findUnique({ where: { slug } });
      if (exists) {
        skippedExisting.push(item.name);
        continue;
      }

      if (item.tingkatKeyakinan === "Default generik — perlu direview") {
        lowConfidence.push(item.name);
      }

      const noteConnections: { noteId: string; position: NotePosition }[] = [];
      for (const n of item.notes) {
        const note = await prisma.note.findUniqueOrThrow({ where: { label: n.label } });
        noteConnections.push({ noteId: note.id, position: n.position as NotePosition });
      }

      const accordConnections: { tagId: string; order: number }[] = [];
      for (const a of item.accords) {
        const tag = await prisma.accordTag.upsert({
          where: { name: a.name },
          update: {},
          create: { name: a.name },
        });
        accordConnections.push({ tagId: tag.id, order: a.order });
      }

      await prisma.$transaction(async (tx) => {
        const created = await tx.parfum.create({
          data: {
            name: item.name,
            slug,
            brandId: brand.id,
            emoji: DEFAULT_EMOJI,
            bgGradient: DEFAULT_BG_GRADIENT,
            concentration: item.concentration,
            sillage: item.sillage,
            projection: item.projection,
            longevityLabel: item.longevityLabel,
            gender: genderToEnum(item.gender),
            description: item.description,
            stock: DEFAULT_STOCK,
            notes: { create: noteConnections },
            accords: { create: accordConnections },
          },
        });
        await tx.stockMovement.create({
          data: {
            parfumId: created.id,
            parfumName: created.name,
            delta: DEFAULT_STOCK,
            stockAfter: DEFAULT_STOCK,
            type: "OPENING_BALANCE",
            reason: "Stok awal",
          },
        });
      });
      created.push(item.name);
    } catch (e) {
      failed.push({ name: item.name, error: e instanceof Error ? e.message : String(e) });
    }
  }

  console.log(`✅ Berhasil dibuat: ${created.length}`);
  created.forEach((n) => console.log(`   - ${n}`));
  console.log(`\n⏭️  Di-skip (slug sudah ada di DB): ${skippedExisting.length}`);
  skippedExisting.forEach((n) => console.log(`   - ${n}`));
  console.log(`\n❌ Gagal: ${failed.length}`);
  failed.forEach((f) => console.log(`   - ${f.name}: ${f.error}`));
  console.log(`\n⚠️  Tingkat keyakinan "Default generik" (perlu direview manual nanti): ${lowConfidence.length}`);
  lowConfidence.forEach((n) => console.log(`   - ${n}`));

  if (failed.length > 0) {
    console.log(`\n🛑 Ada ${failed.length} yang gagal — kemungkinan besar note belum ke-seed. Jalankan dulu:`);
    console.log(`   npx tsx prisma/seed-notes-only.ts`);
    process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error("❌ Import gagal total:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
