import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";


function src(rel: string): string {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("checkout online hanya-Midtrans (UI)", () => {
  it("tidak ada radio cash / label manual via WhatsApp", () => {
    const page = src("src/app/(storefront)/checkout/page.tsx");
    expect(page).not.toContain('value="cash"');
    expect(page).not.toContain("Cash / manual via WhatsApp");
    expect(page).not.toContain("setPaymentMethod");
  });

  it("info statis Midtrans tetap ditampilkan", () => {
    const page = src("src/app/(storefront)/checkout/page.tsx");
    expect(page).toContain("Midtrans (otomatis)");
    expect(page).toContain("Dibayar via Midtrans");
  });

  it("body POST tetap mengirim paymentMethod midtrans", () => {
    const page = src("src/app/(storefront)/checkout/page.tsx");
    expect(page).toContain("paymentMethod,");
    expect(page).toContain('"midtrans" as const');
  });

  it("enum validation/schema tidak disentuh (cash tetap legal untuk POS)", () => {
    const validation = src("src/lib/validation.ts");
    expect(validation).toContain('"cash"');
    expect(validation).toContain('"midtrans"');
  });
});
