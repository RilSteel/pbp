import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getDatabaseUrl } from "@/lib/env";
import { createLogger } from "@/lib/logger";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const logger = createLogger("prisma");

new PrismaPg({
  connectionString: getDatabaseUrl()!,
  max: 1,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
});

let _prisma: PrismaClient;
try {
  _prisma =
    globalForPrisma.prisma ??
    new PrismaClient({ adapter: new PrismaPg({ connectionString: getDatabaseUrl()! }) });
} catch (error) {
  logger.error("prisma_adapter_failed", { code: "prisma_adapter_failed", error });
  throw error;
}

export const prisma: PrismaClient = _prisma;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}