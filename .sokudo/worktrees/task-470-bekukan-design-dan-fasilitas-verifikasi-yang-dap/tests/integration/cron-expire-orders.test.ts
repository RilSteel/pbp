import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { GET } from "@/app/api/cron/expire-orders/route";
import { EXPIRE_BATCH_SIZE } from "@/lib/order-expiry";
import { createOrder, transitionOrder } from "@/lib/order-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

const CRON_SECRET = "verify-gate-cron-secret";

function cronRequest(authHeader?: string): NextRequest {
  return new NextRequest("http://localhost/api/cron/expire-orders", {
    headers: authHeader ? { Authorization: authHeader } : {},
  });
}

describe("cron/expire-orders — gerbang auth (21.1)", () => {
  const savedSecret = process.env.CRON_SECRET;

  beforeEach(async () => {
    await resetDb();
    process.env.CRON_SECRET = CRON_SECRET;
  });

  afterEach(() => {
    if (savedSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = savedSecret;
    }
  });

  it("401 kalau header Authorization hilang", async () => {
    const res = await GET(cronRequest());
    expect(res.status).toBe(401);
  });

  it("401 kalau bearer salah", async () => {
    const res = await GET(cronRequest("Bearer secret-salah"));
    expect(res.status).toBe(401);
  });

  it("500 kalau CRON_SECRET belum di-set di env", async () => {
    delete process.env.CRON_SECRET;
    const res = await GET(cronRequest(`Bearer ${CRON_SECRET}`));
    expect(res.status).toBe(500);
  });

  it("200 + ringkasan {expired, cancelled, failed} kalau bearer benar", async () => {
    const res = await GET(cronRequest(`Bearer ${CRON_SECRET}`));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ expired: 0, cancelled: 0, failed: 0 });
  });

  it("tidak menyentuh order sama sekali saat auth gagal (fail-closed sebelum DB)", async () => {
    const countBefore = await prisma.order.count();
    await GET(cronRequest());
    await GET(cronRequest("Bearer salah"));
    expect(await prisma.order.count()).toBe(countBefore);
  });

  it("401 kalau secret dikirim via x-cron-secret (alternatif dilarang)", async () => {
    const req = new NextRequest("http://localhost/api/cron/expire-orders", {
      headers: { "x-cron-secret": CRON_SECRET },
    });
    const res = await GET(req);
    expect(res.status).toBe(401);
  });
});

const PAST = new Date("2020-01-01T00:00:00Z");

async function seedExpiredOrder(qty = 2, stock = 10) {
  const { user, parfum } = await seedProduct({
    price: 100000,
    stock,
    quantity: qty,
  });
  const created = await createOrder(user.id, buildAddressInput());
  await prisma.order.update({
    where: { id: created.id },
    data: { expiresAt: PAST },
  });
  vi.mocked(revalidateCatalog).mockClear();
  return { user, parfum, orderId: created.id, qty };
}

function batchLogLines(spy: { mock: { calls: unknown[][] } }, marker: string) {
  return spy.mock.calls.filter((args) =>
    args.some((a) => typeof a === "string" && a.includes(marker)),
  );
}

