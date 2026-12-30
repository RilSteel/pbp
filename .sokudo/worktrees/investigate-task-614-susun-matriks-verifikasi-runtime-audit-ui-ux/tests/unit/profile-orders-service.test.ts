import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderStatus } from "@prisma/client";

const mocks = vi.hoisted(() => ({ groupBy: vi.fn(), findMany: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { order: { groupBy: mocks.groupBy, findMany: mocks.findMany } },
}));

import { getProfileOrderSummary, PROFILE_ORDER_STATUSES } from "@/lib/profile-order-service";

beforeEach(() => vi.resetAllMocks());

describe("profile order summary queries", () => {
  it("uses one scoped groupBy and one scoped five-row latest-order query", async () => {
    const latest = [{
      id: "order-1",
      status: "PAID" as OrderStatus,
      createdAt: new Date("2026-10-01T04:30:00Z"),
      total: 275000,
    }];
    mocks.groupBy.mockResolvedValue([
      { status: "PENDING_PAYMENT", _count: { _all: 2 } },
      { status: "PAID", _count: { _all: 3 } },
      { status: "CANCELLED", _count: { _all: 99 } },
    ]);
    mocks.findMany.mockResolvedValue(latest);

    const result = await getProfileOrderSummary("owner-1");

    expect(result).toEqual({
      counts: {
        PENDING_PAYMENT: 2,
        PAID: 3,
        PROCESSING: 0,
        SHIPPED: 0,
        COMPLETED: 0,
      },
      latest,
    });
    expect(PROFILE_ORDER_STATUSES).toEqual([
      "PENDING_PAYMENT",
      "PAID",
      "PROCESSING",
      "SHIPPED",
      "COMPLETED",
    ]);
    expect(mocks.groupBy).toHaveBeenCalledExactlyOnceWith({
      by: ["status"],
      where: {
        userId: "owner-1",
        channel: "ONLINE",
        status: { in: PROFILE_ORDER_STATUSES },
      },
      _count: { _all: true },
    });
    expect(mocks.findMany).toHaveBeenCalledExactlyOnceWith({
      where: { userId: "owner-1", channel: "ONLINE" },
      select: { id: true, status: true, createdAt: true, total: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 5,
    });
  });

  it("keeps zero counts and excludes cancelled rows from the groupBy filter", async () => {
    mocks.groupBy.mockResolvedValue([]);
    mocks.findMany.mockResolvedValue([]);

    await expect(getProfileOrderSummary("owner-1")).resolves.toEqual({
      counts: {
        PENDING_PAYMENT: 0,
        PAID: 0,
        PROCESSING: 0,
        SHIPPED: 0,
        COMPLETED: 0,
      },
      latest: [],
    });

    const where = mocks.groupBy.mock.calls[0][0].where;
    expect(where.status.in).not.toContain("CANCELLED");
  });

  it("fails closed for an empty session identity without querying", async () => {
    await expect(getProfileOrderSummary("   ")).resolves.toEqual({
      counts: {
        PENDING_PAYMENT: 0,
        PAID: 0,
        PROCESSING: 0,
        SHIPPED: 0,
        COMPLETED: 0,
      },
      latest: [],
    });
    expect(mocks.groupBy).not.toHaveBeenCalled();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("does not swallow query failures", async () => {
    mocks.groupBy.mockRejectedValue(new Error("synthetic query failure"));
    await expect(getProfileOrderSummary("owner-1")).rejects.toThrow("synthetic query failure");
  });
});
