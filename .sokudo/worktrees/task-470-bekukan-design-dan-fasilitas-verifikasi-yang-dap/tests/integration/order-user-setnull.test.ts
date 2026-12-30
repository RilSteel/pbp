import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { createOrder } from "@/lib/order-service";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

describe("order user snapshot + SetNull", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("FK orders_userId_fkey ber-delete-rule SET NULL", async () => {
    const rows = await prisma.$queryRawUnsafe<{ delete_rule: string }[]>(
      `SELECT delete_rule FROM information_schema.referential_constraints WHERE constraint_name = 'orders_userId_fkey'`
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].delete_rule).toBe("SET NULL");
  });

  it("snapshot stabil saat email user berubah", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const before = user.email!;
    const order = await createOrder(user.id, buildAddressInput());
    expect(order.userEmailSnapshot).toBe(before);

    await prisma.user.update({
      where: { id: user.id },
      data: { email: `baru-${crypto.randomUUID()}@test.dev` },
    });

    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.userEmailSnapshot).toBe(before);
  });

  it("hapus user → order tetap ada, userId null, snapshot utuh", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const snapshot = user.email!;
    const order = await createOrder(user.id, buildAddressInput());

    await prisma.user.delete({ where: { id: user.id } });

    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.userId).toBeNull();
    expect(row.userEmailSnapshot).toBe(snapshot);
    const items = await prisma.orderItem.count({ where: { orderId: order.id } });
    expect(items).toBe(1);
  });
});
