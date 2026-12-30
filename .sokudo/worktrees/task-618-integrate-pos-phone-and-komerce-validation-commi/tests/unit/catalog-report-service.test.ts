import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  parfumCount: vi.fn(),
  parfumFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    parfum: { count: mocks.parfumCount, findMany: mocks.parfumFindMany },
  },
}));

import {
  CATALOG_REPORT_PAGE_SIZE,
  CatalogReportAccessError,
  getCatalogReport,
} from "@/app/admin/laporan/katalog/catalog-report-service";

const ownerSession = { user: { id: "owner-1", role: "owner" } };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.parfumCount.mockResolvedValue(0);
  mocks.parfumFindMany.mockResolvedValue([]);
});

describe("catalog report access", () => {
  it("rejects anonymous access with 401 before querying", async () => {
    await expect(getCatalogReport(null, 1)).rejects.toMatchObject({ status: 401 });
    expect(mocks.parfumCount).not.toHaveBeenCalled();
    expect(mocks.parfumFindMany).not.toHaveBeenCalled();
  });

  it.each(["admin", "user"])("rejects role %s with 403 before querying", async (role) => {
    await expect(getCatalogReport({ user: { id: `${role}-1`, role } }, 1)).rejects.toMatchObject({ status: 403 });
    expect(mocks.parfumCount).not.toHaveBeenCalled();
    expect(mocks.parfumFindMany).not.toHaveBeenCalled();
  });

  it("exposes stable access error metadata", () => {
    const error = new CatalogReportAccessError("Tidak berwenang.", 403);
    expect(error.name).toBe("CatalogReportAccessError");
    expect(error.status).toBe(403);
  });
});

describe("catalog report pagination", () => {
  it("uses a visible 50-row page limit, clamps page, and orders deterministically", async () => {
    mocks.parfumCount.mockResolvedValue(125);
    mocks.parfumFindMany.mockResolvedValue([
      {
        id: "parfum-1",
        name: "9 PM",
        gender: "PRIA",
        volume: 100,
        price: 450000,
        stock: 8,
        brand: { name: "Afnan" },
      },
    ]);

    const report = await getCatalogReport(ownerSession, 999);

    expect(CATALOG_REPORT_PAGE_SIZE).toBe(50);
    expect(mocks.parfumCount).toHaveBeenCalledTimes(1);
    expect(mocks.parfumFindMany).toHaveBeenCalledWith({
      select: {
        id: true,
        name: true,
        gender: true,
        volume: true,
        price: true,
        stock: true,
        brand: { select: { name: true } },
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: 100,
      take: 50,
    });
    expect(report).toEqual({
      items: [
        {
          id: "parfum-1",
          name: "9 PM",
          brandName: "Afnan",
          gender: "PRIA",
          volume: 100,
          price: 450000,
          stock: 8,
        },
      ],
      page: 3,
      pageSize: 50,
      total: 125,
      totalPages: 3,
    });
  });

  it("normalizes invalid pages and returns an explicit empty result without a row query", async () => {
    const report = await getCatalogReport(ownerSession, Number.NaN);

    expect(mocks.parfumFindMany).not.toHaveBeenCalled();
    expect(report).toEqual({ items: [], page: 1, pageSize: 50, total: 0, totalPages: 1 });
  });
});
