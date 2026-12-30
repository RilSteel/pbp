import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import PurchaseOrderDetail from "@/components/admin/PurchaseOrderDetail";

export const revalidate = 0;

export default async function PurchaseOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order, parfums] = await Promise.all([
    prisma.purchaseOrder.findUnique({
      where: { id },
      include: { supplier: true, items: true, receipts: { include: { items: true } } },
    }),
    prisma.parfum.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, brandId: true } }),
  ]);
  if (!order) notFound();
  return <PurchaseOrderDetail order={order as Prisma.PurchaseOrderGetPayload<{
    include: { supplier: true; items: true; receipts: { include: { items: true } } };
  }>} parfums={parfums} />;
}
