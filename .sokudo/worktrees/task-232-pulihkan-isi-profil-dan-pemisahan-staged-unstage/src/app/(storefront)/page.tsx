import ArtikelSection from "@/components/home/ArtikelSection";
import NotesExplorer from "@/components/home/NotesExplorer";
import ParfumCard from "@/components/ui/ParfumCard";

import { getParfumListDb } from "@/lib/parfum-service";
import { getArtikelListDb } from "@/lib/artikel-service";
import { prisma } from "@/lib/prisma";
import { catalogCache } from "@/lib/cache";
import type {
  ParfumListItem,
  ParfumListResponse,
  ArtikelListResponse,
} from "@/lib/api-types";
import Link from "next/link";
import HeroSection from "@/components/home/HeroSection";

export const revalidate = 0;

type HomeData = {
  featuredParfum: ParfumListResponse;
  featuredArtikel: ArtikelListResponse;
  parfumCount: number;
  reviewCount: number;
  brandCount: number;
  editorPick: ParfumListItem | null;
};

const getHomeDataCached = catalogCache("home:data", async (): Promise<HomeData> => {
  const [featuredParfum, featuredArtikel, parfumCount, reviewCount, brandCount, editorPickData] =
    await Promise.all([
      getParfumListDb({ page: 1, pageSize: 8 }),
      getArtikelListDb({ page: 1, pageSize: 3 }),
      prisma.parfum.count(),
      prisma.review.count({ where: { isSeedData: false } }),
      prisma.brand.count(),
      getParfumListDb({ sort: "rating", page: 1, pageSize: 1 }),
    ]);

  return {
    featuredParfum,
    featuredArtikel,
    parfumCount,
    reviewCount,
    brandCount,
    editorPick: editorPickData.items[0] ?? null,
  };
});

export default async function HomePage() {
  const {
    featuredParfum,
    featuredArtikel,
    parfumCount,
    reviewCount,
    brandCount,
    editorPick,
  } = await getHomeDataCached();

  return (
    <>
      <main>
        <HeroSection
          parfumCount={parfumCount}
          reviewCount={reviewCount}
          brandCount={brandCount}
          editorPick={editorPick}
        />

        <section className="px-4 md:px-8 lg:px-12 py-16 md:py-24 bg-surface relative overflow-hidden">
          <div
            className="absolute -top-24 -right-24 w-96 h-96 rounded-full pointer-events-none bg-radial-primary opacity-80"
          />
          <div className="flex justify-between items-end mb-8 md:mb-12">
            <div>
              <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">
                Koleksi Pilihan
              </div>
              <h2 className="font-cormorant text-3xl md:text-5xl font-light text-heading leading-tight">
                Parfum Terpopuler
                <br />
                Minggu Ini
              </h2>
            </div>
            <Link
              href="/parfum"
              className="hidden md:flex items-center gap-2 text-sm text-text-muted no-underline hover:text-primary hover:underline transition-colors whitespace-nowrap"
            >
              Lihat Semua
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
            {featuredParfum.items.map((p) => (
              <ParfumCard key={p.slug} {...p} large={false} />
            ))}
          </div>

          <div className="flex justify-center mt-6 md:hidden">
            <Link
              href="/parfum"
              className="border border-border text-text-main px-8 py-3 text-sm font-medium rounded-full no-underline hover:border-primary hover:text-primary transition-colors"
            >
              Lihat Semua Parfum
            </Link>
          </div>
        </section>

        <ArtikelSection featuredArtikel={featuredArtikel.items} />
        <NotesExplorer />
      </main>
    </>
  );
}
