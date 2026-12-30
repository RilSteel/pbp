import { prisma } from "@/lib/prisma";
import PurchaseOrderList from "@/components/admin/PurchaseOrderList";

export const revalidate = 0;

export default async function PurchaseOrdersPage() {
  const [initialOrders, suppliers, brands, parfums] = await Promise.all([
    prisma.purchaseOrder.findMany({ include: { supplier: true, items: true }, orderBy: { createdAt: "desc" } }),
    prisma.supplier.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.parfum.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, brandId: true } }),
  ]);
  return <PurchaseOrderList initialOrders={initialOrders} suppliers={suppliers} brands={brands} parfums={parfums} />;
}
