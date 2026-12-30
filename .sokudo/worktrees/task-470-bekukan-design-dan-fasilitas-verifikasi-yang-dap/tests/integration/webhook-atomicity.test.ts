import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { processMidtransNotification } from "@/lib/order-service";
import { resetDb, seedProduct } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));


async function buatOrderSiapWebhook(
  opts: {
    stock?: number;
    price?: number;
    quantity?: number;
    shippingCost?: number | null;
  } = {},
) {
  const { parfum } = await seedProduct({
    stock: opts.stock ?? 10,
    price: opts.price ?? 100000,
    quantity: 0,
  });
  const qty = opts.quantity ?? 2;
  const price = opts.price ?? 100000;
  const shipping = opts.shippingCost ?? null;
  const order = await prisma.order.create({
    data: {
      status: "PENDING_PAYMENT",
      channel: "ONLINE",
      recipientName: "Webhook Test",
      subtotal: price * qty,
      shippingCost: shipping,
      total: price * qty + (shipping ?? 0),
      paymentMethod: "midtrans",
      paymentStatus: "pending",
      items: {
        create: {
          parfumId: parfum.id,
          parfumName: parfum.name,
          priceAtOrder: price,
          quantity: qty,
        },
      },
    },
  });
  return { order, parfum, gross: String(price * qty + (shipping ?? 0)) };
}

