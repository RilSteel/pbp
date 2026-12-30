import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), find: vi.fn(), update: vi.fn(), transaction: vi.fn(),
  query: vi.fn(), execute: vi.fn(), provider: vi.fn(),
  limit: vi.fn(), increment: vi.fn(), email: vi.fn(), log: vi.fn(),
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  order: { findUnique: mocks.find, update: mocks.update },
  $transaction: mocks.transaction,
} }));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ error: mocks.log, warn: mocks.log }) }));
vi.mock("@/lib/csrf", () => ({ sameOriginGuard: () => null }));
vi.mock("@/lib/rate-limit", () => ({
  rateLimitByIp: mocks.limit, incrementIp: mocks.increment, rateLimitErrorResponse: () => null,
}));
vi.mock("@/lib/env", () => ({ getAppUrl: () => "https://testing.local" }));
vi.mock("@/lib/email", () => ({ sendOrderConfirmationEmail: mocks.email }));
vi.mock("@/lib/midtrans-service", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/midtrans-service")>(),
  createSnapToken: mocks.provider,
  getSnapRedirectUrl: () => "https://testing.local/pay",
}));

import { POST as online } from "@/app/api/payment/midtrans/checkout/route";
import { POST as pos } from "@/app/api/payment/midtrans/route";

const NOW = Date.parse("2026-10-11T12:00:00Z");
const dummyResponse = { token: "synthetic-fixture", redirect_url: "https://testing.local/pay" };

function fixture(channel: "ONLINE" | "POS") {
  return {
    id: "order-fixture", userId: "user-fixture", channel, status: "PENDING_PAYMENT",
    total: 115000, subtotal: 100000, shippingCost: 15000, courier: "jne", service: "reg",
    expiresAt: new Date(NOW + 60000) as Date | null,
    snapToken: null as string | null, snapTokenExpiry: null as Date | null,
    paymentMethod: "midtrans", paymentStatus: "pending", createdAt: new Date(NOW - 1000),
    userEmailSnapshot: "fixture@testing.local", recipientName: "Fixture", recipientPhone: "",
    fullAddress: "Fixture", provinceName: null, cityName: null, districtName: null,
    postalCode: null, rajaOngkirCityId: null,
    items: [{ id: "item-fixture", parfumId: "parfum-fixture", parfumName: "Fixture",
      priceAtOrder: 100000, quantity: 1 }],
  };
}

type Order = ReturnType<typeof fixture>;
let state: Order;
let locked: boolean;
let commitError: Error | null;
let beforeLock: (() => void) | undefined;
const tx = { order: { findUnique: vi.fn(), update: vi.fn() },
  $queryRaw: mocks.query, $executeRaw: mocks.execute };

