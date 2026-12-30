import { describe, it, expect, vi, afterEach } from "vitest";
import { getClientIp } from "@/lib/get-client-ip";


function headers(pairs: Record<string, string>): Headers {
  return new Headers(pairs);
}

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.TRUSTED_PROXY_COUNT;
});

describe("getClientIp", () => {
  it("trust 1: rantai 3 IP → elemen kedua-terakhir (2.2.2.2)", () => {
    const h = headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 10.0.0.1" });
    expect(getClientIp(h, 1)).toBe("2.2.2.2");
  });

  it("trust 2: rantai 3 IP → elemen pertama (1.1.1.1)", () => {
    const h = headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 10.0.0.1" });
    expect(getClientIp(h, 2)).toBe("1.1.1.1");
  });

  it("entri spoof non-IP dibuang → pakai IP valid (203.0.113.5)", () => {
    const h = headers({ "x-forwarded-for": "fake-spoof, 203.0.113.5" });
    expect(getClientIp(h, 1)).toBe("203.0.113.5");
  });

  it("IPv6 dengan zona %eth0 di-strip", () => {
    const h = headers({ "x-forwarded-for": "fe80::1%eth0" });
    expect(getClientIp(h, 1)).toBe("fe80::1");
  });

  it("XFF pendek vs trust → pakai x-real-ip + warn", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const h = headers({
      "x-forwarded-for": "203.0.113.5",
      "x-real-ip": "198.51.100.7",
    });
    expect(getClientIp(h, 2)).toBe("198.51.100.7");
    expect(warn).toHaveBeenCalled();
  });

  it("tanpa IP valid → null (bukan 127.0.0.1, bukan tebak-tebakan)", () => {
    const h = headers({ "x-forwarded-for": "bukan-ip, juga-bukan" });
    expect(getClientIp(h, 1)).toBeNull();
  });

  it("tanpa header sama sekali → null", () => {
    expect(getClientIp(headers({}))).toBeNull();
  });

  it("default trust = 1 bila argumen & env kosong", () => {
    const h = headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 10.0.0.1" });
    expect(getClientIp(h)).toBe("2.2.2.2");
  });

  it("env TRUSTED_PROXY_COUNT meng-override default", () => {
    process.env.TRUSTED_PROXY_COUNT = "2";
    const h = headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 10.0.0.1" });
    expect(getClientIp(h)).toBe("1.1.1.1");
  });

  it("murni: tidak import idempotency-service/rate-limit (anti circular)", async () => {
    const fs = await import("node:fs");
    const src = fs.readFileSync("src/lib/get-client-ip.ts", "utf8");
    expect(src).not.toMatch(/idempotency-service/);
    expect(src).not.toMatch(/from ["']@\/lib\/rate-limit["']/);
    expect(src).not.toMatch(/require\(["'].*rate-limit["']\)/);
  });
});
