import Link from "next/link";
import { ArrowRight, Droplets, Star } from "lucide-react";
import Image from "next/image";
import Button from "@/components/ui/Button";
import type { ParfumListItem } from "@/lib/api-types";
import HeroVideo from "@/components/home/HeroVideo";
import { HERO_CLIPS } from "@/components/home/hero-clips";

const HERO_VIDEO_ENABLED = true;

type Props = {
  parfumCount: number;
  reviewCount: number;
  brandCount: number;
  editorPick?: ParfumListItem | null;
};

export default function HeroSection({
  parfumCount,
  reviewCount,
  brandCount,
  editorPick,
}: Props) {
  const stats = [
    { num: parfumCount.toLocaleString("id-ID"), label: "Parfum" },
    { num: reviewCount.toLocaleString("id-ID"), label: "Ulasan" },
    { num: brandCount.toLocaleString("id-ID"), label: "Brand" },
  ];

  return (
    <section className="min-h-screen pt-20 relative overflow-hidden isolate">
      <Image
        src="/fragrance-hero-3.webp"
        alt="Ilustrasi botol parfum sebagai latar hero"
        fill
        priority
        sizes="100vw"
        className="object-cover -z-10"
      />
      {HERO_VIDEO_ENABLED && <HeroVideo clips={HERO_CLIPS} />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/60 to-black/30 md:to-transparent" />

      <div className="flex flex-col justify-center px-4 py-12 md:px-12 md:py-20 relative z-10 min-h-[calc(100vh-5rem)]">
        <h1 className="font-[family-name:var(--font-cormorant)] text-4xl md:text-7xl font-light leading-[1.1] text-white mb-6">
          Temukan aroma
          <br />
          yang berbicara
          <br />
          tentang dirimu
        </h1>

        <p className="text-sm leading-relaxed text-white/85 max-w-md mb-10">
          Katalog parfum terlengkap dengan ulasan jujur pecinta fragrance
          Indonesia. Dari top notes hingga dry down, temukan semua di sini.
        </p>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button variant="primary" asChild className="hover:-translate-y-px">
            <Link href="/parfum">Jelajahi Parfum</Link>
          </Button>
          <Link
            href="/artikel"
            className="flex min-h-11 items-center gap-2 text-xs font-medium tracking-wide text-white no-underline hover:text-white/80 transition-colors duration-200"
          >
            Baca Artikel <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-6 mt-12 pt-8 border-t border-white/20 md:flex md:gap-10 md:mt-16">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0">
              <span className="block font-[family-name:var(--font-cormorant)] text-2xl md:text-3xl font-semibold text-white [overflow-wrap:anywhere]">
                {s.num}
              </span>
              <span className="text-[0.72rem] tracking-widest uppercase text-white/70">
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {editorPick && (
          <Link
            href={`/parfum/${editorPick.slug}`}
            className="group mt-8 w-full min-w-0 md:mt-0 md:w-auto md:max-w-xs md:absolute md:bottom-10 md:right-10 flex items-center justify-between gap-4 bg-black/55 backdrop-blur-md border border-white/20 rounded-2xl p-4 pr-6 no-underline shadow-xl hover:border-white/50 hover:-translate-y-1 transition-all duration-300"
          >
            <span className="w-14 h-14 rounded-xl flex items-center justify-center text-white bg-white/10 border border-white/20 flex-none">
              <Droplets size={24} aria-hidden="true" />
            </span>
            <span className="flex flex-col min-w-0">
              <span className="text-[0.62rem] tracking-[0.2em] uppercase text-white/85 mb-0.5">
                Pilihan Editor
              </span>
              <span className="font-[family-name:var(--font-cormorant)] text-lg font-semibold text-white [overflow-wrap:anywhere]">
                {editorPick.name}
              </span>
              <span className="text-xs text-white/75 [overflow-wrap:anywhere]">
                {editorPick.brand}
              </span>
              <span className="flex items-center gap-1 text-xs font-medium text-amber-300 mt-0.5">
                <Star size={11} fill="currentColor" />
                {Number(editorPick.rating).toFixed(1)}
              </span>
            </span>
            <ArrowRight
              size={16}
              className="text-white/70 group-hover:text-white group-hover:translate-x-0.5 transition-all duration-200 flex-none"
            />
          </Link>
        )}
      </div>
    </section>
  );
}