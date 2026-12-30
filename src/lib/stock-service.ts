import type { Prisma, StockMovementType } from "@prisma/client";

type PrismaTransactionClient = Omit<
  Prisma.TransactionClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export class StockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StockError";
  }
}

export type StockMovementMeta = {
  type: StockMovementType;
  orderId?: string;
  reason: string;
  createdBy?: string | null;
};


export async function decrementStock(
  tx: PrismaTransactionClient,
  parfumId: string,
  quantity: number,
  parfumName: string,
  meta: StockMovementMeta
): Promise<{ stockAfter: number }> {
  const updated = await tx.parfum.updateMany({
    where: { id: parfumId, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } },
  });

  if (updated.count === 0) {
    throw new StockError(
      `Stok untuk ${parfumName} habis saat checkout. Kurangi jumlah atau pilih produk lain.`
    );
  }

  const row = await tx.parfum.findUniqueOrThrow({
    where: { id: parfumId },
    select: { stock: true },
  });

  await tx.stockMovement.create({
    data: {
      parfumId,
      parfumName,
      delta: -quantity,
      stockAfter: row.stock,
      type: meta.type,
      reason: meta.reason,
      orderId: meta.orderId ?? null,
      createdBy: meta.createdBy ?? null,
    },
  });

  return { stockAfter: row.stock };
}

export async function restoreStock(
  tx: PrismaTransactionClient,
  parfumId: string,
  quantity: number,
  parfumName: string,
  meta: StockMovementMeta
): Promise<{ stockAfter: number }> {
  const row = await tx.parfum.update({
    where: { id: parfumId },
    data: { stock: { increment: quantity } },
    select: { stock: true },
  });

  await tx.stockMovement.create({
    data: {
      parfumId,
      parfumName,
      delta: quantity,
      stockAfter: row.stock,
      type: meta.type,
      reason: meta.reason,
      orderId: meta.orderId ?? null,
      createdBy: meta.createdBy ?? null,
    },
  });

  return { stockAfter: row.stock };
}

export async function receiveStock(
  tx: PrismaTransactionClient,
  parfumId: string,
  quantity: number,
  purchaseOrderNumber: string,
  goodsReceiptId: string,
  createdBy: string
): Promise<{ stockAfter: number }> {
  const locked = await tx.$queryRaw<{ id: string; name: string; stock: number }[]>`
    SELECT "id", "name", "stock" FROM "parfums" WHERE "id" = ${parfumId} FOR UPDATE
  `;
  if (locked.length === 0) {
    throw new StockError("Parfum tidak ditemukan untuk penerimaan barang.");
  }

  const row = await tx.parfum.update({
    where: { id: parfumId },
    data: { stock: { increment: quantity } },
    select: { stock: true },
  });
  await tx.stockMovement.create({
    data: {
      parfumId,
      parfumName: locked[0].name,
      delta: quantity,
      stockAfter: row.stock,
      type: "PO_RECEIPT",
      reason: `Penerimaan PO ${purchaseOrderNumber}`,
      goodsReceiptId,
      createdBy,
    },
  });

  return { stockAfter: row.stock };
}

export type AdjustStockInput = { delta: number } | { targetStock: number };

export async function adjustStock(
  tx: PrismaTransactionClient,
  parfumId: string,
  input: AdjustStockInput,
  meta: { reason: string; createdBy?: string | null }
): Promise<{ stockAfter: number; delta: number }> {
  const locked = await tx.$queryRaw<{ id: string; name: string; stock: number }[]>`
    SELECT "id", "name", "stock" FROM "parfums" WHERE "id" = ${parfumId} FOR UPDATE
  `;
  if (locked.length === 0) {
    throw new StockError("Parfum tidak ditemukan untuk penyesuaian stok.");
  }
  const current = locked[0].stock;
  const parfumName = locked[0].name;

  const isDeltaMode = "delta" in input;
  const delta = isDeltaMode ? input.delta : input.targetStock - current;
  if (!Number.isInteger(delta) || delta === 0) {
    if (!isDeltaMode && delta === 0) {
      throw new StockError("Stok sudah sama dengan target, tidak ada perubahan.");
    }
    throw new StockError("Delta penyesuaian harus bilangan bulat tidak nol.");
  }
  const stockAfter = current + delta;
  if (stockAfter < 0) {
    throw new StockError(
      `Penyesuaian ditolak: stok ${parfumName} akan negatif (${current} + ${delta}).`
    );
  }

  const row = await tx.parfum.update({
    where: { id: parfumId },
    data: { stock: stockAfter },
    select: { stock: true, name: true },
  });

  await tx.stockMovement.create({
    data: {
      parfumId,
      parfumName: row.name,
      delta,
      stockAfter: row.stock,
      type: "ADJUSTMENT",
      reason: meta.reason,
      createdBy: meta.createdBy ?? null,
    },
  });

  return { stockAfter: row.stock, delta };
}

export async function recordOpeningBalance(
  tx: PrismaTransactionClient,
  parfumId: string,
  parfumName: string,
  stock: number,
  createdBy?: string | null
): Promise<void> {
  await tx.stockMovement.create({
    data: {
      parfumId,
      parfumName,
      delta: stock,
      stockAfter: stock,
      type: "OPENING_BALANCE",
      reason: "Stok awal",
      createdBy: createdBy ?? null,
    },
  });
}
