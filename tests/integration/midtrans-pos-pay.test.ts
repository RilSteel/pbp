import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));
vi.mock("@/lib/midtrans-service", async (importOriginal) => {
  const orig =
    await importOriginal<typeof import("@/lib/midtrans-service")>();
  return { ...orig, createSnapToken: vi.fn() };
});
vi.mock("@/lib/email", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/email")>();
  return { ...orig, sendOrderConfirmationEmail: vi.fn().mockResolvedValue(undefined) };
});
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

import { auth } from "@/auth";
import { createSnapToken, getSnapRedirectUrl } from "@/lib/midtrans-service";
import { POST } from "@/app/api/payment/midtrans/route";
import { createOrder } from "@/lib/order-service";
import { prisma } from "@/lib/prisma";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

const mockAuth = vi.mocked(auth);
const mockSnap = vi.mocked(createSnapToken);

function posPayRequest(body: unknown, ip = "10.0.0.1"): NextRequest {
  return new NextRequest("http://localhost/api/payment/midtrans", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

async function seedPosMidtransOrder() {
  const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
  const order = await createOrder(user.id, {
    channel: "POS",
    paymentMethod: "midtrans",
    recipientName: "POS Customer",
    recipientPhone: "081234567890",
  });
  return { user, parfum, order };
}

function adminSession(userId: string, email: string) {
  return { user: { id: userId, email, role: "admin" } } as never;
}

function userSession(userId: string, email: string) {
  return { user: { id: userId, email, role: "user" } } as never;
}

describe("POST /api/payment/midtrans (POS): guard + reuse token", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-pos");
    mockSnap.mockResolvedValue({
      token: "snap-pos-1",
      redirect_url: "https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-pos-1",
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("tanpa session → 401 tanpa sentuh Snap", async () => {
    mockAuth.mockResolvedValue(null as never);
    const { order } = await seedPosMidtransOrder();
    const res = await POST(posPayRequest({ orderId: order.id }));
    expect(res.status).toBe(401);
    expect(mockSnap).not.toHaveBeenCalled();
  });

  it('role "user" (bukan admin) → 403 tanpa sentuh Snap', async () => {
    const { user, order } = await seedPosMidtransOrder();
    mockAuth.mockResolvedValue(userSession(user.id, user.email!));
    const res = await POST(posPayRequest({ orderId: order.id }));
    expect(res.status).toBe(403);
    expect(mockSnap).not.toHaveBeenCalled();
  });

  it("order tidak ada → 404", async () => {
    const { user } = await seedPosMidtransOrder();
    mockAuth.mockResolvedValue(adminSession(user.id, user.email!));
    const res = await POST(posPayRequest({ orderId: "order-tidak-ada" }));
    expect(res.status).toBe(404);
    expect(mockSnap).not.toHaveBeenCalled();
  });

  it("order ONLINE → 400 (jalur kasir khusus POS)", async () => {
    const { user, parfum } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    void parfum;
    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      channel: "ONLINE",
      paymentMethod: "midtrans",
    });
    mockAuth.mockResolvedValue(adminSession(user.id, user.email!));
    const res = await POST(posPayRequest({ orderId: order.id }));
    expect(res.status).toBe(400);
    expect(mockSnap).not.toHaveBeenCalled();
  });

  it("order POS bukan PENDING_PAYMENT → 400", async () => {
    const { user, order } = await seedPosMidtransOrder();
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "PAID" },
    });
    mockAuth.mockResolvedValue(adminSession(user.id, user.email!));
    const res = await POST(posPayRequest({ orderId: order.id }));
    expect(res.status).toBe(400);
    expect(mockSnap).not.toHaveBeenCalled();
  });

  it("fresh → 200 + persist snapToken/expiry + paymentMethod/status", async () => {
    const { user, order } = await seedPosMidtransOrder();
    mockAuth.mockResolvedValue(adminSession(user.id, user.email!));
    const res = await POST(posPayRequest({ orderId: order.id }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.snapToken).toBe("snap-pos-1");
    expect(data.orderId).toBe(order.id);

    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.snapToken).toBe("snap-pos-1");
    expect(row.snapTokenExpiry).not.toBeNull();
    expect(row.paymentMethod).toBe("midtrans");
    expect(row.paymentStatus).toBe("pending");
  });

  it("panggilan kedua memakai ulang token (createSnapToken terpanggil sekali)", async () => {
    const { user, order } = await seedPosMidtransOrder();
    mockAuth.mockResolvedValue(adminSession(user.id, user.email!));
    const first = await POST(posPayRequest({ orderId: order.id }));
    expect(first.status).toBe(200);
    const second = await POST(posPayRequest({ orderId: order.id }));
    expect(second.status).toBe(200);
    const data = await second.json();
    expect(data.snapToken).toBe("snap-pos-1");
    expect(data.reused).toBe(true);
    expect(data.redirectUrl).toBe(getSnapRedirectUrl("snap-pos-1"));
    expect(mockSnap).toHaveBeenCalledTimes(1);
  });

  it("burst ke-6 dari IP sama → 429", async () => {
    const { user, order } = await seedPosMidtransOrder();
    mockAuth.mockResolvedValue(adminSession(user.id, user.email!));
    const ip = "10.0.9.9";
    let last = 0;
    for (let i = 0; i < 6; i++) {
      const res = await POST(posPayRequest({ orderId: order.id }, ip));
      last = res.status;
      expect([200, 429]).toContain(res.status);
    }
    expect(last).toBe(429);
    expect(mockSnap).toHaveBeenCalledTimes(1);
  });
});
