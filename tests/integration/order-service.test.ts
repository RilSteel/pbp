import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  createOrder,
  transitionOrder,
  CheckoutError,
  OrderTransitionError,
  getOrders,
  getOrderById,
  countPendingOrders,
} from "@/lib/order-service";
import { resetDb, seedProduct, buildAddressInput, unique } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));


describe("order-service.createOrder", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("berhasil membuat order PENDING_PAYMENT, mengurang stok, membersihkan cart, dan mencatat history", async () => {
    const { user, parfum, cart } = await seedProduct({ price: 150000, stock: 10, quantity: 2 });

    const order = await createOrder(user.id, buildAddressInput());

    expect(order.status).toBe("PENDING_PAYMENT");
    expect(order.subtotal).toBe(300000);
    expect(order.total).toBe(300000);
    expect(order.items).toHaveLength(1);
    expect(order.items[0].priceAtOrder).toBe(150000);
    expect(order.items[0].quantity).toBe(2);
    expect(order.recipientName).toBe("Budi Santoso");

    expect(order.expiresAt).not.toBeNull();
    const diffMs = new Date(order.expiresAt!).getTime() - Date.now();
    expect(diffMs).toBeGreaterThan(23 * 60 * 60 * 1000);
    expect(diffMs).toBeLessThan(25 * 60 * 60 * 1000);

    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(8);

    const cartItems = await prisma.cartItem.count({ where: { cartId: cart.id } });
    expect(cartItems).toBe(0);

    const history = await prisma.orderStatusHistory.findMany({ where: { orderId: order.id } });
    expect(history).toHaveLength(1);
    expect(history[0].to).toBe("PENDING_PAYMENT");
    expect(history[0].from).toBeNull();
  });

  it("menolak checkout dengan keranjang kosong", async () => {
    const { user } = await seedProduct({ quantity: 0 });

    await expect(createOrder(user.id, buildAddressInput())).rejects.toThrow(CheckoutError);
    await expect(createOrder(user.id, buildAddressInput())).rejects.toThrow(/keranjang kosong/i);
  });

  it("menolak checkout kalau ada parfum tanpa harga", async () => {
    const { user, parfum } = await seedProduct({ price: null, quantity: 1 });

    const promise = createOrder(user.id, buildAddressInput());
    await expect(promise).rejects.toThrow(CheckoutError);
    await expect(promise).rejects.toThrow(/harga belum diisi/i);

    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(10);
  });

  it("menolak checkout kalau stok tidak cukup, dan tidak mengubah stok", async () => {
    const { user, parfum } = await seedProduct({ stock: 2, quantity: 5 });

    const promise = createOrder(user.id, buildAddressInput());
    await expect(promise).rejects.toThrow(CheckoutError);
    await expect(promise).rejects.toThrow(/stok tidak cukup/i);

    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(2);
  });

  it("idempotent: idempotency key yang sama tidak membuat order ganda / stok ganda", async () => {
    const { user } = await seedProduct({ stock: 10, quantity: 2 });

    const key = crypto.randomUUID();
    const first = await createOrder(user.id, buildAddressInput(), key);
    const second = await createOrder(user.id, buildAddressInput(), key);

    expect(second.id).toBe(first.id);
    const totalOrders = await prisma.order.count({ where: { userId: user.id } });
    expect(totalOrders).toBe(1);

    const parfum = await prisma.parfum.findFirstOrThrow();
    expect(parfum.stock).toBe(8);
  });

  it("dua checkout bersamaan di cart yang sama hanya menghasilkan SATU order", async () => {
    const { user, parfum } = await seedProduct({ stock: 10, quantity: 1 });

    const [a, b] = await Promise.allSettled([
      createOrder(user.id, buildAddressInput()),
      createOrder(user.id, buildAddressInput()),
    ]);

    const orders = await prisma.order.count({ where: { userId: user.id } });
    expect(orders).toBe(1);
    expect([a.status, b.status].filter((s) => s === "fulfilled")).toHaveLength(1);

    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(9);
  });

  it("overselling impossible: stok 1 dikejar dua user → satu sukses, stok tak pernah negatif", async () => {
    const { parfum } = await seedProduct({ quantity: 0 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { stock: 1 } });

    async function makeBuyer() {
      const u = await prisma.user.create({ data: { email: `${crypto.randomUUID()}@test.dev` } });
      const c = await prisma.cart.create({ data: { userId: u.id } });
      await prisma.cartItem.create({ data: { cartId: c.id, parfumId: parfum.id, quantity: 1 } });
      return u;
    }
    const userA = await makeBuyer();
    const userB = await makeBuyer();

    const [resA, resB] = await Promise.allSettled([
      createOrder(userA.id, buildAddressInput()),
      createOrder(userB.id, buildAddressInput()),
    ]);
    const fulfilled = [resA, resB].filter((r) => r.status === "fulfilled");
    expect(fulfilled).toHaveLength(1);

    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(0);
  });

  it("multi-item: checkout gagal total kalau 1 parfum stok habis, stok parfum lain TIDAK berubah (rollback atomik)", async () => {
    const user = await prisma.user.create({
      data: { email: `${unique("user")}@test.dev`, name: "User Test" },
    });

    const brand = await prisma.brand.create({
      data: { name: unique("Brand"), slug: unique("brand") },
    });

    const parfumA = await prisma.parfum.create({
      data: {
        name: unique("Parfum A"),
        slug: unique("parfum-a"),
        brandId: brand.id,
        rating: 0,
        longevityLabel: "Sedang (5–8 jam)",
        emoji: "🧴",
        bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
        concentration: "Eau de Parfum (EDP): 10–20%",
        sillage: "Sedang",
        gender: "UNISEX",
        description: "Parfum A.",
        price: 150000,
        volume: 100,
        stock: 5,
      },
    });

    const parfumB = await prisma.parfum.create({
      data: {
        name: unique("Parfum B"),
        slug: unique("parfum-b"),
        brandId: brand.id,
        rating: 0,
        longevityLabel: "Sedang (5–8 jam)",
        emoji: "🧴",
        bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
        concentration: "Eau de Parfum (EDP): 10–20%",
        sillage: "Sedang",
        gender: "UNISEX",
        description: "Parfum B.",
        price: 200000,
        volume: 100,
        stock: 1,
      },
    });

    const cart = await prisma.cart.create({ data: { userId: user.id } });
    await prisma.cartItem.create({
      data: { cartId: cart.id, parfumId: parfumA.id, quantity: 2 },
    });
    await prisma.cartItem.create({
      data: { cartId: cart.id, parfumId: parfumB.id, quantity: 2 },
    });

    await expect(createOrder(user.id, buildAddressInput())).rejects.toThrow(CheckoutError);

    const afterA = await prisma.parfum.findUniqueOrThrow({ where: { id: parfumA.id } });
    expect(afterA.stock).toBe(5);

    const afterB = await prisma.parfum.findUniqueOrThrow({ where: { id: parfumB.id } });
    expect(afterB.stock).toBe(1);

    const orderCount = await prisma.order.count({ where: { userId: user.id } });
    expect(orderCount).toBe(0);
  });
});

