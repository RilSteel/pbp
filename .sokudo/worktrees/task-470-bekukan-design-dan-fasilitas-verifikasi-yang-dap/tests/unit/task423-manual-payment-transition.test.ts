import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderChannel, OrderStatus } from "@prisma/client";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  historyCreate: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { $transaction: mocks.transaction },
}));
vi.mock("@/lib/order-notifications", () => ({
  notifyOrderStatusChange: mocks.notify,
}));

import {
  OrderTransitionError,
  transitionOrder,
} from "@/lib/order-service";

type Fixture = {
  id: string;
  status: OrderStatus;
  channel: OrderChannel;
  paymentMethod: string | null;
  items: never[];
  [key: string]: unknown;
};

const tx = {
  order: {
    findUnique: mocks.findUnique,
    update: mocks.update,
  },
  orderStatusHistory: {
    create: mocks.historyCreate,
  },
};

function fixture(overrides: Partial<Fixture> = {}): Fixture {
  return {
    id: "order-423",
    status: "PENDING_PAYMENT",
    channel: "POS",
    paymentMethod: "bank_transfer",
    items: [],
    userId: "cashier-1",
    paymentTransactionId: null,
    paymentStatus: "pending",
    userEmailSnapshot: null,
    recipientName: "Buyer",
    recipientPhone: null,
    fullAddress: null,
    provinceName: null,
    cityName: null,
    districtName: null,
    postalCode: null,
    subtotal: 100000,
    shippingCost: 0,
    rajaOngkirCityId: null,
    courier: null,
    service: null,
    total: 100000,
    createdAt: new Date("2026-10-25T00:00:00.000Z"),
    expiresAt: new Date("2026-10-25T02:00:00.000Z"),
    paidAt: null,
    processingAt: null,
    shippedAt: null,
    completedAt: null,
    trackingNumber: null,
    cancelledAt: null,
    cancelReason: null,
    processedByUserId: "cashier-1",
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.transaction.mockImplementation(async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx));
  mocks.findUnique.mockResolvedValue(fixture());
  mocks.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    ...fixture(),
    ...data,
  }));
  mocks.historyCreate.mockResolvedValue(undefined);
  mocks.notify.mockResolvedValue(undefined);
});

describe("TASK-423 manual POS payment guard", () => {
  it.each(["bank_transfer", "qris"] as const)(
    "allows POS %s to transition manually from PENDING_PAYMENT to PAID",
    async (paymentMethod) => {
      mocks.findUnique.mockResolvedValue(fixture({ paymentMethod }));

      const result = await transitionOrder(
        "order-423",
        "PAID",
        "cashier-1",
        undefined,
        { manualPayment: true },
      );

      expect(result.status).toBe("PAID");
      expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({
        where: { id: "order-423" },
        data: expect.objectContaining({ status: "PAID", paidAt: expect.any(Date) }),
      }));
      expect(mocks.historyCreate).toHaveBeenCalledWith({
        data: { orderId: "order-423", from: "PENDING_PAYMENT", to: "PAID", changedBy: "cashier-1" },
      });
      expect(mocks.notify).toHaveBeenCalledWith("order-423");
    },
  );

  it("rejects ONLINE manual payment with a 409 and no writes", async () => {
    mocks.findUnique.mockResolvedValue(fixture({ channel: "ONLINE", paymentMethod: "midtrans" }));

    await expect(
      transitionOrder("order-423", "PAID", "cashier-1", undefined, { manualPayment: true }),
    ).rejects.toMatchObject({
      message: "Pesanan ONLINE menunggu pembayaran dari Midtrans.",
      statusCode: 409,
    });

    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.historyCreate).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it.each([
    ["cash", "POS"],
    ["midtrans", "POS"],
    ["other", "POS"],
  ] as const)("rejects POS %s manual payment with no writes", async (paymentMethod, channel) => {
    mocks.findUnique.mockResolvedValue(fixture({ channel, paymentMethod }));

    await expect(
      transitionOrder("order-423", "PAID", "cashier-1", undefined, { manualPayment: true }),
    ).rejects.toMatchObject({
      message: "Pelunasan manual hanya tersedia untuk POS transfer bank atau QRIS.",
      statusCode: 409,
    });

    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.historyCreate).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("does not apply the manual PAID guard to other state transitions", async () => {
    mocks.findUnique.mockResolvedValue(fixture({ status: "PAID", paymentMethod: "cash" }));

    const result = await transitionOrder("order-423", "PROCESSING", "admin-1");

    expect(result.status).toBe("PROCESSING");
    expect(mocks.update).toHaveBeenCalled();
    expect(mocks.historyCreate).toHaveBeenCalled();
  });

  it("keeps ordinary transition errors at the existing 400-class behavior", async () => {
    mocks.findUnique.mockResolvedValue(fixture({ status: "SHIPPED" }));

    await expect(transitionOrder("order-423", "PAID", "admin-1")).rejects.toBeInstanceOf(OrderTransitionError);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
