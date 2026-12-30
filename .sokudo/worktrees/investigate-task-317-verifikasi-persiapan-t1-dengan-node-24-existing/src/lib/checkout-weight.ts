import { createLogger } from "@/lib/logger";

const logger = createLogger("checkout-weight");

export const CHECKOUT_WEIGHT_FALLBACK_GRAMS = 1000;
export const CHECKOUT_WEIGHT_MAX_GRAMS = 50000;

export class CheckoutWeightError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutWeightError";
  }
}

export type CheckoutWeightItem = {
  weightGram?: number | null;
  quantity: number;
  stock?: number | null;
  name?: string;
};

export function computeCheckoutWeightGrams(
  items: CheckoutWeightItem[],
): number {
  if (items.length === 0) {
    throw new CheckoutWeightError("Keranjang kosong.");
  }
  let total = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      const label = item.name ? ` untuk ${item.name}` : "";
      throw new CheckoutWeightError(
        `Jumlah tidak valid${label}: harus bilangan bulat minimal 1.`,
      );
    }
    if (
      item.stock != null &&
      Number.isInteger(item.stock) &&
      item.quantity > item.stock
    ) {
      const label = item.name ? ` untuk ${item.name}` : "";
      throw new CheckoutWeightError(
        `Stok tidak cukup${label} (sisa ${item.stock}). Kurangi jumlah ya!`,
      );
    }
    const w = item.weightGram ?? CHECKOUT_WEIGHT_FALLBACK_GRAMS;
    total += w * item.quantity;
  }
  if (total <= 0 || total > CHECKOUT_WEIGHT_MAX_GRAMS) {
    throw new CheckoutWeightError(
      "Berat maksimal 50000 gram. Bagi menjadi beberapa pesanan ya!",
    );
  }
  return total;
}

export function assertWeightGram(
  weightGram: number | null | undefined,
  parfumIdForLog: string,
): number {
  if (weightGram == null) {
    logger.error("weightGram null pasca-migrasi", {
      parfumId: parfumIdForLog,
    });
    throw new Error("Gagal memuat data parfum.");
  }
  return weightGram;
}
