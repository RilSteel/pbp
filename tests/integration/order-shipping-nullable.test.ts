import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { createOrder } from "@/lib/order-service";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

describe("order shipping nullable: skema", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("rajaOngkirCityId/courier/service/shippingCost nullable di information_schema", async () => {
    const rows = await prisma.$queryRawUnsafe<
      Array<{ column_name: string; is_nullable: string }>
    >(
      `SELECT column_name, is_nullable FROM information_schema.columns ` +
        `WHERE table_name = 'orders' AND column_name IN ` +
        `('rajaOngkirCityId', 'courier', 'service', 'shippingCost')`,
    );
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(row.is_nullable).toBe("YES");
    }
  });
});

describe("order shipping nullable: ditulis createOrder saja", () => {
  beforeEach(async () => {
    await resetDb();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("tanpa info pengiriman: keempat kolom null, total = subtotal, tanpa fetch", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("fetch must not be called"));

    const order = await createOrder(user.id, buildAddressInput());

    expect(order.shippingCost).toBeNull();
    expect(order.courier).toBeNull();
    expect(order.service).toBeNull();
    expect(order.rajaOngkirCityId).toBeNull();
    expect(order.total).toBe(order.subtotal);
    expect(fetchSpy).not.toHaveBeenCalled();

    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.shippingCost).toBeNull();
    expect(row.courier).toBeNull();
    expect(row.service).toBeNull();
    expect(row.rajaOngkirCityId).toBeNull();
  });

  it("dengan pengiriman terverifikasi: createOrder menulis keempat kolom dari server", async () => {
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    vi.stubEnv("RAJAONGKIR_ORIGIN_ID", "1");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          meta: { code: 200, status: "success" },
          data: [
            { name: "JNE", code: "jne", service: "REG", description: "desc", cost: 12000, etd: "2-3" },
          ],
        }),
        { status: 200 },
      ),
    );

    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });

    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      shippingCost: 12000,
      destinationId: "123",
      courier: "jne",
      service: "REG",
    });

    expect(order.shippingCost).toBe(12000);
    expect(order.courier).toBe("jne");
    expect(order.service).toBe("REG");
    expect(order.rajaOngkirCityId).toBe("123");
    expect(order.total).toBe(order.subtotal + 12000);
  });

  it("klaim tamper (Rp1) vs fresh 12000 → 400 tanpa order (TASK-005)", async () => {
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    vi.stubEnv("RAJAONGKIR_ORIGIN_ID", "1");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          meta: { code: 200, status: "success" },
          data: [
            { name: "JNE", code: "jne", service: "REG", description: "desc", cost: 12000, etd: "2-3" },
          ],
        }),
        { status: 200 },
      ),
    );

    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });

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
});
