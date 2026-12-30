import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getCatalogReport: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/app/admin/laporan/katalog/catalog-report-service", () => ({
  CATALOG_REPORT_PAGE_SIZE: 50,
  getCatalogReport: mocks.getCatalogReport,
}));

import CatalogReportPage, { dynamic } from "@/app/admin/laporan/katalog/page";
import CatalogReportLoading from "@/app/admin/laporan/katalog/loading";
import CatalogReportError from "@/app/admin/laporan/katalog/error";
import { printCurrentCatalogPage } from "@/app/admin/laporan/katalog/PrintCatalogButton";

const populatedReport = {
  items: [
    {
      id: "parfum-1",
      name: "9 PM",
      brandName: "Afnan",
      gender: "PRIA",
      volume: 100,
      price: 450000,
      stock: 8,
    },
  ],
  page: 2,
  pageSize: 50,
  total: 125,
  totalPages: 3,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "owner-1", role: "owner" } });
  mocks.getCatalogReport.mockResolvedValue(populatedReport);
});

afterEach(() => vi.unstubAllGlobals());

describe("catalog report page", () => {
  it("is dynamic and renders a deterministic paginated catalog with active-page print scope", async () => {
    const result = await CatalogReportPage({ searchParams: Promise.resolve({ page: "2" }) });
    const markup = renderToStaticMarkup(result as ReactNode);

    expect(dynamic).toBe("force-dynamic");
    expect(mocks.getCatalogReport).toHaveBeenCalledWith({ user: { id: "owner-1", role: "owner" } }, 2);
    expect(markup).toContain("Laporan katalog");
    expect(markup).toContain("9 PM");
    expect(markup).toContain("Afnan");
    expect(markup).toContain("Pria");
    expect(markup).toContain("100 ml");
    expect(markup).toContain("450.000");
    expect(markup).toContain("50 produk per halaman");
    expect(markup).toContain("Halaman 2 dari 3");
    expect(markup).toContain("PDF hanya memuat halaman aktif");
    expect(markup).toContain("Simpan PDF / Cetak");
    expect(markup).toContain("WIB");
  });

  it("shows 401 for anonymous and 403 for admin/user without loading data", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    const anonymous = renderToStaticMarkup(
      (await CatalogReportPage({ searchParams: Promise.resolve({}) })) as ReactNode,
    );

    mocks.auth.mockResolvedValueOnce({ user: { id: "admin-1", role: "admin" } });
    const admin = renderToStaticMarkup(
      (await CatalogReportPage({ searchParams: Promise.resolve({}) })) as ReactNode,
    );

    mocks.auth.mockResolvedValueOnce({ user: { id: "user-1", role: "user" } });
    const user = renderToStaticMarkup(
      (await CatalogReportPage({ searchParams: Promise.resolve({}) })) as ReactNode,
    );

    expect(anonymous).toContain('data-access-status="401"');
    expect(admin).toContain('data-access-status="403"');
    expect(user).toContain('data-access-status="403"');
    expect(mocks.getCatalogReport).not.toHaveBeenCalled();
  });

  it("renders empty, loading, error, and retry states", async () => {
    mocks.getCatalogReport.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 50,
      total: 0,
      totalPages: 1,
    });

    const empty = renderToStaticMarkup(
      (await CatalogReportPage({ searchParams: Promise.resolve({ page: "invalid" }) })) as ReactNode,
    );
    const loading = renderToStaticMarkup(createElement(CatalogReportLoading));
    const error = renderToStaticMarkup(
      createElement(CatalogReportError, { error: new Error("synthetic"), reset: vi.fn() }),
    );

    expect(mocks.getCatalogReport).toHaveBeenCalledWith(expect.anything(), 1);
    expect(empty).toContain("Belum ada parfum dalam katalog.");
    expect(loading).toContain("Memuat laporan katalog");
    expect(error).toContain("Laporan katalog gagal dimuat");
    expect(error).toContain("Coba lagi");
  });

  it("delegates print/PDF to window.print", () => {
    const print = vi.fn();
    vi.stubGlobal("window", { print });

    printCurrentCatalogPage();

    expect(print).toHaveBeenCalledTimes(1);
  });
});
