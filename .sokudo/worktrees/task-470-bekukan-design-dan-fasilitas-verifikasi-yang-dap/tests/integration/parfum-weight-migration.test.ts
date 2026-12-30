import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFile } from "node:fs/promises";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { updateParfumWeight } from "@/lib/parfum-weight";
import { getCart } from "@/lib/cart-service";
import { resetDb, seedProduct, unique } from "../helpers/db";

const mockRevalidate = vi.mocked(revalidateCatalog);

async function createParfum(weightGram?: number) {
  const brand = await prisma.brand.create({
    data: { name: unique("Brand"), slug: unique("brand") },
  });
  return prisma.parfum.create({
    data: {
      name: unique("Parfum"),
      slug: unique("parfum"),
      brandId: brand.id,
      rating: 0,
      longevityLabel: "Sedang (5–8 jam)",
      emoji: "🧴",
      bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
      concentration: "Eau de Parfum (EDP): 10–20%",
      sillage: "Sedang",
      gender: "UNISEX",
      description: "Parfum untuk test migrasi berat.",
      price: 100000,
      volume: 100,
      stock: 10,
      ...(weightGram !== undefined ? { weightGram } : {}),
    },
  });
}

describe("migrasi weightGram: default & boundary", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("create tanpa weightGram → DEFAULT 1000 dari DB", async () => {
    const parfum = await createParfum();
    expect(parfum.weightGram).toBe(1000);
  });

  it("boundary bawah 1 lolos", async () => {
    const parfum = await createParfum(1);
    expect(parfum.weightGram).toBe(1);
  });

  it("boundary atas 50000 lolos (batas Komerce)", async () => {
    const parfum = await createParfum(50000);
    expect(parfum.weightGram).toBe(50000);
  });
});

describe("migrasi weightGram: CHECK & NOT NULL", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it.each([0, -10, 50001, 100000])("CHECK menolak %i tanpa menyimpan baris", async (v) => {
    const before = await prisma.parfum.count();
    await expect(createParfum(v)).rejects.toThrow(/check constraint/i);
    expect(await prisma.parfum.count()).toBe(before);
  });

  it("NOT NULL: UPDATE eksplisit ke NULL ditolak DB", async () => {
    const parfum = await createParfum(1000);
    await expect(
      prisma.$executeRawUnsafe(`UPDATE "parfums" SET "weightGram" = NULL WHERE "id" = $1`, parfum.id),
    ).rejects.toThrow();
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.weightGram).toBe(1000);
  });

  it("NOT NULL + DEFAULT 1000 via information_schema.columns", async () => {
    const rows = await prisma.$queryRawUnsafe<
      Array<{ is_nullable: string; column_default: string | null }>
    >(
      `SELECT is_nullable, column_default FROM information_schema.columns ` +
        `WHERE table_name = 'parfums' AND column_name = 'weightGram'`,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].is_nullable).toBe("NO");
    expect(rows[0].column_default).toBe("1000");
  });

  it("named CHECK Parfum_weightGram_check via contype + pg_get_constraintdef", async () => {
    const rows = await prisma.$queryRawUnsafe<Array<{ contype: string; def: string }>>(
      `SELECT contype::text AS contype, pg_get_constraintdef(oid) AS def FROM pg_constraint ` +
        `WHERE conrelid = '"parfums"'::regclass AND conname = 'Parfum_weightGram_check'`,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].contype).toBe("c");
    expect(rows[0].def).toContain(">= 1");
    expect(rows[0].def).toContain("<= 50000");
  });

  it("backfill idempoten: UPDATE ... WHERE NULL menyentuh 0 baris", async () => {
    await createParfum(2500);
    const affected = await prisma.$executeRawUnsafe(
      `UPDATE "parfums" SET "weightGram" = 1000 WHERE "weightGram" IS NULL`,
    );
    expect(affected).toBe(0);
  });
});

describe("migrasi weightGram: kabel ke ongkir", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("updateParfumWeight valid persist ke DB + revalidate sekali", async () => {
    const parfum = await createParfum(1000);
    await updateParfumWeight(parfum.id, 2500);
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.weightGram).toBe(2500);
    expect(mockRevalidate).toHaveBeenCalledTimes(1);
  });

  it("updateParfumWeight invalid (50001) tidak menyentuh DB maupun revalidate", async () => {
    const parfum = await createParfum(1000);
    await expect(updateParfumWeight(parfum.id, 50001)).rejects.toMatchObject({
      name: "ParfumError",
      status: 400,
    });
    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.weightGram).toBe(1000);
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("getCart totalWeightGram = sum(weightGram * qty) buat hitung ongkir", async () => {
    const { user, cart } = await seedProduct({ quantity: 1 });
    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: unique("brand") },
    });
    const extra = await prisma.parfum.create({
      data: {
        name: unique("Parfum"),
        slug: unique("parfum"),
        brandId: brand.id,
        rating: 0,
        longevityLabel: "Sedang (5–8 jam)",
        emoji: "🧴",
        bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
        concentration: "Eau de Parfum (EDP): 10–20%",
        sillage: "Sedang",
        gender: "UNISEX",
        description: "Parfum ekstra buat test bobot.",
        price: 50000,
        volume: 50,
        weightGram: 500,
        stock: 10,
      },
    });
    await prisma.cartItem.create({
      data: { cartId: cart.id, parfumId: extra.id, quantity: 3 },
    });

    const result = await getCart(user.id);
    expect(result.totalWeightGram).toBe(1000 * 1 + 500 * 3);
  });
});

describe("migrasi weightGram: kontrak statis migration.sql", () => {
  const MIGRATION_PATH =
    "prisma/migrations/20260918000000_add_parfum_weight_gram/migration.sql";

  function codeLines(content: string): string[] {
    return content
      .split("\n")
      .filter((line) => !line.trimStart().startsWith("--"));
  }

  it("SET LOCAL di scope transaksi top-level: SEBELUM ALTER pertama & DI LUAR blok DO", async () => {
    const content = await readFile(MIGRATION_PATH, "utf8");
    const lines = codeLines(content);
    const idx = (pred: (l: string) => boolean) => lines.findIndex(pred);
    const setLocalIdx = lines
      .map((l, i) => (l.includes("SET LOCAL") ? i : -1))
      .filter((i) => i >= 0);
    const firstAlter = idx((l) => l.trimStart().startsWith("ALTER TABLE"));
    const doBlock = idx((l) => l.includes("DO $$"));

    expect(setLocalIdx).toHaveLength(2);
    expect(content).toContain("SET LOCAL lock_timeout = '3s';");
    expect(content).toContain("SET LOCAL statement_timeout = '30s';");
    expect(firstAlter).toBeGreaterThan(-1);
    expect(doBlock).toBeGreaterThan(-1);
    for (const i of setLocalIdx) {
      expect(i).toBeLessThan(firstAlter);
      expect(i).toBeLessThan(doBlock);
    }
  });

  it("backfill persis UPDATE ... WHERE IS NULL (idempoten, re-run = 0 rows)", async () => {
    const content = await readFile(MIGRATION_PATH, "utf8");
    expect(content).toContain(
      'UPDATE "parfums" SET "weightGram" = 1000 WHERE "weightGram" IS NULL',
    );
  });

  it("rollback terdokumentasi: DROP ... IF EXISTS (re-run aman)", async () => {
    const content = await readFile(MIGRATION_PATH, "utf8");
    expect(content).toContain('DROP CONSTRAINT IF EXISTS "Parfum_weightGram_check"');
    expect(content).toContain('DROP COLUMN IF EXISTS "weightGram"');
  });
});
