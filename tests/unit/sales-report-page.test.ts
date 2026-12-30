import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildReportQuery, getPresetQuery } from "@/app/admin/laporan/penjualan/report-page-utils";
import ReportTable from "@/app/admin/laporan/penjualan/ReportTable";
import type { SalesReport } from "@/lib/sales-report-service";

const printCss = readFileSync(resolve(process.cwd(), "src/app/admin/laporan/penjualan/print.css"), "utf8");
const pageSource = readFileSync(resolve(process.cwd(), "src/app/admin/laporan/penjualan/page.tsx"), "utf8");
const reportTableSource = readFileSync(resolve(process.cwd(), "src/app/admin/laporan/penjualan/ReportTable.tsx"), "utf8");

describe("sales report page navigation", () => {
  it("keeps the same filters in CSV/page URLs", () => {
    expect(buildReportQuery({ from: "2026-10-01", to: "2026-10-07", channel: "POS", paymentMethod: "cash" }))
      .toBe("from=2026-10-01&to=2026-10-07&channel=POS&paymentMethod=cash");
  });

  it("builds inclusive 30-day preset and preserves dimension filters", () => {
    expect(getPresetQuery(30, "2026-10-31", { channel: "ONLINE", paymentMethod: "qris" }))
      .toBe("from=2026-10-02&to=2026-10-31&channel=ONLINE&paymentMethod=qris");
  });

  it("isolates the report from the admin shell when printing", () => {
    expect(printCss).toContain(".sales-report-print-root");
    expect(printCss).toContain(".admin-shell-header");
    expect(printCss).toContain("@page");
    expect(printCss).toContain("table-header-group");
    expect(printCss).toContain("page-break-inside: avoid");
  });

  it("keeps payment-date wording, the limit message path, and an accessible SVG chart", () => {
    expect(pageSource).toContain("tanggal pembayaran");
    expect(pageSource).toContain("isSalesReportLimitError");
    expect(pageSource).toContain("Rekap transaksi berhasil berdasarkan rentang WIB.");
    expect(pageSource).toContain("Rekap transaksi berhasil berdasarkan tanggal pembayaran WIB.");
    expect(pageSource).not.toMatch(/S\d+-\d+-[A-Z]/u);
    expect(reportTableSource).toContain('role="img"');
    expect(reportTableSource).toContain("aria-label={`Grafik omzet harian");
    expect(reportTableSource).toContain("missingPaidAtCount > 0");
    expect(reportTableSource).toContain("Tanggal pembayaran");
    expect(printCss).toContain(".sales-report-chart svg");
  });

  it("renders one revenue bar per report day with that day's revenue", () => {
    const report: SalesReport = {
      from: "2026-10-22",
      to: "2026-10-24",
      summary: { orderCount: 3, itemCount: 3, revenue: 300 },
      byChannel: {
        ONLINE: { orderCount: 3, itemCount: 3, revenue: 300 },
        POS: { orderCount: 0, itemCount: 0, revenue: 0 },
      },
      byPaymentMethod: { cash: { orderCount: 3, itemCount: 3, revenue: 300 } },
      missingPaidAtCount: 0,
      days: [
        { date: "2026-10-22", orderCount: 1, itemCount: 1, revenue: 100 },
        { date: "2026-10-23", orderCount: 1, itemCount: 1, revenue: 200 },
        { date: "2026-10-24", orderCount: 1, itemCount: 1, revenue: 0 },
      ],
      rows: [],
    };

    const markup = renderToStaticMarkup(createElement(ReportTable, { report }));
    const bars = [...markup.matchAll(/<rect\b[^>]*>([\s\S]*?)<\/rect>/g)];

    expect(bars).toHaveLength(report.days.length);
    expect(markup).toContain("2026-10-22");
    expect(markup).toContain("Rp 100");
    expect(markup).toContain("Rp 200");
    expect(markup).toContain('height="102"');
    expect(markup).toContain('height="204"');
    expect(markup).toContain('height="0"');
  });
});
