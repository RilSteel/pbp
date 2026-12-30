import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: { cart: { findUnique: vi.fn() }, $transaction: vi.fn() },
}));
vi.mock("@/lib/stock-service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stock-service")>();
  return { ...actual, decrementStock: vi.fn(actual.decrementStock) };
});
vi.mock("@/lib/shipping-service", () => ({
  fetchCost: vi.fn(), ShippingError: class extends Error {},
}));
vi.mock("@/lib/midtrans-service", () => ({ mapMidtransStatusToOrderStatus: vi.fn() }));
vi.mock("@/lib/env", () => ({ getRajaOngkirOriginId: vi.fn() }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: vi.fn() }));
vi.mock("@/lib/order-notifications", () => ({ notifyOrderStatusChange: vi.fn() }));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ error: vi.fn() }) }));

import { prisma } from "@/lib/prisma";
import { createOrder } from "@/lib/order-service";
import { ORDER_PAYMENT_LIMIT_HOURS } from "@/lib/order-status";
import { decrementStock } from "@/lib/stock-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { notifyOrderStatusChange } from "@/lib/order-notifications";

const NOW = new Date("2026-10-19T12:00:00.000Z");
const cart = {
  id: "cart-1",
  items: [1, 2].map((n) => ({
    quantity: n,
    parfum: { id: `parfum-${n}`, name: `Parfum ${n}`, price: 100000, stock: 10, weightGram: 1000 },
  })),
};
const events: string[] = [];
const tx = {
  $queryRaw: vi.fn(),
  cart: { findUnique: vi.fn() },
  user: { findUnique: vi.fn() },
  order: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  parfum: { updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
  stockMovement: { create: vi.fn() },
  orderStatusHistory: { create: vi.fn() },
  cartItem: { deleteMany: vi.fn() },
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  events.length = 0;
  vi.mocked(prisma.cart.findUnique).mockResolvedValue(cart as never);
  tx.$queryRaw.mockResolvedValue([{ id: cart.id }]);
  tx.cart.findUnique.mockResolvedValue(cart);
  tx.user.findUnique.mockResolvedValue({ email: "cashier@example.test" });
  tx.order.findUnique.mockResolvedValue(null);
  tx.order.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
    events.push("create");
    return {
      ...data, id: "order-1", status: data.status ?? "PENDING_PAYMENT", createdAt: NOW,
      items: cart.items.map(({ parfum, quantity }) => ({
        id: parfum.id, parfumId: parfum.id, parfumName: parfum.name,
        priceAtOrder: parfum.price, quantity, weightGramsSnapshot: parfum.weightGram,
      })),
    };
  });
  tx.parfum.updateMany.mockResolvedValue({ count: 1 });
  tx.parfum.findUniqueOrThrow.mockResolvedValue({ stock: 8 });
  tx.stockMovement.create.mockImplementation(async () => { events.push("sale"); });
  tx.orderStatusHistory.create.mockImplementation(async () => { events.push("history"); });
  tx.cartItem.deleteMany.mockImplementation(async () => { events.push("empty-cart"); });
  vi.mocked(prisma.$transaction).mockImplementation((async (callback: (client: typeof tx) => Promise<unknown>) => {
    events.push("begin");
    const result = await callback(tx);
    events.push("commit");
    return result;
  }) as never);
  vi.mocked(revalidateCatalog).mockImplementation(() => { events.push("revalidate"); });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("createOrder POS cash — one transaction", () => {
  it.each(["cash", undefined])("creates PAID with ordered history, one SALE per item (method=%s)", async (paymentMethod) => {
    const order = await createOrder("cashier-1", { channel: "POS", paymentMethod, recipientName: "Buyer" }, "key-1");

    expect(order).toMatchObject({
      status: "PAID", paidAt: "2026-10-19T12:00:00.001Z", expiresAt: null,
      paymentStatus: null, paymentTransactionId: null, paymentMethod: "cash",
    });
    const data = tx.order.create.mock.calls[0][0].data;
    expect(data.idempotencyKeyExpiresAt).toEqual(new Date(NOW.getTime() + 24 * 60 * 60 * 1000));
    expect(data.paymentTransactionId).toBeUndefined();
    expect(data.paymentStatus).toBeUndefined();
    expect(tx.orderStatusHistory.create.mock.calls.map(([args]) => args.data)).toEqual([
      { orderId: "order-1", from: null, to: "PENDING_PAYMENT", changedBy: "cashier-1", createdAt: NOW },
      { orderId: "order-1", from: "PENDING_PAYMENT", to: "PAID", changedBy: "cashier-1", createdAt: data.paidAt },
    ]);
    expect((data.paidAt as Date).getTime()).toBe(NOW.getTime() + 1);
    expect(decrementStock).toHaveBeenCalledTimes(cart.items.length);
    expect(tx.parfum.updateMany).toHaveBeenCalledTimes(cart.items.length);
    expect(tx.stockMovement.create).toHaveBeenCalledTimes(cart.items.length);
    for (const [index, { parfum, quantity }] of cart.items.entries()) {
      expect(decrementStock).toHaveBeenNthCalledWith(index + 1, tx, parfum.id, quantity, parfum.name, {
        type: "SALE", orderId: "order-1", reason: "Checkout POS", createdBy: "cashier-1",
      });
      expect(tx.parfum.updateMany).toHaveBeenNthCalledWith(index + 1, {
        where: { id: parfum.id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } },
      });
      expect(tx.stockMovement.create).toHaveBeenNthCalledWith(index + 1, { data: expect.objectContaining({
        parfumId: parfum.id, delta: -quantity, type: "SALE", orderId: "order-1", createdBy: "cashier-1",
      }) });
    }
    expect(tx.cartItem.deleteMany).toHaveBeenCalledExactlyOnceWith({ where: { cartId: cart.id } });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.order.update).not.toHaveBeenCalled();
    expect(notifyOrderStatusChange).not.toHaveBeenCalled();
    expect(events).toEqual(["begin", "create", "sale", "sale", "history", "history", "empty-cart", "commit", "revalidate"]);
  });

  it.each(["stock", "history", "cart", "commit"])("propagates %s failure without post-commit effects", async (stage) => {
    const failure = new Error(`${stage} failed`);
    if (stage === "stock") vi.mocked(decrementStock).mockRejectedValueOnce(failure);
    if (stage === "history") tx.orderStatusHistory.create.mockResolvedValueOnce(undefined).mockRejectedValueOnce(failure);
    if (stage === "cart") tx.cartItem.deleteMany.mockRejectedValueOnce(failure);
    if (stage === "commit") {
      vi.mocked(prisma.$transaction).mockImplementationOnce((async (callback: (client: typeof tx) => Promise<unknown>) => {
        await callback(tx);
        throw failure;
      }) as never);
    }
    await expect(createOrder("cashier-1", { channel: "POS", recipientName: "Buyer" })).rejects.toBe(failure);
    expect(events).not.toContain("commit");
    expect(revalidateCatalog).not.toHaveBeenCalled();
    expect(notifyOrderStatusChange).not.toHaveBeenCalled();
  });

  it.each([
    { channel: "ONLINE", paymentMethod: "midtrans", hours: ORDER_PAYMENT_LIMIT_HOURS },
    { channel: "ONLINE", paymentMethod: "cash", hours: ORDER_PAYMENT_LIMIT_HOURS },
    { channel: undefined, paymentMethod: undefined, hours: ORDER_PAYMENT_LIMIT_HOURS },
    { channel: undefined, paymentMethod: "midtrans", hours: ORDER_PAYMENT_LIMIT_HOURS },
    { channel: "POS", paymentMethod: "bank_transfer", hours: 2 },
    { channel: "POS", paymentMethod: "qris", hours: 2 },
    { channel: "POS", paymentMethod: "midtrans", hours: 2 },
  ] as const)("preserves pending creation for $channel/$paymentMethod", async ({ channel, paymentMethod, hours }) => {
    const order = await createOrder("buyer-1", { channel, paymentMethod, recipientName: "Buyer" });
    expect(order).toMatchObject({
      status: "PENDING_PAYMENT", paidAt: null,
      expiresAt: new Date(NOW.getTime() + hours * 60 * 60 * 1000).toISOString(),
    });
    expect(tx.orderStatusHistory.create).toHaveBeenCalledExactlyOnceWith({
      data: { orderId: "order-1", from: null, to: "PENDING_PAYMENT", changedBy: "buyer-1" },
    });
    expect(notifyOrderStatusChange).not.toHaveBeenCalled();
  });

  it("replays an existing order within TTL without new stock, history or invalidation", async () => {
    await createOrder("cashier-1", { channel: "POS", recipientName: "Buyer" }, "key-1");
    const existing = await tx.order.create.mock.results[0].value;
    vi.clearAllMocks();
    tx.order.findUnique.mockResolvedValue(existing);

    const replay = await createOrder("cashier-1", { channel: "POS", recipientName: "Buyer" }, "key-1");
    expect(replay).toMatchObject({ id: "order-1", status: "PAID", paidAt: "2026-10-19T12:00:00.001Z" });
    expect(tx.order.create).not.toHaveBeenCalled();
    expect(decrementStock).not.toHaveBeenCalled();
    expect(tx.orderStatusHistory.create).not.toHaveBeenCalled();
    expect(tx.cartItem.deleteMany).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });
});
