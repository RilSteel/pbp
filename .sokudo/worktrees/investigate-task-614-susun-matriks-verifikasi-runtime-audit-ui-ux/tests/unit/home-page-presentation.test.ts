import { createElement, type ComponentProps, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  ArtikelListItem,
  ArtikelListResponse,
  ParfumListItem,
  ParfumListResponse,
} from "@/lib/api-types";

const mocks = vi.hoisted(() => ({
  artikelCard: vi.fn(),
  brandCount: vi.fn(),
  catalogCache: vi.fn(),
  getArtikelListDb: vi.fn(),
  getParfumListDb: vi.fn(),
  hero: vi.fn(),
  notes: vi.fn(),
  parfumCard: vi.fn(),
  parfumCount: vi.fn(),
  reviewCount: vi.fn(),
}));

vi.mock("@/lib/cache", () => ({
  catalogCache: (key: string, callback: () => Promise<unknown>) => {
    mocks.catalogCache(key, callback);
    return callback;
  },
}));

vi.mock("@/lib/parfum-service", () => ({
  getParfumListDb: mocks.getParfumListDb,
}));

vi.mock("@/lib/artikel-service", () => ({
  getArtikelListDb: mocks.getArtikelListDb,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    brand: { count: mocks.brandCount },
    parfum: { count: mocks.parfumCount },
    review: { count: mocks.reviewCount },
  },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: Record<string, unknown>) =>
    createElement("a", { href, ...props }, children as ReactNode),
}));

vi.mock("next/image", () => ({
  default: ({ fill, priority, ...props }: Record<string, unknown>) =>
    createElement("img", {
      ...props,
      "data-fill": fill ? "true" : undefined,
      "data-priority": priority ? "true" : undefined,
    }),
}));

vi.mock("@/components/home/HeroSection", () => ({
  default: (props: Record<string, unknown>) => {
    mocks.hero(props);
    return createElement("section", { "data-home-boundary": "hero" }, "HERO_BOUNDARY");
  },
}));

vi.mock("@/components/home/NotesExplorer", () => ({
  default: () => {
    mocks.notes();
    return createElement("section", { "data-home-boundary": "notes" }, "NOTES_BOUNDARY");
  },
}));

vi.mock("@/components/ui/ParfumCard", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/ParfumCard")>();

  return {
    ...actual,
    default: (props: ComponentProps<typeof actual.default>) => {
      mocks.parfumCard(props);
      return createElement(actual.default, props);
    },
  };
});

vi.mock("@/components/ui/ArtikelCard", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/ArtikelCard")>();

  return {
    ...actual,
    default: (props: ComponentProps<typeof actual.default>) => {
      mocks.artikelCard(props);
      return createElement(actual.default, props);
    },
  };
});

import HomePage, { revalidate } from "@/app/(storefront)/page";

const parfums: ParfumListItem[] = [
  {
    id: "parfum-pertama",
    slug: "aroma-panjang-pertama",
    name: "Aroma pertama dengan nama sangat panjang untuk menguji aliran konten kartu",
    brand: "Rumah parfum independen dengan nama panjang",
    brandSlug: "rumah-parfum-independen",
    accord: "Woody Amber Aromatic dengan metadata panjang",
    rating: 4.9,
    longevity: "Lebih dari dua belas jam pada cuaca lembap",
    emoji: "🌲",
    bgGradient: "linear-gradient(#eee, #ddd)",
    large: true,
    imageUrl: null,
    price: 1_750_000,
    stock: 4,
  },
  {
    id: "parfum-kedua",
    slug: "aroma-panjang-kedua",
    name: "Aroma kedua yang tetap hadir setelah item pertama",
    brand: "Atelier Nusantara",
    brandSlug: "atelier-nusantara",
    accord: "Floral Musk",
    rating: 4.6,
    longevity: null,
    emoji: "🌸",
    bgGradient: "linear-gradient(#ddd, #ccc)",
    large: false,
    imageUrl: null,
    price: 980_000,
    stock: 2,
  },
];

const articles: ArtikelListItem[] = [
  {
    id: "artikel-besar",
    slug: "panduan-parfum-perjalanan-panjang",
    title: "Panduan parfum untuk perjalanan panjang dengan judul editorial yang lengkap",
    tag: "Panduan Perjalanan dan Musim",
    readTime: "Estimasi membaca dua puluh lima menit",
    date: "2026-10-15T12:00:00.000Z",
    emoji: "🌿",
    bgGradient: "linear-gradient(#eee, #ddd)",
    excerpt: "Ulasan panjang tetap utuh dan hadir pada artikel besar.",
    large: true,
    views: 42,
    likes: 7,
    imageUrl: null,
  },
  {
    id: "artikel-kecil",
    slug: "catatan-aroma-harian",
    title: "Catatan aroma harian yang tetap berada setelah artikel besar",
    tag: "Catatan Editorial",
    readTime: "9 menit baca",
    date: "2026-10-16T12:00:00.000Z",
    emoji: "🪻",
    bgGradient: "linear-gradient(#ddd, #ccc)",
    excerpt: "Excerpt artikel kecil tidak dirender oleh kartu aktual.",
    large: false,
    views: 18,
    likes: 3,
    imageUrl: null,
  },
];

