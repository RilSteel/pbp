"use client";

import Button from "@/components/ui/Button";

export default function SalesReportError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-2xl border border-border bg-background p-6">
      <h1 className="font-cormorant text-2xl text-heading">Laporan belum dapat dimuat</h1>
      <p className="text-sm text-text-muted">Terjadi kendala saat membaca data penjualan. Coba lagi.</p>
      <Button type="button" variant="secondary" size="sm" onClick={reset}>Coba lagi</Button>
    </div>
  );
}