describe("processMidtransNotification — satu transaksi atomik", () => {
  beforeEach(async () => {
    await resetDb();
    const silent = () => {};
    vi.spyOn(console, "warn").mockImplementation(silent);
    vi.spyOn(console, "error").mockImplementation(silent);
    vi.spyOn(console, "log").mockImplementation(silent);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("settlement valid: PENDING→PAID + 1 log + 1 history + jejak transaction_id", async () => {
    const { order, gross } = await buatOrderSiapWebhook();
    const out = await processMidtransNotification({
      orderId: order.id,
      midtransTransactionId: "tx-settle-1",
      transactionStatus: "settlement",
      grossAmount: gross,
    });
    expect(out.outcome).toBe("applied");
    const after = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(after.status).toBe("PAID");
    expect(after.paymentTransactionId).toBe("tx-settle-1");
    expect(after.paymentStatus).toBe("settlement");
    expect(after.paidAt).not.toBeNull();
    expect(
      await prisma.paymentLog.count({ where: { orderId: order.id } }),
    ).toBe(1);
    expect(
      await prisma.orderStatusHistory.count({ where: { orderId: order.id } }),
    ).toBe(1);
    const infoLogged = (
      console.log as unknown as { mock: { calls: unknown[][] } }
    ).mock.calls
      .map((c) => String(c[0]))
      .join("\n");
    expect(infoLogged).toContain("terverifikasi");
    expect(infoLogged).toContain(order.id);
  });

  it("retry settlement duplikat KONKUREN (triple sama): tepat satu mutasi", async () => {
    const { order, gross } = await buatOrderSiapWebhook();
    const input = {
      orderId: order.id,
      midtransTransactionId: "tx-duplikat",
      transactionStatus: "settlement",
      grossAmount: gross,
    };
    const [a, b] = await Promise.all([
      processMidtransNotification(input),
      processMidtransNotification(input),
    ]);
    const outcomes = [a.outcome, b.outcome].sort();
    expect(outcomes[0]).toBe("applied");
    expect(["duplicate", "final-noop"]).toContain(outcomes[1]);
    expect(
      await prisma.orderStatusHistory.count({ where: { orderId: order.id } }),
    ).toBe(1);
    expect(
      await prisma.paymentLog.count({ where: { orderId: order.id } }),
    ).toBe(1);
    const after = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(after.status).toBe("PAID");
    expect(after.paymentTransactionId).toBe("tx-duplikat");
  });

  it("notifikasi pending ganda KONKUREN (jalur non-transisi): satu recorded + satu duplicate P2002", async () => {
    const { order, gross } = await buatOrderSiapWebhook();
    const input = {
      orderId: order.id,
      midtransTransactionId: "tx-pending-sama",
      transactionStatus: "pending",
      grossAmount: gross,
    };
    const [a, b] = await Promise.all([
      processMidtransNotification(input),
      processMidtransNotification(input),
    ]);
    const outcomes = [a.outcome, b.outcome].sort();
    expect(outcomes).toEqual(["duplicate", "recorded"]);
    expect(
      await prisma.paymentLog.count({ where: { orderId: order.id } }),
    ).toBe(1);
    expect(
      await prisma.orderStatusHistory.count({ where: { orderId: order.id } }),
    ).toBe(0);
    const after = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(after.status).toBe("PENDING_PAYMENT");
    expect(after.paymentTransactionId).toBe("tx-pending-sama");
  });

  it("capture + settlement untuk order SAMA: stok decrement TEPAT 1× (milik checkout)", async () => {
    const { user, parfum, cart } = await seedProduct({
      stock: 10,
      price: 50000,
      quantity: 0,
    });
    await prisma.cartItem.create({
      data: { cartId: cart.id, parfumId: parfum.id, quantity: 2 },
    });
    const { createOrder } = await import("@/lib/order-service");
    const created = await createOrder(user.id, {
      recipientName: "Cap Test",
      paymentMethod: "midtrans",
    });
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } }))
        .stock,
    ).toBe(8);

    const gross = String(50000 * 2);
    const cap = await processMidtransNotification({
      orderId: created.id,
      midtransTransactionId: "tx-cap-1",
      transactionStatus: "capture",
      grossAmount: gross,
      fraudStatus: "accept",
    });
    expect(cap.outcome).toBe("applied");
    const settle = await processMidtransNotification({
      orderId: created.id,
      midtransTransactionId: "tx-settle-2",
      transactionStatus: "settlement",
      grossAmount: gross,
      fraudStatus: "accept",
    });
    expect(["duplicate", "final-noop"]).toContain(settle.outcome);
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } }))
        .stock,
    ).toBe(8);
    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: created.id } }))
        .status,
    ).toBe("PAID");
    expect(
      await prisma.paymentLog.count({ where: { orderId: created.id } }),
    ).toBe(1);
  });

  it("order sudah final (PAID) + notifikasi expire: final-noop tanpa tulis apa pun", async () => {
    const { order, parfum, gross } = await buatOrderSiapWebhook();
    await processMidtransNotification({
      orderId: order.id,
      midtransTransactionId: "tx-awal",
      transactionStatus: "settlement",
      grossAmount: gross,
    });
    const stockSebelum = (
      await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })
    ).stock;
    const out = await processMidtransNotification({
      orderId: order.id,
      midtransTransactionId: "tx-expire-lambat",
      transactionStatus: "expire",
      grossAmount: gross,
    });
    expect(out.outcome).toBe("final-noop");
    expect(
      await prisma.paymentLog.count({ where: { orderId: order.id } }),
    ).toBe(1);
    expect(
      await prisma.orderStatusHistory.count({ where: { orderId: order.id } }),
    ).toBe(1);
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } }))
        .stock,
    ).toBe(stockSebelum);
    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: order.id } }))
        .status,
    ).toBe("PAID");
  });

  it("gross_amount palsu: mismatch, no-mutate (tanpa log, tanpa transisi)", async () => {
    const { order } = await buatOrderSiapWebhook({ price: 100000 });
    const out = await processMidtransNotification({
      orderId: order.id,
      midtransTransactionId: "tx-palsu",
      transactionStatus: "settlement",
      grossAmount: "1",
    });
    expect(out.outcome).toBe("gross-mismatch");
    expect(
      await prisma.paymentLog.count({ where: { orderId: order.id } }),
    ).toBe(0);
    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: order.id } }))
        .status,
    ).toBe("PENDING_PAYMENT");
    const warnLogged = (
      console.warn as unknown as { mock: { calls: unknown[][] } }
    ).mock.calls
      .map((c) => String(c[0]))
      .join("\n");
    expect(warnLogged).toContain("mismatch");
    expect(warnLogged).toContain(order.id);
  });

  it("order tanpa item: empty-order (invariant, route: 500)", async () => {
    const order = await prisma.order.create({
      data: {
        status: "PENDING_PAYMENT",
        channel: "ONLINE",
        recipientName: "Kosong",
        subtotal: 0,
        shippingCost: null,
        total: 0,
      },
    });
    const out = await processMidtransNotification({
      orderId: order.id,
      midtransTransactionId: "tx-kosong",
      transactionStatus: "settlement",
      grossAmount: "0",
    });
    expect(out.outcome).toBe("empty-order");
    expect(
      await prisma.paymentLog.count({ where: { orderId: order.id } }),
    ).toBe(0);
    const errorLogged = (
      console.error as unknown as { mock: { calls: unknown[][] } }
    ).mock.calls
      .map((c) => String(c[0]))
      .join("\n");
    expect(errorLogged).toContain("tanpa item");
  });

  it("order tidak ada: not-found (route: 404)", async () => {
    const out = await processMidtransNotification({
      orderId: "order-tidak-ada-xyz",
      midtransTransactionId: "tx-x",
      transactionStatus: "settlement",
      grossAmount: "100000",
    });
    expect(out.outcome).toBe("not-found");
  });
});
