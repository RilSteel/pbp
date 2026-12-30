import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getCollectionReport: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/app/admin/laporan/koleksi/collection-report-service", () => ({
  getCollectionReport: mocks.getCollectionReport,
}));

import CollectionReportPage, { dynamic } from "@/app/admin/laporan/koleksi/page";
import CollectionReportLoading from "@/app/admin/laporan/koleksi/loading";
import CollectionReportError from "@/app/admin/laporan/koleksi/error";

const populatedReport = {
  brands: [
    { brandId: "brand-a", brandName: "Afnan", parfumCount: 3, legacyStock: 18 },
  ],
  totals: { brandCount: 1, parfumCount: 3, legacyStock: 18 },
  bestSellers: [{ parfumName: "9 PM", quantity: 11 }],
  variantParfumCount: 2,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "owner-1", role: "owner" } });
  mocks.getCollectionReport.mockResolvedValue(populatedReport);
});

describe("collection report page", () => {
  it("is dynamic and renders owner data, legacy-stock scope, bestseller, and variant note", async () => {
    const result = await CollectionReportPage();
    const markup = renderToStaticMarkup(result as ReactNode);

    expect(dynamic).toBe("force-dynamic");
    expect(mocks.getCollectionReport).toHaveBeenCalledWith({ user: { id: "owner-1", role: "owner" } });
    expect(markup).toContain("Statistik koleksi katalog");
    expect(markup).toContain("Afnan");
    expect(markup).toContain("9 PM");
    expect(markup).toContain("11");
    expect(markup).toContain("stok legacy");
    expect(markup).toContain("2 parfum menggunakan fondasi varian");
    expect(markup).toContain("Stok varian botol tidak dijumlahkan");
  });

  it("shows 401 for anonymous and 403 for admin/user without loading data", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    const anonymous = renderToStaticMarkup((await CollectionReportPage()) as ReactNode);

    mocks.auth.mockResolvedValueOnce({ user: { id: "admin-1", role: "admin" } });
    const admin = renderToStaticMarkup((await CollectionReportPage()) as ReactNode);

    mocks.auth.mockResolvedValueOnce({ user: { id: "user-1", role: "user" } });
    const user = renderToStaticMarkup((await CollectionReportPage()) as ReactNode);

    expect(anonymous).toContain('data-access-status="401"');
    expect(admin).toContain('data-access-status="403"');
    expect(user).toContain('data-access-status="403"');
    expect(mocks.getCollectionReport).not.toHaveBeenCalled();
  });

  it("renders explicit empty states", async () => {
    mocks.getCollectionReport.mockResolvedValue({
      brands: [],
      totals: { brandCount: 0, parfumCount: 0, legacyStock: 0 },
      bestSellers: [],
      variantParfumCount: 0,
    });

    const markup = renderToStaticMarkup((await CollectionReportPage()) as ReactNode);

    expect(markup).toContain("Belum ada parfum dalam katalog.");
    expect(markup).toContain("Belum ada penjualan berstatus dibayar hingga selesai.");
    expect(markup).toContain("Belum ada parfum yang memakai fondasi varian.");
  });

  it("provides localized loading and retry states", () => {
    const loading = renderToStaticMarkup(createElement(CollectionReportLoading));
    const error = renderToStaticMarkup(
      createElement(CollectionReportError, { error: new Error("synthetic"), reset: vi.fn() }),
    );

    expect(loading).toContain("Memuat statistik koleksi");
    expect(error).toContain("Statistik koleksi gagal dimuat");
    expect(error).toContain("Coba lagi");
  });
});
