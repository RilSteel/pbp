import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { OrderStatus } from "@prisma/client";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  queryRaw: vi.fn(),
  executeRaw: vi.fn(),
  items: vi.fn(),
  paymentLog: vi.fn(),
  update: vi.fn(),
  history: vi.fn(),
  decrementStock: vi.fn(),
  restoreStock: vi.fn(),
  notify: vi.fn(),
  verifySignature: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));
vi.mock("@/lib/order-notifications", () => ({ notifyOrderStatusChange: mocks.notify }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: vi.fn() }));
vi.mock("@/lib/logger", () => ({
  createLogger: () => ({ warn: mocks.warn, info: mocks.info, error: mocks.error }),
}));
vi.mock("@/lib/stock-service", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/stock-service")>(),
  decrementStock: mocks.decrementStock,
  restoreStock: mocks.restoreStock,
}));
vi.mock("@/lib/midtrans-service", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/midtrans-service")>(),
  verifySignature: mocks.verifySignature,
}));

import { POST } from "@/app/api/webhook/midtrans/route";
import { webhookSchema } from "@/lib/validation";
import { mapMidtransStatusToOrderStatus } from "@/lib/midtrans-service";
import { processMidtransNotification } from "@/lib/order-service";

const payload = {
  order_id: "ORD-FRAUD-UNIT",
  status_code: "200",
  gross_amount: "110000.00",
  signature_key: "0".repeat(128),
  transaction_id: "TX-FRAUD-UNIT",
  transaction_status: "capture",
};

const tx = {
  $queryRaw: mocks.queryRaw,
  $executeRaw: mocks.executeRaw,
  orderItem: { findMany: mocks.items },
  paymentLog: { create: mocks.paymentLog },
  order: { update: mocks.update },
  orderStatusHistory: { create: mocks.history },
};

let state: {
  id: string;
  status: OrderStatus;
  shippingCost: number;
  paymentTransactionId: string | null;
  paymentStatus: string | null;
};
let recorded: Set<string>;

beforeEach(() => {
  vi.resetAllMocks();
  state = {
    id: payload.order_id,
    status: "PENDING_PAYMENT",
    shippingCost: 10000,
    paymentTransactionId: null,
    paymentStatus: null,
  };
  recorded = new Set();
  mocks.transaction.mockImplementation(async (run: (client: typeof tx) => Promise<unknown>) => run(tx));
  mocks.queryRaw.mockImplementation(async () => [{ ...state }]);
  mocks.items.mockResolvedValue([
    { parfumId: "perfume-unit", parfumName: "Unit perfume", priceAtOrder: 100000, quantity: 1 },
  ]);
  mocks.paymentLog.mockImplementation(async ({ data }: {
    data: { orderId: string; midtransTransactionId: string; transactionStatus: string };
  }) => {
    const key = JSON.stringify(data);
    if (recorded.has(key)) {
      throw Object.assign(new Error("Duplicate notification"), {
        code: "P2002",
        meta: { target: ["orderId", "midtransTransactionId", "transactionStatus"] },
      });
    }
    recorded.add(key);
    return data;
  });
  mocks.executeRaw.mockImplementation(async (_sql: TemplateStringsArray, transactionId: string) => {
    if (state.paymentTransactionId !== null) return 0;
    state.paymentTransactionId = transactionId;
    return 1;
  });
  mocks.update.mockImplementation(async ({ data }: { data: Partial<typeof state> }) => {
    Object.assign(state, data);
    return { ...state };
  });
  mocks.verifySignature.mockReturnValue(true);
});

function request(extra: Record<string, unknown> = {}) {
  return new NextRequest("http://localhost/api/webhook/midtrans", {
    method: "POST",
    body: JSON.stringify({ ...payload, ...extra }),
    headers: { "Content-Type": "application/json" },
  });
}

function expectNoWrites() {
  expect(mocks.paymentLog).not.toHaveBeenCalled();
  expect(mocks.executeRaw).not.toHaveBeenCalled();
  expect(mocks.update).not.toHaveBeenCalled();
  expect(mocks.history).not.toHaveBeenCalled();
  expect(mocks.decrementStock).not.toHaveBeenCalled();
  expect(mocks.restoreStock).not.toHaveBeenCalled();
  expect(mocks.notify).not.toHaveBeenCalled();
  expect(state.status).toBe("PENDING_PAYMENT");
  expect(state.paymentTransactionId).toBeNull();
  expect(state.paymentStatus).toBeNull();
}

describe("webhookSchema fraud_status", () => {
  it.each(["accept", "challenge", "deny", "unknown"])("preserves string %s for the production decision", (fraudStatus) => {
    const parsed = webhookSchema.parse({ ...payload, fraud_status: fraudStatus });
    expect(parsed).toHaveProperty("fraud_status", fraudStatus);
  });

  it("allows an absent fraud_status for non-card notifications", () => {
    expect(webhookSchema.safeParse(payload).success).toBe(true);
  });

  it.each([null, 1, true, ["accept"], { value: "accept" }].map(fraudStatus => ({ fraudStatus })))("rejects non-string fraud_status $fraudStatus", ({ fraudStatus }) => {
    expect(webhookSchema.safeParse({ ...payload, fraud_status: fraudStatus }).success).toBe(false);
  });
});

