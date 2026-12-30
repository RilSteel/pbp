import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  parfumGroupBy: vi.fn(),
  parfumCount: vi.fn(),
  brandFindMany: vi.fn(),
  orderItemGroupBy: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    parfum: { groupBy: mocks.parfumGroupBy, count: mocks.parfumCount },
    brand: { findMany: mocks.brandFindMany },
    orderItem: { groupBy: mocks.orderItemGroupBy },
  },
}));

import { ORDER_STATUSES } from "@/lib/order-status";
import {
  COLLECTION_REPORT_SALE_STATUSES,
  CollectionReportAccessError,
  getCollectionReport,
} from "@/app/admin/laporan/koleksi/collection-report-service";

const ownerSession = { user: { id: "owner-1", role: "owner" } };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.parfumGroupBy.mockResolvedValue([]);
  mocks.parfumCount.mockResolvedValue(0);
  mocks.brandFindMany.mockResolvedValue([]);
  mocks.orderItemGroupBy.mockResolvedValue([]);
});

describe("collection report access", () => {
  it("rejects anonymous access with 401 before every query", async () => {
    await expect(getCollectionReport(null)).rejects.toMatchObject({ status: 401 });

    expect(mocks.parfumGroupBy).not.toHaveBeenCalled();
    expect(mocks.parfumCount).not.toHaveBeenCalled();
    expect(mocks.brandFindMany).not.toHaveBeenCalled();
    expect(mocks.orderItemGroupBy).not.toHaveBeenCalled();
  });

  it.each(["admin", "user"])("rejects role %s with 403 before every query", async (role) => {
    await expect(getCollectionReport({ user: { id: `${role}-1`, role } })).rejects.toMatchObject({ status: 403 });

    expect(mocks.parfumGroupBy).not.toHaveBeenCalled();
    expect(mocks.parfumCount).not.toHaveBeenCalled();
    expect(mocks.brandFindMany).not.toHaveBeenCalled();
    expect(mocks.orderItemGroupBy).not.toHaveBeenCalled();
  });

  it("exposes stable access error metadata", () => {
    const error = new CollectionReportAccessError("Tidak berwenang.", 403);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("CollectionReportAccessError");
    expect(error.status).toBe(403);
  });
});

describe("collection report aggregation", () => {
  it("uses one brand groupBy, bulk brand metadata, paid lifecycle statuses, and deterministic rows", async () => {
    mocks.parfumGroupBy.mockResolvedValue([
      { brandId: "brand-z", _count: { _all: 1 }, _sum: { stock: 4 } },
      { brandId: "brand-a", _count: { _all: 2 }, _sum: { stock: 13 } },
    ]);
    mocks.brandFindMany.mockResolvedValue([
      { id: "brand-z", name: "Zimaya" },
      { id: "brand-a", name: "Afnan" },
    ]);
    mocks.orderItemGroupBy.mockResolvedValue([
      { parfumName: "9 PM", _sum: { quantity: 12 } },
      { parfumName: "Turathi Blue", _sum: { quantity: 7 } },
    ]);
    mocks.parfumCount.mockResolvedValue(2);

    const report = await getCollectionReport(ownerSession);

    expect(COLLECTION_REPORT_SALE_STATUSES).toEqual(
      ORDER_STATUSES.filter((status) => status !== "PENDING_PAYMENT" && status !== "CANCELLED"),
    );
    expect(mocks.parfumGroupBy).toHaveBeenCalledTimes(1);
    expect(mocks.parfumGroupBy).toHaveBeenCalledWith({
      by: ["brandId"],
      _count: { _all: true },
      _sum: { stock: true },
      orderBy: { brandId: "asc" },
    });
    expect(mocks.brandFindMany).toHaveBeenCalledTimes(1);
    expect(mocks.brandFindMany).toHaveBeenCalledWith({
      where: { id: { in: ["brand-z", "brand-a"] } },
      select: { id: true, name: true },
    });
    expect(mocks.orderItemGroupBy).toHaveBeenCalledWith({
      by: ["parfumName"],
      where: { order: { status: { in: COLLECTION_REPORT_SALE_STATUSES } } },
      _sum: { quantity: true },
      orderBy: [{ _sum: { quantity: "desc" } }, { parfumName: "asc" }],
      take: 10,
    });
    expect(mocks.parfumCount).toHaveBeenCalledWith({ where: { hasVariants: true } });
    expect(report).toEqual({
      brands: [
        { brandId: "brand-a", brandName: "Afnan", parfumCount: 2, legacyStock: 13 },
        { brandId: "brand-z", brandName: "Zimaya", parfumCount: 1, legacyStock: 4 },
      ],
      totals: { brandCount: 2, parfumCount: 3, legacyStock: 17 },
      bestSellers: [
        { parfumName: "9 PM", quantity: 12 },
        { parfumName: "Turathi Blue", quantity: 7 },
      ],
      variantParfumCount: 2,
    });
  });

  it("returns explicit empty collections without querying brand metadata per row", async () => {
    const report = await getCollectionReport(ownerSession);

    expect(mocks.brandFindMany).not.toHaveBeenCalled();
    expect(report).toEqual({
      brands: [],
      totals: { brandCount: 0, parfumCount: 0, legacyStock: 0 },
      bestSellers: [],
      variantParfumCount: 0,
    });
  });
});
