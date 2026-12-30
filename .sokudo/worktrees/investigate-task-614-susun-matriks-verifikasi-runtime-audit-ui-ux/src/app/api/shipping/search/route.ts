import { NextRequest, NextResponse } from "next/server";
import { searchDestination, ShippingError } from "@/lib/shipping-service";
import { shippingSearchSchema } from "@/lib/validation";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { createLogger } from "@/lib/logger";

const logger = createLogger("api/shipping/search");

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const extra = [...searchParams.keys()].filter((k) => k !== "q");
  if (extra.length > 0) {
    return NextResponse.json({ error: "Parameter tidak dikenal." }, { status: 400 });
  }

  const q = searchParams.get("q") ?? "";

  const parsed = shippingSearchSchema.safeParse({ q });
  if (!parsed.success) {
    if (q.trim().length < 3) return NextResponse.json({ results: [] });
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { error: first?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  let limited: boolean;
  try {
    limited = await rateLimitByIp(request, "shipping-search", { sensitive: false });
    if (!limited) await incrementIp(request, "shipping-search", { sensitive: false });
  } catch (err) {
    const rateLimitResponse = rateLimitErrorResponse(err);
    if (rateLimitResponse) return rateLimitResponse;
    throw err;
  }
  if (limited) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan" },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }
  try {
    const results = await searchDestination(parsed.data.q);
    return NextResponse.json({ results: results.slice(0, 10) });
  } catch (err) {
    if (err instanceof ShippingError) {
      logger.error("Shipping search gagal", {
        query: q,
        error: err.message,
      });
      if (err.status === 400) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: "Gagal verifikasi ongkir" },
        { status: 502 }
      );
    }
    logger.error("Shipping search gagal", {
      query: q,
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Gagal mencari alamat." },
      { status: 500 }
    );
  }
}
