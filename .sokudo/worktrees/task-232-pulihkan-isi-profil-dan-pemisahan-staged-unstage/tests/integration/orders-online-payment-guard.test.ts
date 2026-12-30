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

const PESAN = "Checkout online hanya mendukung pembayaran via Midtrans.";

function ordersRequest(key: string, body: Record<string, unknown>, ip: string): NextRequest {
  return new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": key,
      "User-Agent": "Mozilla/5.0 Chrome/126.0.0.0",
      "Accept-Language": "id-ID",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/orders guard ONLINE-hanya-Midtrans", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("AUTH_SECRET", "auth-uji-123");
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-online-guard");
    vi.stubEnv("MIDTRANS_SERVER_KEY", "key-uji-online-guard");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it.each(["cash", "bank_transfer", "qris"])(
    "ONLINE+%s → 400, tanpa order, stok utuh",
    async (paymentMethod) => {
      const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
      vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "u@test.dev" } } as never);

      const res = await ordersPost(
        ordersRequest(
          crypto.randomUUID(),
          { ...buildAddressInput(), channel: "ONLINE", paymentMethod },
          `10.0.0.${paymentMethod === "cash" ? 11 : paymentMethod === "bank_transfer" ? 12 : 13}`,
        ),
      );
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: PESAN });
      expect(await prisma.order.count({ where: { userId: user.id } })).toBe(0);
      const row = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
      expect(row.stock).toBe(10);
    },
  );

  it("ONLINE+midtrans → 201 (regresi, tidak berubah)", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "u@test.dev" } } as never);

    const res = await ordersPost(
      ordersRequest(
        crypto.randomUUID(),
        { ...buildAddressInput(), channel: "ONLINE", paymentMethod: "midtrans" },
        "10.0.0.14",
      ),
    );
    expect(res.status).toBe(201);
    const order = await res.json();
    expect(order.total).toBe(100000);
  });

  it("POS cash → 201 langsung PAID (regresi, tidak berubah)", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "k@test.dev", role: "admin" } } as never);

    const res = await ordersPost(
      ordersRequest(
        crypto.randomUUID(),
        {
          channel: "POS",
          paymentMethod: "cash",
          recipientName: "POS Customer",
          recipientPhone: "081234567890",
        },
        "10.0.0.15",
      ),
    );
    expect(res.status).toBe(201);
    expect((await res.json()).status).toBe("PAID");
  });

  it("POS bank_transfer → 201 PENDING_PAYMENT (regresi, tidak berubah)", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, email: "k@test.dev", role: "admin" } } as never);

    const res = await ordersPost(
      ordersRequest(
        crypto.randomUUID(),
        {
          channel: "POS",
          paymentMethod: "bank_transfer",
          recipientName: "POS Customer",
          recipientPhone: "081234567890",
        },
        "10.0.0.16",
      ),
    );
    expect(res.status).toBe(201);
    expect((await res.json()).status).toBe("PENDING_PAYMENT");
  });
});
