"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Search } from "lucide-react";
import Button from "@/components/ui/Button";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import type { ParfumListItem } from "@/lib/api-types";

type Props = {
  products: ParfumListItem[];
  onAddItem: (parfum: ParfumListItem, quantity: number) => void;
  addingId: string | null;
  initialQuery?: string;
};

export default function ProductSearch({ products, onAddItem, addingId, initialQuery }: Props) {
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
    <div>
      <div className="relative mb-4">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari parfum, brand, atau accord…"
          className="w-full pl-9 pr-3 py-2.5 text-sm text-heading border border-border rounded-xl bg-surface focus:outline-none focus:border-primary"
        />
      </div>

      {query && (
        <p className="mb-2 text-xs text-text-muted">{filtered.length} produk ditemukan</p>
      )}

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-text-muted text-sm">
          Tidak ada parfum cocok.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map((p) => {
            const canSell = p.stock > 0 && typeof p.price === "number";
            const disabled = !canSell || addingId === p.id;
            const label = p.stock <= 0 ? "Habis" : typeof p.price !== "number" ? "Belum harga" : "+";
            return (
              <div
                key={p.id}
                className={`
                  bg-background border border-border rounded-2xl p-4 flex flex-col
                  ${disabled ? "opacity-60" : ""}
                `}
              >
                <div className="relative aspect-square rounded-lg bg-surface flex items-center justify-center overflow-hidden mb-3">
                  {isSafeImageSrc(p.imageUrl) ? (
                    <Image
                      src={cldUrl(p.imageUrl, 200)}
                      alt={p.name}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-3xl opacity-60">{p.emoji || "🧴"}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-cormorant text-sm font-medium text-heading truncate">
                    {p.name}
                  </p>
                  <p className="text-xs text-text-muted truncate">{p.brand}</p>
                  <p className="text-xs text-text-muted mt-0.5 truncate">{p.accord}</p>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-heading">
                    {typeof p.price === "number"
                      ? `Rp ${p.price.toLocaleString("id-ID")}`
                      : "— belum diharga —"}
                  </span>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={disabled}
                    isLoading={addingId === p.id}
                    onClick={() => onAddItem(p, 1)}
                  >
                    {label}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
