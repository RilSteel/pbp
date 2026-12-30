import NotesBreakdown from "@/components/parfum/detail/NotesBreakdown";
import ScrollReveal from "@/components/parfum/detail/ScrollReveal";
import ReviewSection from "@/components/parfum/detail/ReviewSection";
import PerformanceVoter from "@/components/parfum/detail/PerformanceVoter";
import CollectionButton from "@/components/parfum/detail/CollectionButton";
import ParfumGallery from "@/components/parfum/detail/ParfumGallery";
import AddToCartButton from "@/components/parfum/AddToCartButton";
import MobileBuyBar from "@/components/parfum/MobileBuyBar";
import Button from "@/components/ui/Button";
import TrustBlock from "@/components/ui/TrustBlock";
import ParfumCard from "@/components/ui/ParfumCard";
import { getParfumDetailDb, getSimilarParfumDb } from "@/lib/parfum-service";
import { getAccordAccentClass } from "@/lib/accord-accent";
import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const revalidate = 0;

const getParfumDetailCached = cache((slug: string) => getParfumDetailDb(slug));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const parfum = await getParfumDetailCached(slug);
  if (!parfum) return { title: "Parfum Tidak Ditemukan" };
  return {
    title: `${parfum.name} — ${parfum.brand}`,
    description: parfum.description,
    alternates: { canonical: `/parfum/${slug}` },
  };
}

