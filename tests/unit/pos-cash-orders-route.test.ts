import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/order-service", () => ({
  createOrder: vi.fn(), transitionOrder: vi.fn(), getOrderById: vi.fn(),
  listOrders: vi.fn(), countPendingOrders: vi.fn(),
  CheckoutError: class extends Error {}, ORDER_LIST_DEFAULT_LIMIT: 20, ORDER_LIST_MAX_LIMIT: 100,
}));
vi.mock("@/lib/shipping-service", () => ({ ShippingError: class extends Error {} }));
vi.mock("@/lib/email", () => ({ sendOrderConfirmationEmail: vi.fn() }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: vi.fn() }));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ error: vi.fn(), warn: vi.fn() }) }));
vi.mock("@/lib/rate-limit", () => ({
  rateLimitByIp: vi.fn(), incrementIp: vi.fn(), rateLimitCheckout: vi.fn(),
  incrementCheckout: vi.fn(), rateLimitErrorResponse: vi.fn(),
}));
vi.mock("@/lib/csrf", () => ({ sameOriginGuard: vi.fn() }));
vi.mock("@/lib/security-log", () => ({ logSecurityEvent: vi.fn() }));
vi.mock("@/lib/env", () => ({ getIdempotencySalt: () => "unit-test-salt" }));
vi.mock("@/lib/idempotency-service", () => ({
  parseIdempotencyKey: () => "key-1", extractClientIp: () => "127.0.0.1",
  handleIdempotency: vi.fn(), completeIdempotency: vi.fn(), hashPayload: () => "hash",
}));
vi.mock("@/lib/midtrans-service", () => ({ isMidtransConfigured: () => true }));

import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createOrder, transitionOrder, getOrderById, countPendingOrders } from "@/lib/order-service";
import { completeIdempotency, handleIdempotency } from "@/lib/idempotency-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { POST } from "@/app/api/orders/route";

const order = { id: "order-1", channel: "POS", paymentMethod: "cash", status: "PAID", paidAt: "2026-10-19T12:00:00.001Z" };
const events: string[] = [];
function request() {
  return new NextRequest("http://localhost/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": "key-1" },
    body: JSON.stringify({ channel: "POS", paymentMethod: "cash", recipientName: "Buyer" }),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  events.length = 0;
  vi.mocked(auth).mockResolvedValue({ user: { id: "cashier-1", role: "admin" } } as never);
  vi.mocked(countPendingOrders).mockResolvedValue(0);
  vi.mocked(handleIdempotency).mockResolvedValue({ action: "proceed" } as never);
  vi.mocked(transitionOrder).mockResolvedValue(order as never);
  vi.mocked(createOrder).mockImplementation(async () => {
    events.push("createOrder");
    return order as never;
  });
  vi.mocked(completeIdempotency).mockImplementation(async () => { events.push("completeIdempotency"); });
  vi.mocked(revalidateCatalog).mockImplementation(() => { events.push("revalidateCatalog"); });
});

describe("POST /api/orders POS cash", () => {
  it.each([false, true])("does not transition again; completes idempotency before cache (completion fails=%s)", async (fails) => {
    if (fails) vi.mocked(completeIdempotency).mockImplementationOnce(async () => {
      events.push("completeIdempotency");
      throw new Error("idempotency store unavailable");
    });
    const response = await POST(request());
    events.push("response");
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(order);
    expect(completeIdempotency).toHaveBeenCalledExactlyOnceWith("key-1", "order-1");
    expect(transitionOrder).not.toHaveBeenCalled();
    expect(sendOrderConfirmationEmail).not.toHaveBeenCalled();
    expect(events).toEqual(["createOrder", "completeIdempotency", "revalidateCatalog", "response"]);
  });

  it.each(["PAID", "PENDING_PAYMENT"])("returns replay %s unchanged without creation or transition", async (status) => {
    const existing = { ...order, status, paidAt: status === "PAID" ? order.paidAt : null };
    vi.mocked(handleIdempotency).mockResolvedValue({ action: "replay", orderId: "order-1" });
    vi.mocked(getOrderById).mockResolvedValue(existing as never);
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(existing);
    expect(createOrder).not.toHaveBeenCalled();
    expect(transitionOrder).not.toHaveBeenCalled();
    expect(completeIdempotency).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("keeps generic 500 on create failure, without completion or invalidation", async () => {
    vi.mocked(createOrder).mockRejectedValue(new Error("transaction failed"));
    const response = await POST(request());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal membuat pesanan. Coba lagi." });
    expect(completeIdempotency).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
    expect(transitionOrder).not.toHaveBeenCalled();
  });
});
