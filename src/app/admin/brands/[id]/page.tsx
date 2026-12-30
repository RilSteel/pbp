import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import BrandForm from "@/components/admin/BrandForm";

export default async function EditBrandPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const brand = await prisma.brand.findUnique({ where: { id } });
  if (!brand) notFound();

  return (
    <div>
      <h1 className="font-cormorant text-3xl text-heading mb-6">
        Edit — {brand.name}
      </h1>
      <BrandForm initial={{ id: brand.id, name: brand.name, slug: brand.slug }} />
    </div>
  );
}
