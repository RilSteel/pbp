import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), getReport: vi.fn() }));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/sales-report-service", () => ({
  getSalesReport: mocks.getReport,
  isSalesReportLimitError: (error: unknown) => error instanceof Error && error.message.includes("persempit rentang tanggal"),
}));

import { GET } from "@/app/api/admin/laporan/penjualan/csv/route";

function request(query = "") {
  return new NextRequest(`http://localhost/api/admin/laporan/penjualan/csv${query}`, {
    headers: { host: "localhost", origin: "http://localhost" },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "owner-1", role: "owner" } });
  mocks.getReport.mockResolvedValue({ rows: [] });
});

describe("sales report CSV route", () => {
  it("returns 403 before querying report data for missing or non-owner sessions", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    expect((await GET(request())).status).toBe(403);

    mocks.auth.mockResolvedValueOnce({ user: { id: "admin-1", role: "admin" } });
    expect((await GET(request())).status).toBe(403);

    mocks.auth.mockResolvedValueOnce({ user: { id: "user-1", role: "user" } });
    expect((await GET(request())).status).toBe(403);
    expect(mocks.getReport).not.toHaveBeenCalled();
  });

  it("returns 400 with the same no-partial-report limit message", async () => {
    mocks.getReport.mockRejectedValue(new Error("Laporan terlalu besar; persempit rentang tanggal."));

    const response = await GET(request("?from=2026-10-01&to=2026-10-07"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Laporan terlalu besar; persempit rentang tanggal." });
  });

  it("uses the validated filter and returns downloadable CSV", async () => {
    const response = await GET(request("?from=2026-10-01&to=2026-10-07&channel=POS&paymentMethod=cash"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/csv");
    expect(response.headers.get("content-disposition")).toContain("2026-10-01-2026-10-07.csv");
    expect(mocks.getReport).toHaveBeenCalledWith(expect.objectContaining({
      from: "2026-10-01",
      to: "2026-10-07",
      channel: "POS",
      paymentMethod: "cash",
    }));
  });

  it("returns 400 for an invalid range without querying", async () => {
    const response = await GET(request("?from=2026-10-01&to=2026-11-01"));
    expect(response.status).toBe(400);
    expect(mocks.getReport).not.toHaveBeenCalled();
  });

  it("returns 500 when report storage fails instead of returning a false CSV", async () => {
    mocks.getReport.mockRejectedValue(new Error("synthetic storage failure"));
    const response = await GET(request("?from=2026-10-01&to=2026-10-07"));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal menyiapkan laporan penjualan." });
  });
});
