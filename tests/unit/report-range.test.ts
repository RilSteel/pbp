import { describe, expect, it } from "vitest";
import {
  getDefaultReportRange,
  jakartaDayEndExclusive,
  jakartaDayStart,
  parseReportRange,
} from "@/lib/report-range";

describe("report range WIB", () => {
  it("uses seven inclusive calendar days ending today in Jakarta", () => {
    expect(getDefaultReportRange(new Date("2026-10-23T16:00:00.000Z"))).toEqual({
      from: "2026-10-17",
      to: "2026-10-23",
    });
  });

  it("converts a Jakarta calendar day to an inclusive UTC boundary", () => {
    expect(jakartaDayStart("2026-10-23")?.toISOString()).toBe("2026-10-22T17:00:00.000Z");
    expect(jakartaDayEndExclusive("2026-10-23")?.toISOString()).toBe("2026-10-23T17:00:00.000Z");
  });

  it("accepts the 31-day limit and applies channel/payment filters", () => {
    const result = parseReportRange({
      from: "2026-10-01",
      to: "2026-10-31",
      channel: "POS",
      paymentMethod: "qris",
    });
    expect(result).toMatchObject({ ok: true, value: { from: "2026-10-01", to: "2026-10-31", channel: "POS", paymentMethod: "qris" } });
  });

  it.each([
    ["tanggal kalender tidak valid", { from: "2026-02-30", to: "2026-03-01" }],
    ["urutan tanggal terbalik", { from: "2026-10-23", to: "2026-10-22" }],
    ["rentang lebih dari 31 hari", { from: "2026-08-31", to: "2026-10-01" }],
    ["channel tidak dikenal", { from: "2026-10-01", to: "2026-10-01", channel: "WEB" }],
  ])("menolak %s dengan pesan yang dapat ditampilkan", (_name, query) => {
    const result = parseReportRange(query);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeTruthy();
  });
});
