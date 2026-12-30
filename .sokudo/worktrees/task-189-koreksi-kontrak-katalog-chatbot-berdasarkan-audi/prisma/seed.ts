
import "dotenv/config";
import { PrismaClient, ArtikelBlockType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { artikelData, parseIndonesianDate } from "../prisma/seed-data/artikel";
import { notesData } from "../prisma/seed-data/notes";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll(/[^a-z0-9\s-]/g, "")
    .trim()
    .replaceAll(/\s+/g, "-");
}

async function main() {
  console.log("🌱 Mulai seeding...\n");

  console.log(`→ Seeding ${notesData.length} notes...`);
  for (const n of notesData) {
    await prisma.note.upsert({
      where: { label: n.label },
      update: {},
      create: {
        label: n.label,
        slug: slugify(n.label),
        emoji: n.emoji,
        category: n.category,
        description: n.description,
        color: n.color,
        accent: n.accent,
      },
    });
  }

  console.log(`→ Seeding ${artikelData.length} artikel...`);
  for (const a of artikelData) {
    const publishedAt = new Date(parseIndonesianDate(a.date));

    const artikel = await prisma.artikel.upsert({
      where: { slug: a.slug },
      update: { publishedAt },
      create: {
        title: a.title,
        slug: a.slug,
        tag: a.tag,
        author: a.author,
        readTime: a.readTime,
        emoji: a.emoji,
        bgGradient: a.bgGradient,
        excerpt: a.excerpt,
        large: a.large,
        publishedAt,
      },
    });

    for (const [index, block] of a.content.entries()) {
      const type =
        block.type === "paragraph"
          ? ArtikelBlockType.PARAGRAPH
          : block.type === "heading"
            ? ArtikelBlockType.HEADING
            : ArtikelBlockType.CALLOUT;

      await prisma.artikelContentBlock.upsert({
        where: { artikelId_order: { artikelId: artikel.id, order: index } },
        update: {},
        create: { artikelId: artikel.id, type, text: block.text, order: index },
      });
    }
  }

  console.log("\n✅ Seeding selesai!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding gagal:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
