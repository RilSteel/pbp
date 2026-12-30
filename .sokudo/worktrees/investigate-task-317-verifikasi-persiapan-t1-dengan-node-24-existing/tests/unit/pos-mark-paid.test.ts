import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  markPosOrderPaid,
  type PosPaymentFetcher,
} from "@/lib/pos-payment-client";


function src(rel: string): string {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("markPosOrderPaid: method + body ikut kontrak admin PATCH", () => {
  it("PATCH /api/admin/orders/{id} dengan body persis { status: 'PAID' }", async () => {
    const calls: { url: string; init?: { method?: string; body?: string } }[] = [];
    const fetch = (async (url: string, init?: { method?: string; body?: string }) => {
      calls.push({ url, init });
      return { ok: true, status: 200, json: async () => ({ ok: true, status: "PAID" }) };
    }) as PosPaymentFetcher;

    const result = await markPosOrderPaid(fetch, "order-123");
    expect(result).toEqual({ status: "PAID" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("/api/admin/orders/order-123");
    expect(calls[0].init?.method).toBe("PATCH");
    expect(JSON.parse(calls[0].init!.body!)).toEqual({ status: "PAID" });
  });

  it("gagal (403/400) → error membawa pesan server, tanpa field tambahan di body", async () => {
    const sent: unknown[] = [];
    const fetch = (async (_url: string, init?: { body?: string }) => {
      sent.push(JSON.parse(init!.body!));
      return { ok: false, status: 403, json: async () => ({ error: "Cuma admin yang bisa ubah status pesanan." }) };
    }) as PosPaymentFetcher;

    await expect(markPosOrderPaid(fetch, "order-123")).rejects.toThrow(
      "Cuma admin yang bisa ubah status pesanan.",
    );
    expect(sent).toEqual([{ status: "PAID" }]);
  });

  it("respons tanpa status valid → error", async () => {
    const fetch = (async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    })) as PosPaymentFetcher;
    await expect(markPosOrderPaid(fetch, "order-123")).rejects.toThrow(
      "Respons tandai lunas tidak valid.",
    );
  });
});

describe("label Transfer Manual + konstanta rekening (P2 Item 2)", () => {
  it("opsi transfer berlabel 'Transfer Manual', bukan 'Transfer Bank'", () => {
    const selector = src("src/components/cashier/PaymentMethodSelector.tsx");
    expect(selector).toContain("Transfer Manual");
    expect(selector).not.toContain("Transfer Bank");
  });

  it("rekening di satu konstanta bernama, bukan inline di JSX", () => {
    const form = src("src/components/cashier/CheckoutForm.tsx");
    expect(form).toContain("TRANSFER_BANK_ACCOUNT");
    expect(form).toContain("1234567890");
  });

  it("tombol Tandai Lunas hanya untuk transfer/qris PENDING_PAYMENT", () => {
    const form = src("src/components/cashier/CheckoutForm.tsx");
    expect(form).toContain("Tandai Lunas");
    expect(form).toContain("handleMarkPaid");
    expect(form).toContain("PENDING_PAYMENT");
    expect(form).toContain('"bank_transfer"');
    expect(form).toContain('"qris"');
    expect(form).toContain("markPosOrderPaid");
  });
});
