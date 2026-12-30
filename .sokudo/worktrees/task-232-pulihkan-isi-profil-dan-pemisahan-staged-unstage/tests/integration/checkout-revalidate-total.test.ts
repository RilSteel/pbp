import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { prisma } from "@/lib/prisma";
import { createOrder, CheckoutError } from "@/lib/order-service";
import { POST as ordersPost } from "@/app/api/orders/route";
import { auth } from "@/auth";
import { revalidateCatalog } from "@/lib/revalidate";
import {
  handleIdempotency,
  cleanupExpiredIdempotencyKeys,
} from "@/lib/idempotency-service";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

const DAY_MS = 24 * 60 * 60 * 1000;

function mockCostFetch(cost: number) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(
      JSON.stringify({
        meta: { code: 200, status: "success" },
        data: [{ name: "JNE", code: "jne", service: "REG", description: "d", cost, etd: "2-3" }],
      }),
      { status: 200 },
    ),
  );
}

function checkoutRequest(key: string | null, body: Record<string, unknown>, origin?: string) {
  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 Chrome/126.0.0.0",
    "Accept-Language": "id-ID",
  };
  if (key !== null) headers["Idempotency-Key"] = key;
  if (origin) headers["Origin"] = origin;
  return new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function shippingBody(cost: number) {
  return {
    ...buildAddressInput(),
    paymentMethod: "midtrans",
    shippingCost: cost,
    destinationId: "123",
    courier: "jne",
    service: "REG",
  };
}

describe("checkout total-enforcement + guards", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("AUTH_SECRET", "auth-uji-123");
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-total");
    vi.stubEnv("RAJAONGKIR_API_KEY", "k-test");
    vi.stubEnv("RAJAONGKIR_ORIGIN_ID", "1");
    vi.stubEnv("MIDTRANS_SERVER_KEY", "key-uji-total");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("total DB = Σ(price×qty) + shipping tervalidasi (bukti baris DB)", async () => {
    const { user, parfum } = await seedProduct({ price: 150000, stock: 10, quantity: 2 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { weightGram: 1000 } });
    mockCostFetch(12000);

    const order = await createOrder(user.id, { ...buildAddressInput(), ...shippingBody(12000) });
    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.subtotal).toBe(300000);
    expect(row.shippingCost).toBe(12000);
    expect(row.total).toBe(312000);
    expect(vi.mocked(revalidateCatalog)).toHaveBeenCalled();
  });

  it("route guards: 401 tanpa sesi, 403 origin asing, 400 key hilang/invalid", async () => {
    const { user } = await seedProduct({ quantity: 1 });

    vi.mocked(auth).mockResolvedValue(null as never);
    expect((await ordersPost(checkoutRequest(crypto.randomUUID(), buildAddressInput()))).status).toBe(401);

    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "a@b.c" } } as never);
    const csrf = await ordersPost(
      checkoutRequest(crypto.randomUUID(), buildAddressInput(), "https://evil.test"),
    );
    expect(csrf.status).toBe(403);

    for (const bad of [null, "bukan-uuid"]) {
      const res = await ordersPost(checkoutRequest(bad, buildAddressInput()));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "Idempotency-Key UUID v4 required" });
    }
  });

  it("key sama + payload SAMA → reuse 200; payload BEDA → 409 (bukan 422)", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "a@b.c" } } as never);

    const key = crypto.randomUUID();
    const body = { ...buildAddressInput(), paymentMethod: "midtrans" };
    const first = await ordersPost(checkoutRequest(key, body));
    expect(first.status).toBe(201);
    const created = await first.json();

    const replay = await ordersPost(checkoutRequest(key, body));
    expect(replay.status).toBe(200);
    expect((await replay.json()).id).toBe(created.id);

    const conflict = await ordersPost(
      checkoutRequest(key, { ...body, recipientName: "Orang Lain" }),
    );
    expect(conflict.status).toBe(409);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(1);
    expect(parfum.id).toBeDefined();
  });

  it("stok-race (habis antar baca-tulis) → 400, bukan oversell", async () => {
    const { user, parfum } = await seedProduct({ price: 50000, stock: 1, quantity: 1 });
    await prisma.parfum.update({ where: { id: parfum.id }, data: { stock: 0 } });
    await expect(createOrder(user.id, buildAddressInput())).rejects.toThrow(CheckoutError);
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
  });
});

