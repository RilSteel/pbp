import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const INVOICE_STATUSES: OrderStatus[] = ["PAID", "PROCESSING", "SHIPPED", "COMPLETED"];

export async function getOwnInvoiceOrder(id: string, userId: string) {
  if (!id || !userId) return null;
  return prisma.order.findFirst({
    where: { id, userId },
    select: {
      id: true, createdAt: true, status: true, recipientName: true, recipientPhone: true,
      userEmailSnapshot: true, fullAddress: true, provinceName: true, cityName: true,
      districtName: true, postalCode: true, subtotal: true, shippingCost: true, total: true,
      paymentMethod: true, paymentStatus: true, paidAt: true,
      items: { select: { id: true, parfumName: true, quantity: true, priceAtOrder: true } },
    },
  });
}

export async function getOwnInvoiceHistory(userId: string) {
  if (!userId) return [];
  return prisma.order.findMany({
    where: { userId, channel: "ONLINE", status: { in: INVOICE_STATUSES } },
    select: { id: true, createdAt: true, total: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}
