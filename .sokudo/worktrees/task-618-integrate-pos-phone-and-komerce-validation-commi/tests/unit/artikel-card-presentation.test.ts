import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: Record<string, unknown>) =>
    createElement("a", { href, ...props }, children as ReactNode),
}));

vi.mock("next/image", () => ({
  default: ({ fill, ...props }: Record<string, unknown>) =>
    createElement("img", { ...props, "data-fill": fill ? "true" : undefined }),
}));

import ArtikelCard from "@/components/ui/ArtikelCard";

const longTitle = "PanduanMemilihParfumUntukPerjalananSangatPanjangTanpaSpasi";
const longTag = "EditorialMusimPanasTanpaSpasi";
const longReadTime = "EstimasiMembacaDuaPuluhLimaMenitTanpaSpasi";
const longExcerpt = "Ulasan panjang yang tetap utuh, termasuk TokenEkstraPanjangTanpaSpasiUntukMengujiKonten.";

const baseProps = {
  title: longTitle,
  tag: longTag,
  readTime: longReadTime,
  date: "2026-10-15T12:00:00.000Z",
  emoji: "🌿",
  bgGradient: "linear-gradient(#eee, #ddd)",
  slug: "panduan-parfum-panjang",
};

describe("ArtikelCard presentation contract", () => {
  it("keeps the default card as one article link and omits its excerpt", () => {
    const markup = renderToStaticMarkup(createElement(ArtikelCard, {
      ...baseProps,
      excerpt: longExcerpt,
      imageUrl: "javascript:alert(1)",
    }));

    expect((markup.match(/<a\b/gu) ?? [])).toHaveLength(1);
    expect(markup).toContain('href="/artikel/panduan-parfum-panjang"');
    expect((markup.match(/<h3\b/gu) ?? [])).toHaveLength(1);
    expect(markup).toContain(longTag);
    expect(markup).toContain(longTitle);
    expect(markup).toContain(longReadTime);
    expect(markup).toContain("15 Oktober 2026");
    expect(markup).toContain("🌿");
    expect(markup).toContain("background:linear-gradient(#eee, #ddd)");
    expect(markup).not.toContain(longExcerpt);
    expect(markup).not.toContain("<img");
  });

  it("preserves the large excerpt and safe responsive image contract", () => {
    const markup = renderToStaticMarkup(createElement(ArtikelCard, {
      ...baseProps,
      large: true,
      excerpt: longExcerpt,
      imageUrl: "https://res.cloudinary.com/demo/image/upload/v1/artikel.jpg",
    }));

    expect(markup).toContain(longExcerpt);
    expect(markup).toContain('src="https://res.cloudinary.com/demo/image/upload/w_1200,q_auto,f_auto/v1/artikel.jpg"');
    expect(markup).toContain(`alt="${longTitle}"`);
    expect(markup).toContain('data-fill="true"');
    expect(markup).toContain('sizes="(max-width: 768px) 100vw, 50vw"');

    const tagIndex = markup.indexOf(`>${longTag}</div>`);
    const titleIndex = markup.indexOf(`>${longTitle}</h3>`);
    const excerptIndex = markup.indexOf(`>${longExcerpt}</p>`);
    const readTimeIndex = markup.indexOf(`>${longReadTime}</span>`);
    const dateIndex = markup.indexOf(">15 Oktober 2026</span>");
    expect(tagIndex).toBeLessThan(titleIndex);
    expect(titleIndex).toBeLessThan(excerptIndex);
    expect(excerptIndex).toBeLessThan(readTimeIndex);
    expect(readTimeIndex).toBeLessThan(dateIndex);
  });

  it("omits absent and empty excerpts while retaining the null-image fallback", () => {
    const longInvalidDate = "TanggalTidakValidSangatPanjangTanpaSpasi";
    const absentMarkup = renderToStaticMarkup(createElement(ArtikelCard, {
      ...baseProps,
      large: true,
      date: longInvalidDate,
      imageUrl: null,
    }));
    const emptyMarkup = renderToStaticMarkup(createElement(ArtikelCard, {
      ...baseProps,
      large: true,
      excerpt: "",
      imageUrl: null,
    }));

    expect(absentMarkup).not.toContain("<p");
    expect(emptyMarkup).not.toContain("<p");
    expect(absentMarkup).toContain("🌿");
    expect(emptyMarkup).toContain("🌿");
    expect(absentMarkup).toContain(longInvalidDate);
  });
});
