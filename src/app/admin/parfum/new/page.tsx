import { prisma } from "@/lib/prisma";
import ParfumForm from "@/components/admin/ParfumForm";

export default async function NewParfumPage() {
  const brands = await prisma.brand.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <h1 className="font-cormorant text-3xl text-heading mb-6">
        Tambah Parfum Baru
      </h1>
      <ParfumForm brands={brands} />
    </div>
  );
}
