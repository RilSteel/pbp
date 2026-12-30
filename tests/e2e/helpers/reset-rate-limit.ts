import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";

export async function resetRateLimit(): Promise<void> {
  if (!process.env.TEST_DATABASE_URL) {
    config({ path: ".env" });
    config({ path: ".env.test", override: true });
  }
  const testUrl =
    process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL ?? "";
  if (!testUrl.includes("fhreiz_test")) {
    throw new Error(
      "Refusing to reset rate limit: URL harus mengandung fhreiz_test."
    );
  }
  const adapter = new PrismaPg({ connectionString: testUrl });
  const prisma = new PrismaClient({ adapter });
  try {
    await prisma.rateLimitEntry.deleteMany({});
    await prisma.$executeRawUnsafe(`DELETE FROM "rate_limit_buckets"`);
  } finally {
    await prisma.$disconnect();
  }
}
