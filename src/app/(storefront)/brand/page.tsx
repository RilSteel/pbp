import { prisma } from "@/lib/prisma";
import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const revalidate = 0;

const getBrandsCached = cache(() =>
  prisma.brand.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { parfums: true } },
    },
  }),
);

export const metadata: Metadata = {
  title: "Directory Brand",
  description: "Daftar semua brand parfum di database Fragrance de la Vie.",
};

export default async function BrandIndexPage() {
  const brands = await getBrandsCached();

  return (
    <>
      <main className="pt-20">
        <div className="bg-surface border-b border-border px-8 md:px-12 py-16">
          <div className="max-w-7xl mx-auto">
            <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">Directory</div>
            <h1 className="font-cormorant text-5xl md:text-6xl font-light text-heading leading-tight mb-4">
              Semua Brand
            </h1>
            <p className="text-sm text-text-muted">
              {brands.length.toLocaleString()} brand parfum
            </p>
          </div>
        </div>

        <div className="px-8 md:px-12 py-12 max-w-7xl mx-auto">
          {brands.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {brands.map((b) => (
                <Link
                  key={b.id}
                  href={`/brand/${b.slug}`}
                  className="group bg-background border border-border rounded-2xl px-6 py-5 flex items-center justify-between no-underline transition-colors hover:border-primary"
                >
                  <span className="font-cormorant text-xl font-light text-heading group-hover:text-primary transition-colors">
                    {b.name}
                  </span>
                  <span className="text-xs text-text-muted">
                    {b._count.parfums.toLocaleString()} parfum
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-sm text-text-muted">
              Belum ada brand di database.
            </div>
          )}
        </div>
      </main>
    </>
  );
}