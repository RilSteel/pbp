import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));
vi.mock("@/lib/midtrans-service", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/midtrans-service")>();
  return { ...orig, createSnapToken: vi.fn() };
});
vi.mock("@/lib/email", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/email")>();
  return {
    ...orig,
    sendOrderConfirmationEmail: vi.fn().mockResolvedValue(undefined),
  };
});
vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

import { auth } from "@/auth";
import { createSnapToken } from "@/lib/midtrans-service";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { POST } from "@/app/api/payment/midtrans/checkout/route";
import { createOrder } from "@/lib/order-service";
import { prisma } from "@/lib/prisma";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

const mockAuth = vi.mocked(auth);
const mockSnap = vi.mocked(createSnapToken);
const mockEmail = vi.mocked(sendOrderConfirmationEmail);

function payRequest(body: unknown, ip = "10.0.0.1"): NextRequest {
  return new NextRequest("http://localhost/api/payment/midtrans/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

async function seedOnlineMidtransOrder() {
  const { user, parfum } = await seedProduct({
    price: 100000,
    stock: 10,
    quantity: 1,
  });
  const order = await createOrder(user.id, {
    ...buildAddressInput(),
    channel: "ONLINE",
    paymentMethod: "midtrans",
  });
  return { user, parfum, order };
}

function ownerSession(userId: string, email: string) {
  return { user: { id: userId, email, role: "user" } } as never;
}

describe("POST /api/payment/midtrans/checkout: pay idempotency", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    mockSnap.mockReset();
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-pay");
    mockSnap.mockResolvedValue({
      token: "snap-token-1",
      redirect_url:
        "https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-1",
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("tanpa session → 401 tanpa sentuh Snap", async () => {
    mockAuth.mockResolvedValue(null as never);
    const { order } = await seedOnlineMidtransOrder();
    const res = await POST(payRequest({ orderId: order.id }));
    expect(res.status).toBe(401);
    expect(mockSnap).not.toHaveBeenCalled();
  });

  it("user lain (bukan owner, bukan ADMIN) → 403 tanpa sentuh Snap", async () => {
    const { order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession("other-user", "other@test.dev"));
    const res = await POST(payRequest({ orderId: order.id }));
    expect(res.status).toBe(403);
    expect(mockSnap).not.toHaveBeenCalled();
  });

  it("amount mismatch → 409 tanpa panggil Snap dan tanpa tulis DB", async () => {
    const { user, order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession(user.id, user.email!));
    const res = await POST(
      payRequest({ orderId: order.id, amount: order.total + 1000 }),
    );
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: "Nominal pembayaran tidak sesuai dengan total pesanan.",
    });
    expect(mockSnap).not.toHaveBeenCalled();
    const row = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(row.snapToken).toBeNull();
  });

  it("fresh → 200 + persist snapToken/expiry + email ke snapshot", async () => {
    const { user, order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession(user.id, user.email!));
    const res = await POST(payRequest({ orderId: order.id }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.snapToken).toBe("snap-token-1");

    const row = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(row.snapToken).toBe("snap-token-1");
    expect(row.snapTokenExpiry).not.toBeNull();
    expect(row.paymentMethod).toBe("midtrans");

    expect(mockEmail).toHaveBeenCalledTimes(1);
    const [to] = mockEmail.mock.calls[0];
    expect(to).toBe(row.userEmailSnapshot);
    expect(to).toBe(user.email);
  });

  it("reuse unexpired → token sama tanpa panggil Snap kedua + tanpa email ulang", async () => {
    const { user, order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession(user.id, user.email!));
    const first = await POST(payRequest({ orderId: order.id }));
    expect(first.status).toBe(200);
    const second = await POST(
      payRequest({ orderId: order.id, amount: order.total }),
    );
    expect(second.status).toBe(200);
    const data = await second.json();
    expect(data.snapToken).toBe("snap-token-1");
    expect(data.reused).toBe(true);
    expect(mockSnap).toHaveBeenCalledTimes(1);
    expect(mockEmail).toHaveBeenCalledTimes(1);

    const orderNow = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(orderNow.expiresAt!.getTime()).toBeGreaterThan(Date.now());
  });

  it("expired → token baru overwrite snapToken/expiry", async () => {
    const { user, order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession(user.id, user.email!));
    const first = await POST(payRequest({ orderId: order.id }));
    expect(first.status).toBe(200);

    await prisma.order.update({
      where: { id: order.id },
      data: { snapTokenExpiry: new Date(Date.now() - 1000) },
    });

    mockSnap.mockResolvedValueOnce({
      token: "snap-token-2",
      redirect_url:
        "https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-2",
    });
    const second = await POST(payRequest({ orderId: order.id }));
    expect(second.status).toBe(200);
    const data = await second.json();
    expect(data.snapToken).toBe("snap-token-2");
    expect(data.reused).toBeUndefined();
    const row = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(row.snapToken).toBe("snap-token-2");
    expect(row.snapTokenExpiry!.getTime()).toBeGreaterThan(Date.now());
  });

  it("deadline order lewat (expiresAt + 1ms) → 410 tanpa panggil Snap, token lama tidak berubah", async () => {
    const { user, order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession(user.id, user.email!));
    const first = await POST(payRequest({ orderId: order.id }));
    expect(first.status).toBe(200);
    const row1 = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(row1.expiresAt).not.toBeNull();

    const callsBefore = mockSnap.mock.calls.length;
    const nowSpy = vi
      .spyOn(Date, "now")
      .mockReturnValue(row1.expiresAt!.getTime() + 1);
    try {
      const second = await POST(payRequest({ orderId: order.id }));
      expect(second.status).toBe(410);
    } finally {
      nowSpy.mockRestore();
    }
    expect(mockSnap.mock.calls.length).toBe(callsBefore);
    const row2 = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });
    expect(row2.snapToken).toBe(row1.snapToken);
  });

  it("unexpired via pin jam aplikasi (sebelum expiry) → reuse tanpa tulis ulang", async () => {
    const { user, order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession(user.id, user.email!));
    expect((await POST(payRequest({ orderId: order.id }))).status).toBe(200);
    const row1 = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
    });

    const nowSpy = vi
      .spyOn(Date, "now")
      .mockReturnValue(row1.snapTokenExpiry!.getTime() - 1000);
    try {
      const second = await POST(
        payRequest({ orderId: order.id, amount: order.total }),
      );
      expect(second.status).toBe(200);
      const data = await second.json();
      expect(data.snapToken).toBe("snap-token-1");
      expect(data.reused).toBe(true);
    } finally {
      nowSpy.mockRestore();
    }
    expect(mockSnap).toHaveBeenCalledTimes(1);
  });

  it("CSRF: Origin asing → 403 tanpa sentuh Snap", async () => {
    const { user, order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession(user.id, user.email!));
    const req = new NextRequest(
      "http://localhost/api/payment/midtrans/checkout",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "https://evil.test",
          "x-forwarded-for": "10.0.0.9",
        },
        body: JSON.stringify({ orderId: order.id }),
      },
    );
    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockSnap).not.toHaveBeenCalled();
  });

  it("kontrak route: POST-only (tidak ada handler GET) + Idempotency-Key opsional", async () => {
    const mod = await import("@/app/api/payment/midtrans/checkout/route");
    expect(typeof mod.POST).toBe("function");
    expect((mod as Record<string, unknown>).GET).toBeUndefined();

    const { user, order } = await seedOnlineMidtransOrder();
    mockAuth.mockResolvedValue(ownerSession(user.id, user.email!));
    expect((await POST(payRequest({ orderId: order.id }))).status).toBe(200);
    const keyed = new NextRequest(
      "http://localhost/api/payment/midtrans/checkout",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": `${order.id}-retry-1`,
          "x-forwarded-for": "10.0.0.1",
        },
        body: JSON.stringify({ orderId: order.id, amount: order.total }),
      },
    );
    const res = await POST(keyed);
    expect(res.status).toBe(200);
    expect(await res.json().then((d) => d.snapToken)).toBe("snap-token-1");
    expect(mockSnap).toHaveBeenCalledTimes(1);
  });
});
