import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  createOrder,
  transitionOrder,
  OrderTransitionError,
} from "@/lib/order-service";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

describe("order-service.transitionOrder — guard SHIPPED final", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("menolak SHIPPED→CANCELLED: status tetap SHIPPED, stok tidak bertambah, tanpa history baru", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 2 });

    const created = await createOrder(user.id, buildAddressInput());
    await transitionOrder(created.id, "PAID", user.id);
    await transitionOrder(created.id, "PROCESSING", user.id);
    await transitionOrder(created.id, "SHIPPED", user.id, undefined, { trackingNumber: "JNE001" });

    const before = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(before.stock).toBe(8);
    const historyBefore = await prisma.orderStatusHistory.count({
      where: { orderId: created.id },
    });

    await expect(transitionOrder(created.id, "CANCELLED", user.id)).rejects.toThrow(
      OrderTransitionError
    );

    const order = await prisma.order.findUniqueOrThrow({ where: { id: created.id } });
    expect(order.status).toBe("SHIPPED");
    expect(order.cancelledAt).toBeNull();

    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(8);

    const historyAfter = await prisma.orderStatusHistory.count({
      where: { orderId: created.id },
    });
    expect(historyAfter).toBe(historyBefore);
  });

  it("PENDING_PAYMENT→CANCELLED tetap restore stok (pipeline cancel normal tidak rusak)", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 2 });

    const created = await createOrder(user.id, buildAddressInput());
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).stock
    ).toBe(8);

    const cancelled = await transitionOrder(created.id, "CANCELLED", user.id);
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.cancelledAt).not.toBeNull();

    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBe(10);
  });

  it("PAID→CANCELLED tetap legal (cancel sebelum kirim masih boleh)", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });

    const created = await createOrder(user.id, buildAddressInput());
    await transitionOrder(created.id, "PAID", user.id);
    const cancelled = await transitionOrder(created.id, "CANCELLED", user.id);
    expect(cancelled.status).toBe("CANCELLED");
  });
});
