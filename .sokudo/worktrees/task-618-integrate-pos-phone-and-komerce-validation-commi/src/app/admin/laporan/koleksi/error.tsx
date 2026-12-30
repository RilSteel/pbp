"use client";

import Button from "@/components/ui/Button";

export default function CollectionReportError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section role="alert" className="rounded-2xl border border-border bg-background p-6 sm:p-8">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-text-muted">Laporan Pemilik</p>
      <h2 className="mt-3 font-cormorant text-3xl text-heading">Statistik koleksi gagal dimuat</h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">
        Data belum dapat ditampilkan. Coba muat ulang laporan tanpa mengubah data katalog.
      </p>
      <Button type="button" variant="secondary" className="mt-6 min-h-11" onClick={reset}>
        Coba lagi
      </Button>
    </section>
  );
}
