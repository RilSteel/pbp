export default function Loading() {
  return (
    <main className="px-4 md:px-8 lg:px-12 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="h-48 bg-border rounded-xl animate-pulse" />
            <div className="h-4 bg-border rounded w-3/4 animate-pulse" />
            <div className="h-4 bg-border rounded w-1/2 animate-pulse" />
            <div className="h-8 bg-border rounded-full animate-pulse" />
          </div>
        ))}
      </div>
    </main>
  );
}
