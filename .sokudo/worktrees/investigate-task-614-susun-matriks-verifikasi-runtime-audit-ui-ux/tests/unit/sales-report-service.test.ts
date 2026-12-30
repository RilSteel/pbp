import { beforeEach, describe, expect, it, vi } from "vitest";
import { jakartaDayEndExclusive, jakartaDayStart, type ReportRange } from "@/lib/report-range";

const mocks = vi.hoisted(() => ({ findMany: vi.fn(), count: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { order: { findMany: mocks.findMany, count: mocks.count } } }));

import {
  getSalesReport,
  SALES_REPORT_MAX_ORDERS,
  SALES_REPORT_QUERY_LIMIT,
  SALES_REPORT_STATUSES,
} from "@/lib/sales-report-service";

const range: ReportRange = {
  from: "2026-10-22",
  to: "2026-10-23",
  fromDate: jakartaDayStart("2026-10-22")!,
  toExclusive: jakartaDayEndExclusive("2026-10-23")!,
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.count.mockResolvedValue(0);
});

describe("sales report service", () => {
  it("filters successful statuses and aggregates orders by day/channel/payment", async () => {
    mocks.findMany.mockResolvedValue([
      {
        id: "online-1",
        paidAt: new Date("2026-10-22T17:10:00Z"),
        channel: "ONLINE",
        paymentMethod: "midtrans",
        total: 100000,
        items: [{ quantity: 2 }],
      },
      {
        id: "pos-1",
        paidAt: new Date("2026-10-23T04:00:00Z"),
        channel: "POS",
        paymentMethod: "cash",
        total: 50000,
        items: [{ quantity: 1 }, { quantity: 3 }],
      },
    ]);

    const report = await getSalesReport(range);

    expect(report.summary).toEqual({ orderCount: 2, itemCount: 6, revenue: 150000 });
    expect(report.missingPaidAtCount).toBe(0);
    expect(report.byChannel).toEqual({
      ONLINE: { orderCount: 1, itemCount: 2, revenue: 100000 },
      POS: { orderCount: 1, itemCount: 4, revenue: 50000 },
    });
    expect(report.byPaymentMethod.cash).toEqual({ orderCount: 1, itemCount: 4, revenue: 50000 });
    expect(report.days).toEqual([
      { date: "2026-10-22", orderCount: 0, itemCount: 0, revenue: 0 },
      { date: "2026-10-23", orderCount: 2, itemCount: 6, revenue: 150000 },
    ]);

    expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      where: {
        status: { in: SALES_REPORT_STATUSES },
        paidAt: { gte: range.fromDate, lt: range.toExclusive },
      },
      take: SALES_REPORT_QUERY_LIMIT,
      orderBy: [{ paidAt: "asc" }, { id: "asc" }],
    }));
    expect(mocks.findMany.mock.calls[0][0].select).toEqual({
      id: true,
      paidAt: true,
      channel: true,
      paymentMethod: true,
      total: true,
      items: { select: { quantity: true } },
    });
    expect(SALES_REPORT_STATUSES).toEqual(["PAID", "PROCESSING", "SHIPPED", "COMPLETED"]);
    expect(mocks.count).toHaveBeenCalledWith({
      where: {
        status: { in: SALES_REPORT_STATUSES },
        paidAt: null,
        createdAt: { gte: range.fromDate, lt: range.toExclusive },
      },
    });
  });

  it("uses the same dimension filters and counts null paidAt separately", async () => {
    mocks.findMany.mockResolvedValue([
      {
        id: "paid-at-midnight",
        paidAt: new Date("2026-10-22T17:10:00Z"),
        channel: "POS",
        paymentMethod: "cash",
        total: 125000,
        items: [{ quantity: 2 }],
      },
    ]);
    mocks.count.mockResolvedValue(1);

    const report = await getSalesReport({ ...range, channel: "POS", paymentMethod: "cash" });

    expect(report.rows).toHaveLength(1);
    expect(report.rows[0]).toMatchObject({ orderId: "paid-at-midnight", date: "2026-10-23" });
    expect(report.missingPaidAtCount).toBe(1);
    expect(report.days).toEqual([
      { date: "2026-10-22", orderCount: 0, itemCount: 0, revenue: 0 },
      { date: "2026-10-23", orderCount: 1, itemCount: 2, revenue: 125000 },
    ]);
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        paidAt: { gte: range.fromDate, lt: range.toExclusive },
        channel: "POS",
        paymentMethod: "cash",
      }),
    }));
    expect(mocks.count).toHaveBeenCalledWith({
      where: {
        status: { in: SALES_REPORT_STATUSES },
        paidAt: null,
        createdAt: { gte: range.fromDate, lt: range.toExclusive },
        channel: "POS",
        paymentMethod: "cash",
      },
    });
  });

  it("rejects the complete report when the bounded query returns 2001 orders", async () => {
    mocks.findMany.mockResolvedValue(
      Array.from({ length: SALES_REPORT_MAX_ORDERS + 1 }, (_, index) => ({
        id: `order-${index}`,
        paidAt: new Date("2026-10-22T17:00:00Z"),
        channel: "ONLINE",
        paymentMethod: "midtrans",
        total: 1000,
        items: [{ quantity: 1 }],
      })),
    );

    await expect(getSalesReport(range)).rejects.toThrow("persempit rentang tanggal");
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 2001 }));
  });

  it("does not swallow storage failures", async () => {
    mocks.findMany.mockRejectedValue(new Error("synthetic query failure"));
    await expect(getSalesReport(range)).rejects.toThrow("synthetic query failure");
  });
});
