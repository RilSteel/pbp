import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  createOrder,
  CheckoutError,
} from "@/lib/order-service";
import { requireWeightGram } from "@/lib/parfum-weight";
import { computeCheckoutWeightGrams } from "@/lib/checkout-weight";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));


describe("checkout-weight lawan DB test", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("formula DB: snapshot = weightGram × qty, total = Σ(price × qty)", async () => {
    const { user, parfum } = await seedProduct({ price: 75000, stock: 10, quantity: 3 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 250 } });

    const order = await createOrder(user.id, buildAddressInput());

    expect(order.items[0].weightGramsSnapshot).toBe(250);
    expect(
      order.items.reduce((s, i) => s + (i.weightGramsSnapshot ?? 0) * i.quantity, 0),
    ).toBe(750);
    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.subtotal).toBe(225000);
    expect(row.total).toBe(225000);
  });

  it("toleran pra-migrasi: null → 1000 per item (objek bentuk baris DB)", () => {
    expect(
      computeCheckoutWeightGrams([
        { weightGram: null, quantity: 2 },
        { weightGram: 500, quantity: 1 },
      ]),
    ).toBe(2500);
  });

  it("strict pasca-migrasi: null → 500-style (bukan CheckoutError/400)", () => {
    const err = (() => {
      try {
        requireWeightGram(null, "parfum-korup");
      } catch (e) {
        return e;
      }
      return null;
    })();
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(CheckoutError);
  });

  it("60×1000 = 60000 → 400 + tanpa order (ajakan split, tanpa auto-split)", async () => {
    const { user, parfum, cart } = await seedProduct({ price: 50000, stock: 100, quantity: 0 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 1000 } });
    await prisma.cartItem.create({
      data: { cartId: cart.id, parfumId: parfum.id, quantity: 60 },
    });

    await expect(createOrder(user.id, buildAddressInput())).rejects.toThrow(
      "Berat maksimal 50000 gram",
    );
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
    expect(await prisma.cartItem.count({ where: { cartId: cart.id } })).toBe(1);
  });

  it("keranjang kosong → 400 Keranjang kosong", async () => {
    const { user } = await seedProduct({ quantity: 0 });
    await expect(createOrder(user.id, buildAddressInput())).rejects.toThrow(
      "Keranjang kosong",
    );
  });

  it("stok habis di tengah jalan → 400 (bukan oversell)", async () => {
    const { user, parfum } = await seedProduct({ price: 50000, stock: 1, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { stock: 0 } });

    await expect(createOrder(user.id, buildAddressInput())).rejects.toThrow(
      CheckoutError,
    );
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });
});
