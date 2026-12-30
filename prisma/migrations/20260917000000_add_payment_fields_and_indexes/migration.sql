-- Add indexes on Parfum table for faster filtering and sorting
-- Add indexes on parfums table
CREATE INDEX IF NOT EXISTS "idx_parfums_name" ON "parfums" ("name");
CREATE INDEX IF NOT EXISTS "idx_parfums_brandId" ON "parfums" ("brandId");
CREATE INDEX IF NOT EXISTS "idx_parfums_price" ON "parfums" ("price");
CREATE INDEX IF NOT EXISTS "idx_parfums_rating" ON "parfums" ("rating");
CREATE INDEX IF NOT EXISTS "idx_parfums_stock" ON "parfums" ("stock");

-- Add payment gateway fields to orders table (Fase 3: Midtrans)
-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "paymentMethod" TEXT,
ADD COLUMN     "paymentTransactionId" TEXT,
ADD COLUMN     "paymentStatus" TEXT;