function parfumResponse(items: ParfumListItem[], total = items.length): ParfumListResponse {
  return { items, total, page: 1, pageSize: 8, hasMore: total > 8 };
}

function artikelResponse(items: ArtikelListItem[], total = items.length): ArtikelListResponse {
  return { items, total, page: 1, pageSize: 3, hasMore: total > 3 };
}

function queueHomeData({
  featuredParfum = parfums,
  featuredArtikel = articles,
  parfumTotal = featuredParfum.length,
  artikelTotal = featuredArtikel.length,
  parfumCount = 27,
  reviewCount = 81,
  brandCount = 13,
  editorPick = parfums[0] ?? null,
}: {
  featuredParfum?: ParfumListItem[];
  featuredArtikel?: ArtikelListItem[];
  parfumTotal?: number;
  artikelTotal?: number;
  parfumCount?: number;
  reviewCount?: number;
  brandCount?: number;
  editorPick?: ParfumListItem | null;
} = {}) {
  mocks.getParfumListDb
    .mockResolvedValueOnce(parfumResponse(featuredParfum, parfumTotal))
    .mockResolvedValueOnce(parfumResponse(editorPick ? [editorPick] : [], editorPick ? 1 : 0));
  mocks.getArtikelListDb.mockResolvedValueOnce(artikelResponse(featuredArtikel, artikelTotal));
  mocks.parfumCount.mockResolvedValueOnce(parfumCount);
  mocks.reviewCount.mockResolvedValueOnce(reviewCount);
  mocks.brandCount.mockResolvedValueOnce(brandCount);
}

async function renderHome() {
  return renderToStaticMarkup(await HomePage());
}

function hrefs(markup: string) {
  return Array.from(markup.matchAll(/href="([^"]+)"/gu), (match) => match[1]);
}

beforeEach(() => {
  mocks.artikelCard.mockReset();
  mocks.brandCount.mockReset();
  mocks.getArtikelListDb.mockReset();
  mocks.getParfumListDb.mockReset();
  mocks.hero.mockReset();
  mocks.notes.mockReset();
  mocks.parfumCard.mockReset();
  mocks.parfumCount.mockReset();
  mocks.reviewCount.mockReset();
});

