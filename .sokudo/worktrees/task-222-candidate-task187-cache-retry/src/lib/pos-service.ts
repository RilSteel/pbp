import { z } from "zod";
import { createLogger } from "@/lib/logger";

const logger = createLogger("pos-service");

export class PosError extends Error {
  status: 400;
  constructor(message: string) {
    super(message);
    this.name = "PosError";
    this.status = 400;
  }
}

const MAX_CENTS = BigInt("999999999999");

const moneyField = (label: string) =>
  z.union([z.number({ error: `${label} harus angka.` }), z.string({ error: `${label} harus angka.` })]);

export const posCalcSchema = z.strictObject({
  lines: z
    .array(
      z.strictObject({
        priceSnapshot: moneyField("Harga"),
        quantity: z.number({ error: "Qty harus angka." }).int({ error: "Qty harus bilangan bulat." }),
      }),
    )
    .min(1, { error: "Minimal 1 baris item." }),
  discount: moneyField("Diskon").optional().default(0),
  tax: moneyField("Pajak").optional().default(0),
  shippingServer: moneyField("Ongkir").optional().default(0),
  clientTotal: moneyField("Total client").optional(),
});

type PosCalcInput = z.infer<typeof posCalcSchema>;

function parseToCents(raw: number | string, label: string, maxScale: number): bigint {
  const text = typeof raw === "string" ? raw.trim() : String(raw);
  const m = /^(\d+)(?:\.(\d+))?$/.exec(text);
  if (!m) {
    throw new PosError(`${label} tidak valid (harus angka ≥ 0).`);
  }
  const intPart = m[1] ?? "0";
  const fracPart = m[2] ?? "";
  if (fracPart.length > maxScale) {
    throw new PosError(`${label} maksimal ${maxScale} digit desimal.`);
  }
  const cents = BigInt(intPart) * BigInt(100) + BigInt((fracPart + "00").slice(0, 2));
  return cents;
}

function roundHalfUpDiv(numerator: bigint, denominator: bigint): bigint {
  return (numerator + denominator / BigInt(2)) / denominator;
}

function parsePriceUnits(raw: number | string): { units: bigint; scale: number } {
  const text = typeof raw === "string" ? raw.trim() : String(raw);
  const m = /^(\d+)(?:\.(\d+))?$/.exec(text);
  if (!m) {
    throw new PosError("Harga tidak valid (harus angka ≥ 0).");
  }
  const frac = m[2] ?? "";
  const digits = `${m[1] ?? "0"}${frac}`;
  return { units: BigInt(digits), scale: frac.length };
}

function tenPow(n: number): bigint {
  let r = BigInt(1);
  for (let i = 0; i < n; i++) r *= BigInt(10);
  return r;
}

export type PosTotals = {
  lineTotals: number[];
  subtotal: number;
  total: number;
};

export function calculatePosTotals(input: unknown): PosTotals {
  const parsed = posCalcSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new PosError(first?.message ?? "Input POS tidak valid.");
  }
  const data: PosCalcInput = parsed.data;

  const lineCents: bigint[] = data.lines.map((line) => {
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1) {
      throw new PosError("Qty harus bilangan bulat ≥ 1.");
    }
    const { units, scale } = parsePriceUnits(line.priceSnapshot);
    const lineTotal = roundHalfUpDiv(units * BigInt(line.quantity) * BigInt(100), tenPow(scale));
    if (lineTotal > MAX_CENTS) {
      throw new PosError("Nominal baris melebihi batas Decimal(12,2).");
    }
    return lineTotal;
  });

  const subtotalCents = lineCents.reduce((a, b) => a + b, BigInt(0));
  if (subtotalCents > MAX_CENTS) {
    throw new PosError("Subtotal melebihi batas Decimal(12,2).");
  }

  const discountCents = parseToCents(data.discount, "Diskon", 2);
  const taxCents = parseToCents(data.tax, "Pajak", 2);
  const shippingCents = parseToCents(data.shippingServer, "Ongkir", 2);

  const rawTotal = subtotalCents - discountCents + taxCents + shippingCents;
  if (rawTotal < BigInt(0)) {
    throw new PosError("Total tidak boleh negatif — cek kembali diskon.");
  }
  const totalCents = roundHalfUpDiv(rawTotal, BigInt(1));
  if (totalCents > MAX_CENTS) {
    throw new PosError("Total melebihi batas Decimal(12,2).");
  }

  const toRupiah = (c: bigint): number => Number(c) / 100;
  const result: PosTotals = {
    lineTotals: lineCents.map(toRupiah),
    subtotal: toRupiah(subtotalCents),
    total: toRupiah(totalCents),
  };

  if (data.clientTotal !== undefined) {
    const clientCents = parseToCents(data.clientTotal, "Total client", 2);
    if (clientCents !== totalCents) {
      const diff = toRupiah(clientCents - totalCents);
      logger.warn("Selisih total client vs server (total client diabaikan)", {
        clientTotal: toRupiah(clientCents),
        serverTotal: result.total,
        selisih: diff,
      });
    }
  }

  return result;
}
