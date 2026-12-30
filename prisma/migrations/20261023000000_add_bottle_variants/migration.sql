-- Additive bottle-size data contract only.
-- Existing parfums remain legacy (hasVariants = false); no variant rows or
-- opening balances are backfilled. Runtime application of this migration is
-- intentionally handled by the Database Manager, not by this ticket.

SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE "parfums"
  ADD COLUMN "hasVariants" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "parfum_variants" (
  "id" TEXT NOT NULL,
  "parfumId" TEXT NOT NULL,
  "volumeMl" INTEGER NOT NULL,
  "price" INTEGER,
  "stock" INTEGER NOT NULL,
  "weightGram" INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "parfum_variants_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ParfumVariant_volumeMl_check" CHECK ("volumeMl" BETWEEN 1 AND 2147483647),
  CONSTRAINT "ParfumVariant_price_check" CHECK ("price" IS NULL OR "price" BETWEEN 0 AND 2147483647),
  CONSTRAINT "ParfumVariant_stock_check" CHECK ("stock" BETWEEN 0 AND 2147483647),
  CONSTRAINT "ParfumVariant_weightGram_check" CHECK ("weightGram" BETWEEN 1 AND 50000)
);

CREATE UNIQUE INDEX "parfum_variants_parfumId_volumeMl_key"
  ON "parfum_variants"("parfumId", "volumeMl");
CREATE INDEX "parfum_variants_parfumId_isActive_idx"
  ON "parfum_variants"("parfumId", "isActive");

ALTER TABLE "parfum_variants"
  ADD CONSTRAINT "parfum_variants_parfumId_fkey"
  FOREIGN KEY ("parfumId") REFERENCES "parfums"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "cart_items"
  ADD COLUMN "variantId" TEXT,
  ADD COLUMN "variantVolumeMl" INTEGER,
  ADD CONSTRAINT "CartItem_variantVolumeMl_check"
    CHECK ("variantVolumeMl" IS NULL OR "variantVolumeMl" BETWEEN 1 AND 2147483647);

DROP INDEX IF EXISTS "cart_items_cartId_parfumId_key";
CREATE UNIQUE INDEX "cart_items_cartId_parfumId_legacy_key"
  ON "cart_items"("cartId", "parfumId")
  WHERE "variantId" IS NULL AND "variantVolumeMl" IS NULL;
CREATE UNIQUE INDEX "cart_items_cartId_parfumId_former_variant_key"
  ON "cart_items"("cartId", "parfumId", "variantVolumeMl")
  WHERE "variantId" IS NULL AND "variantVolumeMl" IS NOT NULL;
CREATE UNIQUE INDEX "cart_items_cartId_variantId_key"
  ON "cart_items"("cartId", "variantId")
  WHERE "variantId" IS NOT NULL;
CREATE INDEX "cart_items_variantId_idx" ON "cart_items"("variantId");

ALTER TABLE "cart_items"
  ADD CONSTRAINT "cart_items_variantId_fkey"
  FOREIGN KEY ("variantId") REFERENCES "parfum_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "order_items"
  ADD COLUMN "variantId" TEXT,
  ADD COLUMN "variantVolumeMl" INTEGER,
  ADD CONSTRAINT "OrderItem_variantVolumeMl_check"
    CHECK ("variantVolumeMl" IS NULL OR "variantVolumeMl" BETWEEN 1 AND 2147483647);

CREATE INDEX "order_items_variantId_idx" ON "order_items"("variantId");
ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_variantId_fkey"
  FOREIGN KEY ("variantId") REFERENCES "parfum_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "purchase_order_items"
  ADD COLUMN "variantId" TEXT,
  ADD COLUMN "variantVolumeMl" INTEGER,
  ADD CONSTRAINT "PurchaseOrderItem_variantVolumeMl_check"
    CHECK ("variantVolumeMl" IS NULL OR "variantVolumeMl" BETWEEN 1 AND 2147483647);

DROP INDEX IF EXISTS "purchase_order_items_purchaseOrderId_parfumId_key";
CREATE UNIQUE INDEX "purchase_order_items_purchaseOrderId_parfumId_legacy_key"
  ON "purchase_order_items"("purchaseOrderId", "parfumId")
  WHERE "variantId" IS NULL AND "variantVolumeMl" IS NULL AND "parfumId" IS NOT NULL;
CREATE UNIQUE INDEX "purchase_order_items_purchaseOrderId_parfumId_former_variant_key"
  ON "purchase_order_items"("purchaseOrderId", "parfumId", "variantVolumeMl")
  WHERE "variantId" IS NULL AND "variantVolumeMl" IS NOT NULL AND "parfumId" IS NOT NULL;
CREATE UNIQUE INDEX "purchase_order_items_purchaseOrderId_variantId_key"
  ON "purchase_order_items"("purchaseOrderId", "variantId")
  WHERE "variantId" IS NOT NULL;
CREATE INDEX "purchase_order_items_variantId_idx" ON "purchase_order_items"("variantId");

ALTER TABLE "purchase_order_items"
  ADD CONSTRAINT "purchase_order_items_variantId_fkey"
  FOREIGN KEY ("variantId") REFERENCES "parfum_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "stock_movements"
  ADD COLUMN "variantId" TEXT,
  ADD COLUMN "variantVolumeMl" INTEGER,
  ADD CONSTRAINT "StockMovement_variantVolumeMl_check"
    CHECK ("variantVolumeMl" IS NULL OR "variantVolumeMl" BETWEEN 1 AND 2147483647);

CREATE INDEX "stock_movements_variantId_seq_idx" ON "stock_movements"("variantId", "seq");
ALTER TABLE "stock_movements"
  ADD CONSTRAINT "stock_movements_variantId_fkey"
  FOREIGN KEY ("variantId") REFERENCES "parfum_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;
