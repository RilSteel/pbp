import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ProfileOrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "COMPLETED";

export const PROFILE_ORDER_STATUSES: ProfileOrderStatus[] = [
  "PENDING_PAYMENT",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "COMPLETED",
];

export type ProfileOrderCounts = Record<ProfileOrderStatus, number>;

export type ProfileOrder = {
  id: string;
  status: OrderStatus;
  createdAt: Date;
  total: number;
};

export type ProfileOrderSummary = {
  counts: ProfileOrderCounts;
  latest: ProfileOrder[];
};

function isProfileOrderStatus(status: OrderStatus): status is ProfileOrderStatus {
  return PROFILE_ORDER_STATUSES.includes(status as ProfileOrderStatus);
}

function emptyCounts(): ProfileOrderCounts {
  return {
    PENDING_PAYMENT: 0,
    PAID: 0,
    PROCESSING: 0,
    SHIPPED: 0,
    COMPLETED: 0,
  };
}

export async function getProfileOrderSummary(userId: string): Promise<ProfileOrderSummary> {
  if (typeof userId !== "string" || userId.trim().length === 0) {
    return { counts: emptyCounts(), latest: [] };
  }

  const grouped = await prisma.order.groupBy({
    by: ["status"],
    where: {
      userId,
      channel: "ONLINE",
      status: { in: PROFILE_ORDER_STATUSES },
    },
    _count: { _all: true },
  });
  const latest = await prisma.order.findMany({
    where: { userId, channel: "ONLINE" },
    select: { id: true, status: true, createdAt: true, total: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 5,
  });

  const counts = emptyCounts();
  for (const row of grouped) {
    if (isProfileOrderStatus(row.status)) {
      counts[row.status] = row._count._all;
    }
  }

  return { counts, latest };
}
