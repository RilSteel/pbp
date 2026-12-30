import { prisma } from "@/lib/prisma";
import {
  ORDER_PAYMENT_LIMIT_HOURS,
  TRACKING_NUMBER_MAX_LENGTH,
  canTransition,
  normalizeTrackingNumber,
} from "@/lib/order-status";
import { decrementStock, restoreStock, StockError } from "@/lib/stock-service";
import { fetchCost, ShippingError } from "@/lib/shipping-service";
import { CHECKOUT_WEIGHT_MAX_GRAMS } from "@/lib/checkout-weight";
import { mapMidtransStatusToOrderStatus } from "@/lib/midtrans-service";
import { getRajaOngkirOriginId } from "@/lib/env";
import { revalidateCatalog } from "@/lib/revalidate";
import { createLogger } from "@/lib/logger";
import { notifyOrderStatusChange } from "@/lib/order-notifications";
import type { Prisma, OrderChannel, OrderStatus } from "@prisma/client";
import type { OrderListItem, OrderDetailResponse, OrderItemDTO } from "@/lib/api-types";

const logger = createLogger("order-service");

type PrismaTx = Omit<
  Prisma.TransactionClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

type CreateOrderInput = {
  channel?: OrderChannel;
  paymentMethod?: string;
  shippingCost?: number;
  rajaOngkirCityId?: string;
  destinationId?: string;
  courier?: string;
  service?: string;
  recipientName: string;
  recipientPhone?: string | null;
  fullAddress?: string | null;
  provinceName?: string | null;
  cityName?: string | null;
  districtName?: string | null;
  postalCode?: string | null;
};

type OrderRowWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export class CheckoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutError";
  }
}

function wrapStockError(err: unknown): void {
  if (err instanceof StockError) {
    throw new CheckoutError(err.message);
  }
  throw err;
}

function toOrderDetailResponse(order: OrderRowWithItems): OrderDetailResponse {
  return {
    id: order.id,
    status: order.status,
    channel: order.channel,
    paymentMethod: order.paymentMethod ?? null,
    paymentTransactionId: order.paymentTransactionId ?? null,
    paymentStatus: order.paymentStatus ?? null,
    userEmailSnapshot: order.userEmailSnapshot ?? null,
    recipientName: order.recipientName,
    recipientPhone: order.recipientPhone,
    fullAddress: order.fullAddress,
    provinceName: order.provinceName,
    cityName: order.cityName,
    districtName: order.districtName,
    postalCode: order.postalCode,
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    rajaOngkirCityId: order.rajaOngkirCityId ?? null,
    courier: order.courier ?? null,
    service: order.service ?? null,
    total: order.total,
    items: order.items.map(toOrderItemDTO),
    createdAt: order.createdAt.toISOString(),
    expiresAt: order.expiresAt?.toISOString() ?? null,
    paidAt: order.paidAt?.toISOString() ?? null,
    processingAt: order.processingAt?.toISOString() ?? null,
    shippedAt: order.shippedAt?.toISOString() ?? null,
    completedAt: order.completedAt?.toISOString() ?? null,
    trackingNumber: order.trackingNumber ?? null,
    cancelledAt: order.cancelledAt?.toISOString() ?? null,
    cancelReason: order.cancelReason ?? null,
    processedBy: order.processedByUserId ?? null,
  };
}

function toOrderItemDTO(item: {
  id: string;
  parfumId: string | null;
  parfumName: string;
  priceAtOrder: number;
  quantity: number;
  weightGramsSnapshot?: number | null;
}): OrderItemDTO {
  return {
    id: item.id,
    parfumId: item.parfumId,
    parfumName: item.parfumName,
    priceAtOrder: item.priceAtOrder,
    quantity: item.quantity,
    weightGramsSnapshot: item.weightGramsSnapshot ?? null,
  };
}

function sumWeightGrams(
  items: Array<{ quantity: number; parfum: { name: string; weightGram: number | null | undefined } }>,
): number {
  let total = 0;
  for (const item of items) {
    const w = item.parfum.weightGram;
    if (w == null || !Number.isInteger(w) || w <= 0) {
      logger.error("weightGram null/korup pasca-migrasi saat checkout", {
        parfumName: item.parfum.name,
      });
      throw new Error("Gagal memuat data parfum.");
    }
    total += w * item.quantity;
  }
  if (total <= 0 || total > CHECKOUT_WEIGHT_MAX_GRAMS) {
    throw new CheckoutError(
      "Berat maksimal 50000 gram. Bagi menjadi beberapa pesanan ya!",
    );
  }
  return total;
}

