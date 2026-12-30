import { prisma } from "@/lib/prisma";
import { buildSnapItems, createSnapToken, getSnapRedirectUrl } from "@/lib/midtrans-service";
import { getAppUrl } from "@/lib/env";
import { isAdminRole } from "@/lib/roles";

export class MidtransTokenError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "MidtransTokenError";
  }
}

const PROVIDER_WAIT_MS = 10_000;

async function waitForProvider<T>(call: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      call(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new MidtransTokenError(
          504, "Layanan pembayaran terlalu lama merespons. Coba lagi.",
        )), PROVIDER_WAIT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

type TokenRequest = {
  orderId: string;
  channel: "ONLINE" | "POS";
  user: { id: string; role?: string; email?: string | null };
  claimedAmount?: number | null;
};

export async function getOrCreateMidtransToken(input: TokenRequest) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SET LOCAL lock_timeout = '3s'`;
    await tx.$executeRaw`SET LOCAL statement_timeout = '5s'`;
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "orders" WHERE "id" = ${input.orderId} FOR UPDATE
    `;
    if (!locked.length) {
      throw new MidtransTokenError(404, "Order tidak ditemukan.");
    }
    const order = await tx.order.findUnique({
      where: { id: input.orderId },
      include: { items: { include: { parfum: { select: { name: true, price: true } } } } },
    });
    if (!order) throw new MidtransTokenError(404, "Order tidak ditemukan.");

    if (input.channel === "ONLINE" && order.userId !== input.user.id
      && !isAdminRole(input.user.role)) {
      throw new MidtransTokenError(403, "Order tidak ditemukan.");
    }
    if (order.channel !== input.channel || order.status !== "PENDING_PAYMENT") {
      throw new MidtransTokenError(400, "Order tidak valid untuk pembayaran Midtrans.");
    }
    if (input.claimedAmount != null && input.claimedAmount !== order.total) {
      throw new MidtransTokenError(409, "Nominal pembayaran tidak sesuai dengan total pesanan.");
    }

    const nowMs = Date.now();
    if (order.expiresAt && order.expiresAt.getTime() <= nowMs) {
      throw new MidtransTokenError(410, "Batas waktu pembayaran pesanan sudah kedaluwarsa.");
    }
    if (order.snapToken && order.snapTokenExpiry && order.snapTokenExpiry.getTime() > nowMs) {
      return {
        order, reused: true, snapExpiry: order.snapTokenExpiry,
        snapResponse: { token: order.snapToken, redirect_url: getSnapRedirectUrl(order.snapToken) },
      };
    }

    const snapResponse = await waitForProvider(() => createSnapToken(
      order.id,
      order.total,
      buildSnapItems(order),
      {
        first_name: order.recipientName ?? (input.channel === "ONLINE" ? "Pelanggan" : "POS Customer"),
        email: (input.channel === "ONLINE" ? order.userEmailSnapshot : null) ?? input.user.email ?? "",
        phone: order.recipientPhone ?? "",
      },
      input.channel === "ONLINE" ? `${getAppUrl()}/orders/${order.id}` : undefined,
    ));
    const snapExpiry = order.expiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000);
    await tx.order.update({
      where: { id: order.id },
      data: {
        snapToken: snapResponse.token, snapTokenExpiry: snapExpiry,
        paymentMethod: "midtrans", paymentStatus: "pending",
      },
    });
    return { order, reused: false, snapResponse, snapExpiry };
  }, { isolationLevel: "ReadCommitted", maxWait: 5_000, timeout: 20_000 });
}
