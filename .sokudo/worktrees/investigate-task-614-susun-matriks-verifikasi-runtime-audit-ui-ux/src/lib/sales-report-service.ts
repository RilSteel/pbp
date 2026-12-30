import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUSES } from "@/lib/order-status";
import { formatJakartaDate, type ReportRange } from "@/lib/report-range";

export const SALES_REPORT_STATUSES: OrderStatus[] = ORDER_STATUSES.filter(
  (status) => status !== "PENDING_PAYMENT" && status !== "CANCELLED",
);
export const SALES_REPORT_MAX_ORDERS = 2000;
export const SALES_REPORT_QUERY_LIMIT = SALES_REPORT_MAX_ORDERS + 1;
export const SALES_REPORT_LIMIT_MESSAGE =
  "Laporan terlalu besar; persempit rentang tanggal.";

export class SalesReportLimitError extends Error {
  constructor() {
    super(SALES_REPORT_LIMIT_MESSAGE);
    this.name = "SalesReportLimitError";
  }
}

export function isSalesReportLimitError(error: unknown): error is SalesReportLimitError {
  return error instanceof SalesReportLimitError;
}

export type SalesReportRow = {
  orderId: string;
  date: string;
  channel: "ONLINE" | "POS";
  paymentMethod: string | null;
  itemCount: number;
  total: number;
};

export type SalesReportDay = {
  date: string;
  orderCount: number;
  itemCount: number;
  revenue: number;
};

export type SalesReport = {
  from: string;
  to: string;
  summary: {
    orderCount: number;
    itemCount: number;
    revenue: number;
  };
  byChannel: Record<"ONLINE" | "POS", { orderCount: number; itemCount: number; revenue: number }>;
  byPaymentMethod: Record<string, { orderCount: number; itemCount: number; revenue: number }>;
  missingPaidAtCount: number;
  days: SalesReportDay[];
  rows: SalesReportRow[];
};

type ReportOrder = {
  id: string;
  paidAt: Date | null;
  channel: "ONLINE" | "POS";
  paymentMethod: string | null;
  total: number;
  items: Array<{ quantity: number }>;
};

function emptyBucket() {
  return { orderCount: 0, itemCount: 0, revenue: 0 };
}

function dateSequence(from: string, to: string): string[] {
  const dates: string[] = [];
  const current = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (current <= end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

export async function getSalesReport(range: ReportRange): Promise<SalesReport> {
  const dimensionFilters = {
    ...(range.channel ? { channel: range.channel } : {}),
    ...(range.paymentMethod ? { paymentMethod: range.paymentMethod } : {}),
  };
  const paidOrdersWhere = {
    status: { in: SALES_REPORT_STATUSES },
    paidAt: { gte: range.fromDate, lt: range.toExclusive },
    ...dimensionFilters,
  };
  const missingPaidAtWhere = {
    status: { in: SALES_REPORT_STATUSES },
    paidAt: null,
    createdAt: { gte: range.fromDate, lt: range.toExclusive },
    ...dimensionFilters,
  };

  const [orders, missingPaidAtCount] = await Promise.all([
    prisma.order.findMany({
      where: paidOrdersWhere,
      select: {
        id: true,
        paidAt: true,
        channel: true,
        paymentMethod: true,
        total: true,
        items: { select: { quantity: true } },
      },
      orderBy: [{ paidAt: "asc" }, { id: "asc" }],
      take: SALES_REPORT_QUERY_LIMIT,
    }) as unknown as Promise<ReportOrder[]>,
    prisma.order.count({ where: missingPaidAtWhere }),
  ]);

  if (orders.length > SALES_REPORT_MAX_ORDERS) {
    throw new SalesReportLimitError();
  }

  const paidOrders = orders.filter((order): order is ReportOrder & { paidAt: Date } => order.paidAt !== null);

  const byChannel = { ONLINE: emptyBucket(), POS: emptyBucket() };
  const byPaymentMethod: SalesReport["byPaymentMethod"] = {};
  const dayBuckets = new Map<string, SalesReportDay>(
    dateSequence(range.from, range.to).map((date) => [date, { date, orderCount: 0, itemCount: 0, revenue: 0 }]),
  );

  const rows = paidOrders.map((order) => {
    const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const date = formatJakartaDate(order.paidAt);
    const channelBucket = byChannel[order.channel];
    channelBucket.orderCount += 1;
    channelBucket.itemCount += itemCount;
    channelBucket.revenue += order.total;

    const paymentKey = order.paymentMethod ?? "unknown";
    const paymentBucket = byPaymentMethod[paymentKey] ?? (byPaymentMethod[paymentKey] = emptyBucket());
    paymentBucket.orderCount += 1;
    paymentBucket.itemCount += itemCount;
    paymentBucket.revenue += order.total;

    const dayBucket = dayBuckets.get(date);
    if (dayBucket) {
      dayBucket.orderCount += 1;
      dayBucket.itemCount += itemCount;
      dayBucket.revenue += order.total;
    }

    return { orderId: order.id, date, channel: order.channel, paymentMethod: order.paymentMethod, itemCount, total: order.total };
  });

  return {
    from: range.from,
    to: range.to,
    summary: {
      orderCount: rows.length,
      itemCount: rows.reduce((sum, row) => sum + row.itemCount, 0),
      revenue: rows.reduce((sum, row) => sum + row.total, 0),
    },
    byChannel,
    byPaymentMethod,
    missingPaidAtCount,
    days: [...dayBuckets.values()],
    rows,
  };
}