describe("cron/expire-orders — batch + restore + revalidate (17.x)", () => {
  const savedSecret = process.env.CRON_SECRET;
  let logSpy: ReturnType<typeof vi.spyOn>;

  const authGet = () =>
    GET(
      new NextRequest("http://localhost/api/cron/expire-orders", {
        headers: { Authorization: `Bearer ${CRON_SECRET}` },
      }),
    );

  beforeEach(async () => {
    await resetDb();
    process.env.CRON_SECRET = CRON_SECRET;
    vi.clearAllMocks();
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
    if (savedSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = savedSecret;
    }
  });

  it("1 expired → CANCELLED + stok restore + revalidate 1× after-commit", async () => {
    const { parfum, orderId, qty } = await seedExpiredOrder(2, 10);
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).stock,
    ).toBe(8);

    const res = await authGet();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ expired: 1, cancelled: 1, failed: 0 });

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("CANCELLED");
    expect(order.cancelledAt).not.toBeNull();
    const history = await prisma.orderStatusHistory.findMany({
      where: { orderId },
      orderBy: { createdAt: "asc" },
    });
    expect(history).toHaveLength(2);
    expect(history[1]).toMatchObject({
      from: "PENDING_PAYMENT",
      to: "CANCELLED",
      changedBy: "system",
    });
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).stock,
    ).toBe(8 + qty);
    expect(vi.mocked(revalidateCatalog)).toHaveBeenCalledTimes(1);
  });

  it("race webhook-menang (sudah PAID): 0 cancel, stok utuh, revalidate 0×", async () => {
    const { user, parfum, orderId } = await seedExpiredOrder(2, 10);
    await transitionOrder(orderId, "PAID", user.id);
    const stockPaid = (
      await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })
    ).stock;

    const res = await authGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.cancelled).toBe(0);
    expect(body.failed).toBe(0);

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("PAID");
    expect(order.cancelledAt).toBeNull();
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).stock,
    ).toBe(stockPaid);
    expect(vi.mocked(revalidateCatalog)).not.toHaveBeenCalled();
  });

  it("order belum kedaluwarsa tidak disentuh (revalidate 0×)", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const created = await createOrder(user.id, buildAddressInput());
    expect(created.expiresAt).not.toBeNull();
    vi.mocked(revalidateCatalog).mockClear();

    const res = await authGet();
    expect(await res.json()).toMatchObject({ expired: 0, cancelled: 0, failed: 0 });
    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: created.id } })).status,
    ).toBe("PENDING_PAYMENT");
    expect(vi.mocked(revalidateCatalog)).not.toHaveBeenCalled();
  });

  it("dua cron konkuren (Promise.all) tidak expire ganda", async () => {
    const seeds = await Promise.all(
      Array.from({ length: 5 }, () => seedExpiredOrder(1, 100)),
    );
    const parfumId = seeds[0].parfum.id;
    const stockBefore = (
      await prisma.parfum.findUniqueOrThrow({ where: { id: parfumId } })
    ).stock;

    const [r1, r2] = await Promise.all([authGet(), authGet()]);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    const b1 = await r1.json();
    const b2 = await r2.json();
    expect(b1.cancelled + b2.cancelled).toBe(5);
    expect(b1.failed).toBe(0);
    expect(b2.failed).toBe(0);

    for (const s of seeds) {
      const order = await prisma.order.findUniqueOrThrow({ where: { id: s.orderId } });
      expect(order.status).toBe("CANCELLED");
      expect(
        await prisma.orderStatusHistory.count({ where: { orderId: s.orderId } }),
      ).toBe(2);
    }
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfumId } })).stock,
    ).toBe(stockBefore + seeds[0].qty);
  });

  it("partial-batch lanjut: PAID di tengah batch tidak menggagalkan yang lain", async () => {
    const s1 = await seedExpiredOrder(1, 50);
    const s2 = await seedExpiredOrder(1, 50);
    const s3 = await seedExpiredOrder(1, 50);
    await transitionOrder(s2.orderId, "PAID", s2.user.id);

    const res = await authGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.cancelled).toBe(2);
    expect(body.failed).toBe(0);

    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: s1.orderId } })).status,
    ).toBe("CANCELLED");
    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: s2.orderId } })).status,
    ).toBe("PAID");
    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: s3.orderId } })).status,
    ).toBe("CANCELLED");
  });

  it("log per-batch idempotent: 1 batch → 1 baris log batch (bukan per-order)", async () => {
    await seedExpiredOrder(1, 50);
    await seedExpiredOrder(1, 50);
    await seedExpiredOrder(1, 50);

    const res = await authGet();
    expect(res.status).toBe(200);
    expect(batchLogLines(logSpy, "cron/expire-orders batch selesai")).toHaveLength(1);
  });

  it("cursor paging: 100+ order kedaluwarsa habis dalam beberapa batch", async () => {
    expect(EXPIRE_BATCH_SIZE).toBe(100);
    const { user, parfum } = await seedProduct({
      price: 50000,
      stock: 100000,
      quantity: 0,
    });
    vi.mocked(revalidateCatalog).mockClear();
    const N = EXPIRE_BATCH_SIZE + 5;
    const rows = Array.from({ length: N }, (_, i) => ({
      userId: user.id,
      status: "PENDING_PAYMENT" as const,
      channel: "ONLINE" as const,
      recipientName: `Resepsi ${i}`,
      subtotal: 50000,
      total: 50000,
      expiresAt: new Date(PAST.getTime() + i * 1000),
    }));
    await prisma.order.createMany({ data: rows });
    const created = await prisma.order.findMany({
      where: { userId: user.id },
      select: { id: true },
    });
    expect(created).toHaveLength(N);
    await prisma.orderItem.createMany({
      data: created.map((o) => ({
        orderId: o.id,
        parfumId: parfum.id,
        parfumName: parfum.name,
        priceAtOrder: 50000,
        quantity: 1,
      })),
    });
    const stockBefore = (
      await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })
    ).stock;

    const res = await authGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ expired: N, cancelled: N, failed: 0 });
    expect(await prisma.order.count({ where: { status: "CANCELLED" } })).toBe(N);
    expect(
      (await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).stock,
    ).toBe(stockBefore + N);
    expect(batchLogLines(logSpy, "cron/expire-orders batch selesai")).toHaveLength(2);
    expect(vi.mocked(revalidateCatalog)).toHaveBeenCalledTimes(1);
  });

  it("higiene query: SKIP LOCKED + seleksi expiresAt (larang createdAt+TTL)", () => {
    const src = readFileSync(
      join(process.cwd(), "src/app/api/cron/expire-orders/route.ts"),
      "utf8",
    );
    expect(src).toContain("SKIP LOCKED");
    expect(src).toContain("expiresAt");
    expect(src).not.toContain("createdAt");
  });
});
