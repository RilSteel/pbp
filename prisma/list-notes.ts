import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const notes = await prisma.note.findMany({
    select: { label: true },
    orderBy: { label: "asc" },
  });
  console.log(`${notes.length} note di database:\n`);
  notes.forEach((n) => console.log(`- ${n.label}`));
}

main().finally(() => prisma.$disconnect());