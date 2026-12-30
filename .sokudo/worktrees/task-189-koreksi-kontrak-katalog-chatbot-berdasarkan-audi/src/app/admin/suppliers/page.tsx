import { prisma } from "@/lib/prisma";
import SupplierAdmin from "@/components/admin/SupplierAdmin";

export const revalidate = 0;

export default async function SuppliersPage() {
  const suppliers = await prisma.supplier.findMany({ orderBy: [{ isActive: "desc" }, { name: "asc" }] });
  return <SupplierAdmin initialSuppliers={suppliers} />;
}