type VerifiedShipping = {
  cost: number | null;
  destinationId: string | null;
  courier: string | null;
  service: string | null;
};

async function verifyShippingServerSide(
  input: CreateOrderInput,
  weightGrams: number,
): Promise<VerifiedShipping> {
  const none: VerifiedShipping = { cost: null, destinationId: null, courier: null, service: null };
  if (input.channel === "POS") {
    return { ...none, cost: 0 };
  }
  const { destinationId, courier, service } = input;
  if (!destinationId || !courier || !service) {
    return none;
  }
  const originId = getRajaOngkirOriginId();
  if (!originId) {
    throw new CheckoutError("Konfigurasi pengiriman belum tersedia. Coba lagi nanti.");
  }
  let options;
  try {
    options = await fetchCost(originId, destinationId, weightGrams, courier);
  } catch (err) {
    if (err instanceof ShippingError && err.status === 400) {
      throw new CheckoutError(err.message);
    }
    throw err;
  }
  const matched = options.find((o) => o.service === service);
  if (!matched) {
    throw new CheckoutError("Layanan kurir tidak tersedia.");
  }
  const claimedCost = Number(input.shippingCost);
  if (!Number.isInteger(claimedCost) || claimedCost !== Number(matched.cost)) {
    throw new CheckoutError("Ongkir tidak sesuai. Muat ulang pilihan kurir.");
  }
  return { cost: Number(matched.cost), destinationId, courier, service };
}

export async function fillMissingWeightSnapshot(
  tx: PrismaTx,
  orderItemId: string,
): Promise<number> {
  const existing = await tx.orderItem.findUnique({
    where: { id: orderItemId },
    select: { weightGramsSnapshot: true, parfumId: true },
  });
  if (!existing) {
    throw new CheckoutError("Item pesanan tidak ditemukan.");
  }
  if (existing.weightGramsSnapshot != null) {
    return existing.weightGramsSnapshot;
  }
  if (!existing.parfumId) {
    throw new CheckoutError("Berat produk belum terisi.");
  }
  const live = await tx.$queryRaw<Array<{ weightGram: number | null }>>`
    SELECT "weightGram" FROM "parfums" WHERE "id" = ${existing.parfumId} FOR SHARE
  `;
  const w = live[0]?.weightGram;
  if (w == null || !Number.isInteger(w) || w <= 0) {
    throw new CheckoutError("Berat produk belum terisi.");
  }
  const affected = await tx.$executeRaw`
    UPDATE "order_items"
    SET "weightGramsSnapshot" = ${w}
    WHERE "id" = ${orderItemId} AND "weightGramsSnapshot" IS NULL
  `;
  if (affected === 1) {
    return w;
  }
  const reread = await tx.orderItem.findUniqueOrThrow({
    where: { id: orderItemId },
    select: { weightGramsSnapshot: true },
  });
  if (reread.weightGramsSnapshot == null) {
    throw new CheckoutError("Berat produk belum terisi.");
  }
  return reread.weightGramsSnapshot;
}

