import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { order: { findMany: mocks.findMany } } }));

import InvoiceHistory from "@/components/profile/InvoiceHistory";

beforeEach(() => vi.resetAllMocks());

describe("T4 profile invoice history (SSR, query mocked)", () => {
  it("renders links, dates and totals from the paid orders query scoped to the session id", async () => {
    const rows = ["PAID", "PROCESSING", "SHIPPED", "COMPLETED", "PENDING_PAYMENT", "CANCELLED"].flatMap((status, i) => [
      { id: `own-${i}`, userId: "owner-1", status, total: 275000, createdAt: new Date("2026-10-01T04:30:00Z") },
      { id: `foreign-${i}`, userId: "owner-2", status, total: 900000, createdAt: new Date("2026-10-01T04:30:00Z") },
    ]);
    mocks.findMany.mockImplementation(async ({ where }: { where: { userId: string; status: { in: string[] } } }) =>
      rows.filter((row) => row.userId === where.userId && where.status.in.includes(row.status)));
    const html = renderToStaticMarkup(await InvoiceHistory({ userId: "owner-1" }));
    expect(mocks.findMany.mock.calls[0][0].where).toEqual({ userId: "owner-1", channel: "ONLINE", status: { in: ["PAID", "PROCESSING", "SHIPPED", "COMPLETED"] } });
    for (let i = 0; i < 4; i++) expect(html).toContain(`href="/orders/own-${i}/invoice"`);
    expect(html).not.toContain("foreign-");
    expect(html).not.toContain("own-4");
    expect(html).not.toContain("own-5");
    expect(html).toContain("275.000");
    expect(html).toContain('dateTime="2026-10-01T04:30:00.000Z"');
  });

  it("provides an empty state without a fake invoice", async () => {
    mocks.findMany.mockResolvedValue([]);
    const html = renderToStaticMarkup(await InvoiceHistory({ userId: "owner-1" }));
    expect(html).toContain("Belum ada invoice.");
    expect(html).not.toContain('href="/orders/');
  });

  it("provides an Indonesian error and reload action without exposing a query error", async () => {
    mocks.findMany.mockRejectedValue(new Error("synthetic query error"));
    const html = renderToStaticMarkup(await InvoiceHistory({ userId: "owner-1" }));
    expect(html).toContain('role="alert"');
    expect(html).toContain("Gagal memuat riwayat invoice.");
    expect(html).toContain('href="/profile"');
    expect(html).not.toContain("synthetic query error");
  });

  it("supports a section-specific reload target while preserving the default", async () => {
    mocks.findMany.mockRejectedValue(new Error("synthetic query error"));

    const sectionHtml = renderToStaticMarkup(await InvoiceHistory({
      userId: "owner-1",
      reloadHref: "/profile/invoices",
    }));
    const defaultHtml = renderToStaticMarkup(await InvoiceHistory({ userId: "owner-1" }));

    expect(sectionHtml).toContain('href="/profile/invoices"');
    expect(defaultHtml).toContain('href="/profile"');
  });
});
