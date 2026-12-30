import ParfumCard from "@/components/ui/ParfumCard";
import { prisma } from "@/lib/prisma";
import { getParfumByNoteDb } from "@/lib/parfum-service";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export const revalidate = 0;

const getNoteCached = cache((slug: string) =>
  prisma.note.findUnique({ where: { slug } }),
);

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const note = await getNoteCached(slug);
  if (!note) return { title: "Note Tidak Ditemukan" };
  return {
    title: `Parfum dengan Note ${note.label}`,
    description: note.description,
  };
}

export default async function NoteDetailPage({ params }: Props) {
  const { slug } = await params;

  const note = await getNoteCached(slug);
  if (!note) notFound();

  const relatedParfum = await getParfumByNoteDb(note.label);

  const relatedNotesDb = await prisma.note.findMany({
    where: { category: note.category, id: { not: note.id } },
    take: 4,
    include: { _count: { select: { parfumNotes: true } } },
  });
  const relatedNotes = relatedNotesDb.map((n) => ({
    ...n,
    parfumCount: n._count.parfumNotes,
  }));

  return (
    <>
      <main className="pt-20">
        <div
          className="px-4 md:px-8 lg:px-12 py-14 md:py-20 relative overflow-hidden"
          style={{ backgroundColor: `${note.accent}12` }}
        >
          <div
            className="absolute -top-16 -right-16 w-80 h-80 rounded-full pointer-events-none"
            style={{ background: `radial-gradient(circle, ${note.accent}20 0%, transparent 70%)` }}
          />

          <div className="flex items-center gap-2 text-xs text-text-muted mb-6 md:mb-8">
            <Link href="/notes" className="hover:text-primary transition-colors no-underline">Notes</Link>
            <span>/</span>
            <span className="text-heading">{note.category}</span>
            <span>/</span>
            <span className="text-heading">{note.label}</span>
          </div>

          <div className="flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-8">
            <div
              className="w-20 h-20 md:w-28 md:h-28 rounded-full flex items-center justify-center text-4xl md:text-5xl shrink-0 overflow-hidden relative"
              style={note.imageUrl ? undefined : { backgroundColor: `${note.accent}20` }}
            >
              {isSafeImageSrc(note.imageUrl) ? (
                <Image src={cldUrl(note.imageUrl, 200)} alt={note.label} fill sizes="112px" className="object-cover" />
              ) : (
                note.emoji
              )}
            </div>

            <div>
              <div
                className="inline-block text-[0.65rem] tracking-[0.15em] uppercase font-medium px-3 py-1 rounded-full mb-3"
                style={{ backgroundColor: `${note.accent}18`, color: note.accent }}
              >
                {note.category}
              </div>
              <h1 className="font-cormorant text-4xl md:text-6xl font-light text-heading leading-tight mb-4">
                {note.label}
              </h1>
              <p className="text-sm md:text-base leading-relaxed text-text-muted max-w-xl mb-6">
                {note.description}
              </p>
              <div className="flex gap-6 md:gap-8">
                <div>
                  <span className="block font-cormorant text-3xl font-semibold" style={{ color: note.accent }}>
                    {relatedParfum.length}
                  </span>
                  <span className="text-[0.7rem] tracking-widest uppercase text-text-muted">Parfum</span>
                </div>
                <div>
                  <span className="block font-cormorant text-3xl font-semibold" style={{ color: note.accent }}>
                    {note.category}
                  </span>
                  <span className="text-[0.7rem] tracking-widest uppercase text-text-muted">Kategori</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 md:px-8 lg:px-12 py-12 md:py-16">
          <div className="flex justify-between items-end mb-8 md:mb-10">
            <div>
              <div className="text-[0.7rem] tracking-[0.2em] uppercase mb-2" style={{ color: note.accent }}>
                Koleksi
              </div>
              <h2 className="font-cormorant text-2xl md:text-3xl font-light text-heading">
                Parfum dengan Note {note.label}
              </h2>
            </div>
            <span className="text-xs text-text-muted hidden md:block">
              {relatedParfum.length} parfum tersedia
            </span>
          </div>

          {relatedParfum.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
              {relatedParfum.map((p) => (
                <ParfumCard key={p.slug} {...p} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-sm text-text-muted">
              Belum ada parfum dengan note {note.label} di database kami.
            </div>
          )}
        </div>

        {relatedNotes.length > 0 && (
          <div className="border-t border-border bg-surface px-4 md:px-8 lg:px-12 py-12 md:py-16">
            <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">
              Kategori {note.category}
            </div>
            <h2 className="font-cormorant text-2xl md:text-3xl font-light text-heading mb-6 md:mb-8">
              Notes Serupa
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {relatedNotes.map((related) => (
                <Link
                  key={related.id}
                  href={`/notes/${related.slug}`}
                  className="group flex items-center gap-3 bg-background border border-border rounded-2xl px-4 py-4 no-underline hover:-translate-y-1 transition-all duration-200 hover:shadow-md"
                >
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0"
                    style={{ backgroundColor: `${related.accent}15` }}
                  >
                    {related.emoji}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-heading group-hover:text-primary transition-colors">
                      {related.label}
                    </div>
                    <div className="text-[0.68rem] text-text-muted">
                      {related.parfumCount} parfum
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
