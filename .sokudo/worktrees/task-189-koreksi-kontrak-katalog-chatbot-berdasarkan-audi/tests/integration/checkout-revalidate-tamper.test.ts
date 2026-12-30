import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { POST as ordersPost } from "@/app/api/orders/route";
import { auth } from "@/auth";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

function mockCostFetch(options: Array<{ service: string; cost: number; etd?: string }>) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(
      JSON.stringify({
        meta: { code: 200, status: "success" },
        data: options.map((o) => ({
          name: "JNE",
          code: "jne",
          service: o.service,
          description: "desc",
          cost: o.cost,
          etd: o.etd ?? "2-3",
        })),
      }),
      { status: 200 },
    ),
  );
}

function checkoutRequest(key: string, body: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers: {
      "Idempotency-Key": key,
      "User-Agent": "Mozilla/5.0 Chrome/126.0.0.0",
      "Accept-Language": "id-ID",
    },
    body: JSON.stringify(body),
  });
}

function shippingBody(cost: unknown, service = "REG") {
  return {
    ...buildAddressInput(),
    paymentMethod: "midtrans",
    shippingCost: cost,
    destinationId: "123",
    courier: "jne",
    service,
  };
}

describe("checkout revalidasi-tamper (route POST /api/orders)", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("AUTH_SECRET", "auth-uji-123");
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-tamper");
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    vi.stubEnv("RAJAONGKIR_ORIGIN_ID", "1");
    vi.stubEnv("MIDTRANS_SERVER_KEY", "key-uji-tamper");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("klaim jujur (12000) vs fresh 12000 → 201, total dari server", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 500 } });
    mockCostFetch([{ service: "REG", cost: 12000 }]);
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "a@b.c" } } as never);

    const res = await ordersPost(checkoutRequest(crypto.randomUUID(), shippingBody(12000)));
    expect(res.status).toBe(201);
    const order = await res.json();
    expect(order.shippingCost).toBe(12000);
    expect(order.total).toBe(112000);
  });

  it('string "12000" lolos (Number() normalize → ===), klaim 0 ditolak 400', async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 500 } });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "a@b.c" } } as never);

    mockCostFetch([{ service: "REG", cost: 12000 }]);
    const ok = await ordersPost(checkoutRequest(crypto.randomUUID(), shippingBody("12000")));
    expect(ok.status).toBe(201);

    await prisma.cartItem.create({
      data: {
        cartId: (await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } })).id,
        parfumId: parfum.id,
        quantity: 1,
      },
    });
    mockCostFetch([{ service: "REG", cost: 12000 }]);
    const tampered = await ordersPost(checkoutRequest(crypto.randomUUID(), shippingBody(0)));
    expect(tampered.status).toBe(400);
    expect(await tampered.json()).toEqual({ error: "Ongkir tidak sesuai. Muat ulang pilihan kurir." });
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(1);
  });

  it('Number("12.000") = 12 → 400 (titik = desimal, bukan pemisah ribu)', async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 500 } });
    mockCostFetch([{ service: "REG", cost: 12000 }]);
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "a@b.c" } } as never);

    const res = await ordersPost(checkoutRequest(crypto.randomUUID(), shippingBody("12.000")));
    expect(res.status).toBe(400);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });

  it('service "REG " / "OKE\\n" → 400 tanpa trim (exact-match fresh)', async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 500 } });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "a@b.c" } } as never);

    for (const service of ["REG ", "OKE\n"]) {
      const cartId = (await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } })).id;
      await prisma.cartItem.deleteMany({ where: { cartId } });
      await prisma.cartItem.create({
        data: { cartId, parfumId: parfum.id, quantity: 1 },
      });
      mockCostFetch([{ service: "REG", cost: 12000 }]);
      const res = await ordersPost(
        checkoutRequest(crypto.randomUUID(), shippingBody(12000, service)),
      );
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "Layanan kurir tidak tersedia." });
    }
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });

  it("tanpa klaim ongkir (ONLINE cash tanpa kurir) → 400 hanya-Midtrans, tanpa order", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    void parfum;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "a@b.c" } } as never);

    const res = await ordersPost(
      checkoutRequest(crypto.randomUUID(), { ...buildAddressInput(), paymentMethod: "cash" }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Checkout online hanya mendukung pembayaran via Midtrans." });
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
