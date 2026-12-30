import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  setPaymentTransactionIdOnce,
  transitionOrder,
} from "@/lib/order-service";
import { resetDb } from "../helpers/db";

async function buatOrder(tag: string) {
  return prisma.order.create({
    data: {
      id: `tx029-${tag}-${Date.now()}`,
      status: "PENDING_PAYMENT",
      channel: "ONLINE",
      recipientName: "Tx Test",
      subtotal: 100000,
      shippingCost: null,
      total: 100000,
      items: {
        create: {
          parfumName: "Parfum Tx",
          priceAtOrder: 100000,
          quantity: 1,
        },
      },
    },
  });
}

describe("setPaymentTransactionIdOnce — first-write-wins di DB nyata", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("notifikasi pertama mengisi, notifikasi kedua tidak menimpa", async () => {
    const order = await buatOrder("once");
    await prisma.$transaction((tx) =>
      setPaymentTransactionIdOnce(tx, order.id, "tx-pertama")
    );
    await prisma.$transaction((tx) =>
      setPaymentTransactionIdOnce(tx, order.id, "tx-kedua")
    );
    const after = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(after.paymentTransactionId).toBe("tx-pertama");
  });

  it("null/absent tidak menimpa nilai yang sudah ada; order null tetap null", async () => {
    const order = await buatOrder("null");
    await prisma.$transaction((tx) =>
      setPaymentTransactionIdOnce(tx, order.id, "tx-ada")
    );
    for (const bad of [null, undefined, ""]) {
      await prisma.$transaction((tx) =>
        setPaymentTransactionIdOnce(tx, order.id, bad)
      );
    }
    const after = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(after.paymentTransactionId).toBe("tx-ada");

    const kosong = await buatOrder("kosong");
    await prisma.$transaction((tx) =>
      setPaymentTransactionIdOnce(tx, kosong.id, null)
    );
    const tetap = await prisma.order.findUniqueOrThrow({
      where: { id: kosong.id },
    });
    expect(tetap.paymentTransactionId).toBeNull();
  });
});

describe("transitionOrder + patch payment — satu transaksi (Req 5.2)", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("PENDING→PAID mencatat transaction_id + paymentStatus sekaligus", async () => {
    const order = await buatOrder("paid");
    const paid = await transitionOrder(order.id, "PAID", "midtrans", {
      transactionId: "tx-settle-1",
      status: "settlement",
    });
    expect(paid.status).toBe("PAID");
    const row = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(row.paymentTransactionId).toBe("tx-settle-1");
    expect(row.paymentStatus).toBe("settlement");
    expect(row.paidAt).not.toBeNull();
  });

  it("notifikasi kedua: transaction_id lama dipertahankan, paymentStatus ikut terbaru", async () => {
    const order = await buatOrder("repeat");
    await transitionOrder(order.id, "PAID", "midtrans", {
      transactionId: "tx-awal",
      status: "settlement",
    });
    const historyBefore = await prisma.orderStatusHistory.count({
      where: { orderId: order.id },
    });
    await transitionOrder(order.id, "PAID", "midtrans", {
      transactionId: "tx-kedua-beda",
      status: "settlement",
    });
    const row = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(row.paymentTransactionId).toBe("tx-awal");
    expect(row.paymentStatus).toBe("settlement");
    expect(
      await prisma.orderStatusHistory.count({ where: { orderId: order.id } })
    ).toBe(historyBefore);
  });

  it("tanpa patch payment: kolom tetap null (tidak ada tulis hantu)", async () => {
    const order = await buatOrder("nopatch");
    await transitionOrder(order.id, "PAID", "midtrans");
    const row = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(row.paymentTransactionId).toBeNull();
    expect(row.paymentStatus).toBeNull();
  });
});