describe("checkout idempotency TTL 24 jam jam aplikasi (fake timers)", () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("TTL tepat 24 jam: expiresAt = Date.now()+24h, distinct dari createdAt", async () => {
    const frozen = new Date("2026-09-26T12:00:00.000Z");
    vi.useFakeTimers();
    vi.setSystemTime(frozen);
    try {
      const { user } = await seedProduct({ stock: 10, quantity: 1 });
      const key = crypto.randomUUID();
      const order = await createOrder(user.id, buildAddressInput(), key);

      const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.idempotencyKey).toBe(key);
      expect(row.idempotencyKeyExpiresAt?.getTime()).toBe(frozen.getTime() + DAY_MS);
      expect(row.idempotencyKeyExpiresAt?.getTime()).not.toBe(row.createdAt.getTime());
    } finally {
      vi.useRealTimers();
    }
  });

  it("expired (+24h+1ms) → tulis BARU overwrite via update; -1ms → masih reuse", async () => {
    const t0 = new Date("2026-09-26T12:00:00.000Z");
    vi.useFakeTimers();
    vi.setSystemTime(t0);
    try {
      const { user, cart, parfum } = await seedProduct({ stock: 10, quantity: 1 });
      const key = crypto.randomUUID();
      const first = await createOrder(user.id, buildAddressInput(), key);

      vi.setSystemTime(new Date(t0.getTime() + DAY_MS - 1));
      const reused = await createOrder(user.id, buildAddressInput(), key);
      expect(reused.id).toBe(first.id);

      vi.setSystemTime(new Date(t0.getTime() + DAY_MS + 1));
      await prisma.cartItem.create({
        data: { cartId: cart.id, parfumId: parfum.id, quantity: 1 },
      });
      const second = await createOrder(user.id, buildAddressInput(), key);
      expect(second.id).not.toBe(first.id);

      const newRow = await prisma.order.findUniqueOrThrow({ where: { id: second.id } });
      expect(newRow.idempotencyKey).toBe(key);
      expect(newRow.idempotencyKeyExpiresAt?.getTime()).toBe(t0.getTime() + 2 * DAY_MS + 1);
      const oldRow = await prisma.order.findUniqueOrThrow({ where: { id: first.id } });
      expect(oldRow.idempotencyKey).toBeNull();
      expect(oldRow.idempotencyKeyExpiresAt).toBeNull();
      expect(await prisma.order.count({ where: { userId: user.id } })).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("kolom idempotencyKey dijamin UNIQUE di DB (unique index, bukti pg_indexes)", async () => {
    const rows = await prisma.$queryRaw<Array<{ indexname: string; indexdef: string }>>`
      SELECT indexname, indexdef FROM pg_indexes
      WHERE tablename = 'orders' AND indexdef LIKE '%UNIQUE%' AND indexdef LIKE '%"idempotencyKey"%'
    `;
    expect(rows.length).toBeGreaterThan(0);
  });
});

describe("checkout cleanup terjadwal + lazy expiry", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("CRON_SECRET", "cron-uji-123");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("jadwal cleanup ADA di vercel.json (missing schedule → fail)", () => {
    const vercel = JSON.parse(readFileSync(join(process.cwd(), "vercel.json"), "utf8")) as {
      crons: Array<{ path: string; schedule: string }>;
    };
    const entry = vercel.crons.find((c) => c.path === "/api/cron/cleanup-idempotency");
    expect(entry).toBeDefined();
    expect(entry?.schedule).toMatch(/\S+\s+\S+/);
  });

  it("deleteMany expired (WHERE expiresAt < now()) menghapus yang mati saja", async () => {
    const { user } = await seedProduct({ quantity: 0 });
    const ctx = {
      userId: user.id,
      clientIp: "1.2.3.4",
      userAgent: "Mozilla/5.0 Chrome/126",
      acceptLanguage: "id-ID",
      route: "/api/orders",
      salt: "salt-uji-total",
    };
    const dead = crypto.randomUUID();
    const live = crypto.randomUUID();
    await handleIdempotency(dead, ctx);
    await handleIdempotency(live, ctx);
    await prisma.$executeRaw`
      UPDATE "idempotency_keys" SET "expiresAt" = NOW() - INTERVAL '1 minute' WHERE "key" = ${dead}
    `;

    const { deleted } = await cleanupExpiredIdempotencyKeys();
    expect(deleted).toBe(1);
    expect(await prisma.idempotencyKey.findUnique({ where: { key: dead } })).toBeNull();
    expect(await prisma.idempotencyKey.findUnique({ where: { key: live } })).not.toBeNull();
  });
});