export default async function ParfumDetailPage({ params }: Props) {
  const { slug } = await params;

  const [parfum, similarParfum] = await Promise.all([
    getParfumDetailCached(slug),
    getSimilarParfumDb(slug),
  ]);

  if (!parfum) notFound();

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: parfum.name,
    description: parfum.description,
    ...(parfum.imageUrl ? { image: [parfum.imageUrl] } : {}),
    brand: { "@type": "Brand", name: parfum.brand },
    ...(parfum.rating > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: parfum.rating,
            reviewCount: parfum.totalReviews,
          },
        }
      : {}),
    ...(parfum.price !== undefined
      ? {
          offers: {
            "@type": "Offer",
            url: `${baseUrl}/parfum/${parfum.slug}`,
            price: parfum.price,
            priceCurrency: "IDR",
            availability:
              parfum.stock > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <main className="pt-20">
        <div className="bg-surface border-b border-border">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-4 py-10 sm:px-8 sm:py-12 md:grid-cols-2 md:items-center md:gap-12 md:px-12 md:py-16">
            <ScrollReveal className="min-w-0">
              <ParfumGallery
                images={parfum.imageUrl ? [parfum.imageUrl] : []}
                emoji={parfum.emoji}
                name={parfum.name}
                bgGradient={parfum.bgGradient}
              />
            </ScrollReveal>

            <ScrollReveal delay={0.25} className="min-w-0">
              <div className="min-w-0">
                <nav aria-label="Breadcrumb" className="mb-4 text-xs text-text-muted sm:mb-5">
                  <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <li>
                      <Link
                        href="/parfum"
                        className="inline-flex min-h-11 items-center rounded-sm no-underline transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                      >
                        Parfum
                      </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li className="min-w-0 flex-1">
                      <span aria-current="page" className="block text-heading [overflow-wrap:anywhere]">
                        {parfum.name}
                      </span>
                    </li>
                  </ol>
                </nav>

                <Link
                  href={`/brand/${parfum.brandSlug}`}
                  className="mb-1 inline-flex min-h-11 max-w-full items-center rounded-sm text-[0.7rem] uppercase tracking-[0.2em] text-primary no-underline transition-opacity [overflow-wrap:anywhere] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  {parfum.brand}
                </Link>
                <h1 className="mb-3 font-cormorant text-4xl font-light leading-[1.05] text-heading [overflow-wrap:anywhere] sm:text-5xl md:text-6xl">
                  {parfum.name}
                </h1>
                <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
                  {parfum.rating > 0 ? (
                    <>
                      <span className="whitespace-nowrap font-medium text-warning">★ {parfum.rating}</span>
                      <span className="text-xs text-text-muted">({parfum.totalReviews.toLocaleString()} ulasan)</span>
                    </>
                  ) : (
                    <span className="text-xs font-medium uppercase tracking-wide text-primary">Baru — belum ada ulasan</span>
                  )}
                  {parfum.year && (
                    <>
                      <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-border" />
                      <span className="text-xs text-text-muted">{parfum.year}</span>
                    </>
                  )}
                </div>

                {parfum.dupeInfo && (
                  <p className="mb-4 max-w-lg rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs leading-relaxed text-primary [overflow-wrap:anywhere]">
                    💡 {parfum.dupeInfo}
                  </p>
                )}

                <p className="mb-8 max-w-lg text-sm leading-relaxed text-text-muted [overflow-wrap:anywhere]">
                  {parfum.description}
                </p>

                <div className="mb-8 grid grid-cols-1 gap-3 min-[28rem]:grid-cols-2">
                  {[
                    ["Konsentrasi", parfum.concentration, null],
                    ["Accord", parfum.accord, null],
                    ["Longevity", parfum.longevity, "Klaim Brand"],
                    ["Sillage", parfum.sillage, "Klaim Brand"],
                    ["Projection", parfum.projection, "Klaim Brand"],
                    ["Gender", parfum.gender, null],
                    ...(parfum.price ? [["Harga", `Rp ${parfum.price.toLocaleString("id-ID")}`, null] as const] : []),
                    ...(parfum.volume ? [["Volume", `${parfum.volume} ml`, null] as const] : []),
                    ...(parfum.stock > 0
                      ? [["Stok", `Tersedia (${parfum.stock})`, null] as const]
                      : [["Stok", "Habis", "Belum restock"] as const]),
                  ].filter(([, value]) => value != null && value !== "").map(([label, value, source]) => (
                    <div key={label} className="min-w-0 rounded-xl border border-border bg-background px-4 py-3">
                      <div className="mb-0.5 text-[0.65rem] uppercase tracking-[0.12em] text-text-muted">{label}</div>
                      <div className={`text-sm font-medium [overflow-wrap:anywhere] ${label === "Accord" ? getAccordAccentClass(parfum.accord) : "text-heading"}`}>{value}</div>
                      {source && (
                        <div className="mt-0.5 text-[0.6rem] uppercase tracking-wide text-text-muted/70">{source}</div>
                      )}
                    </div>
                  ))}
                </div>

                <div id="pdp-hero-cta" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <AddToCartButton parfumId={parfum.id} outOfStock={parfum.stock <= 0} />
                  <CollectionButton parfumId={parfum.id} />
                  <Button asChild variant="secondary">
                    <Link href="#review-composer">Tulis Review</Link>
                  </Button>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        <div className="px-4 sm:px-8 md:px-12 py-16 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12">
          <ScrollReveal>
            <NotesBreakdown notes={parfum.notes} />
          </ScrollReveal>

          <ScrollReveal delay={0.2}>
            <PerformanceVoter
              parfumId={parfum.id}
              initialAggregate={parfum.performance}
              initialTotalVotes={parfum.totalPerformanceVotes}
            />
          </ScrollReveal>
        </div>

        <div className="px-4 sm:px-8 md:px-12 pb-16 max-w-7xl mx-auto">
          <ScrollReveal>
            <TrustBlock />
          </ScrollReveal>
        </div>

        <div className="border-t border-border bg-surface">
          <div className="px-4 sm:px-8 md:px-12 py-16 max-w-7xl mx-auto">
            <ScrollReveal>
              <ReviewSection parfumId={parfum.id} reviews={parfum.reviews} rating={parfum.rating} total={parfum.totalReviews} />
            </ScrollReveal>
          </div>
        </div>

        <div className="px-4 sm:px-8 md:px-12 py-16 max-w-7xl mx-auto">
          <ScrollReveal>
            <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">Mungkin Kamu Suka</div>
            <h2 className="font-cormorant text-3xl font-light text-heading mb-8">
              Parfum Serupa
            </h2>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {similarParfum.map((p, i) => (
              <ScrollReveal key={p.slug} delay={0.15 + i * 0.15}>
                <ParfumCard {...p} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </main>

      <MobileBuyBar
        parfumId={parfum.id}
        name={parfum.name}
        price={parfum.price ?? null}
        outOfStock={parfum.stock <= 0}
      />
    </>
  );
}
