import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { auth } from "@/auth";
import { GET } from "@/app/api/admin/kasir/transaksi/route";
import { prisma } from "@/lib/prisma";
import { resetDb, unique } from "../helpers/db";

const mockAuth = vi.mocked(auth);

function request(query = "") {
  return new NextRequest(`http://localhost/api/admin/kasir/transaksi${query}`);
}

async function seedOrder({
  channel = "POS",
  paymentMethod = "cash",
  createdAt,
  processedByUserId,
  total = 100000,
}: {
  channel?: "POS" | "ONLINE";
  paymentMethod?: string;
  createdAt: Date;
  processedByUserId?: string;
  total?: number;
}) {
  return prisma.order.create({
    data: {
      channel,
      paymentMethod,
      createdAt,
      processedByUserId,
      status: "PAID",
      subtotal: total,
      total,
      items: { create: [{ parfumName: unique("Parfum"), quantity: 1, priceAtOrder: total }] },
    },
  });
}

describe("GET riwayat transaksi POS dengan PostgreSQL test", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "admin-1", role: "admin" } } as never);
  });

  it("tanpa sesi 401; role user 403", async () => {
    mockAuth.mockResolvedValueOnce(null as never);
    expect((await GET(request())).status).toBe(401);

    mockAuth.mockResolvedValueOnce({ user: { id: "user-1", role: "user" } } as never);
    expect((await GET(request())).status).toBe(403);
  });

  it("filter qris menemukan transaksi POS lama tanpa transaksi ONLINE", async () => {
    const expected = await seedOrder({ createdAt: new Date("2026-10-01T01:00:00.000Z"), paymentMethod: "qris" });
    await seedOrder({ createdAt: new Date("2026-10-01T02:00:00.000Z"), paymentMethod: "cash" });
    await seedOrder({ createdAt: new Date("2026-10-01T03:00:00.000Z"), paymentMethod: "qris", channel: "ONLINE" });

    const response = await GET(request("?paymentMethod=qris"));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      total: 1,
      items: [{ id: expected.id, paymentMethod: "qris" }],
    });
  });

  it("filter tanggal Jakarta dan metode hanya berisi order POS", async () => {
    const kasir = await prisma.user.create({
      data: { name: "Kasir Satu", email: `${unique("kasir")}@test.dev`, role: "admin" },
    });
    await seedOrder({ createdAt: new Date("2026-09-30T16:59:59.000Z"), processedByUserId: kasir.id });
    const expected = await seedOrder({ createdAt: new Date("2026-09-30T17:00:00.000Z"), processedByUserId: kasir.id });
    await seedOrder({ createdAt: new Date("2026-10-01T17:00:00.000Z"), processedByUserId: kasir.id });
    await seedOrder({ createdAt: new Date("2026-10-01T01:00:00.000Z"), paymentMethod: "midtrans", processedByUserId: kasir.id });
    await seedOrder({ createdAt: new Date("2026-10-01T01:00:00.000Z"), channel: "ONLINE", processedByUserId: kasir.id });

    const response = await GET(request("?dateFrom=2026-10-01&dateTo=2026-10-01&paymentMethod=cash"));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      id: expected.id,
      paymentMethod: "cash",
      kasir: { id: kasir.id, name: "Kasir Satu" },
      items: [{ quantity: 1, priceAtOrder: 100000 }],
    });
  });

  it("paginasi mempertahankan urutan tanggal terbaru dan total POS", async () => {
    const base = Date.parse("2026-10-01T00:00:00.000Z");
    for (let index = 0; index < 23; index++) {
      await seedOrder({ createdAt: new Date(base + index * 60_000), total: 100000 + index });
    }
    await seedOrder({ createdAt: new Date(base + 30 * 60_000), channel: "ONLINE" });

    const response = await GET(request("?page=2&pageSize=10"));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result).toMatchObject({ page: 2, pageSize: 10, total: 23, totalPages: 3 });
    expect(result.items).toHaveLength(10);
    expect(result.items.map((order: { total: number }) => order.total)).toEqual(
      Array.from({ length: 10 }, (_, index) => 100000 + 12 - index),
    );
  });

  it("ONLINE tidak muncul walau tanpa filter", async () => {
    await seedOrder({ createdAt: new Date("2026-10-01T00:00:00.000Z"), channel: "ONLINE" });
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ items: [], total: 0 });
  });
});
