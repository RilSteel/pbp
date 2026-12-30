
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const KEEP_BRAND = "AFNAN";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL kosong — batal, tidak menghapus apa-apa.");
    process.exit(1);
  }
  const confirmed = process.argv.includes("--yes");

  const targetParfums = await prisma.parfum.findMany({
    where: { brand: { name: { not: KEEP_BRAND } } },
    select: { id: true, name: true, brand: { select: { name: true } } },
  });
  const targetBrands = await prisma.brand.findMany({
    where: { name: { not: KEEP_BRAND } },
    select: { name: true },
  });

  console.log(`🎯 Parfum non-${KEEP_BRAND}: ${targetParfums.length}`);
  targetParfums.slice(0, 30).forEach((p) => console.log(`   - ${p.name} [${p.brand.name}]`));
  if (targetParfums.length > 30) console.log(`   ... +${targetParfums.length - 30} lainnya`);
  console.log(`🏷️  Brand non-${KEEP_BRAND}: ${targetBrands.length}`);
  targetBrands.forEach((b) => console.log(`   - ${b.name}`));

  if (!confirmed) {
    console.log(`\n🛑 Dry-run: tidak ada yang dihapus. Ulangi dengan --yes untuk eksekusi.`);
    return;
  }

  const deletedParfums = await prisma.parfum.deleteMany({
    where: { brand: { name: { not: KEEP_BRAND } } },
  });
  const deletedBrands = await prisma.brand.deleteMany({
    where: { name: { not: KEEP_BRAND } },
  });
  console.log(`\n✅ Dihapus: ${deletedParfums.count} parfum, ${deletedBrands.count} brand.`);
  console.log(`➡️  Lanjut: npx tsx prisma/import-afnan.ts (idempotent, skip slug yang sudah ada).`);
}

main()
  .catch((e) => {
    console.error("❌ Cleanup gagal:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
