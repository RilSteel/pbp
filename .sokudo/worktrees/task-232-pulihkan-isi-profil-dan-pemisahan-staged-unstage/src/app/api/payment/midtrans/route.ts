import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { buildSnapItems, createSnapToken, getSnapRedirectUrl, MidtransConfigError } from "@/lib/midtrans-service";
import { createLogger } from "@/lib/logger";
import { sameOriginGuard } from "@/lib/csrf";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";

const logger = createLogger("api/payment/midtrans");

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  if (session?.user?.role !== "admin") {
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

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { parfum: { select: { name: true, price: true } } } } },
    });

    if (!order) {
      return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
    }

    if (order.channel !== "POS" || order.status !== "PENDING_PAYMENT") {
      return NextResponse.json(
        { error: "Order tidak valid untuk pembayaran Midtrans." },
        { status: 400 }
      );
    }

    const nowMs = Date.now();
    const snapExpMs = order.snapTokenExpiry?.getTime();
    if (order.snapToken && snapExpMs != null && snapExpMs > nowMs) {
      return NextResponse.json({
        snapToken: order.snapToken,
        redirectUrl: getSnapRedirectUrl(order.snapToken),
        orderId,
        reused: true,
      });
    }

    const items = buildSnapItems(order);

    const snapResponse = await createSnapToken(
      orderId,
      order.total,
      items,
      {
        first_name: order.recipientName ?? "POS Customer",
        email: session.user.email ?? "",
        phone: order.recipientPhone ?? "",
      }
    );

    const snapExpiry =
      order.expiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.order.update({
      where: { id: orderId },
      data: {
        snapToken: snapResponse.token,
        snapTokenExpiry: snapExpiry,
        paymentMethod: "midtrans",
        paymentStatus: "pending",
      },
    });

    return NextResponse.json({
      snapToken: snapResponse.token,
      redirectUrl: snapResponse.redirect_url,
      orderId,
    });
  } catch (err) {
    if (err instanceof MidtransConfigError) {
      return NextResponse.json(
        { error: "Pembayaran online belum dikonfigurasi. Hubungi admin." },
        { status: 503 }
      );
    }
    logger.error("POST /api/payment/midtrans gagal", {
      userId: session.user.id,
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Gagal membuat pembayaran. Coba lagi." },
      { status: 500 }
    );
  }
}
