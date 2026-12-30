import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { order: { count: vi.fn(), findMany: vi.fn() } },
}));

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { GET } from "@/app/api/admin/kasir/transaksi/route";

const mockAuth = vi.mocked(auth);
const mockCount = vi.mocked(prisma.order.count);
const mockFindMany = vi.mocked(prisma.order.findMany);

function request(query = "") {
  return new NextRequest(`http://localhost/api/admin/kasir/transaksi${query}`);
}

describe("GET /api/admin/kasir/transaksi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "admin-1", role: "admin" } } as never);
    mockCount.mockResolvedValue(0);
    mockFindMany.mockResolvedValue([]);
  });

  it("membedakan tanpa sesi dan role user tanpa membaca order", async () => {
    mockAuth.mockResolvedValueOnce(null as never);
    const noSession = await GET(request());
    expect(noSession.status).toBe(401);
    expect(await noSession.json()).toEqual({ error: "Harus login dulu." });

    mockAuth.mockResolvedValueOnce({ user: { id: "user-1", role: "user" } } as never);
    const nonAdmin = await GET(request());
    expect(nonAdmin.status).toBe(403);
    expect((await nonAdmin.json()).error).toMatch(/admin/i);
    expect(mockCount).not.toHaveBeenCalled();
  });

  it("menerima filter qris untuk transaksi POS lama", async () => {
    const response = await GET(request("?paymentMethod=qris"));
    expect(response.status).toBe(200);
    expect(mockCount).toHaveBeenCalledWith({ where: { channel: "POS", paymentMethod: "qris" } });
  });

  it("membatasi query ke POS, hari Jakarta, metode, dan halaman", async () => {
    const response = await GET(request("?dateFrom=2026-10-01&dateTo=2026-10-02&paymentMethod=cash&page=2&pageSize=250"));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ page: 2, pageSize: 100, total: 0, totalPages: 1 });
    const where = {
      channel: "POS",
      paymentMethod: "cash",
      createdAt: {
        gte: new Date("2026-09-30T17:00:00.000Z"),
        lt: new Date("2026-10-02T17:00:00.000Z"),
      },
    };
    expect(mockCount).toHaveBeenCalledWith({ where });
    expect(mockFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where,
      skip: 100,
      take: 100,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }));
  });

  it("mengembalikan item dan identitas kasir dengan field terbatas", async () => {
    mockCount.mockResolvedValue(1);
    mockFindMany.mockResolvedValue([{
      id: "order-1",
      createdAt: new Date("2026-10-01T01:00:00.000Z"),
      paymentMethod: "midtrans",
      status: "PAID",
      total: 120000,
      items: [{ id: "item-1", parfumName: "Parfum", quantity: 2, priceAtOrder: 60000 }],
      processedBy: { id: "admin-1", name: "Kasir A" },
    }] as never);

    const response = await GET(request());
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.items[0]).toMatchObject({
      id: "order-1",
      kasir: { id: "admin-1", name: "Kasir A" },
      items: [{ parfumName: "Parfum", quantity: 2 }],
    });
    expect(result.items[0]).not.toHaveProperty("processedBy");
    expect(result.total).toBe(1);
  });

  it.each([
    "?paymentMethod=unknown",
    "?dateFrom=2026-02-30",
    "?dateFrom=0000-01-01",
    "?dateFrom=2026-10-03&dateTo=2026-10-02",
    "?page=0",
    "?page=2147483649",
    "?pageSize=abc",
  ])("menolak filter tidak valid: %s", async (query) => {
    const response = await GET(request(query));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBeTruthy();
    expect(mockCount).not.toHaveBeenCalled();
  });

  it("mengembalikan 500 saat pembacaan DB gagal", async () => {
    mockCount.mockRejectedValue(new Error("DB unavailable"));
    const response = await GET(request());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal membaca riwayat transaksi." });
  });
});
