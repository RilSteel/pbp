export default function CollectionReportLoading() {
  return (
    <div role="status" className="space-y-6" aria-live="polite">
      <div>
        <div className="h-3 w-32 animate-pulse rounded bg-border" />
        <div className="mt-3 h-9 w-64 max-w-full animate-pulse rounded bg-border" />
      </div>
      <p className="text-sm text-text-muted">Memuat statistik koleksi…</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-2xl border border-border bg-background" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl border border-border bg-background" />
    </div>
  );
}
