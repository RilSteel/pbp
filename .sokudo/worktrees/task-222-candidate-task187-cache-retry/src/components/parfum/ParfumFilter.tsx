"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

export const PARFUM_SORT_OPTIONS = [
  { value: "popular", label: "Paling Populer" },
  { value: "rating", label: "Rating Tertinggi" },
  { value: "newest", label: "Terbaru" },
  { value: "az", label: "A–Z" },
] as const;

export type ParfumSort = (typeof PARFUM_SORT_OPTIONS)[number]["value"];

export const GENDER_OPTIONS = [
  { value: "Semua", label: "Semua" },
  { value: "PRIA", label: "Pria" },
  { value: "WANITA", label: "Wanita" },
  { value: "UNISEX", label: "Unisex" },
] as const;

export const PRICE_OPTIONS = [
  { value: "", label: "Semua Harga" },
  { value: "0-500000", label: "Di bawah Rp500rb" },
  { value: "500000-1000000", label: "Rp500rb – Rp1jt" },
  { value: "1000000-2000000", label: "Rp1jt – Rp2jt" },
  { value: "2000000-5000000", label: "Rp2jt – Rp5jt" },
  { value: "5000000-", label: "Di atas Rp5jt" },
] as const;

type BrandOption = { id: string; name: string; slug: string };

type ParfumFilterProps = {
  accords: string[];
  active: string;
  onChange: (accord: string) => void;
  sort: ParfumSort;
  onSortChange: (sort: ParfumSort) => void;
  resultCount: number;
  brands: BrandOption[];
  activeBrand: string;
  onBrandChange: (brandId: string) => void;
  activeGender: string;
  onGenderChange: (gender: string) => void;
  activePrice: string;
  onPriceChange: (price: string) => void;
};

export default function ParfumFilter({
  accords,
  active,
  onChange,
  sort,
  onSortChange,
  resultCount,
  brands,
  activeBrand,
  onBrandChange,
  activeGender,
  onGenderChange,
  activePrice,
  onPriceChange,
}: ParfumFilterProps) {
  const activeBrandName = brands.find((b) => b.id === activeBrand)?.name;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          {accords.map((accord) => (
            <button
              key={accord}
              onClick={() => onChange(accord)}
              className={`
                px-4 min-h-[44px] inline-flex items-center justify-center rounded-full text-xs font-medium tracking-wide border
                cursor-pointer transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2
                ${active === accord
                  ? "bg-button-bg text-button-text border-button-bg"
                  : "bg-transparent text-text-muted border-border hover:border-primary hover:text-primary"
                }
              `}
            >
              {accord}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={activeBrand}
              onChange={(e) => onBrandChange(e.target.value)}
              aria-label="Filter brand"
              className="text-xs text-text-muted border border-border rounded-full pl-4 pr-10 min-h-[44px] bg-background cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors appearance-none"
            >
              <option value="">Semua Brand</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" />
          </div>

          <div className="relative">
            <select
              value={sort}
              onChange={(e) => onSortChange(e.target.value as ParfumSort)}
              aria-label="Urutkan parfum"
              className="text-xs text-text-muted border border-border rounded-full pl-4 pr-10 min-h-[44px] bg-background cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors appearance-none"
            >
              {PARFUM_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" />
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          {GENDER_OPTIONS.map((g) => (
            <button
              key={g.value}
              onClick={() => onGenderChange(g.value)}
              className={`
                px-4 min-h-[44px] inline-flex items-center justify-center rounded-full text-xs font-medium tracking-wide border
                cursor-pointer transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2
                ${activeGender === g.value
                  ? "bg-button-bg text-button-text border-button-bg"
                  : "bg-transparent text-text-muted border-border hover:border-primary hover:text-primary"
                }
              `}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <select
            value={activePrice}
            onChange={(e) => onPriceChange(e.target.value)}
            aria-label="Filter harga"
            className="text-xs text-text-muted border border-border rounded-full pl-4 pr-10 min-h-[44px] bg-background cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors appearance-none"
          >
            {PRICE_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <ChevronDown size={14} aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" />
        </div>
      </div>

      <p className="text-xs text-text-muted">
        Menampilkan{" "}
        <span className="text-heading font-medium">{resultCount}</span>{" "}
        parfum
        {active !== "Semua" && (
          <span>
            {" "}dalam accord{" "}
            <span className="text-primary font-medium">{active}</span>
          </span>
        )}
        {activeGender !== "Semua" && (
          <span>
            {" "}untuk{" "}
            <span className="text-primary font-medium">
              {GENDER_OPTIONS.find((g) => g.value === activeGender)?.label ?? activeGender}
            </span>
          </span>
        )}
        {activeBrandName && (
          <span>
            {" "}dari brand{" "}
            <span className="text-primary font-medium">{activeBrandName}</span>
            <Link href="/parfum" aria-label="Hapus filter brand" className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -my-3 text-text-muted hover:text-primary ml-1 no-underline">
              ✕
            </Link>
          </span>
        )}
        {activePrice && (
          <span>
            {" "}harga{" "}
            <span className="text-primary font-medium">
              {PRICE_OPTIONS.find((p) => p.value === activePrice)?.label ?? activePrice}
            </span>
            <Link href="/parfum" aria-label="Hapus filter harga" className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -my-3 text-text-muted hover:text-primary ml-1 no-underline">
              ✕
            </Link>
          </span>
        )}
      </p>
    </div>
  );
}
