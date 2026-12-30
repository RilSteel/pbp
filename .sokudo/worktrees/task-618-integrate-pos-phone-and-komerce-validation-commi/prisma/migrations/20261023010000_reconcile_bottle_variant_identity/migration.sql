-- Reconcile the merged variant foundation before transaction writers exist.
-- This migration is additive for identity data and intentionally has no
-- backfill, merge, delete, or variant creation path.

SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

-- TASK-413 preflight: this correction assumes every existing identity-bearing
-- row is still legacy. Abort before CREATE TYPE/ALTER TABLE if TASK-404 was
-- already used to write a live or former variant row. Never auto-backfill,
-- merge, or delete such data here.
DO $$
DECLARE
  table_name TEXT;
  existing_identity_rows BIGINT;
  identity_tables TEXT[] := ARRAY[
    'cart_items',
    'order_items',
    'purchase_order_items',
    'stock_movements'
  ];
BEGIN
  FOREACH table_name IN ARRAY identity_tables LOOP
    EXECUTE format(
      'SELECT count(*) FROM %I WHERE "variantId" IS NOT NULL OR "variantVolumeMl" IS NOT NULL',
      table_name
    ) INTO existing_identity_rows;

    IF existing_identity_rows > 0 THEN
      RAISE EXCEPTION USING
        ERRCODE = 'check_violation',
        MESSAGE = format(
          'TASK-413 preflight failed: %s contains %s non-legacy identity row(s)',
          table_name,
          existing_identity_rows
        ),
        DETAIL = 'Expected variantId IS NULL and variantVolumeMl IS NULL for every existing row before the identity correction.',
        HINT = 'Stop deployment and have the Database Manager audit the rows before retrying; this migration does not backfill, merge, or delete data.';
    END IF;
  END LOOP;
END $$;

CREATE TYPE "inventory_kind" AS ENUM ('LEGACY', 'VARIANT');

ALTER TABLE "cart_items"
  ADD COLUMN "inventoryKind" "inventory_kind" NOT NULL DEFAULT 'LEGACY',
  ADD COLUMN "variantIdSnapshot" TEXT,
  ADD COLUMN "variantLabel" TEXT,
  ADD CONSTRAINT "CartItem_inventory_identity_check" CHECK (
    (
      "inventoryKind" = 'LEGACY'
      AND "variantId" IS NULL
      AND "variantIdSnapshot" IS NULL
      AND "variantVolumeMl" IS NULL
      AND "variantLabel" IS NULL
    )
    OR (
      "inventoryKind" = 'VARIANT'
      AND "variantIdSnapshot" IS NOT NULL
      AND "variantVolumeMl" BETWEEN 1 AND 2147483647
      AND "variantLabel" IS NOT NULL
      AND btrim("variantLabel") <> ''
    )
  ),
  ADD CONSTRAINT "CartItem_live_variant_snapshot_check" CHECK (
    "variantId" IS NULL
    OR (
      "inventoryKind" = 'VARIANT'
      AND "variantIdSnapshot" = "variantId"
    )
  );

ALTER TABLE "order_items"
  ADD COLUMN "inventoryKind" "inventory_kind" NOT NULL DEFAULT 'LEGACY',
  ADD COLUMN "variantIdSnapshot" TEXT,
  ADD COLUMN "variantLabel" TEXT,
  ADD CONSTRAINT "OrderItem_inventory_identity_check" CHECK (
    (
      "inventoryKind" = 'LEGACY'
      AND "variantId" IS NULL
      AND "variantIdSnapshot" IS NULL
      AND "variantVolumeMl" IS NULL
      AND "variantLabel" IS NULL
    )
    OR (
      "inventoryKind" = 'VARIANT'
      AND "variantIdSnapshot" IS NOT NULL
      AND "variantVolumeMl" BETWEEN 1 AND 2147483647
      AND "variantLabel" IS NOT NULL
      AND btrim("variantLabel") <> ''
    )
  ),
  ADD CONSTRAINT "OrderItem_live_variant_snapshot_check" CHECK (
    "variantId" IS NULL
    OR (
      "inventoryKind" = 'VARIANT'
      AND "variantIdSnapshot" = "variantId"
    )
  );

