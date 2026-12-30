import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ArtikelForm from "@/components/admin/ArtikelForm";

export default async function EditArtikelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const artikel = await prisma.artikel.findUnique({
    where: { id },
    include: { content: { orderBy: { order: "asc" } } },
  });

  if (!artikel) notFound();

  return (
    <div>
      <h1 className="font-cormorant text-3xl text-heading mb-6">
        Edit — {artikel.title}
      </h1>
      <ArtikelForm
        initial={{
          id: artikel.id,
          title: artikel.title,
          tag: artikel.tag,
          author: artikel.author,
          readTime: artikel.readTime,
          excerpt: artikel.excerpt,
          imageUrl: artikel.imageUrl,
          large: artikel.large,
          content: artikel.content.map((b) => ({ type: b.type, text: b.text })),
        }}
      />
    </div>
  );
}
