import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AccordForm from "@/components/admin/AccordForm";

export default async function EditAccordPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tag = await prisma.accordTag.findUnique({ where: { id } });
  if (!tag) notFound();

  return (
    <div>
      <h1 className="font-cormorant text-3xl text-heading mb-6">
        Edit — {tag.name}
      </h1>
      <AccordForm initial={{ id: tag.id, name: tag.name }} />
    </div>
  );
}
