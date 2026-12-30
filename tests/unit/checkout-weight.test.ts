import { describe, it, expect } from "vitest";
import {
  computeCheckoutWeightGrams,
  assertWeightGram,
  CheckoutWeightError,
  CHECKOUT_WEIGHT_FALLBACK_GRAMS,
  CHECKOUT_WEIGHT_MAX_GRAMS,
} from "@/lib/checkout-weight";
import { addToCartSchema } from "@/lib/validation";


describe("computeCheckoutWeightGrams (murni, tanpa DB)", () => {
  it("fallback per item: null → 1000 per baris, bukan default total", () => {
    expect(CHECKOUT_WEIGHT_FALLBACK_GRAMS).toBe(1000);
    expect(CHECKOUT_WEIGHT_MAX_GRAMS).toBe(50000);
    expect(
      computeCheckoutWeightGrams([
        { weightGram: null, quantity: 2 },
        { weightGram: 500, quantity: 1 },
      ]),
    ).toBe(2500);
    expect(
      computeCheckoutWeightGrams([
        { weightGram: null, quantity: 1 },
        { weightGram: undefined, quantity: 1 },
      ]),
    ).toBe(2000);
  });

  it("batas 50000 OK, 50001 (60×1000) → 400", () => {
    expect(computeCheckoutWeightGrams([{ weightGram: 1000, quantity: 50 }])).toBe(50000);
    expect(() =>
      computeCheckoutWeightGrams([{ weightGram: 1000, quantity: 60 }]),
    ).toThrowError(CheckoutWeightError);
    expect(() =>
      computeCheckoutWeightGrams([{ weightGram: 1000, quantity: 60 }]),
    ).toThrowError("Berat maksimal 50000 gram");
  });

  it("qty 0/-1/1.5 → 400; over-stock → 400; kosong → Keranjang kosong", () => {
    for (const qty of [0, -1, 1.5]) {
      expect(() =>
        computeCheckoutWeightGrams([{ weightGram: 1000, quantity: qty }]),
      ).toThrowError(CheckoutWeightError);
    }
    expect(() =>
      computeCheckoutWeightGrams([{ weightGram: 1000, quantity: 5, stock: 4 }]),
    ).toThrowError(/Stok tidak cukup/);
    expect(() => computeCheckoutWeightGrams([])).toThrowError("Keranjang kosong");
  });
});

describe("assertWeightGram strict pasca-migrasi (500, bukan fallback)", () => {
  it("nilai valid lewat apa adanya; null → Error 500-style + bukan CheckoutWeightError", () => {
    expect(assertWeightGram(1000, "p-1")).toBe(1000);
    const err = (() => {
      try {
        assertWeightGram(null, "p-1");
      } catch (e) {
        return e;
      }
      return null;
    })();
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(CheckoutWeightError);
    expect((err as Error).message).toBe("Gagal memuat data parfum.");
  });
});

describe("addToCartSchema qty coerce int min(1)", () => {
  it('string "2" lolos jadi 2; 0/-1/1.5/21 tetap ditolak', () => {
    const coerced = addToCartSchema.safeParse({ parfumId: "x", quantity: "2" });
    expect(coerced.success).toBe(true);
    if (coerced.success) expect(coerced.data.quantity).toBe(2);
    for (const quantity of [0, -1, 1.5, 21]) {
      expect(
        addToCartSchema.safeParse({ parfumId: "x", quantity }).success,
      ).toBe(false);
    }
    expect(addToCartSchema.safeParse({ parfumId: "x", quantity: 20 }).success).toBe(true);
  });
});
