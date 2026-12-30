import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderDetailResponse } from "@/lib/api-types";

const mocks = vi.hoisted(() => ({
  detail: false, cursor: 0, orderStatus: "PAID",
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`NEXT_REDIRECT:${url}`); },
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("next-auth/react", () => ({ useSession: () => ({ status: "authenticated" }) }));
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: <T,>(initial: T | (() => T)) => {
      const index = mocks.cursor++;
      const order: OrderDetailResponse = {
        id: "order-1", status: mocks.orderStatus, createdAt: "2026-10-01T04:30:00Z", subtotal: 250000, total: 275000,
        recipientName: "Pembeli", fullAddress: "Jalan Contoh", cityName: "Bandung", items: [],
        channel: "ONLINE", paymentMethod: "midtrans", paymentTransactionId: null, paymentStatus: null,
        userEmailSnapshot: "buyer@example.test", recipientPhone: null, provinceName: null, districtName: null,
        postalCode: null, shippingCost: 25000, rajaOngkirCityId: null, courier: null, service: null,
        expiresAt: null, paidAt: null, processingAt: null, shippedAt: null, completedAt: null,
        trackingNumber: null, cancelledAt: null, cancelReason: null, processedBy: null,
      };
      const value = mocks.detail && index === 0 ? order : mocks.detail && index === 1 ? false : initial;
      return actual.useState(value);
    },
  };
});

import OrderDetailPage from "@/app/(storefront)/orders/[id]/page";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.detail = false;
  mocks.cursor = 0;
});

describe("T4 order invoice navigation", () => {
  it.each(["PAID", "PROCESSING", "SHIPPED", "COMPLETED", "PENDING_PAYMENT", "CANCELLED"])("shows invoice link only for paid order status %s", (status) => {
    mocks.detail = true;
    mocks.orderStatus = status;
    const html = renderToStaticMarkup(createElement(OrderDetailPage, { params: Promise.resolve({ id: "order-1" }) }));
    if (["PENDING_PAYMENT", "CANCELLED"].includes(status)) {
      expect(html).not.toContain('href="/orders/order-1/invoice"');
    } else {
      expect(html).toContain('href="/orders/order-1/invoice"');
      expect(html).toContain("Lihat Invoice");
    }
  });
});
