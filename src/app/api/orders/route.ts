import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  createOrder,
  getOrderById,
  listOrders,
  CheckoutError,
  countPendingOrders,
  ORDER_LIST_DEFAULT_LIMIT,
  ORDER_LIST_MAX_LIMIT,
} from "@/lib/order-service";
import { ShippingError } from "@/lib/shipping-service";
import { ORDER_STATUSES } from "@/lib/order-status";
import type { OrderStatus } from "@prisma/client";
import { isAdminRole } from "@/lib/roles";
import { parseBody, createOrderSchema } from "@/lib/validation";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { revalidateCatalog } from "@/lib/revalidate";
import { createLogger } from "@/lib/logger";
import {
  rateLimitByIp,
  incrementIp,
  rateLimitCheckout,
  incrementCheckout,
  rateLimitErrorResponse,
} from "@/lib/rate-limit";
import { sameOriginGuard } from "@/lib/csrf";
import { logSecurityEvent } from "@/lib/security-log";
import { getIdempotencySalt } from "@/lib/env";
import {
  IdempotencyError,
  idempotencyStatusFor,
} from "@/lib/idempotency-errors";
import {
  parseIdempotencyKey,
  extractClientIp,
  handleIdempotency,
  completeIdempotency,
  hashPayload,
} from "@/lib/idempotency-service";
import { isMidtransConfigured } from "@/lib/midtrans-service";

const logger = createLogger("api/orders");

const MAX_PENDING_ORDERS = 3;

