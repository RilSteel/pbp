export default function CatalogReportLoading() {
  return (
    <div role="status" className="space-y-6" aria-live="polite">
      <div>
        <div className="h-3 w-32 animate-pulse rounded bg-border" />
        <div className="mt-3 h-9 w-56 max-w-full animate-pulse rounded bg-border" />
      </div>
      <p className="text-sm text-text-muted">Memuat laporan katalog…</p>
      <div className="h-96 animate-pulse rounded-2xl border border-border bg-background" />
    </div>
  );
}
