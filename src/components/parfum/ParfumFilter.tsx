"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import ParfumFilterPanel from "@/components/parfum/ParfumFilterPanel";
import Button from "@/components/ui/Button";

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

type FilterControlsProps = Omit<ParfumFilterProps, "resultCount"> & {
  layout: "mobile" | "desktop";
};

type ChoiceButtonProps = {
  selected: boolean;
  label: string;
  onClick: () => void;
};

function ChoiceButton({ selected, label, onClick }: ChoiceButtonProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant={selected ? "primary" : "secondary"}
      aria-pressed={selected}
      onClick={onClick}
      className={selected
        ? "rounded-full border border-button-bg px-4 text-xs tracking-wide"
        : "rounded-full bg-transparent px-4 text-xs tracking-wide text-text-muted hover:border-primary hover:bg-transparent hover:text-primary"
      }
    >
      {label}
    </Button>
  );
}

type SelectControlProps = {
  id: string;
  label: string;
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string) => void;
  showLabel?: boolean;
  fullWidth?: boolean;
};

function SelectControl({
  id,
  label,
  value,
  options,
  onChange,
  showLabel = false,
  fullWidth = false,
}: SelectControlProps) {
  return (
    <div className={fullWidth ? "relative w-full" : "relative"}>
      <label
        htmlFor={id}
        className={showLabel ? "mb-2 block text-sm font-semibold text-heading" : "sr-only"}
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className={`min-h-11 appearance-none border border-border bg-background pl-4 pr-10 text-sm text-text-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          fullWidth ? "w-full rounded-xl" : "rounded-full text-xs"
        }`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute right-4 bottom-[15px] text-text-muted"
      />
    </div>
  );
}

function FilterControls({
  layout,
  accords,
  active,
  onChange,
  sort,
  onSortChange,
  brands,
  activeBrand,
  onBrandChange,
  activeGender,
  onGenderChange,
  activePrice,
  onPriceChange,
}: FilterControlsProps) {
  const brandOptions = [
    { value: "", label: "Semua Brand" },
    ...brands.map((brand) => ({ value: brand.id, label: brand.name })),
  ];

  const accordChoices = (
    <div className="flex flex-wrap gap-3">
      {accords.map((accord) => (
        <ChoiceButton
          key={accord}
          selected={active === accord}
          label={accord}
          onClick={() => onChange(accord)}
        />
      ))}
    </div>
  );
  const genderChoices = (
    <div className="flex flex-wrap gap-3">
      {GENDER_OPTIONS.map((gender) => (
        <ChoiceButton
          key={gender.value}
          selected={activeGender === gender.value}
          label={gender.label}
          onClick={() => onGenderChange(gender.value)}
        />
      ))}
    </div>
  );

  if (layout === "mobile") {
    return (
      <div className="space-y-6">
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-heading">Accord</legend>
          {accordChoices}
        </fieldset>

        <SelectControl
          id="parfum-brand-mobile"
          label="Filter brand"
          value={activeBrand}
          options={brandOptions}
          onChange={onBrandChange}
          showLabel
          fullWidth
        />

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-heading">Gender</legend>
          {genderChoices}
        </fieldset>

        <SelectControl
          id="parfum-price-mobile"
          label="Filter harga"
          value={activePrice}
          options={PRICE_OPTIONS}
          onChange={onPriceChange}
          showLabel
          fullWidth
        />

        <SelectControl
          id="parfum-sort-mobile"
          label="Urutkan parfum"
          value={sort}
          options={PARFUM_SORT_OPTIONS}
          onChange={(value) => onSortChange(value as ParfumSort)}
          showLabel
          fullWidth
        />
      </div>
    );
  }

  return (
    <div data-filter-layout="desktop" className="hidden gap-4 md:flex md:flex-col">
      <div className="flex items-center justify-between gap-4">
        {accordChoices}
        <div className="flex items-center gap-3">
          <SelectControl
            id="parfum-brand-desktop"
            label="Filter brand"
            value={activeBrand}
            options={brandOptions}
            onChange={onBrandChange}
          />
          <SelectControl
            id="parfum-sort-desktop"
            label="Urutkan parfum"
            value={sort}
            options={PARFUM_SORT_OPTIONS}
            onChange={(value) => onSortChange(value as ParfumSort)}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        {genderChoices}
        <SelectControl
          id="parfum-price-desktop"
          label="Filter harga"
          value={activePrice}
          options={PRICE_OPTIONS}
          onChange={onPriceChange}
        />
      </div>
    </div>
  );
}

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
  const filterControlProps = {
    accords,
    active,
    onChange,
    sort,
    onSortChange,
    brands,
    activeBrand,
    onBrandChange,
    activeGender,
    onGenderChange,
    activePrice,
    onPriceChange,
  };

  return (
    <div className="flex flex-col gap-4">
      <ParfumFilterPanel>
        <FilterControls layout="mobile" {...filterControlProps} />
      </ParfumFilterPanel>

      <FilterControls layout="desktop" {...filterControlProps} />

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
