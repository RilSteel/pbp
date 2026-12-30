import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as posPay } from "@/app/api/payment/midtrans/route";
import { POST as checkoutPay } from "@/app/api/payment/midtrans/checkout/route";
import { auth } from "@/auth";
import { MidtransConfigError } from "@/lib/midtrans-service";
import { createSnapToken } from "@/lib/midtrans-service";
import { createOrder } from "@/lib/order-service";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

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

const mockAuth = vi.mocked(auth);
const mockSnap = vi.mocked(createSnapToken);
const PESAN = "Pembayaran online belum dikonfigurasi. Hubungi admin.";

function payRequest(url: string, body: unknown, ip = "10.0.0.51"): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

describe("route Snap tanpa key Midtrans → 503 ramah", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
    vi.stubEnv("RATE_LIMIT_IP_SALT", "salt-uji-nokey");
    vi.stubEnv("AUTH_SECRET", "auth-uji-123");
    mockSnap.mockRejectedValue(new MidtransConfigError());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("POS: createSnapToken tanpa key → 503 pesan ramah", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const order = await createOrder(user.id, {
      channel: "POS",
      paymentMethod: "midtrans",
      recipientName: "POS Customer",
      recipientPhone: "081234567890",
    });
    mockAuth.mockResolvedValue({ user: { id: user.id, email: "k@test.dev", role: "admin" } } as never);

    const res = await posPay(payRequest("http://localhost/api/payment/midtrans", { orderId: order.id }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: PESAN });
  });

  it("checkout ONLINE: createSnapToken tanpa key → 503 pesan ramah", async () => {
    const { user } = await seedProduct({ price: 100000, stock: 10, quantity: 1 });
    const order = await createOrder(user.id, {
      ...buildAddressInput(),
      channel: "ONLINE",
      paymentMethod: "midtrans",
    });
    mockAuth.mockResolvedValue({ user: { id: user.id, email: "u@test.dev", role: "user" } } as never);

    const res = await checkoutPay(
      payRequest("http://localhost/api/payment/midtrans/checkout", { orderId: order.id })
    );
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: PESAN });
  });
});
