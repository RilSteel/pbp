"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Search, X } from "lucide-react";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import type { ParfumListItem } from "@/lib/api-types";

const LOW_STOCK_THRESHOLD = 5;

type Props = {
  products: ParfumListItem[];
  onAddItem: (parfum: ParfumListItem, quantity: number) => void;
  addingId: string | null;
  initialQuery?: string;
  cartQty?: Record<string, number>;
};

export default function ProductSearch({
  products,
  onAddItem,
  addingId,
  initialQuery,
  cartQty = {},
}: Props) {
  const [query, setQuery] = useState(initialQuery ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const hay = `${p.name} ${p.brand} ${p.accord} ${p.longevity ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, products]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative mb-3">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari parfum, brand, atau accord…"
          className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-10 text-sm text-heading focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-text-muted hover:text-heading"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <p aria-live="polite" className="mb-2 text-xs text-text-muted">
        {query ? `${filtered.length} produk ditemukan` : `${products.length} produk`}
      </p>

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-text-muted">
          Tidak ada parfum cocok.
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 content-start grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3 overflow-y-auto pr-1">
          {filtered.map((p) => {
            const hasPrice = typeof p.price === "number";
            const outOfStock = p.stock <= 0;
            const adding = addingId === p.id;
            const disabled = outOfStock || !hasPrice || adding;
            const inCart = cartQty[p.id] ?? 0;
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabled}
                onClick={() => onAddItem(p, 1)}
                aria-label={`Tambah ${p.name} ke keranjang`}
                className={`relative flex flex-col rounded-2xl border bg-background p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  inCart > 0 ? "border-primary" : "border-border"
                } ${
                  disabled
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-pointer hover:border-primary hover:shadow-sm active:scale-[0.98]"
                }`}
              >
                <div className="relative mb-3 flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-surface">
                  {isSafeImageSrc(p.imageUrl) ? (
                    <Image
                      src={cldUrl(p.imageUrl, 240)}
                      alt={p.name}
                      fill
                      sizes="168px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-3xl opacity-60">{p.emoji || "🧴"}</span>
                  )}
                  {inCart > 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-xs font-medium tabular-nums text-button-text">
                      × {inCart}
                    </span>
                  )}
                  {(outOfStock || adding) && (
                    <span className="absolute inset-0 flex items-center justify-center bg-background/70 text-xs font-medium text-heading">
                      {outOfStock ? "Habis" : "Menambah…"}
                    </span>
                  )}
                </div>

                <p className="font-cormorant text-base font-medium leading-tight text-heading line-clamp-2 min-h-[2.5rem]">
                  {p.name}
                </p>
                <p className="mt-1 truncate text-xs text-text-muted">{p.brand}</p>
                <p className="truncate text-xs text-text-muted">{p.accord}</p>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold tabular-nums text-heading">
                    {hasPrice ? `Rp ${p.price!.toLocaleString("id-ID")}` : "Belum diharga"}
                  </span>
                  {!outOfStock && p.stock <= LOW_STOCK_THRESHOLD && (
                    <span className="shrink-0 text-[0.7rem] text-primary">Sisa {p.stock}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
