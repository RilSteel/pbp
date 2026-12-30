import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(process.cwd(), "prisma/migrations/20261023000000_add_bottle_variants/migration.sql"),
  "utf8",
);
const correctionMigration = readFileSync(
  join(process.cwd(), "prisma/migrations/20261023010000_reconcile_bottle_variant_identity/migration.sql"),
  "utf8",
);
const schema = readFileSync(join(process.cwd(), "prisma/schema.prisma"), "utf8");

describe("bottle variant migration contract", () => {
  it("is additive and does not backfill legacy rows", () => {
    expect(migration).toContain('ADD COLUMN "hasVariants" BOOLEAN NOT NULL DEFAULT false');
    expect(migration).toContain('CREATE TABLE "parfum_variants"');
    expect(migration).not.toMatch(/(^|\n)\s*(INSERT|UPDATE|DELETE)\s/i);
  });

  it("separates legacy and variant uniqueness with partial indexes", () => {
    expect(migration).toContain('WHERE "variantId" IS NULL AND "variantVolumeMl" IS NULL');
    expect(migration).toContain('WHERE "variantId" IS NULL AND "variantVolumeMl" IS NOT NULL');
    expect(migration).toContain('WHERE "variantId" IS NOT NULL');
    expect(migration).toContain('"cart_items_cartId_parfumId_legacy_key"');
    expect(migration).toContain('"cart_items_cartId_parfumId_former_variant_key"');
    expect(migration).toContain('"cart_items_cartId_variantId_key"');
    expect(migration).toContain('"purchase_order_items_purchaseOrderId_parfumId_legacy_key"');
    expect(migration).toContain('"purchase_order_items_purchaseOrderId_parfumId_former_variant_key"');
    expect(migration).toContain('"purchase_order_items_purchaseOrderId_variantId_key"');
  });

  it("allows a legacy row to coexist with an orphaned former-variant snapshot", () => {
    expect(migration).toMatch(
      /CREATE UNIQUE INDEX "cart_items_cartId_parfumId_legacy_key"[\s\S]*?WHERE "variantId" IS NULL AND "variantVolumeMl" IS NULL;/,
    );
    expect(migration).toMatch(
      /CREATE UNIQUE INDEX "cart_items_cartId_parfumId_former_variant_key"[\s\S]*?WHERE "variantId" IS NULL AND "variantVolumeMl" IS NOT NULL;/,
    );
  });

  it("preserves the former volume when deleting the live variant FK", () => {
    const legacy = { cartId: "cart-1", parfumId: "p1", variantId: null, variantVolumeMl: null };
    const liveVariant = { cartId: "cart-1", parfumId: "p1", variantId: "v50", variantVolumeMl: 50 };
    const formerVariant = { ...liveVariant, variantId: null };

    expect(legacy).not.toEqual(formerVariant);
    expect(formerVariant).toMatchObject({ variantId: null, variantVolumeMl: 50 });
    expect(migration).toMatch(/"cart_items_variantId_fkey"[\s\S]*?ON DELETE SET NULL/);
  });

  it("keeps former variant identity after live foreign keys are nulled", () => {
    expect(migration).toContain('ADD COLUMN "variantVolumeMl" INTEGER');
    expect(migration).toContain('CHECK ("variantVolumeMl" IS NULL OR "variantVolumeMl" BETWEEN 1 AND 2147483647)');
    expect(migration).toMatch(/"order_items_variantId_fkey"[\s\S]*?ON DELETE SET NULL/);
    expect(migration).toMatch(/"stock_movements_variantId_fkey"[\s\S]*?ON DELETE SET NULL/);
    expect(migration).toMatch(/"purchase_order_items_variantId_fkey"[\s\S]*?ON DELETE SET NULL/);
  });

  it("enforces variant value boundaries in the database", () => {
    expect(migration).toContain('"ParfumVariant_volumeMl_check" CHECK ("volumeMl" BETWEEN 1 AND 2147483647)');
    expect(migration).toContain('"ParfumVariant_price_check" CHECK ("price" IS NULL OR "price" BETWEEN 0 AND 2147483647)');
    expect(migration).toContain('"ParfumVariant_stock_check" CHECK ("stock" BETWEEN 0 AND 2147483647)');
    expect(migration).toContain('"ParfumVariant_weightGram_check" CHECK ("weightGram" BETWEEN 1 AND 50000)');
  });

  it("adds an explicit discriminator and immutable snapshots to every identity-bearing row", () => {
    expect(correctionMigration).toContain('CREATE TYPE "inventory_kind" AS ENUM (\'LEGACY\', \'VARIANT\')');
    for (const table of ["cart_items", "order_items", "purchase_order_items", "stock_movements"]) {
      expect(correctionMigration).toContain(`ALTER TABLE "${table}"`);
      expect(correctionMigration).toContain('ADD COLUMN "inventoryKind" "inventory_kind" NOT NULL DEFAULT \'LEGACY\'');
      expect(correctionMigration).toContain('ADD COLUMN "variantIdSnapshot" TEXT');
      expect(correctionMigration).toContain('ADD COLUMN "variantLabel" TEXT');
    }
    expect(correctionMigration).toContain('CREATE OR REPLACE FUNCTION "reject_inventory_snapshot_update"()');
    expect(correctionMigration).toContain('variant identity snapshots are immutable');
  });

  it("fails fast before DDL when existing identity rows are not legacy", () => {
    const preflight = correctionMigration.indexOf("TASK-413 preflight");
    const createType = correctionMigration.indexOf('CREATE TYPE "inventory_kind"');

    expect(preflight).toBeGreaterThanOrEqual(0);
    expect(preflight).toBeLessThan(createType);
    expect(correctionMigration).toContain("RAISE EXCEPTION USING");
    expect(correctionMigration).toContain('"variantId" IS NOT NULL OR "variantVolumeMl" IS NOT NULL');
    for (const table of ["cart_items", "order_items", "purchase_order_items", "stock_movements"]) {
      expect(correctionMigration).toContain(`'${table}'`);
    }
  });

  it("rejects legacy/variant identity combinations and requires live FK snapshots", () => {
    for (const constraint of [
      "CartItem_inventory_identity_check",
      "OrderItem_inventory_identity_check",
      "PurchaseOrderItem_inventory_identity_check",
      "StockMovement_inventory_identity_check",
      "CartItem_live_variant_snapshot_check",
      "OrderItem_live_variant_snapshot_check",
      "PurchaseOrderItem_live_variant_snapshot_check",
      "StockMovement_live_variant_snapshot_check",
    ]) {
      expect(correctionMigration).toContain(`CONSTRAINT "${constraint}"`);
    }
    expect(correctionMigration).toContain('"variantIdSnapshot" = "variantId"');
    expect(correctionMigration).toContain('btrim("variantLabel") <> \'\'');
  });

  it("keeps old compound selectors in staging and defers partial uniqueness", () => {
    expect(schema).toContain("@@unique([cartId, parfumId])");
    expect(schema).toContain("@@unique([purchaseOrderId, parfumId])");
    expect(correctionMigration).toContain('CREATE UNIQUE INDEX "cart_items_cartId_parfumId_key"');
    expect(correctionMigration).toContain('CREATE UNIQUE INDEX "purchase_order_items_purchaseOrderId_parfumId_key"');
    expect(correctionMigration).not.toContain('CREATE UNIQUE INDEX "cart_items_cartId_variantId_key"');
    expect(correctionMigration).not.toContain('CREATE UNIQUE INDEX "purchase_order_items_purchaseOrderId_variantId_key"');
  });

  it("has no data-moving statement or variant creation path", () => {
    expect(correctionMigration).not.toMatch(/\b(?:INSERT\s+INTO|UPDATE\s+"|DELETE\s+FROM)\b/i);
    expect(correctionMigration).not.toContain('INSERT INTO "parfum_variants"');
  });
});
