import { getRajaOngkirApiKey, getRajaOngkirBaseUrl } from "@/lib/env";
import {
  komerceCostEnvelopeSchema,
  selectShippingOption,
  type KomerceCostOption,
} from "@/lib/validations/shipping";

export class ShippingError extends Error {
  status: 400 | 502 | 500;
  retryAfter?: number;
  constructor(msg: string, status: 400 | 502 | 500 = 500, retryAfter?: number) {
    super(msg);
    this.name = "ShippingError";
    this.status = status;
    if (retryAfter != null) this.retryAfter = retryAfter;
  }
}

export function getBaseUrl(): string {
  return getRajaOngkirBaseUrl();
}

type RajaOngkirResponse<T> = {
  meta: { code: number; status: string } & Record<string, unknown>;
  data: T;
};

function upstreamText(meta: Record<string, unknown>): string {
  return typeof meta["message"] === "string" ? (meta["message"] as string) : "unknown";
}

export type DestinationResult = {
  id: number;
  label: string;
  province_name: string;
  city_name: string;
  district_name: string;
  subdistrict_name: string;
  zip_code: string;
};

export type ShippingCostOption = KomerceCostOption;

function getApiKey(): string {
  const key = getRajaOngkirApiKey();
  if (!key) {
    throw new ShippingError("RAJAONGKIR_API_KEY belum di-set di environment.", 500);
  }
  return key;
}

export async function searchDestination(
  query: string
): Promise<DestinationResult[]> {
  if (query.trim().length < 3) {
    return [];
  }

  const url = new URL(`${getBaseUrl()}/destination/domestic-destination`);
  url.searchParams.set("search", query);
  url.searchParams.set("limit", "10");
  url.searchParams.set("offset", "0");

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { key: getApiKey() },
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    if (err instanceof ShippingError) throw err;
    throw new ShippingError(
      `Gagal mencari alamat: ${err instanceof Error ? err.message : String(err)}`,
      500,
    );
  }

  let json: RajaOngkirResponse<DestinationResult[]>;
  try {
    json = (await res.json()) as RajaOngkirResponse<DestinationResult[]>;
  } catch (err) {
    throw new ShippingError(
      `Gagal mencari alamat: ${err instanceof Error ? err.message : String(err)}`,
      500,
    );
  }

  if (json.meta.code !== 200) {
    throw new ShippingError(`Gagal mencari alamat: ${upstreamText(json.meta)}`, 400);
  }

  return json.data;
}

export async function calculateShippingCost(
  originId: number | string,
  destinationId: number | string,
  weightGrams: number | string,
  courier: string
): Promise<ShippingCostOption[]> {
  const body = new URLSearchParams({
    origin: String(originId),
    destination: String(destinationId),
    weight: String(weightGrams),
    courier,
  });

  let res: Response;
  try {
    res = await fetch(`${getBaseUrl()}/calculate/domestic-cost`, {
      method: "POST",
      headers: {
        key: getApiKey(),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    if (err instanceof ShippingError) throw err;
    throw new ShippingError("Gagal menghitung ongkir.", 502);
  }

  if (!res.ok) {
    if (res.status === 429 || res.status >= 500) {
      const rawRetry = res.headers?.get("retry-after");
      const retryAfter =
        rawRetry != null && /^\d+$/.test(rawRetry.trim())
          ? Number(rawRetry.trim())
          : undefined;
      throw new ShippingError("Gagal menghitung ongkir.", 502, retryAfter);
    }
    throw new ShippingError(
      "Gagal menghitung ongkir.",
      400,
    );
  }

  let raw: unknown;
  try {
    raw = await res.json();
  } catch {
    throw new ShippingError("Gagal menghitung ongkir.", 502);
  }

  const parsed = komerceCostEnvelopeSchema.safeParse(raw);
  if (!parsed.success || parsed.data.meta.code !== 200) {
    throw new ShippingError("Layanan kurir tidak tersedia.", 400);
  }

  const usable = parsed.data.data.filter(
    (o) => Number.isInteger(Number(o.cost)) && Number(o.cost) >= 1,
  );
  if (usable.length === 0) {
    throw new ShippingError("Layanan kurir tidak tersedia.", 400);
  }

  return usable;
}

export const fetchCost = calculateShippingCost;

export function findMatchingService(
  options: ShippingCostOption[],
  service: string,
  shippingCost: number | string
): ShippingCostOption | undefined {
  return selectShippingOption(options, service, shippingCost);
}
