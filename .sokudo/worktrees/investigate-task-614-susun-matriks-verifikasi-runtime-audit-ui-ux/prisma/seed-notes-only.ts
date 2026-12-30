
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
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
  console.log(`🌱 Seeding ${notesData.length} notes (taksonomi doang, bukan parfum dummy)...\n`);
  let created = 0;
  let skipped = 0;
  for (const n of notesData) {
    const existing = await prisma.note.findUnique({ where: { label: n.label } });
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
    if (existing) skipped++;
    else created++;
  }
  console.log(`✅ Selesai — ${created} note baru dibuat, ${skipped} sudah ada sebelumnya (di-skip).`);
}

main()
  .catch((e) => {
    console.error("❌ Gagal seed notes:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
