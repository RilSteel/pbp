import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createOrder, processMidtransNotification } from "@/lib/order-service";
import { GET } from "@/app/api/cron/expire-orders/route";
import {
  decrementStock,
  restoreStock,
  adjustStock,
  StockError,
} from "@/lib/stock-service";
import { resetDb, seedProduct, buildAddressInput, unique, assertLedgerInvariant } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

async function ledger(parfumId: string) {
  return prisma.stockMovement.findMany({
    where: { parfumId },
    orderBy: { seq: "asc" },
  });
}

describe("stock-ledger", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("SALE tercatat saat checkout: delta -qty dan stockAfter benar", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 2 });

    const order = await createOrder(user.id, buildAddressInput());

    const sale = await prisma.stockMovement.findMany({
      where: { parfumId: parfum.id, type: "SALE" },
    });
    expect(sale).toHaveLength(1);
    expect(sale[0].delta).toBe(-2);
    expect(sale[0].stockAfter).toBe(8);
    expect(sale[0].orderId).toBe(order.id);
    expect(sale[0].createdBy).toBe(user.id);
  });

  it("ADJUSTMENT delta dan target tercatat, I1/I2 benar setelah operasi campuran", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 2 });

    await createOrder(user.id, buildAddressInput());
    await prisma.$transaction((tx) =>
      adjustStock(tx, parfum.id, { delta: 5 }, { reason: "Koreksi opname gudang", createdBy: user.id })
    );
    await prisma.$transaction((tx) =>
      adjustStock(tx, parfum.id, { targetStock: 7 }, { reason: "Penyesuaian ke hasil opname", createdBy: user.id })
    );

    const rows = await ledger(parfum.id);
    expect(rows.map((r) => r.type)).toEqual([
      "OPENING_BALANCE",
      "SALE",
      "ADJUSTMENT",
      "ADJUSTMENT",
    ]);
    expect(rows.map((r) => r.delta)).toEqual([10, -2, 5, -6]);
    await assertLedgerInvariant(parfum.id);
  });

  it("restore tercatat (CANCEL_RESTORE) dan adjust negatif-ditolak tanpa movement", async () => {
    const { parfum } = await seedProduct({ price: 100000, stock: 5, quantity: 0 });

    await prisma.$transaction((tx) =>
      decrementStock(tx, parfum.id, 2, parfum.name, {
        type: "SALE",
        reason: "Checkout ONLINE",
        createdBy: "test",
      })
    );
    await prisma.$transaction((tx) =>
      restoreStock(tx, parfum.id, 2, parfum.name, {
        type: "CANCEL_RESTORE",
        reason: "Order dibatalkan",
        createdBy: "midtrans",
      })
    );

    const before = await ledger(parfum.id);
    const countBefore = before.length;
    await expect(
      prisma.$transaction((tx) =>
        adjustStock(tx, parfum.id, { delta: -100 }, { reason: "Coba kurangi berlebihan", createdBy: "test" })
      )
    ).rejects.toThrow(StockError);
    expect(await ledger(parfum.id)).toHaveLength(countBefore);

    const types = (await ledger(parfum.id)).map((r) => r.type);
    expect(types).toContain("CANCEL_RESTORE");
    await assertLedgerInvariant(parfum.id);
  });

  it("konkurensi Promise.all asli: checkout berebut stok 1 + adjust paralel, I1/I2 tetap benar", async () => {
    const { parfum } = await seedProduct({ price: 100000, stock: 1, quantity: 0 });

    async function makeBuyer() {
      const u = await prisma.user.create({ data: { email: `${unique("buyer")}@test.dev` } });
      const c = await prisma.cart.create({ data: { userId: u.id } });
      await prisma.cartItem.create({ data: { cartId: c.id, parfumId: parfum.id, quantity: 1 } });
      return u;
    }
    const buyerA = await makeBuyer();
    const buyerB = await makeBuyer();

    const results = await Promise.allSettled([
      createOrder(buyerA.id, buildAddressInput()),
      createOrder(buyerB.id, buildAddressInput()),
      prisma.$transaction((tx) =>
        adjustStock(tx, parfum.id, { delta: 1 }, { reason: "Restock paralel pertama", createdBy: "test" })
      ),
      prisma.$transaction((tx) =>
        adjustStock(tx, parfum.id, { delta: 1 }, { reason: "Restock paralel kedua kali", createdBy: "test" })
      ),
    ]);
    const checkoutWins = results
      .slice(0, 2)
      .filter((r) => r.status === "fulfilled");
    expect(checkoutWins.length).toBeGreaterThanOrEqual(1);

    const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(after.stock).toBeGreaterThanOrEqual(0);

    await assertLedgerInvariant(parfum.id);
    const rows = await ledger(parfum.id);
    const seqs = rows.map((r) => r.seq);
    expect([...seqs].sort((a, b) => a - b)).toEqual(seqs);
  });

  it("restore tepat sekali saat webhook cancel + cron expire berebut (Promise.all asli)", async () => {
    const savedSecret = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "test-cron-secret-c3";
    try {
      const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 2 });

      const order = await createOrder(user.id, buildAddressInput());
      const stockAfterCheckout = (
        await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })
      ).stock;
      expect(stockAfterCheckout).toBe(8);

      await prisma.order.update({
        where: { id: order.id },
        data: { expiresAt: new Date("2020-01-01T00:00:00Z") },
      });
      const dbOrder = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
      const gross = String(dbOrder.total);

      const cronReq = () =>
        new NextRequest("http://localhost/api/cron/expire-orders", {
          headers: { Authorization: "Bearer test-cron-secret-c3" },
        });

      await Promise.allSettled([
        processMidtransNotification({
          orderId: order.id,
          midtransTransactionId: "tx-race-expire-c3",
          transactionStatus: "expire",
          grossAmount: gross,
        }),
        GET(cronReq()),
      ]);

      const after = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
      expect(after.stock).toBe(stockAfterCheckout + 2);

      const restores = await prisma.stockMovement.findMany({
        where: { parfumId: parfum.id, orderId: order.id, type: { in: ["CANCEL_RESTORE", "EXPIRE_RESTORE"] } },
      });
      expect(restores).toHaveLength(1);
      expect(restores[0].delta).toBe(2);

      await assertLedgerInvariant(parfum.id);
    } finally {
      if (savedSecret === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = savedSecret;
    }
  });

  it("parfum dihapus: delete lolos, riwayat tetap ada (parfumId null, nama terbaca), order lama utuh", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 2 });
    const parfumName = parfum.name;
    const order = await createOrder(user.id, buildAddressInput());

    await prisma.parfum.delete({ where: { id: parfum.id } });

    const moves = await prisma.stockMovement.findMany({
      where: { parfumName },
      orderBy: { seq: "asc" },
    });
    expect(moves.length).toBeGreaterThanOrEqual(2);
    for (const m of moves) expect(m.parfumId).toBeNull();
    expect(moves[0].type).toBe("OPENING_BALANCE");
    expect(moves.map((m) => m.parfumName)).toEqual(moves.map(() => parfumName));

    const items = await prisma.orderItem.findMany({ where: { orderId: order.id } });
    expect(items).toHaveLength(1);
    expect(items[0].parfumId).toBeNull();
    expect(items[0].parfumName).toBe(parfumName);
  });
});
