import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { createOrder } from "@/lib/order-service";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

describe("order-service.createOrder idempotency TTL", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("key baru → expiry ≈ +24 jam dan distinct dari createdAt", async () => {
    const { user } = await seedProduct({ stock: 10, quantity: 1 });
    const key = crypto.randomUUID();
    const order = await createOrder(user.id, buildAddressInput(), key);

    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.idempotencyKey).toBe(key);
    expect(row.idempotencyKeyExpiresAt).not.toBeNull();
    const ttlMs = row.idempotencyKeyExpiresAt!.getTime() - row.createdAt.getTime();
    expect(ttlMs).toBeGreaterThan(23 * 60 * 60 * 1000);
    expect(ttlMs).toBeLessThan(25 * 60 * 60 * 1000);
  });

  it("unexpired reuse → id sama, stok tidak double-decrement", async () => {
    const { user } = await seedProduct({ stock: 10, quantity: 2 });
    const key = crypto.randomUUID();
    const first = await createOrder(user.id, buildAddressInput(), key);
    const second = await createOrder(user.id, buildAddressInput(), key);

    expect(second.id).toBe(first.id);
    const parfum = await prisma.parfum.findFirstOrThrow();
    expect(parfum.stock).toBe(8);
  });

  it("expired → order BARU, key lama di-null-kan via update, expiry fresh", async () => {
    const { user, cart, parfum } = await seedProduct({ stock: 10, quantity: 2 });
    const key = crypto.randomUUID();
    const first = await createOrder(user.id, buildAddressInput(), key);
    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } }).then((p) => p.stock)).toBe(8);

    await prisma.order.update({
      where: { id: first.id },
      data: { idempotencyKeyExpiresAt: new Date(Date.now() - 60_1000) },
    });

    await prisma.cartItem.create({
      data: { cartId: cart.id, parfumId: parfum.id, quantity: 2 },
    });

    const second = await createOrder(user.id, buildAddressInput(), key);

    expect(second.id).not.toBe(first.id);
    const newRow = await prisma.order.findUniqueOrThrow({ where: { id: second.id } });
    expect(newRow.idempotencyKey).toBe(key);
    const ttlMs = newRow.idempotencyKeyExpiresAt!.getTime() - newRow.createdAt.getTime();
    expect(ttlMs).toBeGreaterThan(23 * 60 * 60 * 1000);
    expect(ttlMs).toBeLessThan(25 * 60 * 60 * 1000);
    const oldRow = await prisma.order.findUniqueOrThrow({ where: { id: first.id } });
    expect(oldRow.idempotencyKey).toBeNull();
    expect(oldRow.idempotencyKeyExpiresAt).toBeNull();
    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } }).then((p) => p.stock)).toBe(6);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(2);
  });

  it("expiry null (legacy pra-TTL) → reuse, bukan order baru", async () => {
    const { user } = await seedProduct({ stock: 10, quantity: 1 });
    const key = crypto.randomUUID();
    const first = await createOrder(user.id, buildAddressInput(), key);
    await prisma.order.update({
      where: { id: first.id },
      data: { idempotencyKeyExpiresAt: null },
    });

    const second = await createOrder(user.id, buildAddressInput(), key);
    expect(second.id).toBe(first.id);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(1);
  });
});
