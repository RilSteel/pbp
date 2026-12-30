import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import Image from "next/image";
import Button from "@/components/ui/Button";
import type { ParfumListItem } from "@/lib/api-types";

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
    <section className="min-h-screen pt-20 relative overflow-hidden">
      <div className="flex flex-col justify-center px-8 md:px-12 py-20 relative z-10">
        <Image
          src="/fragrance-hero-2.webp"
          alt="Ilustrasi botol parfum sebagai latar hero"
          fill
          priority
          sizes="100vw"
          className="object-cover -z-10"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/60 to-black/30 md:to-transparent" />
        <h1 className="font-[family-name:var(--font-cormorant)] text-5xl md:text-7xl font-light leading-[1.1] text-white mb-6 animate-[fadeUp_0.7s_ease_0.2s_forwards] opacity-0">
          Temukan aroma
          <br />
          yang berbicara
          <br />
          tentang dirimu
        </h1>

        <p className="text-sm leading-relaxed text-white/85 max-w-md mb-10 animate-[fadeUp_0.7s_ease_0.3s_forwards] opacity-0">
          Katalog parfum terlengkap dengan ulasan jujur pecinta fragrance
          Indonesia. Dari top notes hingga dry down — temukan semua di sini.
        </p>

        <div className="flex items-center gap-6 animate-[fadeUp_0.7s_ease_0.4s_forwards] opacity-0">
          <Button variant="primary" asChild className="hover:-translate-y-px">
            <Link href="/parfum">Jelajahi Parfum</Link>
          </Button>
          <Link
            href="/artikel"
            className="flex items-center gap-2 text-xs font-medium tracking-wide text-white no-underline hover:text-white/80 transition-colors duration-200"
          >
            Baca Artikel <ArrowRight size={14} />
          </Link>
        </div>

        <div className="flex gap-10 mt-16 pt-8 border-t border-white/20 animate-[fadeUp_0.7s_ease_0.5s_forwards] opacity-0">
          {stats.map((s) => (
            <div key={s.label}>
              <span className="block font-[family-name:var(--font-cormorant)] text-3xl font-semibold text-white">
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
            className="group mt-8 w-full md:mt-0 md:w-auto md:max-w-xs md:absolute md:bottom-10 md:right-10 flex items-center justify-between gap-4 bg-background/80 backdrop-blur-md border border-border rounded-2xl p-4 pr-6 no-underline shadow-[var(--shadow-card)] hover:border-primary hover:-translate-y-1 transition-all duration-300 animate-[fadeUp_0.7s_ease_0.6s_forwards] opacity-0"
          >
            <span className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl bg-surface border border-border flex-none">
              {editorPick.emoji}
            </span>
            <span className="flex flex-col min-w-0">
              <span className="text-[0.62rem] tracking-[0.2em] uppercase text-primary mb-0.5">
                Pilihan Editor
              </span>
              <span className="font-[family-name:var(--font-cormorant)] text-lg font-semibold text-heading truncate">
                {editorPick.name}
              </span>
              <span className="text-xs text-text-muted truncate">
                {editorPick.brand}
              </span>
              <span className="flex items-center gap-1 text-xs font-medium text-warning mt-0.5">
                <Star size={11} fill="currentColor" />
                {Number(editorPick.rating).toFixed(1)}
              </span>
            </span>
            <ArrowRight
              size={16}
              className="text-text-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-200 flex-none"
            />
          </Link>
        )}
      </div>
    </section>
  );
}
