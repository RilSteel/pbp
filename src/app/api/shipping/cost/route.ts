import { NextRequest, NextResponse } from "next/server";
import { calculateShippingCost, ShippingError } from "@/lib/shipping-service";
import { parseBody, shippingCostSchema } from "@/lib/validation";
import { sameOriginGuard } from "@/lib/csrf";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { createLogger } from "@/lib/logger";
import { getRajaOngkirOriginId } from "@/lib/env";

const logger = createLogger("api/shipping/cost");

export async function POST(request: NextRequest) {
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  let limited: boolean;
  try {
    limited = await rateLimitByIp(request, "shipping-cost", { sensitive: false });
    if (!limited) await incrementIp(request, "shipping-cost", { sensitive: false });
  } catch (err) {
    const rateLimitResponse = rateLimitErrorResponse(err);
    if (rateLimitResponse) return rateLimitResponse;
    throw err;
  }
  if (limited) {
    logger.warn("shipping-cost dibatasi rate limit", {});
    return NextResponse.json(
      { error: "Terlalu banyak permintaan" },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }
  const parsed = await parseBody(request, shippingCostSchema);
  if (!parsed.ok) return parsed.response;
  const { destinationId, weightGrams, courier } = parsed.data;

  try {
    const originId = getRajaOngkirOriginId();
    if (!originId) {
      return NextResponse.json(
        { error: "Konfigurasi pengiriman belum tersedia." },
        { status: 503 }
      );
    }

    const results = await calculateShippingCost(
      originId,
      destinationId,
      weightGrams,
      courier
    );

    return NextResponse.json({ results });
  } catch (err) {
    if (err instanceof ShippingError) {
      if (err.status === 400) {
        logger.error("Shipping cost calculation gagal", {
          error: err.message,
        });
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      if (err.status === 502) {
        logger.error("Shipping cost upstream gagal", {
          kind: "upstream-502",
          retryAfter: err.retryAfter ?? null,
        });
        return NextResponse.json(
          { error: "Gagal menghitung ongkos kirim. Coba lagi." },
          {
            status: 502,
            headers:
              err.retryAfter != null
                ? { "Retry-After": String(err.retryAfter) }
                : undefined,
          },
        );
      }
      logger.error("Shipping cost calculation gagal", {
        error: err.message,
      });
      return NextResponse.json(
        { error: "Gagal menghitung ongkos kirim." },
        { status: 500 }
      );
    }
    logger.error("Shipping cost calculation gagal", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Gagal menghitung ongkos kirim." },
      { status: 500 }
    );
  }
}