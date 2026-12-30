-- CreateEnum
CREATE TYPE "IdempotencyStatus" AS ENUM ('PENDING', 'COMPLETED');

-- CreateTable
CREATE TABLE "idempotency_keys" (
    "key" TEXT NOT NULL,
    "userId" TEXT,
    "clientIp" TEXT,
    "fingerprintHash" TEXT,
    "status" "IdempotencyStatus" NOT NULL DEFAULT 'PENDING',
    "orderId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_keys_orderId_key" ON "idempotency_keys"("orderId");

-- CreateIndex
CREATE INDEX "idempotency_keys_expiresAt_idx" ON "idempotency_keys"("expiresAt");

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "idx_parfums_brandId" RENAME TO "parfums_brandId_idx";

-- RenameIndex
ALTER INDEX "idx_parfums_name" RENAME TO "parfums_name_idx";

-- RenameIndex
ALTER INDEX "idx_parfums_price" RENAME TO "parfums_price_idx";

-- RenameIndex
ALTER INDEX "idx_parfums_rating" RENAME TO "parfums_rating_idx";

-- RenameIndex
ALTER INDEX "idx_parfums_stock" RENAME TO "parfums_stock_idx";
