import ArtikelCard from "@/components/ui/ArtikelCard";
import type { ArtikelListItem } from "@/lib/api-types";
import Link from "next/link";

type Props = {
  featuredArtikel: ArtikelListItem[];
};

export default function ArtikelSection({ featuredArtikel }: Props) {
  return (
    <section className="px-8 md:px-12 py-24 bg-background">
      <div className="flex justify-between items-end mb-12">
        <div>
          <div className="text-sm font-medium text-primary mb-2">
            Dari redaksi
          </div>
          <h2 className="font-cormorant text-4xl md:text-5xl font-light text-heading leading-tight">
            Artikel &<br />
            Panduan Parfum
          </h2>
        </div>
        <Link
          href="/artikel"
          className="hidden md:flex items-center gap-2 text-sm text-text-muted no-underline hover:text-primary hover:underline transition-colors whitespace-nowrap"
        >
          Semua Artikel
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 md:grid-rows-2 gap-8">
        {featuredArtikel.map((a) => (
          <div key={a.slug} className={a.large ? "md:col-span-2 md:row-span-2" : ""}>
            <ArtikelCard {...a} />
          </div>
        ))}
      </div>
    </section>
  );
}