describe("order-service.countPendingOrders", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("menghitung order PENDING_PAYMENT aktif per user", async () => {
    const { user } = await seedProduct({ quantity: 1 });
    await createOrder(user.id, buildAddressInput());
    expect(await countPendingOrders(user.id)).toBe(1);
  });
});

describe("order-service.transitionOrder", () => {
  beforeEach(async () => {
    await resetDb();
  });

  async function createPendingOrder(stock = 10) {
    const { user, parfum } = await seedProduct({ stock, quantity: 1 });
    const order = await createOrder(user.id, buildAddressInput());
    return { user, parfum, order };
  }

  it("menolak order yang tidak ada", async () => {
    await expect(
      transitionOrder(crypto.randomUUID(), "CANCELLED", "system")
    ).rejects.toThrow(OrderTransitionError);
  });

  it("menolak transisi ilegal PENDING_PAYMENT → SHIPPED", async () => {
    const { order, parfum } = await createPendingOrder();

    const promise = transitionOrder(order.id, "SHIPPED", "admin-x");
    await expect(promise).rejects.toThrow(OrderTransitionError);

    const after = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(after.status).toBe("PENDING_PAYMENT");
    const history = await prisma.orderStatusHistory.count({ where: { orderId: order.id } });
    expect(history).toBe(1);
    const p = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(p.stock).toBe(9);
  });

  it("PENDING_PAYMENT → PAID mengisi paidAt dan mencatat history dengan changedBy", async () => {
    const { order } = await createPendingOrder();

    const updated = await transitionOrder(order.id, "PAID", "admin-x");
    expect(updated.status).toBe("PAID");
    expect(updated.paidAt).not.toBeNull();
    expect(updated.cancelledAt).toBeNull();

    const history = await prisma.orderStatusHistory.findFirstOrThrow({
      where: { orderId: order.id, to: "PAID" },
    });
    expect(history.from).toBe("PENDING_PAYMENT");
    expect(history.changedBy).toBe("admin-x");
  });

  it("CANCELLED mengembalikan stok, dan panggilan ulang idempotent tidak double-restore", async () => {
    const { order, parfum } = await createPendingOrder();

    await transitionOrder(order.id, "CANCELLED", "system");
    let stockAfter = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(stockAfter.stock).toBe(10);

    await transitionOrder(order.id, "CANCELLED", "system");
    stockAfter = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(stockAfter.stock).toBe(10);

    const orderAfter = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(orderAfter.cancelledAt).not.toBeNull();
  });

  it("PAID → CANCELLED juga mengembalikan stok", async () => {
    const { order, parfum } = await createPendingOrder();
    await transitionOrder(order.id, "PAID", "admin-x");
    await transitionOrder(order.id, "CANCELLED", "admin-x");

    const p = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(p.stock).toBe(10);
  });

  it("perjalanan lengkap PENDING → PAID → PROCESSING → SHIPPED → COMPLETED mencatat 5 history", async () => {
    const { order } = await createPendingOrder();

    await transitionOrder(order.id, "PAID", "admin-x");
    await transitionOrder(order.id, "PROCESSING", "admin-x");
    await transitionOrder(order.id, "SHIPPED", "admin-x", undefined, { trackingNumber: "JNE001" });
    const done = await transitionOrder(order.id, "COMPLETED", "admin-x");
    expect(done.status).toBe("COMPLETED");

    const history = await prisma.orderStatusHistory.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: "asc" },
    });
    expect(history.map((h) => h.to)).toEqual([
      "PENDING_PAYMENT",
      "PAID",
      "PROCESSING",
      "SHIPPED",
      "COMPLETED",
    ]);
  });

  it("status terminal COMPLETED tidak bisa dibatalkan", async () => {
    const { order } = await createPendingOrder();
    await transitionOrder(order.id, "PAID", "admin-x");
    await transitionOrder(order.id, "PROCESSING", "admin-x");
    await transitionOrder(order.id, "SHIPPED", "admin-x", undefined, { trackingNumber: "JNE001" });
    await transitionOrder(order.id, "COMPLETED", "admin-x");

    await expect(transitionOrder(order.id, "CANCELLED", "admin-x")).rejects.toThrow(
      OrderTransitionError
    );
  });
});

describe("order-service.getOrders & getOrderById", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("getOrders hanya mengembalikan order user sendiri", async () => {
    const { user } = await seedProduct({ quantity: 1 });
    const other = await seedProduct({ quantity: 1 });

    await createOrder(user.id, buildAddressInput());
    await createOrder(other.user.id, buildAddressInput());

    const orders = await getOrders(user.id);
    expect(orders).toHaveLength(1);
  });

  it("getOrderById menolak akses order milik user lain", async () => {
    const { user } = await seedProduct({ quantity: 1 });
    const other = await seedProduct({ quantity: 0 });
    const order = await createOrder(user.id, buildAddressInput());

    expect(await getOrderById(order.id, other.user.id)).toBeNull();
    expect((await getOrderById(order.id, user.id))?.id).toBe(order.id);
  });
});