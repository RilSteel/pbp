import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import NoteForm from "@/components/admin/NoteForm";

export default async function EditNotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const note = await prisma.note.findUnique({ where: { id } });

  if (!note) notFound();

  return (
    <div>
      <h1 className="font-cormorant text-3xl text-heading mb-6">
        Edit — {note.label}
      </h1>
      <NoteForm
        initial={{
          id: note.id,
          label: note.label,
          emoji: note.emoji,
          imageUrl: note.imageUrl,
          category: note.category,
          description: note.description,
          color: note.color,
          accent: note.accent,
        }}
      />
    </div>
  );
}
