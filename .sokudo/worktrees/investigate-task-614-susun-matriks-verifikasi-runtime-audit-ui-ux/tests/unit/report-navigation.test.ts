import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NAV_LINKS } from "@/components/admin/AdminNav";

const mocks = vi.hoisted(() => ({ auth: vi.fn() }));

vi.mock("@/auth", () => ({ auth: mocks.auth }));

import ReportsHubPage from "@/app/admin/laporan/page";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "owner-1", role: "owner" } });
});

describe("report navigation", () => {
  it("adds owner-only Laporan menu entry", () => {
    expect(NAV_LINKS).toContainEqual({ href: "/admin/laporan", label: "Laporan", ownerOnly: true });
  });

  it("links to all three reports", async () => {
    const markup = renderToStaticMarkup((await ReportsHubPage()) as ReactNode);

    expect(markup).toContain('href="/admin/laporan/penjualan"');
    expect(markup).toContain('href="/admin/laporan/koleksi"');
    expect(markup).toContain('href="/admin/laporan/katalog"');
  });

  it("renders meaningful report copy without internal use-case codes", async () => {
    const markup = renderToStaticMarkup((await ReportsHubPage()) as ReactNode);

    expect(markup).toContain("Rekap Penjualan");
    expect(markup).toContain("Statistik Koleksi");
    expect(markup).toContain("Laporan Katalog");
    expect(markup).not.toMatch(/S\d+-\d+-[A-Z]/u);
  });
});