function request(amount?: number) {
  return new NextRequest("https://testing.local/api/payment/midtrans", {
    method: "POST", body: JSON.stringify({ orderId: "order-fixture", amount }),
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(Date, "now").mockReturnValue(NOW);
  state = fixture("ONLINE"); locked = false; commitError = null; beforeLock = undefined;
  mocks.auth.mockResolvedValue({ user: { id: "user-fixture", role: "admin", email: "fixture@testing.local" } });
  mocks.limit.mockResolvedValue(false);
  mocks.email.mockResolvedValue(undefined);
  mocks.provider.mockResolvedValue(dummyResponse);
  mocks.find.mockImplementation(async () => structuredClone(state));
  mocks.update.mockImplementation(async ({ data }: { data: Partial<Order> }) => Object.assign(state, data));
  mocks.query.mockImplementation(async () => {
    beforeLock?.(); locked = true; return [{ id: state.id }];
  });
  tx.order.findUnique.mockImplementation(async () => {
    if (!locked) throw new Error("read without lock");
    return structuredClone(state);
  });
  tx.order.update.mockImplementation(async ({ data }: { data: Partial<Order> }) => {
    if (!locked) throw new Error("write without lock");
    return Object.assign(state, data);
  });
  let tail: Promise<unknown> = Promise.resolve();
  mocks.transaction.mockImplementation((callback: (client: typeof tx) => Promise<unknown>) => {
    const pending = tail.then(async () => {
      const snapshot = structuredClone(state);
      try {
        const result = await callback(tx);
        if (commitError) throw commitError;
        return result;
      } catch (error) {
        state = snapshot;
        throw error;
      } finally { locked = false; }
    });
    tail = pending.catch(() => undefined);
    return pending;
  });
});

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe.each([ ["ONLINE", online], ["POS", pos] ] as const)("%s token route", (channel, handler) => {
  beforeEach(() => { state.channel = channel; });

  it.each([-1, 0])("rejects deadline offset %i before provider even with a reusable token", async (offset) => {
    state.expiresAt = new Date(NOW + offset);
    state.snapToken = dummyResponse.token; state.snapTokenExpiry = new Date(NOW + 60000);
    const response = await handler(request());
    expect(response.status).toBe(410);
    expect((await response.json()).error).toMatch(/kedaluwarsa/i);
    expect(mocks.provider).not.toHaveBeenCalled();
    expect(tx.order.update).not.toHaveBeenCalled();
  });

  it("creates a valid payment with server total including shipping inside the lock", async () => {
    let sawLock = false;
    mocks.provider.mockImplementation(async () => { sawLock = locked; return dummyResponse; });
    const response = await handler(request(channel === "POS" ? 1 : state.total));
    expect(response.status).toBe(200);
    expect(sawLock).toBe(true);
    expect(mocks.provider.mock.calls[0][1]).toBe(115000);
    const items = mocks.provider.mock.calls[0][2] as Array<{ price: number; quantity: number }>;
    expect(items.reduce((sum, item) => sum + item.price * item.quantity, 0)).toBe(115000);
    expect(state.snapTokenExpiry?.getTime()).toBe(state.expiresAt?.getTime());
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("reuses a token that became available while waiting for lock", async () => {
    beforeLock = () => { state.snapToken = dummyResponse.token; state.snapTokenExpiry = new Date(NOW + 60000); };
    const response = await handler(request());
    expect(response.status).toBe(200);
    expect((await response.json()).reused).toBe(true);
    expect(mocks.provider).not.toHaveBeenCalled();
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it.each(["status", "deadline"])("rereads changed %s after acquiring lock", async (change) => {
    beforeLock = () => { if (change === "status") state.status = "PAID"; else state.expiresAt = new Date(NOW); };
    const response = await handler(request());
    expect(response.status).toBe(change === "status" ? 400 : 410);
    expect(mocks.provider).not.toHaveBeenCalled();
  });

  it("serializes two requests in the mocked lock and reuses the committed token", async () => {
    const [first, second] = await Promise.all([handler(request()), handler(request())]);
    expect([first.status, second.status]).toEqual([200, 200]);
    expect((await second.json()).reused).toBe(true);
    expect(mocks.provider).toHaveBeenCalledTimes(1);
    expect(tx.order.update).toHaveBeenCalledTimes(1);
    expect(mocks.email).toHaveBeenCalledTimes(channel === "ONLINE" ? 1 : 0);
  });

  it("uses the existing 24 hour fallback when order has no deadline", async () => {
    state.expiresAt = null;
    expect((await handler(request())).status).toBe(200);
    expect(state.snapTokenExpiry?.getTime()).toBe(NOW + 86400000);
  });

  it.each([-1, 0])("rejects deadline offset %i without an existing token", async (offset) => {
    state.expiresAt = new Date(NOW + offset);
    expect((await handler(request())).status).toBe(410);
    expect(mocks.provider).not.toHaveBeenCalled();
    expect(tx.order.update).not.toHaveBeenCalled();
  });

  it("times out provider and never persists its late success", async () => {
    vi.useFakeTimers();
    mocks.provider.mockImplementation(() => new Promise((resolve) => {
      setTimeout(() => resolve(dummyResponse), 11000);
    }));
    const pending = handler(request());
    await vi.advanceTimersByTimeAsync(11000);
    const response = await pending;
    expect(response.status).toBe(504);
    expect(state.snapToken === null).toBe(true);
    expect(tx.order.update).not.toHaveBeenCalled();
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it("returns 5xx without email when token persistence fails", async () => {
    tx.order.update.mockRejectedValue(new Error("write failed"));
    expect((await handler(request())).status).toBe(500);
    expect(state.snapToken === null).toBe(true);
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it("does not forward provider error details to logs or response", async () => {
    const marker = "sensitive-provider-fixture";
    mocks.provider.mockRejectedValue(new Error(marker));
    const response = await handler(request());
    expect(response.status).toBe(500);
    expect((await response.text()).includes(marker)).toBe(false);
    expect(JSON.stringify(mocks.log.mock.calls).includes(marker)).toBe(false);
    expect(state.snapToken === null).toBe(true);
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it("rolls back mock state and sends no email when commit fails after provider succeeds", async () => {
    commitError = new Error("commit failed");
    const response = await handler(request());
    expect(response.status).toBe(500);
    expect(mocks.provider).toHaveBeenCalledTimes(1);
    expect(state.snapToken === null).toBe(true);
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it("returns 5xx on lock timeout without calling provider", async () => {
    mocks.query.mockRejectedValue(new Error("lock timeout"));
    expect((await handler(request())).status).toBeGreaterThanOrEqual(500);
    expect(mocks.provider).not.toHaveBeenCalled();
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it("rejects unauthorized requests before transaction", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await handler(request())).status).toBe(401);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("preserves rate limit and namespace before transaction", async () => {
    mocks.limit.mockResolvedValue(true);
    const req = request();
    const response = await handler(req);
    expect(response.status).toBe(429);
    expect(mocks.limit).toHaveBeenCalledWith(req, channel === "POS" ? "midtrans-pos" : "midtrans-checkout");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

it("ONLINE preserves ownership guard after lock", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "other-user", role: "user" } });
  expect((await online(request())).status).toBe(403);
  expect(mocks.provider).not.toHaveBeenCalled();
});

it("ONLINE preserves amount mismatch guard", async () => {
  expect((await online(request(1))).status).toBe(409);
  expect(mocks.provider).not.toHaveBeenCalled();
});

it("POS preserves admin guard", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "user-fixture", role: "user" } });
  expect((await pos(request())).status).toBe(403);
  expect(mocks.transaction).not.toHaveBeenCalled();
});
