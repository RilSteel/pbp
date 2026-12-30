import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const pageSource = readFileSync(
  join(process.cwd(), "src/app/(storefront)/cart/page.tsx"),
  "utf8",
);

describe("mobile cart interaction contract", () => {
  it("uses reflowing product and control regions with accessible Button actions", () => {
    expect(pageSource).toContain("grid grid-cols-[4rem_minmax(0,1fr)]");
    expect(pageSource).toContain("col-span-2 flex flex-wrap items-center");
    expect(pageSource).not.toContain("<button");
    expect(pageSource).toContain("<Button");
    expect(pageSource).toContain("size-11 min-h-11 min-w-11 p-0");
    expect(pageSource).toContain("aria-label={`Kurangi jumlah ${item.parfumName}`}");
    expect(pageSource).toContain("aria-label={`Tambah jumlah ${item.parfumName}`}");
    expect(pageSource).toContain("aria-label={`Hapus ${item.parfumName} dari keranjang`}");
  });

  it("serializes mutations, exposes errors, and reserves space for the fixed mobile checkout bar", () => {
    expect(pageSource).toContain("mutationLockRef.current");
    expect(pageSource).toContain('role="alert"');
    expect(pageSource).not.toContain("refreshCart");
    expect(pageSource).toContain("fixed inset-x-0 bottom-[var(--bottom-chrome-offset)]");
    expect(pageSource).toContain("pb-28 md:py-16");
    expect(pageSource).toContain('router.push("/checkout")');
  });
});
