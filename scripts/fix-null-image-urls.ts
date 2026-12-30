import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const artikel = await prisma.artikel.updateMany({
    where: { imageUrl: "null" },
    data: { imageUrl: null },
  });

  const parfum = await prisma.parfum.updateMany({
    where: { imageUrl: "null" },
    data: { imageUrl: null },
  });

  const note = await prisma.note.updateMany({
    where: { imageUrl: "null" },
    data: { imageUrl: null },
  });

  console.log(
    `Bersihkan string "null": artikel=${artikel.count} parfum=${parfum.count} note=${note.count}`,
  );
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});