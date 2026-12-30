import ArtikelCard from "@/components/ui/ArtikelCard";
import { getArtikelDetailDb, getRelatedArtikelDb } from "@/lib/artikel-service";
import { formatIndonesianDate, isSafeImageSrc } from "@/lib/format";
import { cldUrl } from "@/lib/cloudinary";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Clock, Calendar, User } from "lucide-react";

export const revalidate = 0;

const getArtikelDetailCached = cache((slug: string) => getArtikelDetailDb(slug));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const artikel = await getArtikelDetailCached(slug);
  if (!artikel) return { title: "Artikel Tidak Ditemukan" };
  return {
    title: artikel.title,
    description: artikel.excerpt,
  };
}

export default async function ArtikelDetailPage({ params }: Props) {
  const { slug } = await params;
  const artikel = await getArtikelDetailCached(slug);

  if (!artikel) notFound();

  const relatedArtikel = await getRelatedArtikelDb(slug, artikel.tag);

  return (
    <>
      <main className="pt-20">
        <div className="bg-surface border-b border-border px-8 md:px-12 py-16 max-w-4xl mx-auto">
          <div className="flex items-center gap-2 text-xs text-text-muted mb-6">
            <Link href="/artikel" className="hover:text-primary transition-colors no-underline">Artikel</Link>
            <span>/</span>
            <span className="text-heading">{artikel.tag}</span>
          </div>

          <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-3">
            {artikel.tag}
          </div>
          <h1 className="font-cormorant text-4xl md:text-5xl font-light text-heading leading-tight mb-6">
            {artikel.title}
          </h1>
          <p className="text-base leading-relaxed text-text-muted mb-8">
            {artikel.excerpt}
          </p>

          <div className="flex flex-wrap items-center gap-5 text-xs text-text-muted pt-6 border-t border-border">
            <div className="flex items-center gap-1.5">
              <User size={13} />
              {artikel.author}
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={13} />
              {formatIndonesianDate(artikel.date)}
            </div>
            <div className="flex items-center gap-1.5">
              <Clock size={13} />
              {artikel.readTime}
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-8 md:px-12 pt-10">
          <div
            className="relative w-full aspect-video md:aspect-[2/1] md:max-h-[420px] rounded-xl overflow-hidden flex items-center justify-center text-8xl"
            style={artikel.imageUrl ? undefined : { background: artikel.bgGradient }}
          >
            {isSafeImageSrc(artikel.imageUrl) ? (
              <Image
                src={cldUrl(artikel.imageUrl, 1600)}
                alt={artikel.title}
                fill
                priority
                sizes="(max-width: 896px) 100vw, 800px"
                className="object-cover"
              />
            ) : (
              <span className="opacity-50">{artikel.emoji}</span>
            )}
          </div>
        </div>

        <article className="px-8 md:px-12 py-12 max-w-3xl mx-auto">
          {artikel.content.map((block, i) => {
            if (block.type === "paragraph") {
              return (
                <p key={i} className="text-base leading-relaxed text-text-muted mb-6">
                  {block.text}
                </p>
              );
            }
            if (block.type === "heading") {
              return (
                <h2 key={i} className="font-cormorant text-3xl font-light text-heading mt-10 mb-4">
                  {block.text}
                </h2>
              );
            }
            if (block.type === "callout") {
              return (
                <div key={i} className="bg-surface border-l-4 border-primary rounded-r-xl px-6 py-4 my-6">
                  <p className="text-sm leading-relaxed text-text-main">{block.text}</p>
                </div>
              );
            }
            return null;
          })}
        </article>

        <div className="border-t border-border bg-surface">
          <div className="px-8 md:px-12 py-16 max-w-7xl mx-auto">
            <div className="text-[0.7rem] tracking-[0.2em] uppercase text-primary mb-2">
              Baca Juga
            </div>
            <h2 className="font-cormorant text-3xl font-light text-heading mb-8">
              Artikel Terkait
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedArtikel.map((a) => (
                <ArtikelCard key={a.slug} {...a} large={false} />
              ))}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
