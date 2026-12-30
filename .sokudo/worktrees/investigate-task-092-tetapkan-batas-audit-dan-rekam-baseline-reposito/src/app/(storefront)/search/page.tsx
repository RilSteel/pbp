import ParfumCard from "@/components/ui/ParfumCard";
import { searchParfumsDb } from "@/lib/parfum-service";
import type { Metadata } from "next";
import Link from "next/link";

type Props = { searchParams: Promise<{ q?: string }> };

export const metadata: Metadata = {
  title: "Cari Parfum",
  description: "Temukan parfum favoritmu dari ribuan koleksi.",
};

export default async function SearchPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const { items: results, total } = q ? await searchParfumsDb(q) : { items: [], total: 0 };

  return (
    <>
      <main className="pt-28 pb-20 px-4 md:px-8 lg:px-12 max-w-7xl mx-auto">
        <h1 className="font-cormorant text-3xl font-light text-heading mb-2">
          {q ? `Hasil untuk "${q}"` : "Cari Parfum"}
        </h1>
        <p className="text-sm text-text-muted mb-8">
          {q
            ? total > 0
              ? total > results.length
                ? `Menampilkan ${results.length} dari ${total} parfum.`
                : `${total} parfum ditemukan.`
              : "Tidak ada hasil."
            : "Ketik nama parfum, brand, atau note di kolom pencarian."}
        </p>

        {results.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {results.map((p) => (
              <ParfumCard key={p.id} {...p} />
            ))}
          </div>
        ) : q ? (
          <div className="text-center py-20">
            <p className="text-text-muted text-sm mb-4">
              Parfum dengan kata kunci &quot;{q}&quot; gak ketemu.
            </p>
            <Link href="/parfum" className="text-primary hover:underline text-sm">
              Jelajahi semua parfum
            </Link>
          </div>
        ) : null}
      </main>
    </>
  );
}
