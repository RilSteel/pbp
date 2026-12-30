import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  count: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: {
      count: mocks.count,
      findMany: mocks.findMany,
    },
  },
}));
vi.mock("@/components/admin/AdminSearchBar", () => ({
  default: () => null,
  AdminFilterSelect: () => null,
}));
vi.mock("@/components/admin/AdminPagination", () => ({ default: () => null }));
vi.mock("@/components/admin/OrderStatusSelect", () => ({ default: () => null }));

import AdminOrdersListPage from "@/app/admin/orders/page";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.count.mockResolvedValue(0);
  mocks.findMany.mockResolvedValue([]);
});

describe("admin online orders list", () => {
  it("uses one ONLINE where clause for count and rows while preserving filters", async () => {
    await AdminOrdersListPage({
      searchParams: Promise.resolve({ q: "Pembeli", status: "PAID", page: "2" }),
    });

    const countWhere = mocks.count.mock.calls[0]?.[0]?.where;
    const rowsWhere = mocks.findMany.mock.calls[0]?.[0]?.where;

    expect(countWhere).toEqual({
      channel: "ONLINE",
      status: "PAID",
      OR: [
        { recipientName: { contains: "Pembeli", mode: "insensitive" } },
        { recipientPhone: { contains: "Pembeli", mode: "insensitive" } },
      ],
    });
    expect(rowsWhere).toBe(countWhere);
  });

  it("keeps both existing empty-state messages", async () => {
    const unfiltered = renderToStaticMarkup(
      await AdminOrdersListPage({ searchParams: Promise.resolve({}) }),
    );
    const filtered = renderToStaticMarkup(
      await AdminOrdersListPage({ searchParams: Promise.resolve({ status: "PAID" }) }),
    );

    expect(unfiltered).toContain("Belum ada pesanan.");
    expect(filtered).toContain("Gak ada pesanan yang cocok dengan filter itu.");
  });
});
