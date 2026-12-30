import { Suspense } from "react";

import ParfumBrowser from "@/components/parfum/ParfumBrowser";
import { getParfumListDb, parsePriceRangeParam } from "@/lib/parfum-service";
import { prisma } from "@/lib/prisma";
import { catalogCache } from "@/lib/cache";
import type { Metadata } from "next";

export const revalidate = 0;

export const metadata: Metadata = {
  title: "Katalog Parfum",
  description: "Jelajahi ribuan parfum dari seluruh dunia. Filter berdasarkan notes, accord, brand, dan longevity.",
};

const accords = ["Semua", "Floral", "Woody", "Citrus", "Fruity", "Oriental", "Aquatic", "Gourmand", "Spicy", "Aromatic"];
const PAGE_SIZE = 8;

const getCatalogStatsCached = catalogCache("catalog:stats", async () => {
  const [parfumCount, brandCount, noteCount] = await Promise.all([
    prisma.parfum.count(),
    prisma.brand.count(),
    prisma.note.count(),
  ]);
  return { parfumCount, brandCount, noteCount };
});

const getBrandsCached = catalogCache(
  "catalog:brands",
  () =>
    prisma.brand.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  300
);

type Props = {
  searchParams: Promise<{ accord?: string; sort?: string; brand?: string; gender?: string; price?: string; page?: string }>;
};

async function ParfumBrowserSection({ searchParams }: Props) {
  const sp = await searchParams;
  const urlPage = Math.min(Math.max(1, Number(sp.page) || 1), 100);

  const { minPrice, maxPrice } = parsePriceRangeParam(sp.price ?? null);

  const [initialData, brands] = await Promise.all([
    getParfumListDb({
      accord: sp.accord ?? null,
      brand: sp.brand ?? null,
      gender: sp.gender ?? null,
      minPrice,
      maxPrice,
      sort: sp.sort ?? null,
      page: 1,
      pageSize: urlPage * PAGE_SIZE,
    }),
    getBrandsCached(),
  ]);
  initialData.page = urlPage;

  const dataKey = `${sp.accord ?? "Semua"}::${sp.sort ?? "popular"}::${sp.brand ?? ""}::${sp.gender ?? "Semua"}::${sp.price ?? ""}::${urlPage}`;

  return <ParfumBrowser accords={accords} initialData={initialData} brands={brands} dataKey={dataKey} />;
}

export default async function ParfumPage({ searchParams }: Props) {
  const { parfumCount, brandCount, noteCount } = await getCatalogStatsCached();
  const stats: [string, string][] = [
    [parfumCount.toLocaleString("id-ID"), "Parfum"],
    [brandCount.toLocaleString("id-ID"), "Brand"],
    [noteCount.toLocaleString("id-ID"), "Notes"],
  ];

  return (
    <>
      <main className="pt-20">
        <div className="bg-surface px-4 md:px-8 lg:px-12 py-12 md:py-16 border-b border-border relative overflow-hidden">
          <div
            className="absolute -top-20 -right-20 w-80 h-80 rounded-full pointer-events-none bg-radial-primary"
          />
          <div className="text-sm font-medium text-primary mb-3">
            Katalog lengkap
          </div>
          <h1 className="font-cormorant text-4xl md:text-6xl font-light text-heading leading-tight mb-4">
            Jelajahi semua parfum
          </h1>
          <p className="text-sm text-text-muted max-w-lg leading-relaxed">
            Dari eau de cologne ringan hingga extrait de parfum yang intens —
            temukan aroma yang paling berbicara untukmu.
          </p>
          <div className="flex gap-6 md:gap-8 mt-6 md:mt-8 pt-6 md:pt-8 border-t border-border">
            {stats.map(([num, label]) => (
              <div key={label}>
                <span className="block font-cormorant text-2xl font-semibold text-heading">{num}</span>
                <span className="text-[0.7rem] tracking-widest uppercase text-text-muted">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 md:px-8 lg:px-12 py-8 md:py-12">
          <Suspense fallback={null}>
            <ParfumBrowserSection searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
