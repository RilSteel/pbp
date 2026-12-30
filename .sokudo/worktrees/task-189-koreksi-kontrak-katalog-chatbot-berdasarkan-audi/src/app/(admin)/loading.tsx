export default function Loading() {
  return (
    <div className="min-h-screen bg-surface px-4 sm:px-6 py-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="h-8 bg-border rounded w-48 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-border rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 bg-border rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
