import { expect } from "vitest";
import { prisma } from "@/lib/prisma";

const TABLES = [
  "users",
  "accounts",
  "sessions",
  "verification_tokens",
  "password_reset_tokens",
  "rate_limit_entries",
  "rate_limit_buckets",
  "brands",
  "notes",
  "parfum_notes",
  "accord_tags",
  "parfum_accords",
  "parfums",
  "reviews",
  "helpful_votes",
  "performance_votes",
  "collections",
  "artikels",
  "artikel_content_blocks",
  "carts",
  "cart_items",
  "orders",
  "order_items",
  "order_status_history",
  "payment_logs",
  "idempotency_keys",
  "stock_movements",
  "goods_receipt_items",
  "goods_receipts",
  "purchase_order_items",
  "purchase_orders",
  "suppliers",
];

export async function resetDb() {
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${TABLES.map((t) => `"${t}"`).join(", ")} RESTART IDENTITY CASCADE`
  );
}

export function unique(name: string): string {
  return `${name}-${crypto.randomUUID()}`;
}

export async function seedProduct(overrides: {
  price?: number | null;
  stock?: number;
  quantity?: number;
  withLedger?: boolean;
} = {}) {
  const user = await prisma.user.create({
    data: { email: `${unique("user")}@test.dev`, name: "User Test" },
  });
  const brand = await prisma.brand.create({
    data: { name: unique("Brand"), slug: unique("brand") },
  });
  const stock = overrides.stock ?? 10;
  const parfum = await prisma.parfum.create({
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
      description: "Parfum untuk test order flow.",
      price: overrides.price === undefined ? 100000 : overrides.price,
      volume: 100,
      stock,
    },
  });
  if (overrides.withLedger !== false) {
    await prisma.stockMovement.create({
      data: {
        parfumId: parfum.id,
        parfumName: parfum.name,
        delta: stock,
        stockAfter: stock,
        type: "OPENING_BALANCE",
        reason: "Stok awal (seed test)",
        createdBy: null,
      },
    });
  }
  const cart = await prisma.cart.create({ data: { userId: user.id } });
  const quantity = overrides.quantity ?? 1;
  if (quantity > 0) {
    await prisma.cartItem.create({
      data: { cartId: cart.id, parfumId: parfum.id, quantity },
    });
  }
  return { user, brand, parfum, cart };
}

type AddressInput = {
  recipientName: string;
  recipientPhone: string;
  fullAddress: string;
  provinceName: string;
  cityName: string;
  districtName: string;
  postalCode: string;
};

export function buildAddressInput(overrides: Partial<AddressInput> = {}): AddressInput {
  return {
    recipientName: "Budi Santoso",
    recipientPhone: "081234567890",
    fullAddress: "Jl. Merdeka No. 1, RT 01 RW 02",
    provinceName: "Jawa Barat",
    cityName: "Bandung",
    districtName: "Cicendo",
    postalCode: "40171",
    ...overrides,
  };
}

export async function assertLedgerInvariant(parfumId?: string) {
  const parfums = parfumId
    ? [await prisma.parfum.findUniqueOrThrow({ where: { id: parfumId } })]
    : await prisma.parfum.findMany();
  expect(parfums.length).toBeGreaterThan(0);
  for (const p of parfums) {
    const rows = await prisma.stockMovement.findMany({
      where: { parfumId: p.id },
      orderBy: { seq: "asc" },
    });
    expect(rows.reduce((a, r) => a + r.delta, 0)).toBe(p.stock);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[rows.length - 1].stockAfter).toBe(p.stock);
    for (const r of rows) expect(r.stockAfter).toBeGreaterThanOrEqual(0);
  }
}
