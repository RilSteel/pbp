import ParfumCard from "@/components/ui/ParfumCard";
import { prisma } from "@/lib/prisma";
import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const revalidate = 0;

const getBrandCached = cache((slug: string) =>
  prisma.brand.findUnique({
    where: { slug },
    include: {
      parfums: {
        orderBy: { rating: "desc" },
        include: {
          brand: true,
          accords: { orderBy: { order: "asc" }, include: { tag: true } },
        },
      },
    },
  }),
);

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const brand = await getBrandCached(slug);
  if (!brand) return { title: "Brand Tidak Ditemukan" };
  return {
    title: `${brand.name} — Parfum`,
    description: `Koleksi parfum brand ${brand.name} terlengkap di Fragrance de la Vie.`,
    alternates: { canonical: `/brand/${slug}` },
  };
}

export default async function BrandDetailPage({ params }: Props) {
  const { slug } = await params;
  const brand = await getBrandCached(slug);

  if (!brand) notFound();

  const items = brand.parfums.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand.name,
    accord: p.accords.map((a) => a.tag.name).join(" · "),
    rating: p.rating,
    longevity: p.longevityLabel,
    emoji: p.emoji,
    bgGradient: p.bgGradient,
    large: false,
    imageUrl: p.imageUrl,
  }));

  return (
    <>
      <main className="pt-20">
        <div className="bg-surface border-b border-border px-8 md:px-12 py-16">
          <div className="max-w-7xl mx-auto">
            <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">Brand</div>
            <h1 className="font-cormorant text-5xl md:text-6xl font-light text-heading leading-tight mb-4">
              {brand.name}
            </h1>
            <p className="text-sm text-text-muted">
              {items.length.toLocaleString()} parfum
            </p>
          </div>
        </div>

        <div className="px-8 md:px-12 py-12 max-w-7xl mx-auto">
          {items.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
              {items.map((p) => (
                <ParfumCard key={p.slug} {...p} large={false} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-sm text-text-muted">
              Belum ada parfum dari brand ini.
            </div>
          )}
        </div>
      </main>
    </>
  );
}