export async function createOrder(
  userId: string,
  input: CreateOrderInput,
  idempotencyKey?: string
): Promise<OrderDetailResponse> {
  const preTxCart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: { parfum: { select: { name: true, weightGram: true } } },
      },
    },
  });
  const preTxItems = preTxCart?.items ?? [];
  const preTxWeight = preTxItems.length > 0 ? sumWeightGrams(preTxItems) : 0;
  const verified = preTxItems.length > 0
    ? await verifyShippingServerSide(input, preTxWeight)
    : { cost: null as number | null, destinationId: null as string | null, courier: null as string | null, service: null as string | null };

  let isNewOrder = false;
  const order = await prisma.$transaction(async (tx) => {
    if (idempotencyKey) {
      const existing = await tx.order.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey } },
        include: { items: true },
      });
      if (existing) {
        const nowMs = Date.now();
        const expMs = existing.idempotencyKeyExpiresAt?.getTime();
        if (expMs == null || expMs > nowMs) return existing;
        await tx.order.update({
          where: { id: existing.id },
          data: { idempotencyKey: null, idempotencyKeyExpiresAt: null },
        });
      }
    }

    const cartRows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM carts WHERE "userId" = ${userId} FOR UPDATE
    `;
    if (idempotencyKey) {
      const raced = await tx.order.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey } },
        include: { items: true },
      });
      if (raced) {
        const nowMs2 = Date.now();
        const expMs2 = raced.idempotencyKeyExpiresAt?.getTime();
        if (raced.idempotencyKey != null && (expMs2 == null || expMs2 > nowMs2)) {
          return raced;
        }
      }
    }
    if (cartRows.length === 0) {
      throw new CheckoutError("Keranjang kosong.");
    }

    const cart = await tx.cart.findUnique({
      where: { id: cartRows[0].id },
      include: {
        items: {
          include: {
            parfum: { select: { id: true, name: true, price: true, stock: true, weightGram: true } },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new CheckoutError("Keranjang kosong.");
    }

    const txWeight = sumWeightGrams(cart.items);
    if (verified.destinationId && txWeight !== preTxWeight) {
      throw new CheckoutError("Data keranjang berubah saat checkout. Coba lagi.");
    }

    const itemsWithoutPrice = cart.items.filter((item) => item.parfum.price == null);
    if (itemsWithoutPrice.length > 0) {
      const names = itemsWithoutPrice.map((item) => item.parfum.name).join(", ");
      throw new CheckoutError(
        `Belum bisa checkout — harga belum diisi untuk: ${names}. Hubungi admin dulu.`
      );
    }

    const outOfStock = cart.items.filter((item) => item.parfum.stock < item.quantity);
    if (outOfStock.length > 0) {
      const names = outOfStock
        .map((item) => `${item.parfum.name} (sisa ${item.parfum.stock})`)
        .join(", ");
      throw new CheckoutError(`Stok tidak cukup untuk: ${names}. Kurangi jumlah atau sedot ulang.`);
    }

    let subtotal = 0;
    const orderItemsData = cart.items.map((item) => {
      const price = Math.round(item.parfum.price ?? 0);
      const lineTotal = price * item.quantity;
      subtotal += lineTotal;
      return {
        parfumId: item.parfum.id,
        parfumName: item.parfum.name,
        priceAtOrder: price,
        quantity: item.quantity,
        weightGramsSnapshot: item.parfum.weightGram as number,
      };
    });

    const isPOS = input.channel === "POS";
    const paymentMethodVal = input.paymentMethod ?? "cash";
    const isPOSCash = isPOS && paymentMethodVal === "cash";
    const isPOSNonCash = isPOS && paymentMethodVal !== "cash";
    const isONLINENonCash = input.channel === "ONLINE" && paymentMethodVal !== "cash";
    const isNonCash = isPOSNonCash || isONLINENonCash;
    const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
    const idempotencyExpiresAt = idempotencyKey
      ? new Date(Date.now() + IDEMPOTENCY_TTL_MS)
      : null;
    const buyer = await tx.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    const shippingServer = isPOS ? 0 : verified.cost;
    const cashPendingAt = isPOSCash ? new Date() : undefined;
    const cashPaidAt = cashPendingAt ? new Date(cashPendingAt.getTime() + 1) : undefined;
    const created = await tx.order.create({
      data: {
        userId,
        channel: input.channel ?? "ONLINE",
        paymentMethod: paymentMethodVal,
        userEmailSnapshot: buyer?.email ?? null,
        recipientName: input.recipientName || "POS Customer",
        recipientPhone: input.recipientPhone ?? null,
        fullAddress: input.fullAddress ?? null,
        provinceName: input.provinceName ?? null,
        cityName: input.cityName ?? null,
        districtName: input.districtName ?? null,
        postalCode: input.postalCode ?? null,
        shippingCost: shippingServer,
        rajaOngkirCityId: verified.destinationId ?? input.rajaOngkirCityId ?? null,
        courier: verified.courier,
        service: verified.service,
        subtotal,
        total: subtotal + (shippingServer ?? 0),
        idempotencyKey: idempotencyKey ?? null,
        idempotencyKeyExpiresAt: idempotencyExpiresAt,
        processedByUserId: isPOS ? userId : null,
        status: isPOSCash ? "PAID" : isNonCash ? "PENDING_PAYMENT" : undefined,
        ...(isPOSCash ? { paidAt: cashPaidAt } : {}),
        expiresAt: isNonCash
          ? new Date(Date.now() + (isPOS ? 2 : ORDER_PAYMENT_LIMIT_HOURS) * 60 * 60 * 1000)
          : isPOS
          ? null
          : new Date(Date.now() + ORDER_PAYMENT_LIMIT_HOURS * 60 * 60 * 1000),
        paymentStatus: isNonCash ? "pending" : undefined,
        items: { createMany: { data: orderItemsData } },
      },
      include: { items: true },
    });

    for (const item of cart.items) {
      try {
        await decrementStock(tx, item.parfum.id, item.quantity, item.parfum.name, {
          type: "SALE",
          orderId: created.id,
          reason: `Checkout ${input.channel ?? "ONLINE"}`,
          createdBy: userId,
        });
      } catch (err) {
        wrapStockError(err);
      }
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId: created.id, from: null, to: "PENDING_PAYMENT", changedBy: userId,
        ...(isPOSCash ? { createdAt: cashPendingAt } : {}),
      },
    });
    if (isPOSCash) {
      await tx.orderStatusHistory.create({
        data: {
          orderId: created.id, from: "PENDING_PAYMENT", to: "PAID", changedBy: userId,
          createdAt: cashPaidAt,
        },
      });
    }

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

    isNewOrder = true;
    return created;
  });

  if (isNewOrder) revalidateCatalog();

  return toOrderDetailResponse(order);
}

export async function setPaymentTransactionIdOnce(
  tx: PrismaTx,
  orderId: string,
  newValue: string | null | undefined,
): Promise<number> {
  if (!newValue) return 0;
  const affected = await tx.$executeRaw`
    UPDATE "orders"
    SET "paymentTransactionId" = ${newValue}
    WHERE "id" = ${orderId} AND "paymentTransactionId" IS NULL
  `;
  return affected;
}



export const PAYMENT_LOG_TRIPLE_KEY =
  "PaymentLog_orderId_midtransTransactionId_transactionStatus_key";

export function isDuplicateNotificationError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const rec = err as {
    code?: unknown;
    meta?: { target?: unknown; driverAdapterError?: unknown };
  };
  if (rec.code !== "P2002") return false;
  const texts: string[] = [];
  const push = (v: unknown) => {
    texts.push(Array.isArray(v) ? v.map(String).join(",") : String(v ?? ""));
  };
  push(rec.meta?.target);
  const cause = (
    rec.meta?.driverAdapterError as
      | { cause?: { kind?: unknown; constraint?: unknown } }
      | undefined
  )?.cause;
  if (cause && typeof cause === "object") {
    if (
      cause.kind !== undefined &&
      cause.kind !== "UniqueConstraintViolation"
    ) {
      return false;
    }
    const constraint = cause.constraint as
      | { fields?: unknown; index?: unknown }
      | undefined;
    if (constraint && typeof constraint === "object") {
      push(constraint.fields);
      push(constraint.index);
    }
  }
  const text = texts.join(" ").replace(/"/g, "");
  if (text.includes(PAYMENT_LOG_TRIPLE_KEY)) return true;
  return (
    text.includes("orderId") &&
    text.includes("midtransTransactionId") &&
    text.includes("transactionStatu")
  );
}

export function classifyWebhookTxError(
  err: unknown,
): "duplicate" | "transient" {
  return isDuplicateNotificationError(err) ? "duplicate" : "transient";
}

export type WebhookNotifInput = {
  orderId: string;
  midtransTransactionId: string;
  transactionStatus: string;
  fraudStatus?: string;
  grossAmount: unknown;
};

export type WebhookOutcome =
  | { outcome: "applied"; to: OrderStatus }
  | { outcome: "recorded" }
  | { outcome: "duplicate" }
  | { outcome: "final-noop"; status: OrderStatus }
  | { outcome: "gross-mismatch"; reason: string }
  | { outcome: "capture-not-accepted"; reason: "challenge" | "deny" | "missing" | "invalid" }
  | { outcome: "illegal-transition"; from: OrderStatus; to: OrderStatus }
  | { outcome: "empty-order" }
  | { outcome: "not-found" };

export async function processMidtransNotification(
  input: WebhookNotifInput,
): Promise<WebhookOutcome> {
  try {
    return await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{ id: string; status: OrderStatus; shippingCost: number | null }>
      >`
        SELECT "id", "status", "shippingCost" FROM "orders" WHERE "id" = ${input.orderId} FOR UPDATE
      `;
      const row = locked[0];
      if (!row) return { outcome: "not-found" } as const;
      if (row.status !== "PENDING_PAYMENT") {
        logger.warn(
          "Webhook Midtrans ditolak: order sudah final, no-mutate",
          { orderId: input.orderId, status: row.status, transactionStatus: input.transactionStatus },
        );
        return { outcome: "final-noop", status: row.status } as const;
      }

      const items = await tx.orderItem.findMany({
        where: { orderId: input.orderId },
        select: { parfumId: true, parfumName: true, priceAtOrder: true, quantity: true },
      });

      const verdict = verifyGrossAmount(
        input.grossAmount,
        items,
        row.shippingCost,
      );
      if (verdict.kind === "empty-order") {
        logger.error(
          "Webhook Midtrans: order tanpa item — settlement mustahil (invariant)",
          { orderId: input.orderId },
        );
        return { outcome: "empty-order" } as const;
      }
      if (verdict.kind === "mismatch") {
        logger.warn("Webhook Midtrans gross_amount mismatch — no-mutate", {
          orderId: input.orderId,
          gross: verdict.gross,
          expected: verdict.expected,
          ongkirServer: verdict.shipping,
          selisih: verdict.diff,
          toleransi: verdict.tolerance,
          jumlahBaris: verdict.lineCount,
          reason: verdict.reason,
        });
        return { outcome: "gross-mismatch", reason: verdict.reason } as const;
      }
      if (input.transactionStatus === "capture" && input.fraudStatus !== "accept") {
        const reason = input.fraudStatus === undefined ? "missing" :
          input.fraudStatus === "challenge" || input.fraudStatus === "deny" ?
            input.fraudStatus : "invalid";
        logger.warn("Webhook Midtrans capture tidak diterima", { reason });
        return { outcome: "capture-not-accepted", reason } as const;
      }

      logger.info("Webhook Midtrans gross_amount terverifikasi cocok", {
        orderId: input.orderId,
        gross: verdict.gross,
        expected: verdict.expected,
        ongkirServer: verdict.shipping,
        selisih: verdict.diff,
      });

      const newStatus = mapMidtransStatusToOrderStatus(
        input.transactionStatus,
        input.fraudStatus,
      );
      if (newStatus !== row.status && !canTransition(row.status, newStatus)) {
        logger.warn("Webhook Midtrans ditolak guard service (no-mutate)", {
          orderId: input.orderId,
          from: row.status,
          to: newStatus,
        });
        return {
          outcome: "illegal-transition",
          from: row.status,
          to: newStatus,
        } as const;
      }
      await tx.paymentLog.create({
        data: {
          orderId: input.orderId,
          midtransTransactionId: input.midtransTransactionId,
          transactionStatus: input.transactionStatus,
        },
      });

      await setPaymentTransactionIdOnce(
        tx,
        input.orderId,
        input.midtransTransactionId,
      );

      if (newStatus === row.status) {
        await tx.order.update({
          where: { id: input.orderId },
          data: { paymentStatus: input.transactionStatus },
        });
        logger.info("Webhook Midtrans dicatat tanpa transisi status", {
          orderId: input.orderId,
          transactionId: input.midtransTransactionId,
          transactionStatus: input.transactionStatus,
        });
        return { outcome: "recorded" } as const;
      }

      const ts = new Date();
      const data: Prisma.OrderUncheckedUpdateInput = {
        status: newStatus,
        paymentStatus: input.transactionStatus,
      };
      if (newStatus === "PAID") data.paidAt = ts;
      if (newStatus === "CANCELLED") {
        data.cancelledAt = ts;
        for (const item of items) {
          if (!item.parfumId) continue;
          await restoreStock(tx, item.parfumId, item.quantity, item.parfumName, {
            type: "CANCEL_RESTORE",
            orderId: input.orderId,
            reason: "Order dibatalkan (webhook Midtrans)",
            createdBy: "midtrans",
          });
        }
      }

      await tx.order.update({ where: { id: input.orderId }, data });

      await tx.orderStatusHistory.create({
        data: {
          orderId: input.orderId,
          from: row.status,
          to: newStatus,
          changedBy: "midtrans",
        },
      });

      logger.info("Order ditransisikan via Midtrans webhook", {
        orderId: input.orderId,
        from: row.status,
        to: newStatus,
        transactionId: input.midtransTransactionId,
        transactionStatus: input.transactionStatus,
      });
      return { outcome: "applied", to: newStatus } as const;
    });
  } catch (err) {
    if (classifyWebhookTxError(err) === "duplicate") {
      logger.warn("Webhook Midtrans duplikat (triple-unique) — no-mutate", {
        orderId: input.orderId,
        transactionId: input.midtransTransactionId,
        transactionStatus: input.transactionStatus,
      });
      return { outcome: "duplicate" };
    }
    throw err;
  }
}


export class OrderTransitionError extends Error {
  readonly statusCode: 400 | 409;

  constructor(message: string, statusCode: 400 | 409 = 400) {
    super(message);
    this.name = "OrderTransitionError";
    this.statusCode = statusCode;
  }
}

const MANUAL_PAYMENT_METHODS = new Set(["bank_transfer", "qris"]);
const ONLINE_MANUAL_PAYMENT_ERROR = "Pesanan ONLINE menunggu pembayaran dari Midtrans.";
const POS_MANUAL_PAYMENT_ERROR = "Pelunasan manual hanya tersedia untuk POS transfer bank atau QRIS.";

export async function transitionOrder(
  orderId: string,
  to: OrderStatus,
  changedBy: string | null,
  payment?: { transactionId?: string | null; status?: string | null },
  extra?: { trackingNumber?: string | null; manualPayment?: boolean }
): Promise<OrderDetailResponse> {
  let changed = false;
  const order = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!existing) {
      throw new OrderTransitionError("Pesanan gak ketemu.");
    }

    await setPaymentTransactionIdOnce(tx, orderId, payment?.transactionId);

    if (existing.status === to) {
      if (payment?.status != null) {
        const touched = await tx.order.update({
          where: { id: orderId },
          data: { paymentStatus: payment.status },
          include: { items: true },
        });
        return touched;
      }
      return existing;
    }

    if (!canTransition(existing.status, to)) {
      throw new OrderTransitionError(
        `Gak bisa ubah status pesanan dari ${existing.status} ke ${to}.`
      );
    }

    if (extra?.manualPayment && to === "PAID" && existing.status === "PENDING_PAYMENT") {
      if (existing.channel === "ONLINE") {
        throw new OrderTransitionError(ONLINE_MANUAL_PAYMENT_ERROR, 409);
      }
      if (
        existing.channel !== "POS" ||
        !MANUAL_PAYMENT_METHODS.has(existing.paymentMethod ?? "")
      ) {
        throw new OrderTransitionError(POS_MANUAL_PAYMENT_ERROR, 409);
      }
    }

    const ts = new Date();
    const data: Prisma.OrderUncheckedUpdateInput = { status: to };
    if (to === "PAID") data.paidAt = ts;
    if (to === "PROCESSING") data.processingAt = ts;
    if (to === "SHIPPED") {
      data.shippedAt = ts;
      const tracking = normalizeTrackingNumber(extra?.trackingNumber);
      if (existing.channel === "ONLINE" && !tracking) {
        throw new OrderTransitionError(
          `Nomor resi wajib diisi (1–${TRACKING_NUMBER_MAX_LENGTH} karakter) saat pesanan dikirim.`
        );
      }
      if (tracking) data.trackingNumber = tracking;
    }
    if (to === "COMPLETED") data.completedAt = ts;
    if (to === "CANCELLED") data.cancelledAt = ts;
    if (payment?.status != null) data.paymentStatus = payment.status;

    if (to === "CANCELLED") {
      for (const item of existing.items) {
        if (!item.parfumId) continue;
        await restoreStock(tx, item.parfumId, item.quantity, item.parfumName, {
          type: "CANCEL_RESTORE",
          orderId,
          reason: "Order dibatalkan",
          createdBy: changedBy,
        });
      }
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data,
      include: { items: true },
    });

    await tx.orderStatusHistory.create({
      data: { orderId, from: existing.status, to, changedBy },
    });

    changed = true;
    return updated;
  });

  if (changed) await notifyOrderStatusChange(orderId);

  return toOrderDetailResponse(order);
}

export async function getOrders(userId: string): Promise<OrderListItem[]> {
  const { data } = await listOrders(userId, {
    page: 1,
    limit: ORDER_LIST_MAX_LIMIT,
  });
  return data;
}


export const ORDER_LIST_DEFAULT_LIMIT = 20;
export const ORDER_LIST_MAX_LIMIT = 100;

export type ListOrdersOptions = {
  page?: number;
  limit?: number;
  status?: OrderStatus;
};

export type ListOrdersResult = {
  data: OrderListItem[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export async function listOrders(
  userId: string,
  options: ListOrdersOptions = {}
): Promise<ListOrdersResult> {
  const page = Math.max(1, Math.floor(options.page ?? 1) || 1);
  const rawLimit = Math.floor(options.limit ?? ORDER_LIST_DEFAULT_LIMIT) || ORDER_LIST_DEFAULT_LIMIT;
  const limit = Math.min(
    ORDER_LIST_MAX_LIMIT,
    Math.max(1, rawLimit)
  );

  const where: Prisma.OrderWhereInput = { userId };
  if (options.status) where.status = options.status;

  const [rows, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { items: { select: { quantity: true } } },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    data: rows.map((o) => ({
      id: o.id,
      status: o.status,
      channel: o.channel,
      total: o.total,
      itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
      createdAt: o.createdAt.toISOString(),
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getOrderById(
  id: string,
  userId: string,
  opts: { isAdmin?: boolean } = {},
): Promise<OrderDetailResponse | null> {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" }, select: { from: true, to: true, createdAt: true } },
    },
  });

  if (!order || (order.userId !== userId && !opts.isAdmin)) return null;

  const response = toOrderDetailResponse(order);
  response.timeline = order.statusHistory.map((h) => ({
    status: h.to,
    at: h.createdAt.toISOString(),
  }));
  for (const item of response.items) {
    if (item.weightGramsSnapshot != null) continue;
    const row = order.items.find((r) => r.id === item.id);
    if (!row?.parfumId) continue;
    try {
      const filled = await prisma.$transaction((tx) =>
        fillMissingWeightSnapshot(tx, item.id),
      );
      item.weightGramsSnapshot = filled;
    } catch (err) {
      logger.warn("Lazy-fill snapshot berat gagal", {
        orderItemId: item.id,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return response;
}

export async function countPendingOrders(userId: string): Promise<number> {
  return prisma.order.count({
    where: { userId, status: "PENDING_PAYMENT" },
  });
}


export type GrossVerifyItem = {
  priceAtOrder: number | string;
  quantity: number;
};

export type GrossVerifyVerdict =
  | {
      kind: "match";
      gross: string;
      expected: string;
      shipping: string;
      diff: string;
      tolerance: string;
      lineCount: number;
    }
  | {
      kind: "mismatch";
      gross: string | null;
      expected: string | null;
      shipping: string | null;
      diff: string | null;
      tolerance: string;
      lineCount: number;
      reason: string;
    }
  | { kind: "empty-order"; lineCount: 0 };

type DecimalParts = { units: bigint; scale: number };

function parseDecimalParts(raw: number | string): DecimalParts | null {
  const text = typeof raw === "string" ? raw.trim() : String(raw);
  const m = /^(\d+)(?:\.(\d+))?$/.exec(text);
  if (!m) return null;
  const intPart = m[1] ?? "0";
  const fracPart = m[2] ?? "";
  if (intPart.length + fracPart.length < 1 || intPart.length + fracPart.length > 30) {
    return null;
  }
  return { units: BigInt(`${intPart}${fracPart}`), scale: fracPart.length };
}

function pow10(n: number): bigint {
  let r = BigInt(1);
  for (let i = 0; i < n; i++) r *= BigInt(10);
  return r;
}

function roundPartsToCents(p: DecimalParts): bigint {
  if (p.scale <= 2) return p.units * pow10(2 - p.scale);
  const div = pow10(p.scale);
  return (p.units * BigInt(100) + div / BigInt(2)) / div;
}

function sumExactCents(rows: Array<{ units: bigint; scale: number; qty: number }>): bigint {
  let maxScale = 0;
  for (const r of rows) {
    if (r.scale > maxScale) maxScale = r.scale;
  }
  let total = BigInt(0);
  for (const r of rows) {
    total += r.units * BigInt(r.qty) * pow10(maxScale - r.scale);
  }
  return roundPartsToCents({ units: total, scale: maxScale });
}

export function toleranceForLineCount(lineCount: number): bigint {
  if (lineCount < 1) return BigInt(0);
  const raw = BigInt(50) * BigInt(lineCount);
  return raw < BigInt(100) ? raw : BigInt(100);
}

function formatCents(c: bigint): string {
  const neg = c < BigInt(0);
  const abs = neg ? -c : c;
  const frac = (abs % BigInt(100)).toString().padStart(2, "0");
  return `${neg ? "-" : ""}${(abs / BigInt(100)).toString()}.${frac}`;
}

export function verifyGrossAmount(
  grossRaw: unknown,
  items: GrossVerifyItem[],
  shippingRaw?: number | string | null
): GrossVerifyVerdict {
  const rows: Array<{ units: bigint; scale: number; qty: number }> = [];
  for (const it of items) {
    if (
      typeof it.quantity !== "number" ||
      !Number.isInteger(it.quantity) ||
      it.quantity < 1
    ) {
      continue;
    }
    const parts =
      typeof it.priceAtOrder === "string" || typeof it.priceAtOrder === "number"
        ? parseDecimalParts(it.priceAtOrder)
        : null;
    if (!parts) {
      return {
        kind: "mismatch",
        gross: null,
        expected: null,
        shipping: null,
        diff: null,
        tolerance: formatCents(toleranceForLineCount(rows.length + 1)),
        lineCount: rows.length + 1,
        reason: "snapshot harga item tidak valid",
      };
    }
    rows.push({ units: parts.units, scale: parts.scale, qty: it.quantity });
  }

  if (rows.length < 1) {
    return { kind: "empty-order", lineCount: 0 };
  }

  const shippingParts =
    shippingRaw === null || shippingRaw === undefined
      ? { units: BigInt(0), scale: 0 }
      : typeof shippingRaw === "string" || typeof shippingRaw === "number"
        ? parseDecimalParts(shippingRaw)
        : null;
  const tolerance = toleranceForLineCount(rows.length);
  if (!shippingParts) {
    return {
      kind: "mismatch",
      gross: null,
      expected: null,
      shipping: null,
      diff: null,
      tolerance: formatCents(tolerance),
      lineCount: rows.length,
      reason: "ongkir server tidak valid",
    };
  }
  const shippingC = roundPartsToCents(shippingParts);

  const grossParts =
    typeof grossRaw === "string" || typeof grossRaw === "number"
      ? parseDecimalParts(grossRaw)
      : null;
  if (!grossParts) {
    return {
      kind: "mismatch",
      gross: null,
      expected: formatCents(sumExactCents(rows) + shippingC),
      shipping: formatCents(shippingC),
      diff: null,
      tolerance: formatCents(tolerance),
      lineCount: rows.length,
      reason: "gross_amount tak-terparse",
    };
  }

  const grossC = roundPartsToCents(grossParts);
  const expectedC = sumExactCents(rows) + shippingC;
  const diffC = grossC >= expectedC ? grossC - expectedC : expectedC - grossC;
  if (diffC <= tolerance) {
    return {
      kind: "match",
      gross: formatCents(grossC),
      expected: formatCents(expectedC),
      shipping: formatCents(shippingC),
      diff: formatCents(diffC),
      tolerance: formatCents(tolerance),
      lineCount: rows.length,
    };
  }
  return {
    kind: "mismatch",
    gross: formatCents(grossC),
    expected: formatCents(expectedC),
    shipping: formatCents(shippingC),
    diff: formatCents(diffC),
    tolerance: formatCents(tolerance),
    lineCount: rows.length,
    reason: "selisih melebihi toleransi",
  };
}

