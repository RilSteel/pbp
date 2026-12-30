"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import ParfumCard from "@/components/ui/ParfumCard";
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

  const [items, setItems] = useState<ParfumListItem[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [hasMore, setHasMore] = useState(initialData.hasMore);
  const [page, setPage] = useState(initialData.page);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prevKeyRef = useRef(`${activeAccord}::${sort}::${activeBrand}::${activeGender}::${activePrice}`);
  const prevDataKeyRef = useRef(dataKey);
  const pendingFetchRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const key = `${activeAccord}::${sort}::${activeBrand}::${activeGender}::${activePrice}`;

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
    if (activeAccord !== DEFAULT_ACCORD) params.set("accord", activeAccord);
    if (activeBrand) params.set("brand", activeBrand);
    if (activeGender !== DEFAULT_GENDER) params.set("gender", activeGender);
    if (activePrice) params.set("price", activePrice);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);

    fetch(`/api/parfum?${params.toString()}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat parfum");
        return res.json() as Promise<ParfumListResponse>;
      })
      .then((data) => {
        setItems(data.items);
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(1);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError("Gagal memuat parfum. Coba lagi.");
      })
      .finally(() => {
        setIsLoading(false);
        if (pendingFetchRef.current === controller) pendingFetchRef.current = null;
      });

    return () => controller.abort();
  }, [activeAccord, sort, activeBrand, activeGender, activePrice, dataKey, initialData]);

  async function handleLoadMore() {
    const seq = requestSeqRef.current;
    const key = `${activeAccord}::${sort}::${activeBrand}::${activeGender}::${activePrice}`;
    setIsLoadingMore(true);
    setError(null);
    const nextPage = page + 1;

    const params = new URLSearchParams();
    if (activeAccord !== DEFAULT_ACCORD) params.set("accord", activeAccord);
    if (activeBrand) params.set("brand", activeBrand);
    if (activeGender !== DEFAULT_GENDER) params.set("gender", activeGender);
    if (activePrice) params.set("price", activePrice);
    if (sort !== DEFAULT_SORT) params.set("sort", sort);
    params.set("page", String(nextPage));

    try {
      const res = await fetch(`/api/parfum?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal memuat parfum");
      const data: ParfumListResponse = await res.json();
      if (seq !== requestSeqRef.current || key !== `${activeAccord}::${sort}::${activeBrand}::${activeGender}::${activePrice}`) {
        return;
      }
      setItems((prev) => [...prev, ...data.items]);
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch {
      if (seq === requestSeqRef.current) {
        setError("Gagal memuat parfum tambahan. Coba lagi.");
      }
    } finally {
      setIsLoadingMore(false);
    }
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

      {error && (
        <div role="alert" className="text-center py-6">
          <p className="text-sm text-danger mb-4">{error}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setError(null);
              router.refresh();
            }}
          >
            Coba lagi
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6 mt-6 md:mt-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-2xl bg-surface animate-pulse" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6 mt-6 md:mt-8">
          {items.map((p) => (
            <ParfumCard key={p.slug} {...p} large={false} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-sm text-text-muted">
          Belum ada parfum untuk {activeAccord !== DEFAULT_ACCORD ? (
            <>accord <span className="text-primary font-medium">{activeAccord}</span></>
          ) : (
            "filter ini"
          )}
          {activeBrand && (
            <>
              {" "}dari brand <span className="text-primary font-medium">{brands.find((b) => b.id === activeBrand)?.name ?? activeBrand}</span>
            </>
          )}
          .
        </div>
      )}

      {hasMore && !isLoading && (
        <div className="flex justify-center mt-10 md:mt-12">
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
