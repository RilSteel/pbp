import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { ParfumListItem } from "@/lib/api-types";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children?: ReactNode }) =>
    createElement("a", { href, ...props }, children),
}));

vi.mock("next/image", () => ({
  default: ({
    fill,
    priority,
    ...props
  }: Record<string, unknown>) => createElement("img", {
    ...props,
    "data-fill": fill ? "true" : "false",
    "data-priority": priority ? "true" : "false",
  }),
}));

import HeroSection from "@/components/home/HeroSection";

const editorPick: ParfumListItem = {
  id: "editor-pick-1",
  slug: "mawar-oud-intense",
  name: "Mawar Oud Intense dengan nama parfum yang sangat panjang untuk layar kecil",
  brand: "Rumah Parfum Nusantara dengan nama brand yang sangat panjang",
  accord: "Floral · Oud",
  rating: 4.75,
  longevity: "8-10 jam",
  emoji: "🌹",
  bgGradient: "linear-gradient(#eee, #ddd)",
  large: false,
  imageUrl: null,
  stock: 10,
};

function renderHero(editor: ParfumListItem | null | undefined = undefined) {
  return renderToStaticMarkup(createElement(HeroSection, {
    parfumCount: 123_456_789,
    reviewCount: 0,
    brandCount: 9_876_543,
    editorPick: editor,
  }));
}

describe("HeroSection presentation contract", () => {
  it.each([undefined, null])("keeps copy, CTA, image, and ordered statistics without an editor pick (%s)", (editor) => {
    const markup = renderHero(editor);

    expect(markup).toContain("Temukan aroma");
    expect(markup).toContain("yang berbicara");
    expect(markup).toContain("tentang dirimu");
    expect(markup).toContain(
      "Katalog parfum terlengkap dengan ulasan jujur pecinta fragrance Indonesia. Dari top notes hingga dry down, temukan semua di sini.",
    );
    expect(markup).toContain('href="/parfum"');
    expect(markup).toContain("Jelajahi Parfum");
    expect(markup).toContain('href="/artikel"');
    expect(markup).toContain("Baca Artikel");

    expect(markup).toContain('src="/fragrance-hero-3.webp"');
    expect(markup).toContain('alt="Ilustrasi botol parfum sebagai latar hero"');
    expect(markup).toContain('sizes="100vw"');
    expect(markup).toContain('data-fill="true"');
    expect(markup).toContain('data-priority="true"');

    const parfumIndex = markup.indexOf("123.456.789");
    const reviewIndex = markup.indexOf(">0<");
    const brandIndex = markup.indexOf("9.876.543");
    expect(parfumIndex).toBeGreaterThan(-1);
    expect(reviewIndex).toBeGreaterThan(parfumIndex);
    expect(brandIndex).toBeGreaterThan(reviewIndex);
    expect(markup).not.toContain("Pilihan Editor");
  });

  it("renders the complete editor pick content and destination", () => {
    const markup = renderHero(editorPick);

    expect(markup).toContain('href="/parfum/mawar-oud-intense"');
    expect(markup).toContain("Pilihan Editor");
    expect(markup).not.toContain(editorPick.emoji);
    expect(markup).toContain(editorPick.name);
    expect(markup).toContain(editorPick.brand);
    expect(markup).toContain("4.8");
  });
});
