import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findFirst: vi.fn(), findMany: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { order: { findFirst: mocks.findFirst, findMany: mocks.findMany } } }));

import { getOwnInvoiceOrder, getOwnInvoiceHistory, INVOICE_STATUSES } from "@/lib/invoice-service";

beforeEach(() => vi.resetAllMocks());

describe("T4 invoice queries (Prisma fully mocked)", () => {
  it("queries ownership in SQL and selects only order snapshots", async () => {
    const order = { id: "order-1", total: 275000, shippingCost: 25000 };
    mocks.findFirst.mockResolvedValue(order);
    expect(await getOwnInvoiceOrder("order-1", "owner-1")).toBe(order);
    expect(mocks.findFirst).toHaveBeenCalledExactlyOnceWith({
      where: { id: "order-1", userId: "owner-1" },
      select: {
        id: true, createdAt: true, status: true, recipientName: true, recipientPhone: true,
        userEmailSnapshot: true, fullAddress: true, provinceName: true, cityName: true,
        districtName: true, postalCode: true, subtotal: true, shippingCost: true, total: true,
        paymentMethod: true, paymentStatus: true, paidAt: true,
        items: { select: { id: true, parfumName: true, quantity: true, priceAtOrder: true } },
      },
    });
  });

  it.each(["buyer-2", "admin-1"])("returns null for foreign or missing order with caller %s", async (userId) => {
    mocks.findFirst.mockResolvedValue(null);
    expect(await getOwnInvoiceOrder("foreign-order", userId)).toBeNull();
    expect(mocks.findFirst.mock.calls[0][0].where).toEqual({ id: "foreign-order", userId });
  });

  it("history restricts ownership and all four paid statuses with minimal fields", async () => {
    const orders = [{ id: "order-1", createdAt: new Date("2026-10-01"), total: 275000 }];
    mocks.findMany.mockResolvedValue(orders);
    expect(INVOICE_STATUSES).toEqual(["PAID", "PROCESSING", "SHIPPED", "COMPLETED"]);
    expect(await getOwnInvoiceHistory("owner-1")).toBe(orders);
    expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith({
      where: { userId: "owner-1", channel: "ONLINE", status: { in: ["PAID", "PROCESSING", "SHIPPED", "COMPLETED"] } },
      select: { id: true, createdAt: true, total: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
  });

  it("does not query with empty identity or order id", async () => {
    expect(await getOwnInvoiceOrder("order-1", "")).toBeNull();
    expect(await getOwnInvoiceOrder("", "owner-1")).toBeNull();
    expect(await getOwnInvoiceHistory("")).toEqual([]);
    expect(mocks.findFirst).not.toHaveBeenCalled();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("does not cache data across users or swallow query errors", async () => {
    mocks.findFirst.mockResolvedValueOnce({ id: "order-1" }).mockResolvedValueOnce(null);
    await getOwnInvoiceOrder("order-1", "owner-1");
    expect(await getOwnInvoiceOrder("order-1", "owner-2")).toBeNull();
    expect(mocks.findFirst.mock.calls.map(([args]) => args.where)).toEqual([
      { id: "order-1", userId: "owner-1" }, { id: "order-1", userId: "owner-2" },
    ]);
    mocks.findMany.mockRejectedValueOnce(new Error("synthetic query failure"));
    await expect(getOwnInvoiceHistory("owner-1")).rejects.toThrow("synthetic query failure");
  });
});
