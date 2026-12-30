import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  calculateShippingCost,
  ShippingError,
} from "@/lib/shipping-service";
import { POST as shippingCostPOST } from "@/app/api/shipping/cost/route";
import { POST as ordersPost } from "@/app/api/orders/route";
import { auth } from "@/auth";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

function costEnvelope(options: Array<{ service: string; cost: number }>) {
  return {
    meta: { code: 200, status: "success" },
    data: options.map((o) => ({
      name: "JNE",
      code: "jne",
      service: o.service,
      description: "desc",
      cost: o.cost,
      etd: "2-3",
    })),
  };
}

describe("checkout-revalidate-upstream: 5xx/timeout/429 → 502", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("AUTH_SECRET", "auth-uji-123");
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-upstream");
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    vi.stubEnv("RAJAONGKIR_ORIGIN_ID", "1");
    vi.stubEnv("MIDTRANS_SERVER_KEY", "key-uji-upstream");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("service-level: HTTP 500 → 502 (bukan 400/500)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("upstream-boom-rahasia", { status: 500 }),
    );
    const err = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(err).toBeInstanceOf(ShippingError);
    expect(err.status).toBe(502);
  });

  it("service-level: 429 → 502 + Retry-After passthrough; 4xx lain → 400", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(costEnvelope([])), {
        status: 429,
        headers: { "Retry-After": "120" },
      }),
    );
    const e429 = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(e429.status).toBe(502);
    expect(e429.retryAfter).toBe(120);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(costEnvelope([])), { status: 400 }),
    );
    const e4 = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(e4.status).toBe(400);
  });

  it("service-level: timeout/abort → 502; fetch bawa AbortSignal 5000ms", async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    let seenSignal: unknown;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      seenSignal = (init as RequestInit)?.signal;
      throw new DOMException("The operation was aborted", "TimeoutError");
    });
    const err = await calculateShippingCost("1", "123", 1000, "jne").catch((e) => e);
    expect(err).toBeInstanceOf(ShippingError);
    expect(err.status).toBe(502);
    expect(timeoutSpy).toHaveBeenCalledWith(5000);
    expect(seenSignal).toBeInstanceOf(AbortSignal);
  });

  it("route /api/shipping/cost: 502 generik + Retry-After, tanpa bocor upstream", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("boom-internal-12345", {
        status: 503,
        headers: { "Retry-After": "45" },
      }),
    );
    const req = new NextRequest("http://localhost/api/shipping/cost", {
      method: "POST",
      body: JSON.stringify({ destinationId: "123", weightGrams: 1000, courier: "jne" }),
    });
    const res = await shippingCostPOST(req);
    expect(res.status).toBe(502);
    expect(res.headers.get("Retry-After")).toBe("45");
    const body = await res.json();
    expect(body).toEqual({ error: "Gagal menghitung ongkos kirim. Coba lagi." });
    expect(JSON.stringify(body)).not.toContain("boom-internal-12345");
  });

  it("route POST /api/orders: upstream 5xx → 502 tanpa order, tanpa fallback klaim", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 500 } });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("boom-internal-67890", { status: 500 }),
    );
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "a@b.c" } } as never);

    const req = new NextRequest("http://localhost/api/orders", {
      method: "POST",
      headers: {
        "Idempotency-Key": crypto.randomUUID(),
        "User-Agent": "Mozilla/5.0 Chrome/126.0.0.0",
        "Accept-Language": "id-ID",
      },
      body: JSON.stringify({
        ...buildAddressInput(),
        paymentMethod: "midtrans",
        shippingCost: 12000,
        destinationId: "123",
        courier: "jne",
        service: "REG",
      }),
    });
    const res = await ordersPost(req);
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body).toEqual({ error: "Gagal menghitung ongkos kirim. Coba lagi." });
    expect(JSON.stringify(body)).not.toContain("boom-internal-67890");
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });
});