ALTER TABLE "purchase_order_items"
  ADD COLUMN "inventoryKind" "inventory_kind" NOT NULL DEFAULT 'LEGACY',
  ADD COLUMN "variantIdSnapshot" TEXT,
  ADD COLUMN "variantLabel" TEXT,
  ADD CONSTRAINT "PurchaseOrderItem_inventory_identity_check" CHECK (
    (
      "inventoryKind" = 'LEGACY'
      AND "variantId" IS NULL
      AND "variantIdSnapshot" IS NULL
      AND "variantVolumeMl" IS NULL
      AND "variantLabel" IS NULL
    )
    OR (
      "inventoryKind" = 'VARIANT'
      AND "variantIdSnapshot" IS NOT NULL
      AND "variantVolumeMl" BETWEEN 1 AND 2147483647
      AND "variantLabel" IS NOT NULL
      AND btrim("variantLabel") <> ''
    )
  ),
  ADD CONSTRAINT "PurchaseOrderItem_live_variant_snapshot_check" CHECK (
    "variantId" IS NULL
    OR (
      "inventoryKind" = 'VARIANT'
      AND "variantIdSnapshot" = "variantId"
    )
  );

ALTER TABLE "stock_movements"
  ADD COLUMN "inventoryKind" "inventory_kind" NOT NULL DEFAULT 'LEGACY',
  ADD COLUMN "variantIdSnapshot" TEXT,
  ADD COLUMN "variantLabel" TEXT,
  ADD CONSTRAINT "StockMovement_inventory_identity_check" CHECK (
    (
      "inventoryKind" = 'LEGACY'
      AND "variantId" IS NULL
      AND "variantIdSnapshot" IS NULL
      AND "variantVolumeMl" IS NULL
      AND "variantLabel" IS NULL
    )
    OR (
      "inventoryKind" = 'VARIANT'
      AND "variantIdSnapshot" IS NOT NULL
      AND "variantVolumeMl" BETWEEN 1 AND 2147483647
      AND "variantLabel" IS NOT NULL
      AND btrim("variantLabel") <> ''
    )
  ),
  ADD CONSTRAINT "StockMovement_live_variant_snapshot_check" CHECK (
    "variantId" IS NULL
    OR (
      "inventoryKind" = 'VARIANT'
      AND "variantIdSnapshot" = "variantId"
    )
  );

-- Staging keeps the pre-variant Prisma selectors available. TASK-406/409
-- owns the final partial uniqueness and variant-aware writer transition.
DROP INDEX IF EXISTS "cart_items_cartId_parfumId_legacy_key";
DROP INDEX IF EXISTS "cart_items_cartId_parfumId_former_variant_key";
DROP INDEX IF EXISTS "cart_items_cartId_variantId_key";
DROP INDEX IF EXISTS "cart_items_cartId_parfumId_key";
CREATE UNIQUE INDEX "cart_items_cartId_parfumId_key"
  ON "cart_items"("cartId", "parfumId");

DROP INDEX IF EXISTS "purchase_order_items_purchaseOrderId_parfumId_legacy_key";
DROP INDEX IF EXISTS "purchase_order_items_purchaseOrderId_parfumId_former_variant_key";
DROP INDEX IF EXISTS "purchase_order_items_purchaseOrderId_variantId_key";
DROP INDEX IF EXISTS "purchase_order_items_purchaseOrderId_parfumId_key";
CREATE UNIQUE INDEX "purchase_order_items_purchaseOrderId_parfumId_key"
  ON "purchase_order_items"("purchaseOrderId", "parfumId");

CREATE OR REPLACE FUNCTION "reject_inventory_snapshot_update"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW."variantIdSnapshot" IS DISTINCT FROM OLD."variantIdSnapshot"
    OR NEW."variantVolumeMl" IS DISTINCT FROM OLD."variantVolumeMl"
    OR NEW."variantLabel" IS DISTINCT FROM OLD."variantLabel"
  THEN
    RAISE EXCEPTION 'variant identity snapshots are immutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "cart_items_variant_snapshot_immutable"
  BEFORE UPDATE OF "variantIdSnapshot", "variantVolumeMl", "variantLabel"
  ON "cart_items"
  FOR EACH ROW EXECUTE FUNCTION "reject_inventory_snapshot_update"();

CREATE TRIGGER "order_items_variant_snapshot_immutable"
  BEFORE UPDATE OF "variantIdSnapshot", "variantVolumeMl", "variantLabel"
  ON "order_items"
  FOR EACH ROW EXECUTE FUNCTION "reject_inventory_snapshot_update"();

CREATE TRIGGER "purchase_order_items_variant_snapshot_immutable"
  BEFORE UPDATE OF "variantIdSnapshot", "variantVolumeMl", "variantLabel"
  ON "purchase_order_items"
  FOR EACH ROW EXECUTE FUNCTION "reject_inventory_snapshot_update"();

CREATE TRIGGER "stock_movements_variant_snapshot_immutable"
  BEFORE UPDATE OF "variantIdSnapshot", "variantVolumeMl", "variantLabel"
  ON "stock_movements"
  FOR EACH ROW EXECUTE FUNCTION "reject_inventory_snapshot_update"();
