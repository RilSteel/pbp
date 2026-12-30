import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

import { auth } from "@/auth";
import { GET } from "@/app/api/orders/route";
import { prisma } from "@/lib/prisma";
import { resetDb, unique } from "../helpers/db";

const mockAuth = vi.mocked(auth);

function getRequest(query = ""): NextRequest {
  return new NextRequest(`http://localhost/api/orders${query}`);
}

async function seedOrders(
  userId: string,
  n: number,
  status: "PENDING_PAYMENT" | "PAID" | "SHIPPED" | "COMPLETED" | "CANCELLED" = "PENDING_PAYMENT"
) {
  for (let i = 0; i < n; i++) {
    await withDeadlockRetry(() =>
      prisma.order.create({
        data: {
          userId,
          status,
          subtotal: 100000,
          total: 100000,
          items: {
            create: [{ parfumName: unique("Parfum"), priceAtOrder: 100000, quantity: 1 }],
          },
        },
      })
    );
  }
}

async function seedUser() {
  return prisma.user.create({
    data: { email: `${unique("user")}@test.dev`, name: "User Test" },
  });
}

async function withDeadlockRetry<T>(fn: () => Promise<T>, attempts = 12): Promise<T> {
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== "40P01" || i === attempts) throw err;
      await new Promise((r) => setTimeout(r, 200 * i + Math.random() * 200));
    }
  }
  throw new Error("unreachable");
}

async function resetDbWithRetry(): Promise<void> {
  await withDeadlockRetry(() => resetDb());
}

describe("GET /api/orders: listing jujur + terpaginasi", () => {
  beforeEach(async () => {
    await resetDbWithRetry();
    vi.clearAllMocks();
  });

  it("tanpa login → 401", async () => {
    mockAuth.mockResolvedValue(null as never);
    const res = await GET(getRequest());
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Harus login dulu." });
  });

  it("default → { data, meta } dengan meta benar + hanya order milik sendiri + PENDING tampil", async () => {
    const user = await seedUser();
    const other = await seedUser();
    await seedOrders(user.id, 3, "PENDING_PAYMENT");
    await seedOrders(user.id, 2, "PAID");
    await seedOrders(other.id, 5, "PAID");

    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);
    const res = await GET(getRequest());
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.data).toHaveLength(5);
    expect(json.meta).toEqual({ page: 1, limit: 20, total: 5, totalPages: 1 });
    for (const item of json.data) {
      expect(item).toMatchObject({ total: 100000, itemCount: 1 });
    }
    const statuses = json.data.map((o: { status: string }) => o.status);
    expect(statuses).toContain("PENDING_PAYMENT");
    expect(statuses).toContain("PAID");
  });

  it("paginasi page & limit memotong data dengan benar", async () => {
    const user = await seedUser();
    await seedOrders(user.id, 25);

    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);
    const res = await GET(getRequest("?page=2&limit=10"));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.data).toHaveLength(10);
    expect(json.meta).toEqual({ page: 2, limit: 10, total: 25, totalPages: 3 });
  });

  it("limit > 100 di-cap ke 100", async () => {
    const user = await seedUser();
    await seedOrders(user.id, 3);

    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);
    const res = await GET(getRequest("?limit=500"));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.meta.limit).toBe(100);
    expect(json.data).toHaveLength(3);
  });

  it("halaman jauh di luar rentang → 200 + list kosong + meta valid (bukan 500)", async () => {
    const user = await seedUser();
    await seedOrders(user.id, 5);

    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);
    const res = await GET(getRequest("?page=999&limit=10"));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.data).toEqual([]);
    expect(json.meta).toEqual({ page: 999, limit: 10, total: 5, totalPages: 1 });
  });

  it("filter ?status= hanya mengembalikan status tersebut", async () => {
    const user = await seedUser();
    await seedOrders(user.id, 2, "PENDING_PAYMENT");
    await seedOrders(user.id, 3, "PAID");

    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);
    const res = await GET(getRequest("?status=PAID"));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.data).toHaveLength(3);
    expect(json.meta).toEqual({ page: 1, limit: 20, total: 3, totalPages: 1 });
    for (const item of json.data) {
      expect(item.status).toBe("PAID");
    }
  });

  it("status tidak dikenal → 400 (bukan 500 / bukan diabaikan diam-diam)", async () => {
    const user = await seedUser();
    await seedOrders(user.id, 1);

    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);
    const res = await GET(getRequest("?status=NGASAL"));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/status/i);
  });

  it("page/limit tidak valid (0, negatif, teks) → fallback default, tetap 200", async () => {
    const user = await seedUser();
    await seedOrders(user.id, 2);

    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);
    for (const q of ["?page=0&limit=-5", "?page=abc&limit=xyz"]) {
      const res = await GET(getRequest(q));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toHaveLength(2);
      expect(json.meta).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 });
    }
  });
});