describe("capture mapping", () => {
  it.each(["accept", "challenge", "deny", undefined, "unknown", "Accept", " accept", "accept ", ""])("only pays exact accept (%s)", (fraudStatus) => {
    expect(mapMidtransStatusToOrderStatus("capture", fraudStatus)).toBe(
      fraudStatus === "accept" ? "PAID" : "PENDING_PAYMENT",
    );
  });
});

describe("production handler → service → capture decision, mocked persistence", () => {
  it("accept pays once, records payment/history, and never decrements stock", async () => {
    const response = await POST(request({ fraud_status: "accept" }));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("OK");
    expect(state.status).toBe("PAID");
    expect(state.paymentTransactionId).toBe(payload.transaction_id);
    expect(state.paymentStatus).toBe("capture");
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: "PAID", paidAt: expect.any(Date) }),
    }));
    expect(mocks.paymentLog).toHaveBeenCalledTimes(1);
    expect(mocks.history).toHaveBeenCalledTimes(1);
    expect(mocks.notify).toHaveBeenCalledWith(payload.order_id);
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.decrementStock).not.toHaveBeenCalled();
    expect(mocks.restoreStock).not.toHaveBeenCalled();

    const retry = await POST(request({ fraud_status: "accept" }));
    expect(retry.status).toBe(200);
    expect((await retry.json()).error).toBeTruthy();
    expect(mocks.paymentLog).toHaveBeenCalledTimes(1);
    expect(mocks.history).toHaveBeenCalledTimes(1);
    expect(mocks.notify).toHaveBeenCalledTimes(1);
  });

  it.each(["challenge", "deny", undefined, "unknown", "Accept", " accept", "accept ", ""])("blocks capture %s before all writes, with a safe warning", async (fraudStatus) => {
    const response = await POST(request({ fraud_status: fraudStatus }));
    expect(response.status).toBe(200);
    expect((await response.json()).error).toContain("fraud_status");
    expect(mocks.verifySignature).toHaveBeenCalledTimes(1);
    expect(mocks.items).toHaveBeenCalledTimes(1);
    expectNoWrites();
    const reason = fraudStatus === undefined ? "missing" :
      fraudStatus === "challenge" || fraudStatus === "deny" ? fraudStatus : "invalid";
    expect(mocks.warn).toHaveBeenCalledWith(
      "Webhook Midtrans capture tidak diterima", { reason },
    );
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it("challenge then accept with the same triple can still pay", async () => {
    const challenge = await POST(request({ fraud_status: "challenge" }));
    expect(challenge.status).toBe(200);
    expect((await challenge.json()).error).toBeTruthy();
    expectNoWrites();

    const accepted = await POST(request({ fraud_status: "accept" }));
    expect(accepted.status).toBe(200);
    expect(await accepted.text()).toBe("OK");
    expect(state.status).toBe("PAID");
    expect(state.paymentTransactionId).toBe(payload.transaction_id);
    expect(mocks.paymentLog).toHaveBeenCalledTimes(1);
    expect(mocks.history).toHaveBeenCalledTimes(1);
  });

  it("direct service callers cannot pay a capture without fraud_status", async () => {
    const outcome = await processMidtransNotification({
      orderId: payload.order_id,
      midtransTransactionId: payload.transaction_id,
      transactionStatus: "capture",
      grossAmount: payload.gross_amount,
    });
    expect(outcome).toMatchObject({ outcome: "capture-not-accepted", reason: "missing" });
    expectNoWrites();
  });

  it("non-string fraud_status is rejected before signature or persistence", async () => {
    const response = await POST(request({ fraud_status: { value: "accept" } }));
    expect(response.status).toBe(200);
    expect((await response.json()).error).toContain("fraud_status");
    expect(mocks.verifySignature).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.warn).toHaveBeenCalledWith("Webhook Midtrans payload tidak valid", {});
    expectNoWrites();
  });

  it("invalid signature blocks capture accept before persistence", async () => {
    mocks.verifySignature.mockReturnValue(false);
    const response = await POST(request({ fraud_status: "accept" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ error: "Invalid signature" });
    expect(mocks.transaction).not.toHaveBeenCalled();
    expectNoWrites();
  });

  it("final status guard runs before gross and fraud checks", async () => {
    state.status = "SHIPPED";
    const response = await POST(request({ fraud_status: "challenge", gross_amount: "1.00" }));
    expect(response.status).toBe(200);
    expect((await response.json()).error).toContain("final");
    expect(mocks.items).not.toHaveBeenCalled();
    expect(mocks.paymentLog).not.toHaveBeenCalled();
    expect(mocks.executeRaw).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.history).not.toHaveBeenCalled();
    expect(state.status).toBe("SHIPPED");
  });

  it("gross including shipping is checked before rejecting challenge", async () => {
    const response = await POST(request({ fraud_status: "challenge", gross_amount: "100000.00" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ error: "Nominal pembayaran tidak sesuai." });
    expectNoWrites();
  });

  it("transient failure still returns 500 for retry", async () => {
    mocks.queryRaw.mockRejectedValue(new Error("Mock transaction unavailable"));
    const response = await POST(request({ fraud_status: "accept" }));
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBeTruthy();
    expectNoWrites();
  });

  it.each([undefined, "challenge", "deny", "unknown"])("settlement policy stays PAID with fraud_status %s", async (fraudStatus) => {
    const response = await POST(request({ transaction_status: "settlement", fraud_status: fraudStatus }));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("OK");
    expect(state.status).toBe("PAID");
    expect(mocks.decrementStock).not.toHaveBeenCalled();
    expect(mocks.restoreStock).not.toHaveBeenCalled();
  });
});
