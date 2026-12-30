import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { ArtikelListItem } from "@/lib/api-types";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: Record<string, unknown>) =>
    createElement("a", { href, ...props }, children as ReactNode),
}));

vi.mock("next/image", () => ({
  default: ({ fill, ...props }: Record<string, unknown>) =>
    createElement("img", { ...props, "data-fill": fill ? "true" : undefined }),
}));

import ArtikelSection from "@/components/home/ArtikelSection";

const articles: ArtikelListItem[] = [
  {
    id: "artikel-besar",
    slug: "panduan-parfum-untuk-perjalanan-panjang",
    title: "Panduan memilih parfum untuk perjalanan sangat panjang tanpa mengorbankan kenyamanan",
    tag: "Panduan Perjalanan dan Musim",
    readTime: "Estimasi membaca dua puluh lima menit",
    date: "2026-10-15T12:00:00.000Z",
    emoji: "🌿",
    bgGradient: "linear-gradient(#eee, #ddd)",
    excerpt: "Ulasan panjang tetap utuh dan hadir hanya pada artikel besar pertama.",
    large: true,
    views: 42,
    likes: 7,
    imageUrl: null,
  },
  {
    id: "artikel-kecil",
    slug: "catatan-aroma-harian",
    title: "Catatan aroma harian dengan judul panjang untuk menguji aliran konten",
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
  {
    id: "artikel-kecil-kedua",
    slug: "mengenal-lapisan-aroma",
    title: "Mengenal lapisan aroma untuk membandingkan parfum dengan lebih teliti",
    tag: "Dasar Parfum",
    readTime: "11 menit baca",
    date: "2026-10-17T12:00:00.000Z",
    emoji: "🧭",
    bgGradient: "linear-gradient(#ccc, #bbb)",
    excerpt: "Excerpt artikel kecil kedua juga tidak dirender oleh kartu aktual.",
    large: false,
    views: 27,
    likes: 5,
    imageUrl: null,
  },
];

describe("ArtikelSection presentation contract", () => {
  it("renders nothing when the article list is empty", () => {
    const markup = renderToStaticMarkup(createElement(ArtikelSection, {
      featuredArtikel: [],
    }));

    expect(markup).toBe("");
  });

  it("preserves section copy, navigation, article data, size flags, and input order", () => {
    const markup = renderToStaticMarkup(createElement(ArtikelSection, {
      featuredArtikel: articles,
    }));

    expect(markup).toContain("Dari redaksi");
    expect(markup).toContain("Artikel &amp;<br/>Panduan Parfum");
    expect(markup).toContain('href="/artikel"');
    expect(markup).toContain("Semua Artikel");
    expect(markup).toContain(
      'class="flex min-w-0 max-w-full flex-wrap justify-between items-end gap-6 mb-12"',
    );
    expect(markup).toContain(
      'class="grid min-w-0 max-w-full grid-cols-1 md:grid-cols-3 md:grid-rows-2 gap-8"',
    );

    const articleWrapperClasses = Array.from(
      markup.matchAll(
        /<div class="(min-w-0 max-w-full(?: md:col-span-2 md:row-span-2)?\s*)"><a href="\/artikel\/[^"]+"/gu,
      ),
      (match) => match[1].trim(),
    );
    expect(articleWrapperClasses).toEqual([
      "min-w-0 max-w-full md:col-span-2 md:row-span-2",
      "min-w-0 max-w-full",
      "min-w-0 max-w-full",
    ]);

    const hrefs = Array.from(markup.matchAll(/href="([^"]+)"/gu), (match) => match[1]);
    expect(hrefs).toEqual([
      "/artikel",
      "/artikel/panduan-parfum-untuk-perjalanan-panjang",
      "/artikel/catatan-aroma-harian",
      "/artikel/mengenal-lapisan-aroma",
    ]);

    for (const article of articles) {
      expect(markup).toContain(article.title);
      expect(markup).toContain(article.tag);
      expect(markup).toContain(article.readTime);
      expect(markup).toContain(article.emoji);
    }

    expect(markup).toContain(articles[0].excerpt);
    expect(markup).not.toContain(articles[1].excerpt);
    expect(markup).not.toContain(articles[2].excerpt);
    expect(markup).toContain("15 Oktober 2026");
    expect(markup).toContain("16 Oktober 2026");
    expect(markup).toContain("17 Oktober 2026");
    const articleTitlePositions = articles.map((article) => markup.indexOf(article.title));
    expect(articleTitlePositions).toEqual(
      [...articleTitlePositions].sort((first, second) => first - second),
    );
  });
});
