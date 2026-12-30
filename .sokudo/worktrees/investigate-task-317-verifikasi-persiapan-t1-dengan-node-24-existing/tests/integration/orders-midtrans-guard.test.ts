import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { POST as ordersPost } from "@/app/api/orders/route";
import { auth } from "@/auth";
import { resetDb, seedProduct } from "../helpers/db";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

function ordersRequest(key: string, body: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": key,
      "User-Agent": "Mozilla/5.0 Chrome/126.0.0.0",
      "Accept-Language": "id-ID",
      "x-forwarded-for": "10.0.0.99",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/orders guard-503 tanpa key Midtrans", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("AUTH_SECRET", "auth-uji-123");
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-guard503");
    vi.stubEnv("MIDTRANS_SERVER_KEY", "");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("POS midtrans tanpa key → 503, tanpa order, stok utuh", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "kasir@test.dev", role: "admin" } } as never);

    const res = await ordersPost(
      ordersRequest(crypto.randomUUID(), {
        channel: "POS",
        paymentMethod: "midtrans",
        recipientName: "POS Customer",
        recipientPhone: "081234567890",
      })
    );
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: "Pembayaran online belum dikonfigurasi. Hubungi admin.",
    });
    expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
    const row = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(row.stock).toBe(10);
  });
});
