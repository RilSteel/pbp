"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import ArtikelCard from "@/components/ui/ArtikelCard";
import ArtikelFilter, {
  type ArtikelSort,
  ARTIKEL_SORT_OPTIONS,
} from "@/components/artikel/ArtikelFilter";
import type { ArtikelListItem, ArtikelListResponse } from "@/lib/api-types";

const DEFAULT_TAG = "Semua";
const DEFAULT_SORT: ArtikelSort = "newest";

type Props = {
  tags: string[];
  initialData: ArtikelListResponse;
  dataKey: string;
};

export default function ArtikelBrowser({ tags, initialData, dataKey }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeTag = searchParams.get("tag") ?? DEFAULT_TAG;
  const rawSort = (searchParams.get("sort") as ArtikelSort) ?? DEFAULT_SORT;
  const isValidSort = ARTIKEL_SORT_OPTIONS.some((o) => o.value === rawSort);
  const sort = isValidSort ? rawSort : DEFAULT_SORT;

  const [items, setItems] = useState<ArtikelListItem[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [hasMore, setHasMore] = useState(initialData.hasMore);
  const [page, setPage] = useState(initialData.page);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prevKeyRef = useRef(`${activeTag}::${sort}`);
  const prevDataKeyRef = useRef(dataKey);
  const pendingFetchRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const key = `${activeTag}::${sort}`;

    if (dataKey !== prevDataKeyRef.current) {
      prevDataKeyRef.current = dataKey;
      requestSeqRef.current += 1;
      pendingFetchRef.current?.abort();
      pendingFetchRef.current = null;
      prevKeyRef.current = key;
      setItems(initialData.items);
      setTotal(initialData.total);
      setHasMore(initialData.hasMore);
      setPage(initialData.page);
      return;
    }

    if (key === prevKeyRef.current) return;

    prevKeyRef.current = key;
    requestSeqRef.current += 1;
    const controller = new AbortController();
    pendingFetchRef.current = controller;
    setIsLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (activeTag !== DEFAULT_TAG) params.set("tag", activeTag);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);

    fetch(`/api/artikel?${params.toString()}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat artikel");
        return res.json() as Promise<ArtikelListResponse>;
      })
      .then((data) => {
        setItems(data.items);
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(1);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError("Gagal memuat artikel. Coba lagi.");
      })
      .finally(() => {
        setIsLoading(false);
        if (pendingFetchRef.current === controller) pendingFetchRef.current = null;
      });

    return () => controller.abort();
  }, [activeTag, sort, dataKey, initialData]);

  async function handleLoadMore() {
    const seq = requestSeqRef.current;
    const key = `${activeTag}::${sort}`;
    setIsLoadingMore(true);
    setError(null);
    const nextPage = page + 1;

    const params = new URLSearchParams();
    if (activeTag !== DEFAULT_TAG) params.set("tag", activeTag);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);
    params.set("page", String(nextPage));

    try {
      const res = await fetch(`/api/artikel?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal memuat artikel");
      const data: ArtikelListResponse = await res.json();
      if (seq !== requestSeqRef.current || key !== `${activeTag}::${sort}`) {
        return;
      }
      setItems((prev) => [...prev, ...data.items]);
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch {
      if (seq === requestSeqRef.current) {
        setError("Gagal memuat artikel tambahan. Coba lagi.");
      }
    } finally {
      setIsLoadingMore(false);
    }
  }

  function handleTagChange(tag: string) {
    const params = new URLSearchParams();
    if (tag !== DEFAULT_TAG) params.set("tag", tag);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleSortChange(nextSort: ArtikelSort) {
    const params = new URLSearchParams();
    if (activeTag !== DEFAULT_TAG) params.set("tag", activeTag);
    if (nextSort !== DEFAULT_SORT) params.set("sort", nextSort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const featured = items[0];
  const rest = items.slice(1);

  return (
    <>
      <ArtikelFilter
        tags={tags}
        active={activeTag}
        onChange={handleTagChange}
        sort={sort}
        onSortChange={handleSortChange}
        resultCount={total}
      />

      {error && <div className="text-center py-6 text-sm text-primary">{error}</div>}

      {isLoading ? (
        <div className="mt-10">
          <div className="aspect-[16/10] lg:aspect-auto lg:h-[360px] xl:h-[400px] rounded-xl bg-surface animate-pulse mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="aspect-video rounded-xl bg-surface animate-pulse" />
            ))}
          </div>
        </div>
      ) : featured ? (
        <>
          <div className="mt-10 mb-8">
            <ArtikelCard {...featured} large split />
          </div>

          {rest.length > 0 && <div className="border-t border-border mb-8" />}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {rest.map((a) => (
              <ArtikelCard key={a.slug} {...a} large={false} />
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-16 text-sm text-text-muted mt-10">
          Belum ada artikel untuk kategori{" "}
          <span className="text-primary font-medium">{activeTag}</span>.
        </div>
      )}

      {hasMore && !isLoading && (
        <div className="flex justify-center mt-12">
          <button
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="border border-border text-text-main px-10 py-3.5 text-sm font-medium rounded-full cursor-pointer hover:border-primary hover:text-primary transition-colors duration-200 bg-transparent disabled:opacity-50 disabled:cursor-wait"
          >
            {isLoadingMore ? "Memuat..." : "Muat Lebih Banyak"}
          </button>
        </div>
      )}
    </>
  );
}
