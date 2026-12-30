import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";


function src(rel: string): string {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("QRIS disembunyikan dari opsi kasir (P2)", () => {
  it("PaymentMethodSelector: tidak ada opsi klik untuk qris", () => {
    const selector = src("src/components/cashier/PaymentMethodSelector.tsx");
    expect(selector).not.toContain('{ id: "qris"');
  });

  it("PaymentMethodSelector: cash/midtrans/transfer tetap bisa dipilih", () => {
    const selector = src("src/components/cashier/PaymentMethodSelector.tsx");
    expect(selector).toContain('{ id: "cash"');
    expect(selector).toContain('{ id: "midtrans"');
    expect(selector).toContain('{ id: "bank_transfer"');
  });

  it("tipe Method tetap mengenal qris (kompatibilitas order lama)", () => {
    const selector = src("src/components/cashier/PaymentMethodSelector.tsx");
    expect(selector).toContain('"qris"');
  });

  it("CheckoutForm: tidak ada blok render / label tombol QRIS", () => {
    const form = src("src/components/cashier/CheckoutForm.tsx");
    expect(form).not.toContain('method === "qris"');
    expect(form).not.toContain("Bayar via QRIS");
    expect(form).not.toContain("Fase 3");
  });

  it("enum validation/schema tidak disentuh (qris tetap legal di server)", () => {
    const validation = src("src/lib/validation.ts");
    expect(validation).toContain("qris");
  });
});
