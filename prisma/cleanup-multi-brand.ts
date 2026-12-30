import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import fs from "node:fs";
import path from "node:path";

const url = process.env.DATABASE_URL ?? "";
if (url.includes("db.prisma.io")) {
  console.error("🛑 DATABASE_URL mengarah ke production. Script ini hanya untuk lokal.");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url }),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll(/[^a-z0-9\s-]/g, "")
    .trim()
    .replaceAll(/\s+/g, "-");
}

async function main() {
  const jsonPath = path.join(__dirname, "..", "import-multi-brand.json");
  const items: { name: string }[] = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const slugs = items.map((i) => slugify(i.name));

  const found = await prisma.parfum.findMany({
    where: { slug: { in: slugs } },
    select: { id: true, name: true },
  });

  console.log(`Akan dihapus: ${found.length} parfum`);
  found.forEach((f) => console.log(`   - ${f.name}`));

  const ids = found.map((f) => f.id);
  await prisma.$transaction([
    prisma.stockMovement.deleteMany({ where: { parfumId: { in: ids } } }),
    prisma.parfum.deleteMany({ where: { id: { in: ids } } }),
  ]);

  console.log("✅ Selesai.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });