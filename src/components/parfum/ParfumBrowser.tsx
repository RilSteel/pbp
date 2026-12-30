"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import ParfumCard, { ParfumCardSkeleton } from "@/components/ui/ParfumCard";
import Button from "@/components/ui/Button";

import ParfumFilter, {
  type ParfumSort,
  PARFUM_SORT_OPTIONS,
} from "@/components/parfum/ParfumFilter";
import type { ParfumListItem, ParfumListResponse } from "@/lib/api-types";

const DEFAULT_ACCORD = "Semua";
const DEFAULT_SORT: ParfumSort = "popular";
const DEFAULT_BRAND = "";
const DEFAULT_GENDER = "Semua";
const DEFAULT_PRICE = "";

type BrandOption = { id: string; name: string; slug: string };
type FailedOperation = "replace" | "append" | null;

type RequestFilters = {
  accord: string;
  brand: string;
  gender: string;
  price: string;
  sort: ParfumSort;
};

function buildParfumRequestUrl(filters: RequestFilters, page?: number) {
  const params = new URLSearchParams();
  if (filters.accord !== DEFAULT_ACCORD) params.set("accord", filters.accord);
  if (filters.brand) params.set("brand", filters.brand);
  if (filters.gender !== DEFAULT_GENDER) params.set("gender", filters.gender);
  if (filters.price) params.set("price", filters.price);
  if (filters.sort !== DEFAULT_SORT) params.set("sort", filters.sort);
  if (page !== undefined) params.set("page", String(page));
  return `/api/parfum?${params.toString()}`;
}

type Props = {
  accords: string[];
  initialData: ParfumListResponse;
  brands: BrandOption[];
  dataKey: string;
};