describe("homepage presentation contract", () => {
  it("renders both datasets in input order while preserving query, hero, link, and card contracts", async () => {
    queueHomeData();

    const markup = await renderHome();

    expect(revalidate).toBe(0);
    expect(mocks.catalogCache).toHaveBeenCalledExactlyOnceWith("home:data", expect.any(Function));
    expect(mocks.getParfumListDb).toHaveBeenNthCalledWith(1, { page: 1, pageSize: 8 });
    expect(mocks.getParfumListDb).toHaveBeenNthCalledWith(2, {
      sort: "rating",
      page: 1,
      pageSize: 1,
    });
    expect(mocks.getArtikelListDb).toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 3 });
    expect(mocks.parfumCount).toHaveBeenCalledExactlyOnceWith();
    expect(mocks.reviewCount).toHaveBeenCalledExactlyOnceWith({ where: { isSeedData: false } });
    expect(mocks.brandCount).toHaveBeenCalledExactlyOnceWith();
    expect(mocks.hero).toHaveBeenCalledExactlyOnceWith({
      parfumCount: 27,
      reviewCount: 81,
      brandCount: 13,
      editorPick: parfums[0],
    });
    expect(mocks.parfumCard.mock.calls.map(([props]) => props)).toEqual(
      parfums.map((parfum) => ({ ...parfum, large: false })),
    );
    expect(mocks.artikelCard.mock.calls.map(([props]) => props)).toEqual(articles);
    expect(hrefs(markup)).toEqual([
      "/parfum",
      "/parfum/aroma-panjang-pertama",
      "/parfum/aroma-panjang-kedua",
      "/parfum",
      "/artikel",
      "/artikel/panduan-parfum-perjalanan-panjang",
      "/artikel/catatan-aroma-harian",
    ]);

    expect(markup).toContain("Koleksi Pilihan");
    expect(markup).toContain("Parfum Terpopuler<br/>Minggu Ini");
    expect(markup).toContain("Lihat Semua");
    expect(markup).toContain("Lihat Semua Parfum");
    for (const parfum of parfums) {
      expect(markup).toContain(parfum.name);
      expect(markup).toContain(parfum.brand);
      expect(markup).toContain(parfum.accord);
    }
    for (const article of articles) {
      expect(markup).toContain(article.title);
      expect(markup).toContain(article.tag);
      expect(markup).toContain(article.readTime);
    }

    const heroIndex = markup.indexOf("HERO_BOUNDARY");
    const parfumIndex = markup.indexOf("Koleksi Pilihan");
    const artikelIndex = markup.indexOf("Dari redaksi");
    const notesIndex = markup.indexOf("NOTES_BOUNDARY");
    expect([heroIndex, parfumIndex, artikelIndex, notesIndex]).toEqual(
      [...[heroIndex, parfumIndex, artikelIndex, notesIndex]].sort((first, second) => first - second),
    );
  });

  it("hides the whole parfum section from empty items even when totals, stats, and editor pick are nonempty", async () => {
    queueHomeData({
      featuredParfum: [],
      parfumTotal: 99,
      parfumCount: 99,
      reviewCount: 123,
      brandCount: 17,
      editorPick: parfums[0],
    });

    const markup = await renderHome();

    expect(markup).toContain("HERO_BOUNDARY");
    expect(markup).toContain("Dari redaksi");
    expect(markup).toContain("NOTES_BOUNDARY");
    expect(markup).not.toContain("Koleksi Pilihan");
    expect(markup).not.toContain("Parfum Terpopuler");
    expect(markup).not.toContain("Lihat Semua Parfum");
    expect(hrefs(markup).some((href) => href.startsWith("/parfum"))).toBe(false);
    expect(mocks.parfumCard).not.toHaveBeenCalled();
    expect(mocks.hero).toHaveBeenCalledExactlyOnceWith({
      parfumCount: 99,
      reviewCount: 123,
      brandCount: 17,
      editorPick: parfums[0],
    });
  });

  it("keeps the parfum section from nonempty items while the child hides an empty article list", async () => {
    queueHomeData({
      featuredArtikel: [],
      parfumTotal: 0,
      artikelTotal: 88,
      parfumCount: 0,
      reviewCount: 0,
      brandCount: 0,
      editorPick: null,
    });

    const markup = await renderHome();

    expect(markup).toContain("HERO_BOUNDARY");
    expect(markup).toContain("Koleksi Pilihan");
    expect(markup).toContain("Lihat Semua Parfum");
    expect(markup).not.toContain("Dari redaksi");
    expect(markup).not.toContain("Semua Artikel");
    expect(markup).toContain("NOTES_BOUNDARY");
    expect(mocks.parfumCard).toHaveBeenCalledTimes(2);
    expect(mocks.artikelCard).not.toHaveBeenCalled();
    expect(mocks.hero).toHaveBeenCalledExactlyOnceWith({
      parfumCount: 0,
      reviewCount: 0,
      brandCount: 0,
      editorPick: null,
    });
  });

  it("keeps hero and notes in order while both independent lists render nothing", async () => {
    queueHomeData({ featuredParfum: [], featuredArtikel: [], editorPick: null });

    const markup = await renderHome();

    expect(markup).toContain("HERO_BOUNDARY");
    expect(markup).toContain("NOTES_BOUNDARY");
    expect(markup.indexOf("HERO_BOUNDARY")).toBeLessThan(markup.indexOf("NOTES_BOUNDARY"));
    expect(markup).not.toContain("Koleksi Pilihan");
    expect(markup).not.toContain("Dari redaksi");
    expect(hrefs(markup)).toEqual([]);
    expect(mocks.parfumCard).not.toHaveBeenCalled();
    expect(mocks.artikelCard).not.toHaveBeenCalled();
  });

  it("propagates a featured parfum query rejection without resolving an empty homepage", async () => {
    const failure = new Error("featured parfum query failed");
    mocks.getParfumListDb
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce(parfumResponse([parfums[0]]));
    mocks.getArtikelListDb.mockResolvedValueOnce(artikelResponse(articles));
    mocks.parfumCount.mockResolvedValueOnce(27);
    mocks.reviewCount.mockResolvedValueOnce(81);
    mocks.brandCount.mockResolvedValueOnce(13);

    await expect(HomePage()).rejects.toBe(failure);
  });

  it("propagates a featured article query rejection without resolving an empty homepage", async () => {
    const failure = new Error("featured article query failed");
    mocks.getParfumListDb
      .mockResolvedValueOnce(parfumResponse(parfums))
      .mockResolvedValueOnce(parfumResponse([parfums[0]]));
    mocks.getArtikelListDb.mockRejectedValueOnce(failure);
    mocks.parfumCount.mockResolvedValueOnce(27);
    mocks.reviewCount.mockResolvedValueOnce(81);
    mocks.brandCount.mockResolvedValueOnce(13);

    await expect(HomePage()).rejects.toBe(failure);
  });
});