export async function POST(request: NextRequest) {
  let idempotencyKey: string;
  try {
    idempotencyKey = parseIdempotencyKey(request.headers.get("Idempotency-Key"));
  } catch (err) {
    if (err instanceof IdempotencyError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  const salt = getIdempotencySalt();
  if (!salt) {
    logger.error("POST /api/orders tanpa garam idempotency (AUTH_SECRET kosong)");
    return NextResponse.json(
      { error: "Konfigurasi server belum lengkap. Coba lagi nanti." },
      { status: 500 },
    );
  }

  const ipNamespace = isAdminRole(session.user.role) ? "orders-admin" : "orders";
  let limited: boolean;
  try {
    limited = await rateLimitByIp(request, ipNamespace);
  } catch (err) {
    const rateLimitResponse = rateLimitErrorResponse(err);
    if (rateLimitResponse) return rateLimitResponse;
    throw err;
  }
  if (limited) {
    logSecurityEvent("rate-limit", "checkout dibatasi rate limit", {
      userId: session.user.id,
    });
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Coba lagi nanti." },
      { status: 429 },
    );
  }

  const pendingCount = await countPendingOrders(session.user.id);
  if (!isAdminRole(session.user.role) && pendingCount >= MAX_PENDING_ORDERS) {
    return NextResponse.json(
      {
        error: `Kamu sudah punya ${MAX_PENDING_ORDERS} pesanan yang menunggu pembayaran. Selesaikan atau tunggu pesanan itu kedaluwarsa dulu.`,
      },
      { status: 429 },
    );
  }

  try {
    await incrementIp(request, ipNamespace);
  } catch (err) {
    const rateLimitResponse = rateLimitErrorResponse(err);
    if (rateLimitResponse) return rateLimitResponse;
    throw err;
  }

  const clientIp = extractClientIp(request.headers);
  if (await rateLimitCheckout(clientIp, session.user.id)) {
    logSecurityEvent("rate-limit", "checkout dibatasi rate limit IP+user", {
      userId: session.user.id,
    });
    return NextResponse.json(
      { error: "Terlalu banyak percobaan checkout. Coba lagi sebentar." },
      { status: 429 },
    );
  }
  await incrementCheckout(clientIp, session.user.id);

  const parsed = await parseBody(request, createOrderSchema);
  if (!parsed.ok) return parsed.response;

  const channel = parsed.data.channel;
  if (channel === "POS" && !isAdminRole(session.user.role)) {
    return NextResponse.json(
      { error: "Cuma admin yang bisa membuat transaksi kasir." },
      { status: 403 },
    );
  }
  const paymentMethod = parsed.data.paymentMethod ?? "cash";

  if (channel === "ONLINE" && paymentMethod !== "midtrans") {
    return NextResponse.json(
      { error: "Checkout online hanya mendukung pembayaran via Midtrans." },
      { status: 400 }
    );
  }

  if (paymentMethod === "midtrans" && !isMidtransConfigured()) {
    return NextResponse.json(
      { error: "Pembayaran online belum dikonfigurasi. Hubungi admin." },
      { status: 503 }
    );
  }

  let replayOrderId: string | null = null;
  try {
    const outcome = await handleIdempotency(
      idempotencyKey,
      {
        userId: session.user.id,
        clientIp,
        userAgent: request.headers.get("user-agent"),
        acceptLanguage: request.headers.get("accept-language"),
        route: "/api/orders",
        salt,
      },
      hashPayload(parsed.data),
    );
    if (outcome.action === "replay") replayOrderId = outcome.orderId;
  } catch (err) {
    if (err instanceof IdempotencyError) {
      logger.warn("POST /api/orders ditolak idempotency", {
        userId: session.user.id,
        code: err.code,
      });
      const headers =
        err.code === "IN_PROGRESS" && err.retryAfterSeconds
          ? { "Retry-After": String(err.retryAfterSeconds) }
          : undefined;
      return NextResponse.json(
        { error: err.message },
        { status: idempotencyStatusFor(err.code), headers },
      );
    }
    throw err;
  }

  if (replayOrderId) {
    const existing = await getOrderById(replayOrderId, session.user.id);
    if (existing) return NextResponse.json(existing, { status: 200 });
    logger.warn("POST /api/orders replay tanpa order", {
      userId: session.user.id,
      orderId: replayOrderId,
    });
  }

  try {
    const order = await createOrder(session.user.id, parsed.data, idempotencyKey);

    try {
      await completeIdempotency(idempotencyKey, order.id);
    } catch (err) {
      logger.error("completeIdempotency gagal setelah order dibuat", {
        orderId: order.id,
        reason: err instanceof Error ? err.message : String(err),
      });
    }

    if (channel === "ONLINE" && paymentMethod === "midtrans") {
    } else if (channel === "ONLINE") {
      const recipient = order.userEmailSnapshot ?? session.user.email ?? "";
      if (recipient) {
        void sendOrderConfirmationEmail(recipient, order).catch(() => {
          logger.error("Email konfirmasi order gagal (order tetap tersimpan)", {
            orderId: order.id,
          });
        });
      }
    }

    revalidateCatalog();

    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof CheckoutError) {
      logger.warn("POST /api/orders ditolak", {
        userId: session.user.id,
        reason: err.message,
      });
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof ShippingError && err.status === 502) {
      logger.error("POST /api/orders upstream ongkir gagal — tanpa order", {
        userId: session.user.id,
        kind: "upstream-502",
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
    logger.error("POST /api/orders gagal", {
      userId: session.user.id,
      error: err,
    });
    return NextResponse.json(
      { error: "Gagal membuat pesanan. Coba lagi." },
      { status: 500 },
    );
  }
}

function parsePositiveInt(raw: string | null, fallback: number, max?: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return fallback;
  const floored = Math.floor(n);
  return max ? Math.min(floored, max) : floored;
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = parsePositiveInt(searchParams.get("page"), 1);
  const limit = parsePositiveInt(
    searchParams.get("limit"),
    ORDER_LIST_DEFAULT_LIMIT,
    ORDER_LIST_MAX_LIMIT
  );

  const statusRaw = searchParams.get("status");
  let status: OrderStatus | undefined;
  if (statusRaw !== null && statusRaw !== "") {
    if (!(ORDER_STATUSES as string[]).includes(statusRaw)) {
      return NextResponse.json(
        { error: `Status "${statusRaw}" tidak dikenal.` },
        { status: 400 }
      );
    }
    status = statusRaw as OrderStatus;
  }

  try {
    const result = await listOrders(session.user.id, { page, limit, status });
    return NextResponse.json(result);
  } catch (err) {
    logger.error("GET /api/orders gagal", {
      userId: session.user.id,
      error: err,
    });
    return NextResponse.json(
      { error: "Gagal mengambil daftar pesanan. Coba lagi." },
      { status: 500 }
    );
  }
}
