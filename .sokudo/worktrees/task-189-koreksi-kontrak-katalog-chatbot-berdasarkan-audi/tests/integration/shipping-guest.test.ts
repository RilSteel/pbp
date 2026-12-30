import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

import { auth } from "@/auth";
import { POST as shippingCostPOST } from "@/app/api/shipping/cost/route";
import { POST as ordersPOST } from "@/app/api/orders/route";
import { resetDb } from "../helpers/db";

const mockAuth = vi.mocked(auth);

const OPTS = [
  { name: "JNE", code: "jne", service: "REG", description: "Reguler", cost: 12000, etd: "2-3" },
];

function mockCostFetch(payload: unknown = { meta: { code: 200, status: "success" }, data: OPTS }, httpStatus = 200) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify(payload), { status: httpStatus }));
}

function costRequest(body: unknown, ip: string): NextRequest {
  return new NextRequest("http://localhost/api/shipping/cost", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

function ordersRequest(body: unknown, opts: { ip: string; key?: string }): NextRequest {
  const headers: Record<string, string> = { "Content-Type": "application/json", "x-forwarded-for": opts.ip };
  if (opts.key !== undefined) headers["Idempotency-Key"] = opts.key;
  return new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

const VALID_COST = { destinationId: "123", weightGrams: 1000, courier: "jne" };
const VALID_ORDER = {
  recipientName: "Budi Santoso",
  recipientPhone: "081234567890",
  fullAddress: "Jl. Merdeka No. 1, RT 01 RW 02",
  provinceName: "Jawa Barat",
  cityName: "Bandung",
  districtName: "Cicendo",
  postalCode: "40171",
};

describe("TASK-044: shipping guest publik", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    vi.restoreAllMocks();
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    vi.stubEnv("RAJAONGKIR_ORIGIN_ID", "1");
    mockAuth.mockResolvedValue(null as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("guest tanpa sesi tetap 200 + results (tanpa 401)", async () => {
    mockCostFetch();
    const res = await shippingCostPOST(costRequest(VALID_COST, "10.0.44.1"));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { results: unknown[] };
    expect(Array.isArray(json.results)).toBe(true);
    expect(json.results).toHaveLength(1);
  });

  it("guest: hit ke-11 dalam semenit dari IP sama → 429 {error}", async () => {
    mockCostFetch();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const ip = "10.0.44.2";
    for (let i = 0; i < 10; i++) {
      const res = await shippingCostPOST(costRequest(VALID_COST, ip));
      expect(res.status).toBe(200);
    }
    const limited = await shippingCostPOST(costRequest(VALID_COST, ip));
    expect(limited.status).toBe(429);
    const json = (await limited.json()) as { error: string };
    expect(typeof json.error).toBe("string");
    expect(json.error.length).toBeGreaterThan(0);
    expect(warnSpy).toHaveBeenCalled();
    const logged = warnSpy.mock.calls.map((c) => String(c[0])).join("\n");
    expect(logged).toMatch(/rate limit/i);
  });

  it("guest: IP beda punya bucket sendiri (tidak ikut ke-limit)", async () => {
    mockCostFetch();
    const ipA = "10.0.44.3";
    for (let i = 0; i < 10; i++) {
      await shippingCostPOST(costRequest(VALID_COST, ipA));
    }
    expect((await shippingCostPOST(costRequest(VALID_COST, ipA))).status).toBe(429);
    const fresh = await shippingCostPOST(costRequest(VALID_COST, "10.0.44.4"));
    expect(fresh.status).toBe(200);
  });

  it("guest: validasi + tiga cabang error tetap sama (400 untuk payload jelek / 200-empty)", async () => {
    const bad = await shippingCostPOST(costRequest({ destinationId: "abc", weightGrams: 1000, courier: "jne" }, "10.0.44.5"));
    expect(bad.status).toBe(400);

    mockCostFetch({ meta: { code: 200, status: "success" }, data: [] });
    const empty = await shippingCostPOST(costRequest(VALID_COST, "10.0.44.6"));
    expect(empty.status).toBe(400);
    const json = (await empty.json()) as { error: string };
    expect(json.error).toMatch(/tidak tersedia/i);
  });

  it("guest ke checkout tanpa Idempotency-Key → 400 (bukan 401)", async () => {
    const res = await ordersPOST(ordersRequest(VALID_ORDER, { ip: "10.0.44.7" }));
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: string };
    expect(json.error).toMatch(/idempotency/i);
  });

  it("checkout tetap wajib auth: guest ber-key tapi tanpa sesi → 401", async () => {
    const res = await ordersPOST(ordersRequest(VALID_ORDER, { ip: "10.0.44.8", key: crypto.randomUUID() }));
    expect(res.status).toBe(401);
  });

  it("checkout: user login tanpa Idempotency-Key → 400", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } } as never);
    const res = await ordersPOST(ordersRequest(VALID_ORDER, { ip: "10.0.44.9" }));
    expect(res.status).toBe(400);
  });
});
