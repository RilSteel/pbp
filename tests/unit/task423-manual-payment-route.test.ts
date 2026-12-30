import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  transitionOrder: vi.fn(),
  revalidate: vi.fn(),
  securityLog: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/order-service", () => ({
  transitionOrder: mocks.transitionOrder,
  OrderTransitionError: class OrderTransitionError extends Error {
    statusCode: number;
    constructor(message: string, statusCode = 400) {
      super(message);
      this.name = "OrderTransitionError";
      this.statusCode = statusCode;
    }
  },
}));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: mocks.revalidate }));
vi.mock("@/lib/security-log", () => ({ logSecurityEvent: mocks.securityLog }));
vi.mock("@/lib/logger", () => ({
  createLogger: () => ({ error: mocks.loggerError }),
}));

import { PATCH } from "@/app/api/admin/orders/[id]/route";
import { OrderTransitionError } from "@/lib/order-service";

function request(body: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/admin/orders/order-423", {
    method: "PATCH",
    headers: {
      origin: "http://localhost",
      host: "localhost",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

function context() {
  return { params: Promise.resolve({ id: "order-423" }) };
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "admin-1", role: "admin" } });
  mocks.transitionOrder.mockResolvedValue({ status: "PAID" });
});

describe("TASK-423 manual payment admin route", () => {
  it("does not trust channel/paymentMethod supplied by the client", async () => {
    const response = await PATCH(
      request({ status: "PAID", channel: "POS", paymentMethod: "qris" }),
      context(),
    );

    expect(response.status).toBe(200);
    expect(mocks.transitionOrder).toHaveBeenCalledWith(
      "order-423",
      "PAID",
      "admin-1",
      undefined,
      { trackingNumber: null, manualPayment: true },
    );
  });

  it("maps manual payment denial to 409 without success side effects", async () => {
    mocks.transitionOrder.mockRejectedValue(
      new OrderTransitionError("Pesanan ONLINE menunggu pembayaran dari Midtrans.", 409),
    );

    const response = await PATCH(request({ status: "PAID" }), context());

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Pesanan ONLINE menunggu pembayaran dari Midtrans." });
    expect(mocks.revalidate).not.toHaveBeenCalled();
    expect(mocks.securityLog).not.toHaveBeenCalled();
    expect(mocks.loggerError).not.toHaveBeenCalled();
  });

  it("does not mark non-PAID status transitions as manual payment", async () => {
    mocks.transitionOrder.mockResolvedValue({ status: "PROCESSING" });

    const response = await PATCH(request({ status: "PROCESSING" }), context());

    expect(response.status).toBe(200);
    expect(mocks.transitionOrder).toHaveBeenCalledWith(
      "order-423",
      "PROCESSING",
      "admin-1",
      undefined,
      { trackingNumber: null, manualPayment: false },
    );
  });
});
