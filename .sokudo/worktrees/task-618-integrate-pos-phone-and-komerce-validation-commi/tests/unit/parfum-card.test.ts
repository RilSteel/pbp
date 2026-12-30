import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: Record<string, unknown>) =>
    createElement("a", { href, ...props }, children as ReactNode),
}));

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => createElement("img", props),
}));

vi.mock("@/lib/cloudinary", () => ({ cldUrl: (src: string) => src }));
vi.mock("@/lib/format", () => ({
  isSafeImageSrc: (src: unknown) => typeof src === "string" && src.startsWith("https://"),
}));

import ParfumCard, { ParfumCardSkeleton } from "@/components/ui/ParfumCard";

const baseProps = {
  name: "Supremacy Not Only Intense",
  brand: "Afnan",
  accord: "Fruity · Woody · Amber",
  rating: 4.8,
  longevity: "Tahan lama sepanjang hari",
  emoji: "🍍",
  bgGradient: "linear-gradient(#eee, #ddd)",
  slug: "supremacy-not-only-intense",
  imageUrl: "javascript:alert(1)",
};

describe("ParfumCard", () => {
  it("keeps mobile content readable, exposes a clear link name, and hides the emoji fallback from assistive tech", () => {
    const markup = renderToStaticMarkup(createElement(ParfumCard, baseProps));

    expect(markup).toContain('href="/parfum/supremacy-not-only-intense"');
    expect(markup).toContain('aria-label="Lihat parfum Supremacy Not Only Intense dari Afnan"');
    expect(markup).toContain("Supremacy Not Only Intense");
    expect(markup).toContain("Fruity · Woody · Amber");
    expect(markup).toContain("Tahan lama sepanjang hari");
    expect(markup).toMatch(/<span aria-hidden="true"[^>]*>🍍<\/span>/u);
    expect(markup).toContain("background:linear-gradient(#eee, #ddd)");
    expect(markup).toContain("min-w-0");
    expect(markup).toContain("flex-wrap");
    expect(markup).toContain("break-words");
    expect(markup).toContain("focus-visible:ring-2");
    expect(markup).toContain("[@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-1.5");
    expect(markup).not.toMatch(/(?:^|\s)hover:-translate-y-1\.5(?:\s|")/u);
    expect(markup).not.toContain("<img");
  });

  it("preserves safe images and large layout while exporting a reduced-motion-safe skeleton with matching anatomy", () => {
    const cardMarkup = renderToStaticMarkup(createElement(ParfumCard, {
      ...baseProps,
      large: true,
      imageUrl: "https://res.cloudinary.com/demo/parfum.jpg",
    }));
    const skeletonMarkup = renderToStaticMarkup(createElement(ParfumCardSkeleton, { large: true }));

    expect(cardMarkup).toContain("col-span-2");
    expect(cardMarkup).toContain("aspect-[2/1]");
    expect(cardMarkup).toContain('src="https://res.cloudinary.com/demo/parfum.jpg"');
    expect(cardMarkup).toContain('alt=""');

    expect(skeletonMarkup).toContain('aria-hidden="true"');
    expect(skeletonMarkup).toContain("col-span-2");
    expect(skeletonMarkup).toContain("aspect-[2/1]");
    expect(skeletonMarkup).toContain("animate-pulse");
    expect(skeletonMarkup).toContain("motion-reduce:animate-none");
    expect((skeletonMarkup.match(/bg-border/g) ?? []).length).toBeGreaterThanOrEqual(4);
  });
});
