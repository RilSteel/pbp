import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  createOrder,
  getOrderById,
  fillMissingWeightSnapshot,
  CheckoutError,
} from "@/lib/order-service";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));


const ORIGIN = "1";

function mockCostFetch(
  options: Array<{ service: string; cost: number }>,
  code = 200,
  httpStatus = 200,
) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(
      JSON.stringify({
        meta: { code, status: code === 200 ? "success" : "error" },
        data: options.map((o) => ({
          name: "JNE",
          code: "jne",
          service: o.service,
          description: "desc",
          cost: o.cost,
          etd: "2-3",
        })),
      }),
      { status: httpStatus },
    ),
  );
}

describe("order-service verifikasi ongkir server-side", () => {
  beforeEach(async () => {
    await resetDb();
    vi.restoreAllMocks();
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    vi.stubEnv("RAJAONGKIR_ORIGIN_ID", ORIGIN);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("klaim jujur cocok fresh-fetch: total = subtotal + shippingServer", async () => {
    const { user, parfum } = await seedProduct({ price: 150000, stock: 10, quantity: 2 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 1000 } });
    mockCostFetch([{ service: "REG", cost: 12000 }]);

    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      shippingCost: 12000,
      destinationId: "123",
      courier: "jne",
      service: "REG",
    });

    expect(order.shippingCost).toBe(12000);
    expect(order.subtotal).toBe(300000);
    expect(order.total).toBe(312000);
    expect(order.items[0].weightGramsSnapshot).toBe(1000);
    const row = await prisma.orderItem.findFirstOrThrow({ where: { orderId: order.id } });
    expect(row.weightGramsSnapshot).toBe(1000);
  });

  it("klaim tamper (Rp1) vs fresh 12000 → 400 tanpa order (TASK-005)", async () => {
    const { user, parfum } = await seedProduct({ price: 150000, stock: 10, quantity: 2 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 1000 } });
    mockCostFetch([{ service: "REG", cost: 12000 }]);

    await expect(
      createOrder(user.id, {
        ...buildAddressInput(),
        shippingCost: 1,
        destinationId: "123",
        courier: "jne",
        service: "REG",
      }),
    ).rejects.toThrow(/Ongkir tidak sesuai/);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });

  it("service mismatch case-sensitive → 400 tanpa order", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 500 } });
    mockCostFetch([{ service: "REG", cost: 12000 }]);

    await expect(
      createOrder(user.id, {
        ...buildAddressInput(),
        shippingCost: 12000,
        destinationId: "123",
        courier: "jne",
        service: "reg",
      }),
    ).rejects.toThrow(CheckoutError);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });

  it("upstream timeout/5xx → 502 tanpa order, tanpa fallback client (TASK-005)", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new DOMException("timeout", "TimeoutError"));

    const err = await createOrder(user.id, {
      ...buildAddressInput(),
      shippingCost: 12000,
      destinationId: "123",
      courier: "jne",
      service: "REG",
    }).catch((e) => e);
    expect(err).not.toBeInstanceOf(CheckoutError);
    expect((err as { status?: number }).status).toBe(502);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });

  it("tanpa info destinasi: order tetap dibuat tanpa ongkir (total = subtotal)", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const order = await createOrder(user.id, buildAddressInput());
    expect(order.shippingCost).toBeNull();
    expect(order.total).toBe(100000);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("snapshot beku: ubah berat katalog setelah checkout tidak mengubah snapshot", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 1000 } });
    mockCostFetch([{ service: "REG", cost: 12000 }]);

    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      shippingCost: 12000,
      destinationId: "123",
      courier: "jne",
      service: "REG",
    });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 2500 } });

    const reread = await getOrderById(order.id, user.id);
    expect(reread?.items[0].weightGramsSnapshot).toBe(1000);
  });

  it("null lazy-fill konkuren (2 worker) → snapshot IDENTIK", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 750 } });
    mockCostFetch([{ service: "REG", cost: 12000 }]);

    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      shippingCost: 12000,
      destinationId: "123",
      courier: "jne",
      service: "REG",
    });
    const itemId = order.items[0].id;
    await prisma.$executeRaw`UPDATE "order_items" SET "weightGramsSnapshot" = NULL WHERE "id" = ${itemId}`;

    const [a, b] = await Promise.all([
      prisma.$transaction((tx) => fillMissingWeightSnapshot(tx, itemId)),
      prisma.$transaction((tx) => fillMissingWeightSnapshot(tx, itemId)),
    ]);
    expect(a).toBe(750);
    expect(b).toBe(750);
    expect(a).toBe(b);
    const row = await prisma.orderItem.findUniqueOrThrow({ where: { id: itemId } });
    expect(row.weightGramsSnapshot).toBe(750);
  });

  it("live null (parfum yatim) → 400 tanpa fetch", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 1000 } });
    mockCostFetch([{ service: "REG", cost: 12000 }]);

    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      shippingCost: 12000,
      destinationId: "123",
      courier: "jne",
      service: "REG",
    });
    const itemId = order.items[0].id;
    await prisma.parfum.delete({ where: { id: parfum.id } });
    await prisma.$executeRaw`UPDATE "order_items" SET "weightGramsSnapshot" = NULL WHERE "id" = ${itemId}`;

    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy.mockClear();
    await expect(
      prisma.$transaction((tx) => fillMissingWeightSnapshot(tx, itemId)),
    ).rejects.toThrow(/berat produk belum terisi/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
