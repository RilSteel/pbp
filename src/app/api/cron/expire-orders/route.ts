import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { restoreStock } from "@/lib/stock-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { createLogger } from "@/lib/logger";
import { getCronSecret } from "@/lib/env";
import { EXPIRE_BATCH_SIZE } from "@/lib/order-expiry";
import { notifyOrderStatusChange } from "@/lib/order-notifications";

const logger = createLogger("cron/expire-orders");


type ExpireCandidate = { id: string; expiresAt: Date };

async function selectExpiredBatch(
  cursor: ExpireCandidate | null,
): Promise<ExpireCandidate[]> {
  if (cursor === null) {
    return prisma.$queryRaw<ExpireCandidate[]>`
      SELECT "id", "expiresAt" FROM "orders"
      WHERE "status" = 'PENDING_PAYMENT'::"order_status" AND "expiresAt" < NOW()
      ORDER BY "expiresAt" ASC, "id" ASC
      LIMIT ${EXPIRE_BATCH_SIZE} FOR UPDATE SKIP LOCKED
    `;
  }
  return prisma.$queryRaw<ExpireCandidate[]>`
    SELECT "id", "expiresAt" FROM "orders"
    WHERE "status" = 'PENDING_PAYMENT'::"order_status" AND "expiresAt" < NOW()
      AND ("expiresAt" > ${cursor.expiresAt}
        OR ("expiresAt" = ${cursor.expiresAt} AND "id" > ${cursor.id}))
    ORDER BY "expiresAt" ASC, "id" ASC
    LIMIT ${EXPIRE_BATCH_SIZE} FOR UPDATE SKIP LOCKED
  `;
}

type ExpireOneResult = "cancelled" | "skipped";

async function expireOneOrder(orderId: string): Promise<ExpireOneResult> {
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string; status: string }>>`
      SELECT "id", "status" FROM "orders" WHERE "id" = ${orderId} FOR UPDATE
    `;
    if (locked.length === 0 || locked[0].status !== "PENDING_PAYMENT") {
      return "skipped" as const;
    }
    const affected = await tx.$executeRaw`
      UPDATE "orders"
      SET "status" = 'CANCELLED'::"order_status",
          "cancelledAt" = NOW(),
          "cancelReason" = 'Kadaluarsa — batas waktu pembayaran lewat.',
          "updatedAt" = NOW()
      WHERE "id" = ${orderId} AND "status" = 'PENDING_PAYMENT'::"order_status"
    `;
    if (affected !== 1) {
      return "skipped" as const;
    }
    const items = await tx.orderItem.findMany({
      where: { orderId },
      select: { parfumId: true, parfumName: true, quantity: true },
    });
    for (const item of items) {
      if (!item.parfumId) continue;
      await restoreStock(tx, item.parfumId, item.quantity, item.parfumName, {
        type: "EXPIRE_RESTORE",
        orderId,
        reason: "Order kedaluwarsa",
        createdBy: "system",
      });
    }
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        from: "PENDING_PAYMENT",
        to: "CANCELLED",
        changedBy: "system",
      },
    });
    return "cancelled" as const;
  });
}

export async function GET(request: NextRequest) {
  const secret = getCronSecret();
  if (!secret) {
    logger.error("CRON_SECRET belum di-set di env — cron expire-orders nonaktif.");
    return NextResponse.json({ error: "Cron tidak dikonfigurasi." }, { status: 500 });
  }

  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const batchId = randomUUID();
  let cursor: ExpireCandidate | null = null;
  let expired = 0;
  let cancelled = 0;
  let failed = 0;
  let batches = 0;

  for (;;) {
    const batch = await selectExpiredBatch(cursor);
    if (batch.length === 0) break;

    let batchCancelled = 0;
    let batchFailed = 0;
    for (const { id } of batch) {
      try {
        const result = await expireOneOrder(id);
        if (result === "cancelled") {
          cancelled += 1;
          batchCancelled += 1;
          await notifyOrderStatusChange(id);
        }
      } catch (err) {
        failed += 1;
        batchFailed += 1;
        logger.error("Cron expire-orders gagal cancel satu order — lanjut batch", {
          batchId,
          orderId: id,
          reason: err instanceof Error ? err.message : String(err),
        });
      }
    }

    expired += batch.length;
    batches += 1;
    cursor = batch[batch.length - 1];
    logger.info("cron/expire-orders batch selesai", {
      batchId,
      batch: batches,
      selected: batch.length,
      cancelled: batchCancelled,
      failed: batchFailed,
    });

    if (batch.length < EXPIRE_BATCH_SIZE) break;
  }

  if (cancelled >= 1) {
    revalidateCatalog();
  }

  logger.info("cron/expire-orders selesai", {
    batchId,
    expired,
    cancelled,
    failed,
    batches,
  });
  return NextResponse.json({ expired, cancelled, failed });
}