export default function ParfumBrowser({ accords, initialData, brands, dataKey }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeAccord = searchParams.get("accord") ?? DEFAULT_ACCORD;
  const rawSort = (searchParams.get("sort") as ParfumSort) ?? DEFAULT_SORT;
  const isValidSort = PARFUM_SORT_OPTIONS.some((o) => o.value === rawSort);
  const sort = isValidSort ? rawSort : DEFAULT_SORT;
  const activeBrand = searchParams.get("brand") ?? DEFAULT_BRAND;
  const activeGender = searchParams.get("gender") ?? DEFAULT_GENDER;
  const activePrice = searchParams.get("price") ?? DEFAULT_PRICE;
  const filterKey = `${activeAccord}::${sort}::${activeBrand}::${activeGender}::${activePrice}`;
  const requestFilters = { accord: activeAccord, brand: activeBrand, gender: activeGender, price: activePrice, sort };
  const firstPageUrl = buildParfumRequestUrl(requestFilters);
  const hasActiveFilters = activeAccord !== DEFAULT_ACCORD
    || activeBrand !== DEFAULT_BRAND
    || activeGender !== DEFAULT_GENDER
    || activePrice !== DEFAULT_PRICE;

  const [items, setItems] = useState<ParfumListItem[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [hasMore, setHasMore] = useState(initialData.hasMore);
  const [page, setPage] = useState(initialData.page);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedOperation, setFailedOperation] = useState<FailedOperation>(null);

  const prevKeyRef = useRef(filterKey);
  const prevDataKeyRef = useRef(dataKey);
  const pendingFetchRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const currentFilterKeyRef = useRef(filterKey);

  const requestFirstPage = useCallback(() => {
    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;
    pendingFetchRef.current?.abort();

    const controller = new AbortController();
    pendingFetchRef.current = controller;
    setIsLoading(true);
    setError(null);
    setFailedOperation(null);

    void fetch(firstPageUrl, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat parfum");
        return res.json() as Promise<ParfumListResponse>;
      })
      .then((data) => {
        if (seq !== requestSeqRef.current || filterKey !== currentFilterKeyRef.current) return;
        setItems(data.items);
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(1);
      })
      .catch((caught: unknown) => {
        const isAbortError = typeof caught === "object"
          && caught !== null
          && "name" in caught
          && caught.name === "AbortError";
        if (!isAbortError && seq === requestSeqRef.current && filterKey === currentFilterKeyRef.current) {
          setError("Gagal memuat parfum. Coba lagi.");
          setFailedOperation("replace");
        }
      })
      .finally(() => {
        if (seq !== requestSeqRef.current || filterKey !== currentFilterKeyRef.current) return;
        setIsLoading(false);
        if (pendingFetchRef.current === controller) pendingFetchRef.current = null;
      });

    return controller;
  }, [filterKey, firstPageUrl]);

  useEffect(() => {
    currentFilterKeyRef.current = filterKey;

    if (dataKey !== prevDataKeyRef.current) {
      prevDataKeyRef.current = dataKey;
      requestSeqRef.current += 1;
      pendingFetchRef.current?.abort();
      pendingFetchRef.current = null;
      prevKeyRef.current = filterKey;
      setItems(initialData.items);
      setTotal(initialData.total);
      setHasMore(initialData.hasMore);
      setPage(initialData.page);
      setIsLoading(false);
      setIsLoadingMore(false);
      setError(null);
      setFailedOperation(null);
      return;
    }

    if (filterKey === prevKeyRef.current) return;

    prevKeyRef.current = filterKey;
    setIsLoadingMore(false);
    const controller = requestFirstPage();

    return () => controller.abort();
  }, [dataKey, filterKey, initialData, requestFirstPage]);

  async function handleLoadMore() {
    const seq = requestSeqRef.current;
    const key = filterKey;
    setIsLoadingMore(true);
    setError(null);
    setFailedOperation(null);
    const nextPage = page + 1;

    try {
      const res = await fetch(buildParfumRequestUrl(requestFilters, nextPage));
      if (!res.ok) throw new Error("Gagal memuat parfum");
      const data: ParfumListResponse = await res.json();
      if (seq !== requestSeqRef.current || key !== currentFilterKeyRef.current) return;
      setItems((prev) => { const seen = new Set(prev.map((i) => i.id)); return [...prev, ...data.items.filter((i) => !seen.has(i.id))]; });
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch {
      if (seq === requestSeqRef.current && key === currentFilterKeyRef.current) {
        setError("Gagal memuat parfum tambahan. Coba lagi.");
        setFailedOperation("append");
      }
    } finally {
      if (seq === requestSeqRef.current && key === currentFilterKeyRef.current) {
        setIsLoadingMore(false);
      }
    }
  }

  function handleRetry() {
    if (failedOperation === "append") {
      void handleLoadMore();
      return;
    }
    requestFirstPage();
  }

  function handleResetFilters() {
    router.push(pathname, { scroll: false });
  }

  function handleAccordChange(accord: string) {
    const params = new URLSearchParams();
    if (accord !== DEFAULT_ACCORD) params.set("accord", accord);
    if (activeBrand) params.set("brand", activeBrand);
    if (activeGender !== DEFAULT_GENDER) params.set("gender", activeGender);
    if (activePrice) params.set("price", activePrice);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleSortChange(nextSort: ParfumSort) {
    const params = new URLSearchParams();
    if (activeAccord !== DEFAULT_ACCORD) params.set("accord", activeAccord);
    if (activeBrand) params.set("brand", activeBrand);
    if (activeGender !== DEFAULT_GENDER) params.set("gender", activeGender);
    if (activePrice) params.set("price", activePrice);
    if (nextSort !== DEFAULT_SORT) params.set("sort", nextSort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleBrandChange(brandId: string) {
    const params = new URLSearchParams();
    if (activeAccord !== DEFAULT_ACCORD) params.set("accord", activeAccord);
    if (brandId) params.set("brand", brandId);
    if (activeGender !== DEFAULT_GENDER) params.set("gender", activeGender);
    if (activePrice) params.set("price", activePrice);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleGenderChange(gender: string) {
    const params = new URLSearchParams();
    if (activeAccord !== DEFAULT_ACCORD) params.set("accord", activeAccord);
    if (activeBrand) params.set("brand", activeBrand);
    if (gender !== DEFAULT_GENDER) params.set("gender", gender);
    if (activePrice) params.set("price", activePrice);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handlePriceChange(price: string) {
    const params = new URLSearchParams();
    if (activeAccord !== DEFAULT_ACCORD) params.set("accord", activeAccord);
    if (activeBrand) params.set("brand", activeBrand);
    if (activeGender !== DEFAULT_GENDER) params.set("gender", activeGender);
    if (price) params.set("price", price);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <>
      <ParfumFilter
        accords={accords}
        active={activeAccord}
        onChange={handleAccordChange}
        sort={sort}
        onSortChange={handleSortChange}
        resultCount={total}
        brands={brands}
        activeBrand={activeBrand}
        onBrandChange={handleBrandChange}
        activeGender={activeGender}
        onGenderChange={handleGenderChange}
        activePrice={activePrice}
        onPriceChange={handlePriceChange}
      />

      <div aria-busy={isLoading || isLoadingMore}>
        {error && (
          <div role="alert" className="py-6 text-center">
            <p className="mb-4 text-sm text-danger">{error}</p>
            <Button variant="secondary" size="sm" onClick={handleRetry}>
              Coba lagi
            </Button>
          </div>
        )}

        {isLoading && <p role="status" className="sr-only">Memuat katalog parfum.</p>}

        {isLoading ? (
          <div className="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ParfumCardSkeleton key={i} />
            ))}
          </div>
        ) : items.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
            {items.map((p) => (
              <ParfumCard key={p.slug} {...p} large={false} />
            ))}
          </div>
        ) : !error ? (
          <div className="py-16 text-center text-sm text-text-muted">
            <p>
              {hasActiveFilters ? (
                <>
                  Belum ada parfum untuk {activeAccord !== DEFAULT_ACCORD ? (
                    <>accord <span className="font-medium text-primary">{activeAccord}</span></>
                  ) : (
                    "filter ini"
                  )}
                  {activeBrand && (
                    <>
                      {" "}dari brand <span className="font-medium text-primary">{brands.find((b) => b.id === activeBrand)?.name ?? activeBrand}</span>
                    </>
                  )}
                  .
                </>
              ) : (
                "Belum ada parfum di katalog."
              )}
            </p>
            {hasActiveFilters && (
              <Button className="mt-5" variant="secondary" size="sm" onClick={handleResetFilters}>
                Reset filter
              </Button>
            )}
          </div>
        ) : null}

        {isLoadingMore && <p role="status" className="sr-only">Memuat parfum tambahan.</p>}

        {hasMore && !isLoading && (
          <div className="mt-10 flex justify-center md:mt-12">
            <Button
              variant="secondary"
              size="sm"
              className="px-10"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              isLoading={isLoadingMore}
            >
              Muat Lebih Banyak
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
