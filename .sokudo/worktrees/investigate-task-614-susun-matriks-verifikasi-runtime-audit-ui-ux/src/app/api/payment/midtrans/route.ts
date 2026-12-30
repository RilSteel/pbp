import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { MidtransConfigError } from "@/lib/midtrans-service";
import { getOrCreateMidtransToken, MidtransTokenError } from "@/lib/midtrans-token-service";
import { createLogger } from "@/lib/logger";
import { sameOriginGuard } from "@/lib/csrf";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { isAdminRole } from "@/lib/roles";

const logger = createLogger("api/payment/midtrans");

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa buat pembayaran kasir." }, { status: 403 });
  }

  let limited: boolean;
  try {
    limited = await rateLimitByIp(request, "midtrans-pos");
    if (!limited) await incrementIp(request, "midtrans-pos");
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
    const body = await request.json().catch(() => null);
    const { orderId } = body ?? {};

    if (!orderId) {
      return NextResponse.json({ error: "orderId wajib diisi." }, { status: 400 });
    }

    const { snapResponse, reused } = await getOrCreateMidtransToken({
      orderId, channel: "POS", user: session.user,
    });

    return NextResponse.json({
      snapToken: snapResponse.token,
      redirectUrl: snapResponse.redirect_url,
      orderId,
      ...(reused ? { reused: true } : {}),
    });
  } catch (err) {
    if (err instanceof MidtransTokenError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof MidtransConfigError) {
      return NextResponse.json(
        { error: "Pembayaran online belum dikonfigurasi. Hubungi admin." },
        { status: 503 }
      );
    }
    logger.error("POST /api/payment/midtrans gagal", {
      userId: session.user.id,
      code: "midtrans_token_failed",
    });
    return NextResponse.json(
      { error: "Gagal membuat pembayaran. Coba lagi." },
      { status: 500 }
    );
  }
}
