import { execSync } from "node:child_process";
import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

export default async function globalSetup() {
  const explicitTestUrl = process.env.TEST_DATABASE_URL;
  if (explicitTestUrl) {
    process.env.DATABASE_URL = explicitTestUrl;
  } else {
    config({ path: ".env" });
    config({ path: ".env.test", override: true });
  }

  const testUrl = process.env.DATABASE_URL ?? "";
  if (!testUrl.includes("fhreiz_test")) {
    throw new Error(
      "Refusing to run E2E: DATABASE_URL harus menunjuk ke database TEST (fhreiz_test)."
    );
  }

  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: testUrl, DIRECT_URL: testUrl },
    stdio: "inherit",
  });

  execSync("npx tsx prisma/seed.ts", {
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: "inherit",
  });

  execSync("npx tsx prisma/import-afnan.ts", {
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: "inherit",
  });

  const adapter = new PrismaPg({ connectionString: testUrl });
  const prisma = new PrismaClient({ adapter });

  await prisma.parfum.updateMany({
    data: { price: 250000, volume: 100 },
  });

  await prisma.rateLimitEntry.deleteMany({});
  await prisma.$executeRawUnsafe(`DELETE FROM "rate_limit_buckets"`);

  await prisma.$disconnect();
}
