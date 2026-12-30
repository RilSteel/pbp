import NotesBreakdown from "@/components/parfum/detail/NotesBreakdown";
import ScrollReveal from "@/components/parfum/detail/ScrollReveal";
import ReviewSection from "@/components/parfum/detail/ReviewSection";
import PerformanceVoter from "@/components/parfum/detail/PerformanceVoter";
import CollectionButton from "@/components/parfum/detail/CollectionButton";
import ParfumGallery from "@/components/parfum/detail/ParfumGallery";
import AddToCartButton from "@/components/parfum/AddToCartButton";
import MobileBuyBar from "@/components/parfum/MobileBuyBar";
import TrustBlock from "@/components/ui/TrustBlock";
import ParfumCard from "@/components/ui/ParfumCard";
import { getParfumDetailDb, getSimilarParfumDb } from "@/lib/parfum-service";
import { getAccordAccentClass } from "@/lib/accord-accent";
import { buildWhatsAppLink, isWhatsAppConfigured } from "@/lib/whatsapp";
import { MessageCircle } from "lucide-react";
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

  if (!isWhatsAppConfigured()) {
    console.warn(
      "[whatsapp] NEXT_PUBLIC_WHATSAPP_NUMBER belum diisi/masih placeholder — tombol 'Tanya via WhatsApp' bakal ngarah ke nomor contoh, bukan nomor toko asli."
    );
  }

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
          <div className="px-4 sm:px-8 md:px-12 py-16 grid grid-cols-1 md:grid-cols-2 gap-12 items-center max-w-7xl mx-auto">
            <ScrollReveal>
              <ParfumGallery
                images={parfum.imageUrl ? [parfum.imageUrl] : []}
                emoji={parfum.emoji}
                name={parfum.name}
                bgGradient={parfum.bgGradient}
              />
            </ScrollReveal>

            <ScrollReveal delay={0.25}>
              <div>
              <div className="flex items-center gap-2 text-xs text-text-muted mb-6">
                <Link href="/parfum" className="hover:text-primary transition-colors no-underline">Parfum</Link>
                <span>/</span>
                <span className="text-heading">{parfum.name}</span>
              </div>

              <Link href={`/brand/${parfum.brandSlug}`} className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2 hover:opacity-70 transition-opacity no-underline">
                {parfum.brand}
              </Link>
              <h1 className="font-cormorant text-5xl md:text-6xl font-light text-heading leading-tight mb-2">
                {parfum.name}
              </h1>
              <div className="flex items-center gap-3 mb-6">
                {parfum.rating > 0 ? (
                  <>
                    <span className="text-warning font-medium">★ {parfum.rating}</span>
                    <span className="text-xs text-text-muted">({parfum.totalReviews.toLocaleString()} ulasan)</span>
                  </>
                ) : (
                  <span className="text-xs text-primary font-medium uppercase tracking-wide">Baru — belum ada ulasan</span>
                )}
                {parfum.year && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-border" />
                    <span className="text-xs text-text-muted">{parfum.year}</span>
                  </>
                )}
              </div>

              {parfum.dupeInfo && (
                <p className="text-xs text-primary bg-primary/5 border border-primary/20 rounded-lg px-3 py-2 mb-4 max-w-lg leading-relaxed">
                  💡 {parfum.dupeInfo}
                </p>
              )}

              <p className="text-sm leading-relaxed text-text-muted mb-8 max-w-lg">
                {parfum.description}
              </p>

              <div className="grid grid-cols-2 gap-3 mb-8">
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
                ].map(([label, value, source]) => (
                  <div key={label} className="bg-background border border-border rounded-xl px-4 py-3">
                    <div className="text-[0.65rem] tracking-[0.12em] uppercase text-text-muted mb-0.5">{label}</div>
                    <div className={`text-sm font-medium ${label === "Accord" ? getAccordAccentClass(parfum.accord) : "text-heading"}`}>{value}</div>
                    {source && (
                      <div className="text-[0.6rem] tracking-wide uppercase text-text-muted/70 mt-0.5">{source}</div>
                    )}
                  </div>
                ))}
              </div>

              <div id="pdp-hero-cta" className="flex flex-wrap gap-3">
                <AddToCartButton parfumId={parfum.id} outOfStock={parfum.stock <= 0} />
                <a
                  href={buildWhatsAppLink({ name: parfum.name, brand: parfum.brand })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-border text-text-main px-6 py-3.5 text-sm font-medium rounded-full bg-transparent cursor-pointer hover:border-primary hover:text-primary transition-colors duration-200 no-underline"
                >
                  <MessageCircle size={16} />
                  Tanya via WhatsApp
                </a>
                <CollectionButton parfumId={parfum.id} />
                <Link
                  href="#review-composer"
                  className="border border-border text-text-main px-6 py-3.5 text-sm font-medium rounded-full bg-transparent cursor-pointer hover:border-primary hover:text-primary transition-colors duration-200 no-underline inline-flex items-center justify-center"
                >
                  Tulis Review
                </Link>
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
