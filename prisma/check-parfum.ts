import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  try {
    const parfum = await prisma.parfum.findUnique({
      where: { slug: "pacific-chill" },
      include: { notes: { include: { note: true } } },
    });

    if (!parfum) {
      console.log("Parfum tidak ditemukan");
      return;
    }

    console.log(`${parfum.name}: ${parfum.notes.length} notes`);
    parfum.notes.forEach((n) =>
      console.log(`  ${n.position.padEnd(6)} ${n.note.label}`)
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});