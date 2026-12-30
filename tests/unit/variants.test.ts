import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/stock-service", () => ({
  StockError: class StockError extends Error {},
}));

import type {
  CartItemDTO,
  CartItemVariantDTO,
  OrderItemVariantDTO,
} from "@/lib/api-types";
import { toCartItemDTO } from "@/lib/cart-service";
import {
  bottleVariantCreateSchema,
  inventoryIdentitySnapshotSchema,
  productSelectionSchema,
} from "@/lib/validations/variants";

describe("bottleVariantCreateSchema", () => {
  const valid = {
    volumeMl: 50,
    price: null,
    stock: 0,
    weightGram: 1000,
    isActive: true,
  };

  it("accepts zero as explicit opening stock and coerces form strings", () => {
    const result = bottleVariantCreateSchema.safeParse({
      ...valid,
      volumeMl: "50",
      stock: "0",
      weightGram: "1000",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({ volumeMl: 50, stock: 0, weightGram: 1000 });
    }
  });

  it.each([
    ["missing stock", { ...valid, stock: undefined }],
    ["blank stock", { ...valid, stock: "" }],
    ["null volume", { ...valid, volumeMl: null }],
    ["null stock", { ...valid, stock: null }],
    ["null weight", { ...valid, weightGram: null }],
    ["negative volume", { ...valid, volumeMl: -1 }],
    ["fractional volume", { ...valid, volumeMl: 50.5 }],
    ["overflow volume", { ...valid, volumeMl: 2_147_483_648 }],
    ["negative stock", { ...valid, stock: -1 }],
    ["fractional stock", { ...valid, stock: 1.5 }],
    ["overflow stock", { ...valid, stock: 2_147_483_648 }],
    ["fractional weight", { ...valid, weightGram: 1.5 }],
    ["zero weight", { ...valid, weightGram: 0 }],
    ["overflow weight", { ...valid, weightGram: 50_001 }],
    ["negative price", { ...valid, price: -1 }],
    ["fractional price", { ...valid, price: 1.5 }],
    ["overflow price", { ...valid, price: 2_147_483_648 }],
  ])("rejects %s", (_label, input) => {
    expect(bottleVariantCreateSchema.safeParse(input).success).toBe(false);
  });
});

describe("productSelectionSchema", () => {
  it("accepts the complete legacy identity with explicit null snapshots", () => {
    const result = productSelectionSchema.safeParse({
      mode: "legacy",
      inventoryKind: "LEGACY",
      parfumId: "p1",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
    });

    expect(result.success).toBe(true);
  });

  it("accepts the complete variant identity with a bounded volume snapshot", () => {
    const result = productSelectionSchema.safeParse({
      mode: "variant",
      inventoryKind: "VARIANT",
      parfumId: "p1",
      variantId: "v1",
      variantIdSnapshot: "v1",
      variantVolumeMl: "50",
      variantLabel: "50 ml",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.variantVolumeMl).toBe(50);
    }
  });

  it.each([
    ["legacy variant id", {
      mode: "legacy", inventoryKind: "LEGACY", parfumId: "p1", variantId: "v1",
      variantIdSnapshot: null, variantVolumeMl: null, variantLabel: null,
    }],
    ["legacy volume", {
      mode: "legacy", inventoryKind: "LEGACY", parfumId: "p1", variantId: null,
      variantIdSnapshot: null, variantVolumeMl: 50, variantLabel: null,
    }],
    ["variant id missing", {
      mode: "variant", inventoryKind: "VARIANT", parfumId: "p1", variantId: null,
      variantIdSnapshot: "v1", variantVolumeMl: 50, variantLabel: "50 ml",
    }],
    ["variant snapshot mismatch", {
      mode: "variant", inventoryKind: "VARIANT", parfumId: "p1", variantId: "v1",
      variantIdSnapshot: "v2", variantVolumeMl: 50, variantLabel: "50 ml",
    }],
    ["variant volume missing", {
      mode: "variant", inventoryKind: "VARIANT", parfumId: "p1", variantId: "v1",
      variantIdSnapshot: "v1", variantVolumeMl: null, variantLabel: "50 ml",
    }],
    ["variant label blank", {
      mode: "variant", inventoryKind: "VARIANT", parfumId: "p1", variantId: "v1",
      variantIdSnapshot: "v1", variantVolumeMl: 50, variantLabel: "   ",
    }],
    ["variant volume fractional", {
      mode: "variant", inventoryKind: "VARIANT", parfumId: "p1", variantId: "v1",
      variantIdSnapshot: "v1", variantVolumeMl: 50.5, variantLabel: "50 ml",
    }],
    ["variant volume overflow", {
      mode: "variant", inventoryKind: "VARIANT", parfumId: "p1", variantId: "v1",
      variantIdSnapshot: "v1", variantVolumeMl: 2_147_483_648, variantLabel: "50 ml",
    }],
  ])("rejects %s", (_label, input) => {
    expect(productSelectionSchema.safeParse(input).success).toBe(false);
  });
});

describe("inventoryIdentitySnapshotSchema", () => {
  it("accepts legacy identity without manufacturing a variant snapshot", () => {
    expect(inventoryIdentitySnapshotSchema.safeParse({
      inventoryKind: "LEGACY",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
    }).success).toBe(true);
  });

  it("accepts a former variant after the live FK is null", () => {
    expect(inventoryIdentitySnapshotSchema.safeParse({
      inventoryKind: "VARIANT",
      variantId: null,
      variantIdSnapshot: "v1",
      variantVolumeMl: 50,
      variantLabel: "50 ml",
    }).success).toBe(true);
  });

  it("rejects a live FK whose snapshot identity differs", () => {
    expect(inventoryIdentitySnapshotSchema.safeParse({
      inventoryKind: "VARIANT",
      variantId: "v1",
      variantIdSnapshot: "v2",
      variantVolumeMl: 50,
      variantLabel: "50 ml",
    }).success).toBe(false);
  });
});

describe("future cart/order variant DTOs", () => {
  const parfum = {
    id: "p1",
    name: "Supremacy Silver",
    price: 125000,
    imageUrl: null,
    emoji: "🧴",
    slug: "supremacy-silver",
    weightGram: 400,
  };

  it("maps a former variant without collapsing it into legacy", () => {
    const result = toCartItemDTO({
      id: "cart-item-former-variant",
      quantity: 1,
      inventoryKind: "VARIANT",
      variantId: null,
      variantIdSnapshot: "variant-1",
      variantVolumeMl: 50,
      variantLabel: "50 ml",
      parfum,
    });

    expect(result).toMatchObject({
      inventoryKind: "VARIANT",
      variantId: null,
      variantIdSnapshot: "variant-1",
      variantVolumeMl: 50,
      variantLabel: "50 ml",
    });
  });

  it("maps a valid legacy row with explicit null identity fields", () => {
    const result = toCartItemDTO({
      id: "cart-item-legacy",
      quantity: 1,
      inventoryKind: "LEGACY",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
      parfum,
    });

    expect(result).toMatchObject({
      inventoryKind: "LEGACY",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
    });
  });

  it("rejects mismatched live FK and snapshot identity", () => {
    expect(() =>
      toCartItemDTO({
        id: "cart-item-invalid",
        quantity: 1,
        inventoryKind: "VARIANT",
        variantId: "variant-1",
        variantIdSnapshot: "variant-2",
        variantVolumeMl: 50,
        variantLabel: "50 ml",
        parfum,
      }),
    ).toThrow("Identitas inventory cart tidak valid");
  });

  it("keeps cart responses identity-safe for legacy and former-variant rows", () => {
    const legacy: CartItemDTO = {
      id: "cart-item-legacy",
      parfumId: "p1",
      parfumName: "Supremacy Silver",
      parfumPrice: 125000,
      parfumImage: null,
      parfumEmoji: "🧴",
      parfumSlug: "supremacy-silver",
      parfumWeightGram: 400,
      quantity: 1,
      inventoryKind: "LEGACY",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
    };
    const formerVariant: CartItemDTO = {
      ...legacy,
      id: "cart-item-former-variant",
      inventoryKind: "VARIANT",
      variantId: null,
      variantIdSnapshot: "variant-1",
      variantVolumeMl: 50,
      variantLabel: "50 ml",
    };

    expect(legacy.inventoryKind).toBe("LEGACY");
    expect(formerVariant.inventoryKind).toBe("VARIANT");
    expect(formerVariant.variantIdSnapshot).toBe("variant-1");
  });

  it("exposes the same identity snapshot on cart and order contracts", () => {
    const cartItem = {
      id: "cart-item-1",
      parfumId: "p1",
      parfumName: "Supremacy Silver",
      parfumPrice: 125000,
      parfumImage: null,
      parfumEmoji: "🧴",
      parfumSlug: "supremacy-silver",
      parfumWeightGram: 400,
      quantity: 1,
      inventoryKind: "VARIANT",
      variantId: "variant-1",
      variantIdSnapshot: "variant-1",
      variantVolumeMl: 50,
      variantLabel: "50 ml",
    } satisfies CartItemVariantDTO;
    const orderItem = {
      id: "order-item-1",
      parfumId: "p1",
      parfumName: "Supremacy Silver",
      priceAtOrder: 125000,
      quantity: 1,
      weightGramsSnapshot: 400,
      inventoryKind: "VARIANT",
      variantId: "variant-1",
      variantIdSnapshot: "variant-1",
      variantVolumeMl: 50,
      variantLabel: "50 ml",
    } satisfies OrderItemVariantDTO;

    expect(cartItem.variantVolumeMl).toBe(orderItem.variantVolumeMl);
    expect(cartItem.variantId).toBe(orderItem.variantId);
  });
});
