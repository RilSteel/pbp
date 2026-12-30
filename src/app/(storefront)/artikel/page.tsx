import { Suspense } from "react";

import ArtikelBrowser from "@/components/artikel/ArtikelBrowser";
import { getArtikelListDb } from "@/lib/artikel-service";
import type { Metadata } from "next";

export const revalidate = 0;

export const metadata: Metadata = {
  title: "Artikel & Panduan",
  description: "Baca artikel, review, dan panduan parfum dari tim redaksi Fragrance de la Vie.",
};

const tags = ["Semua", "Review", "Panduan Pemula", "Edukasi", "Panduan", "Rekomendasi"];
const PAGE_SIZE = 6;

type Props = {
  searchParams: Promise<{ tag?: string; sort?: string; page?: string }>;
};

async function ArtikelBrowserSection({ searchParams }: Props) {
  const sp = await searchParams;
  const urlPage = Math.min(Math.max(1, Number(sp.page) || 1), 100);

  const initialData = await getArtikelListDb({
    tag: sp.tag ?? null,
    sort: sp.sort ?? null,
    page: 1,
    pageSize: urlPage * PAGE_SIZE,
  });
  initialData.page = urlPage;

  const dataKey = `${sp.tag ?? "Semua"}::${sp.sort ?? "newest"}::${urlPage}`;

  return <ArtikelBrowser tags={tags} initialData={initialData} dataKey={dataKey} />;
}

export default function ArtikelPage({ searchParams }: Props) {
  return (
    <>
      <main className="pt-20">
        <div className="bg-surface px-8 md:px-12 py-16 border-b border-border relative overflow-hidden">
          <div
            className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full pointer-events-none bg-radial-accent"
          />
          <div className="relative mx-auto max-w-7xl">
          <div className="text-sm font-medium text-primary mb-3">
            Dari redaksi
          </div>
          <h1 className="font-cormorant text-5xl md:text-6xl font-light text-heading leading-tight mb-4">
            Artikel & panduan
            <br />
            parfum
          </h1>
          <p className="text-sm text-text-muted max-w-lg leading-relaxed">
            Dari panduan pemula hingga review mendalam — semua yang perlu
            kamu tahu tentang dunia fragrance, ditulis khusus untuk konteks Indonesia.
          </p>
          </div>
        </div>

        <div className="px-8 md:px-12 py-12">
          <div className="mx-auto max-w-7xl">
            <Suspense fallback={null}>
              <ArtikelBrowserSection searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </main>
    </>
  );
}
