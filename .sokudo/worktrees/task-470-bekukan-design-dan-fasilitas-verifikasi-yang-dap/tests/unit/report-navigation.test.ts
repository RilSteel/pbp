import { describe, expect, it } from "vitest";
import { vi } from "vitest";
import { NAV_LINKS } from "@/components/admin/AdminNav";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { REPORT_HUB_CARDS } from "@/app/admin/laporan/page";

describe("report navigation", () => {
  it("adds owner-only Laporan menu entry", () => {
    expect(NAV_LINKS).toContainEqual({ href: "/admin/laporan", label: "Laporan", ownerOnly: true });
  });

  it("links to all three reports", () => {
    expect(REPORT_HUB_CARDS.map((card) => card.href)).toEqual([
      "/admin/laporan/penjualan",
      "/admin/laporan/koleksi",
      "/admin/laporan/katalog",
    ]);
  });
});
