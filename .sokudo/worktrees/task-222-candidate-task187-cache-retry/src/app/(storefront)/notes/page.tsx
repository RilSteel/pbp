import NotesGrid from "@/components/notes/NotesGrid";
import { noteCategories } from "@/lib/notes";
import { prisma } from "@/lib/prisma";
import { catalogCache } from "@/lib/cache";
import type { Metadata } from "next";

export const revalidate = 0;

export const metadata: Metadata = {
  title: "Eksplorasi Notes",
  description: "Jelajahi parfum berdasarkan notes favoritmu — dari floral jasmine, woody oud, hingga citrus bergamot.",
};

const getNotesDataCached = catalogCache("notes:data", async () => {
  const [notesDb, totalParfum] = await Promise.all([
    prisma.note.findMany({
      orderBy: { category: "asc" },
      include: { _count: { select: { parfumNotes: true } } },
    }),
    prisma.parfum.count(),
  ]);
  const notesWithCount = notesDb.map((n) => ({
    label: n.label,
    emoji: n.emoji,
    imageUrl: n.imageUrl,
    category: n.category,
    description: n.description,
    color: n.color,
    accent: n.accent,
    parfumCount: n._count.parfumNotes,
  }));
  return { totalNotes: notesDb.length, notesWithCount, totalParfum };
});

export default async function NotesPage() {
  const { totalNotes, notesWithCount, totalParfum } = await getNotesDataCached();
  return (
    <>
      <main className="pt-20">
        <div className="bg-[#161513] px-4 md:px-8 lg:px-12 py-14 md:py-16 relative overflow-hidden">
          <div
            className="absolute -top-20 -right-20 w-96 h-96 rounded-full pointer-events-none bg-radial-primary"
          />
          <div
            className="absolute bottom-0 left-1/3 w-64 h-64 rounded-full pointer-events-none bg-radial-accent opacity-80"
          />
          <div className="text-sm font-medium text-accent mb-3">
            Eksplorasi
          </div>
          <h1 className="font-cormorant text-4xl md:text-6xl font-light text-white leading-tight mb-4">
            Jelajahi notes
            <br />
            favoritmu
          </h1>
          <p className="text-sm text-white/60 max-w-lg leading-relaxed">
            Setiap parfum tersusun dari ratusan bahan alami dan sintetis. Mulai dari
            eksplorasi note yang paling kamu sukai, dan temukan parfum yang tepat untukmu.
          </p>
          <div className="flex gap-6 md:gap-8 mt-8 md:mt-10 pt-6 md:pt-8 border-t border-white/10">
            {[[String(totalNotes), "Notes"], [totalParfum.toLocaleString("id-ID"), "Parfum"], [String(noteCategories.length - 1), "Kategori"]].map(([num, label]) => (
              <div key={label}>
                <span className="block font-cormorant text-2xl font-semibold text-white">{num}</span>
                <span className="text-[0.7rem] tracking-widest uppercase text-white/50">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <NotesGrid notes={notesWithCount} categories={noteCategories} />
      </main>
    </>
  );
}
