import Link from "next/link";

type SearchParams = Record<string, string | string[] | undefined>;

type Props = {
  basePath: string;
  currentPage: number;
  totalPages: number;
  searchParams: SearchParams;
};

export default function AdminPagination({
  basePath,
  currentPage,
  totalPages,
  searchParams,
}: Props) {
  if (totalPages <= 1) return null;

function hrefFor(page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value !== "") params.set(key, value);
  }
  if (page > 1) {
    params.set("page", String(page));
  } else {
    params.delete("page");
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

  const windowPages: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) windowPages.push(i);
  } else {
    const candidates = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
    const sorted = [...candidates].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
    let prev = 0;
    for (const p of sorted) {
      if (p - prev > 1) windowPages.push("…");
      windowPages.push(p);
      prev = p;
    }
  }

  const btn =
    "w-9 h-9 flex items-center justify-center text-xs rounded-full border transition-colors select-none";
  const idle = "border-border text-text-muted hover:border-primary hover:text-primary";
  const active = "border-button-bg bg-button-bg text-button-text";

  return (
    <nav className="flex flex-wrap items-center justify-center gap-2 mt-6" aria-label="Pagination">
      <Link
        href={hrefFor(currentPage - 1)}
        aria-disabled={currentPage === 1}
        className={`${btn} ${idle} ${currentPage === 1 ? "opacity-40 pointer-events-none" : ""}`}
      >
        ‹
      </Link>
      {windowPages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="text-xs text-text-muted px-1">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === currentPage ? "page" : undefined}
            className={`${btn} ${p === currentPage ? active : idle}`}
          >
            {p}
          </Link>
        )
      )}
      <Link
        href={hrefFor(currentPage + 1)}
        aria-disabled={currentPage === totalPages}
        className={`${btn} ${idle} ${currentPage === totalPages ? "opacity-40 pointer-events-none" : ""}`}
      >
        ›
      </Link>
      <span className="ml-2 text-xs text-text-muted">
        Halaman {currentPage} dari {totalPages}
      </span>
    </nav>
  );
}
