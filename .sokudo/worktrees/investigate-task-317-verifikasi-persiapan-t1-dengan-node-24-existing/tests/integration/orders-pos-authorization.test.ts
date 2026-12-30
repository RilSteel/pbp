import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { POST as ordersPost } from "@/app/api/orders/route";
import { prisma } from "@/lib/prisma";
import { resetDb, seedProduct } from "../helpers/db";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: vi.fn() }));

const FORBIDDEN_MESSAGE = "Cuma admin yang bisa membuat transaksi kasir.";
const paymentMethods = ["cash", "midtrans", "qris", "bank_transfer"] as const;

function posRequest(paymentMethod: (typeof paymentMethods)[number]): NextRequest {
  return new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
      "User-Agent": "Mozilla/5.0 Chrome/126.0.0.0",
      "Accept-Language": "id-ID",
      "x-forwarded-for": "10.0.0.181",
    },
    body: JSON.stringify({
      channel: "POS",
      paymentMethod,
      recipientName: "POS Customer",
      recipientPhone: "081234567890",
    }),
  });
}

describe("POST /api/orders otorisasi channel POS", () => {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("AUTH_SECRET", "auth-uji-pos-authorization");
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-pos-authorization");
    vi.stubEnv("MIDTRANS_SERVER_KEY", "key-uji-pos-authorization");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it.each([
    ...paymentMethods.map((paymentMethod) => ({ role: "tanpa role", paymentMethod })),
    ...paymentMethods.map((paymentMethod) => ({ role: "user", paymentMethod })),
  ])("$role + $paymentMethod → 403 tanpa efek bisnis", async ({ role, paymentMethod }) => {
    const { user, parfum, cart } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    vi.mocked(auth).mockResolvedValue({
      user: { id: user.id, email: user.email, ...(role === "user" ? { role: "user" } : {}) },
    } as never);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const response = await ordersPost(posRequest(paymentMethod));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: FORBIDDEN_MESSAGE });
    expect(await prisma.order.count()).toBe(0);
    expect(await prisma.orderItem.count()).toBe(0);
    expect(await prisma.orderStatusHistory.count()).toBe(0);
    expect(await prisma.stockMovement.count({ where: { type: "SALE" } })).toBe(0);
    expect(await prisma.idempotencyKey.count()).toBe(0);
    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).toMatchObject({ stock: 10 });
    expect(await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      select: { parfumId: true, quantity: true },
    })).toEqual([{ parfumId: parfum.id, quantity: 1 }]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each([
    { paymentMethod: "cash", status: "PAID" },
    { paymentMethod: "bank_transfer", status: "PENDING_PAYMENT" },
  ] as const)("admin + $paymentMethod → 201 $status", async ({ paymentMethod, status }) => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    vi.mocked(auth).mockResolvedValue({
      user: { id: user.id, email: user.email, role: "admin" },
    } as never);

    const response = await ordersPost(posRequest(paymentMethod));

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ channel: "POS", paymentMethod, status });
    expect(await prisma.order.count({ where: { userId: user.id, channel: "POS", status } })).toBe(1);
  });
});
