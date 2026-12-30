import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/admin/kasir/TransactionHistoryTable", () => ({
  default: ({ query }: { query: string }) => createElement("div", { "data-query": query }),
}));

import TransactionHistoryPage from "@/app/admin/kasir/transaksi/page";

describe("halaman riwayat transaksi kasir", () => {
  it("menyediakan filter tanggal/metode dan mengirim query ke tabel", async () => {
    const page = await TransactionHistoryPage({
      searchParams: Promise.resolve({
        dateFrom: "2026-10-01",
        dateTo: "2026-10-02",
        paymentMethod: "cash",
        page: "2",
      }),
    });
    const markup = renderToStaticMarkup(page);

    expect(markup).toContain("Riwayat Transaksi");
    expect(markup).toContain('action="/admin/kasir/transaksi"');
    expect(markup).toContain('name="dateFrom"');
    expect(markup).toContain('name="dateTo"');
    expect(markup).toContain('name="paymentMethod"');
    expect(markup).toContain('<option value="qris">QRIS</option>');
    expect(markup).toContain("cetak ulang struk");
    expect(markup).toContain("dateFrom=2026-10-01&amp;dateTo=2026-10-02&amp;paymentMethod=cash&amp;page=2");
  });
});
