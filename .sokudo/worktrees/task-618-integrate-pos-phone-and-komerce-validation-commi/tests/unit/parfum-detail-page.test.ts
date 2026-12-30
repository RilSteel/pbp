import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ParfumDetailResponse } from "@/lib/api-types";

type LinkProps = { href: string; children?: ReactNode; [key: string]: unknown };

const mocks = vi.hoisted(() => ({
  getDetail: vi.fn(),
  getSimilar: vi.fn(),
  gallery: vi.fn(),
  addToCart: vi.fn(),
  collection: vi.fn(),
  buyBar: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: LinkProps) => createElement("a", { href, ...props }, children),
}));
vi.mock("next/navigation", () => ({
  notFound: () => { throw new Error("NEXT_NOT_FOUND"); },
}));
vi.mock("@/lib/parfum-service", () => ({
  getParfumDetailDb: mocks.getDetail,
  getSimilarParfumDb: mocks.getSimilar,
}));
vi.mock("@/lib/accord-accent", () => ({ getAccordAccentClass: () => "text-heading" }));
vi.mock("@/components/parfum/detail/ScrollReveal", () => ({
  default: ({ children }: { children: ReactNode }) => createElement("div", null, children),
}));
vi.mock("@/components/parfum/detail/ParfumGallery", () => ({
  default: (props: unknown) => {
    mocks.gallery(props);
    return createElement("div", null, "GALLERY");
  },
}));
vi.mock("@/components/parfum/AddToCartButton", () => ({
  default: (props: unknown) => {
    mocks.addToCart(props);
    return createElement("button", null, "ADD_TO_CART");
  },
}));
vi.mock("@/components/parfum/detail/CollectionButton", () => ({
  default: (props: unknown) => {
    mocks.collection(props);
    return createElement("button", null, "COLLECTION");
  },
}));
vi.mock("@/components/parfum/MobileBuyBar", () => ({
  default: (props: unknown) => {
    mocks.buyBar(props);
    return createElement("div", null, "BUY_BAR");
  },
}));
vi.mock("@/components/parfum/detail/NotesBreakdown", () => ({ default: () => createElement("div") }));
vi.mock("@/components/parfum/detail/ReviewSection", () => ({ default: () => createElement("div", { id: "review-composer" }) }));
vi.mock("@/components/parfum/detail/PerformanceVoter", () => ({ default: () => createElement("div") }));
vi.mock("@/components/ui/TrustBlock", () => ({ default: () => createElement("div") }));
vi.mock("@/components/ui/ParfumCard", () => ({ default: () => createElement("div") }));

import ParfumDetailPage from "@/app/(storefront)/parfum/[slug]/page";

const LONG_NAME = "Eau de Parfum dengan Nama Sangat Panjang untuk Pengujian Reflow Mobile";
const LONG_BRAND = "Maison Parfum Eksperimental Nusantara dengan Nama Panjang";
const LONG_DESCRIPTION = "Deskripsi parfum panjang tetap disajikan utuh agar pengguna dapat membaca karakter aroma tanpa pemotongan data.";
const LONG_ACCORD = "Woody Aromatic Amber Spicy dengan Rangkaian Accord Sangat Panjang";

const parfum: ParfumDetailResponse = {
  id: "parfum-long",
  slug: "parfum-panjang",
  name: LONG_NAME,
  brand: LONG_BRAND,
  brandSlug: "maison-panjang",
  accord: LONG_ACCORD,
  rating: 4.7,
  longevity: "Sangat tahan lama dengan deskripsi panjang",
  sillage: "Kuat dan menyebar luas",
  projection: "Menonjol sepanjang hari",
  gender: "Unisex",
  concentration: "Extrait de Parfum dengan konsentrasi tinggi",
  emoji: "🌲",
  bgGradient: "linear-gradient(#111, #222)",
  large: false,
  imageUrl: "https://example.test/parfum.webp",
  price: 0,
  stock: 0,
  year: 0,
  totalReviews: 1234,
  description: LONG_DESCRIPTION,
  notes: { top: [], middle: [], base: [] },
  performance: { longevity: null, sillage: null, projection: null },
  totalPerformanceVotes: 0,
  reviews: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getDetail.mockResolvedValue(parfum);
  mocks.getSimilar.mockResolvedValue([]);
});

describe("perfume detail page contract", () => {
  it("preserves long detail data and the gallery, CTA, and buybar contracts", async () => {
    const html = renderToStaticMarkup(
      await ParfumDetailPage({ params: Promise.resolve({ slug: parfum.slug }) }),
    );

    expect(html).toContain('<nav aria-label="Breadcrumb"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(`href="/brand/${parfum.brandSlug}"`);
    expect(html).toContain('href="/parfum"');
    expect(html).toContain('href="#review-composer"');
    expect(html).toContain(LONG_NAME);
    expect(html).toContain(LONG_BRAND);
    expect(html).toContain(LONG_DESCRIPTION);
    expect(html).toContain(LONG_ACCORD);
    expect(html.match(/id="pdp-hero-cta"/g)).toHaveLength(1);

    const addIndex = html.indexOf("ADD_TO_CART");
    const collectionIndex = html.indexOf("COLLECTION");
    const reviewIndex = html.indexOf("Tulis Review");
    expect(addIndex).toBeGreaterThan(-1);
    expect(collectionIndex).toBeGreaterThan(addIndex);
    expect(reviewIndex).toBeGreaterThan(collectionIndex);

    expect(mocks.gallery).toHaveBeenCalledExactlyOnceWith({
      images: [parfum.imageUrl],
      emoji: parfum.emoji,
      name: parfum.name,
      bgGradient: parfum.bgGradient,
    });
    expect(mocks.addToCart).toHaveBeenCalledExactlyOnceWith({
      parfumId: parfum.id,
      outOfStock: true,
    });
    expect(mocks.collection).toHaveBeenCalledExactlyOnceWith({ parfumId: parfum.id });
    expect(mocks.buyBar).toHaveBeenCalledExactlyOnceWith({
      parfumId: parfum.id,
      name: parfum.name,
      price: parfum.price,
      outOfStock: true,
    });

    expect(html).toContain("Habis");
    expect(html).toContain("Belum restock");
    expect(html).not.toContain("Rp 0");
    expect(html).toContain(">0<");
  });
});
