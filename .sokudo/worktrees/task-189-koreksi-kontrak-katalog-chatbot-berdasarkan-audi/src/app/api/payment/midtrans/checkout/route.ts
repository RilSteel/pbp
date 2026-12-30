import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { buildSnapItems, createSnapToken, getSnapRedirectUrl, MidtransConfigError } from "@/lib/midtrans-service";
import { createLogger } from "@/lib/logger";
import { sameOriginGuard } from "@/lib/csrf";
import { rateLimitByIp, incrementIp, rateLimitErrorResponse } from "@/lib/rate-limit";
import { getAppUrl } from "@/lib/env";
import { sendOrderConfirmationEmail } from "@/lib/email";

const logger = createLogger("api/payment/midtrans-checkout");

function extractClaimedAmount(body: Record<string, unknown>): number | null {
  const raw =
    body.amount ?? body.grossAmount ?? body.gross_amount ?? body.total;
  if (raw == null) return null;
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.round(n);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  let limited: boolean;
  try {
    limited = await rateLimitByIp(request, "midtrans-checkout");
    if (!limited) await incrementIp(request, "midtrans-checkout");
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

    const payIdempotencyKey = request.headers.get("Idempotency-Key");
    const payKeyHint = payIdempotencyKey ? { payKeyLen: payIdempotencyKey.length } : {};

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { parfum: { select: { name: true, price: true } } } } },
    });

    if (!order) {
      return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
    }

    const role = (session.user as { role?: string }).role;
    if (order.userId !== session.user.id && role !== "ADMIN" && role !== "admin") {
      return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 403 });
    }

    if (order.channel !== "ONLINE" || order.status !== "PENDING_PAYMENT") {
      return NextResponse.json(
        { error: "Order tidak valid untuk pembayaran Midtrans." },
        { status: 400 }
      );
    }

    const claimed = extractClaimedAmount(body ?? {});
    if (claimed != null && claimed !== order.total) {
      logger.warn("POST /api/payment/midtrans/checkout amount mismatch — no-mutate", {
        orderId,
        userId: session.user.id,
        ...payKeyHint,
      });
      return NextResponse.json(
        { error: "Nominal pembayaran tidak sesuai dengan total pesanan." },
        { status: 409 }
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

    const finishUrl = `${getAppUrl()}/orders/${orderId}`;

    const snapResponse = await createSnapToken(
      orderId,
      order.total,
      items,
      {
        first_name: order.recipientName ?? "Pelanggan",
        email: order.userEmailSnapshot ?? session.user.email ?? "",
        phone: order.recipientPhone ?? "",
      },
      finishUrl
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

    const snapRecipient = order.userEmailSnapshot ?? session.user.email ?? "";
    if (snapRecipient) {
      void sendOrderConfirmationEmail(
        snapRecipient,
        {
          id: order.id,
          status: order.status,
          channel: order.channel,
          paymentMethod: "midtrans",
          paymentTransactionId: null,
          paymentStatus: "pending",
          userEmailSnapshot: order.userEmailSnapshot ?? session.user.email ?? null,
          recipientName: order.recipientName,
          recipientPhone: order.recipientPhone,
          fullAddress: order.fullAddress,
          provinceName: order.provinceName,
          cityName: order.cityName,
          districtName: order.districtName,
          postalCode: order.postalCode,
          subtotal: order.subtotal,
          shippingCost: order.shippingCost,
          rajaOngkirCityId: order.rajaOngkirCityId,
          courier: order.courier,
          service: order.service,
          total: order.total,
          items: order.items.map((item) => ({
            id: item.id,
            parfumId: item.parfumId,
            parfumName: item.parfumName,
            priceAtOrder: item.priceAtOrder,
            quantity: item.quantity,
            weightGramsSnapshot: null,
          })),
          createdAt: order.createdAt.toISOString(),
          expiresAt: order.expiresAt?.toISOString() ?? null,
          paidAt: null,
          processingAt: null,
          shippedAt: null,
          completedAt: null,
          trackingNumber: null,
          cancelledAt: null,
          cancelReason: null,
          processedBy: null,
        },
        {
          snapPayUrl: snapResponse.redirect_url,
          snapExpiry: snapExpiry.toISOString(),
        }
      ).catch(() => {
        logger.error("Email konfirmasi Midtrans gagal (token tetap tersimpan)", {
          orderId,
        });
      });
    }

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
    logger.error("POST /api/payment/midtrans/checkout gagal", {
      userId: session.user.id,
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Gagal membuat pembayaran. Coba lagi." },
      { status: 500 }
    );
  }
}
