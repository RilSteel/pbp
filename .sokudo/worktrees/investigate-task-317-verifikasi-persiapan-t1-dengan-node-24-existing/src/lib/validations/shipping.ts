import { z } from "zod";


export const SHIPPING_COURIERS = ["jne", "tiki", "pos"] as const;

export type ShippingCourier = (typeof SHIPPING_COURIERS)[number];

export const courierSchema = z.enum(SHIPPING_COURIERS, {
  error: "Kurir tidak valid.",
});

export const SHIPPING_SERVICES = ["REG", "OKE", "YES"] as const;

export type ShippingService = (typeof SHIPPING_SERVICES)[number];

export const SHIPPING_SERVICE_ENUM = z.enum(SHIPPING_SERVICES, {
  error: "Layanan tidak valid.",
});

export const serviceSchema = z
  .string({ error: "Layanan kurir wajib diisi." })
  .min(1, { error: "Layanan kurir wajib diisi." })
  .max(16, { error: "Layanan kurir terlalu panjang." })
  .refine((s) => s.trim().length > 0, { error: "Layanan kurir wajib diisi." });

export const destinationIdSchema = z
  .string({ error: "Destinasi tidak valid." })
  .regex(/^\d+$/, { error: "Destinasi tidak valid." });

export const weightGramsSchema = z.coerce
  .number({ error: "Berat harus angka." })
  .int({ error: "Berat harus bilangan bulat." })
  .min(1, { error: "Berat minimal 1 gram." })
  .max(50000, { error: "Berat maksimal 50000 gram." });

export const shippingCostSchema = z.coerce
  .number({ error: "Ongkir harus angka." })
  .int({ error: "Ongkir harus bilangan bulat." })
  .min(1, { error: "Ongkir tidak valid." });

export const komerceCostOptionSchema = z.strictObject({
  name: z.string({ error: "Format ongkir tidak valid." }),
  code: z.string({ error: "Format ongkir tidak valid." }),
  service: z.string({ error: "Format ongkir tidak valid." }),
  description: z.string({ error: "Format ongkir tidak valid." }),
  cost: z.coerce.number({ error: "Format ongkir tidak valid." }),
  etd: z.string({ error: "Format ongkir tidak valid." }),
});

export type KomerceCostOption = z.infer<typeof komerceCostOptionSchema>;

export const komerceCostEnvelopeSchema = z.strictObject({
  meta: z.strictObject({
    code: z.number({ error: "Format ongkir tidak valid." }),
    status: z.string({ error: "Format ongkir tidak valid." }),
  }),
  data: z.array(komerceCostOptionSchema).min(1, { error: "Layanan kurir tidak tersedia." }),
});

export type KomerceCostEnvelope = z.infer<typeof komerceCostEnvelopeSchema>;

export function selectShippingOption(
  options: KomerceCostOption[],
  service?: string,
  claimedCost?: number | string,
): KomerceCostOption | undefined {
  if (options.length === 0) return undefined;
  const picked =
    service === undefined
      ? options[0]
      : options.find((o) => o.service === service);
  if (!picked) return undefined;
  const cost = Number(picked.cost);
  if (!Number.isInteger(cost) || cost < 1) return undefined;
  if (claimedCost !== undefined && Number(claimedCost) !== cost) {
    return undefined;
  }
  return { ...picked, cost };
}

export function normalizeCityType(raw: string): string {
  const compact = raw.replace(/[^a-zA-Z]/g, "").toLowerCase();
  if (compact === "kota") return "Kota";
  if (compact === "kabupaten" || compact === "kab") return "Kabupaten";
  const trimmed = raw.trim();
  if (trimmed.length === 0) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

export function buildDestinationLabel(input: {
  province: string;
  cityName: string;
  cityTypeRaw: string;
  districtName?: string;
}): string {
  const cityType = normalizeCityType(input.cityTypeRaw);
  const city = `${input.cityName} (${cityType})`;
  const parts = [input.province.trim(), city];
  if (input.districtName && input.districtName.trim().length > 0) {
    parts.push(input.districtName.trim());
  }
  return parts.join(", ");
}

export function kgToGrams(weightKg: number): number {
  return Math.round(weightKg * 1000);
}
