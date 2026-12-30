import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderDetailResponse } from "@/lib/api-types";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), findUniqueOrThrow: vi.fn(), profileForm: vi.fn(), passwordForm: vi.fn(), history: vi.fn(),
  detail: false, cursor: 0, orderStatus: "PAID",
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUniqueOrThrow: mocks.findUniqueOrThrow } } }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`NEXT_REDIRECT:${url}`); },
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("next-auth/react", () => ({ useSession: () => ({ status: "authenticated" }) }));
vi.mock("@/components/profile/ProfileForm", () => ({ default: (props: unknown) => { mocks.profileForm(props); return null; } }));
vi.mock("@/components/profile/AddressBook", () => ({ default: () => "ADDRESS_BOOK" }));
vi.mock("@/components/profile/ChangePasswordForm", () => ({ default: (props: unknown) => { mocks.passwordForm(props); return null; } }));
vi.mock("@/components/profile/InvoiceHistory", () => ({ default: (props: unknown) => { mocks.history(props); return null; } }));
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

import ProfilePage from "@/app/(storefront)/profile/page";
import OrderDetailPage from "@/app/(storefront)/orders/[id]/page";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.detail = false;
  mocks.cursor = 0;
  mocks.auth.mockResolvedValue({ user: { id: "session-owner" } });
  mocks.findUniqueOrThrow.mockResolvedValue({ name: "Nama", email: "buyer@example.test", image: "https://example.test/avatar.webp", website: "https://buyer.example.test", passwordHash: "stored-fixture" });
});

describe("T4 profile and order navigation (SSR with session and component mocks)", () => {
  it.each([null, "", "stored-fixture"])("wires password availability from passwordHash %j without passing the hash", async (passwordHash) => {
    mocks.findUniqueOrThrow.mockResolvedValue({ name: "Nama", email: "buyer@example.test", image: "https://example.test/avatar.webp", website: "https://buyer.example.test", passwordHash });
    const html = renderToStaticMarkup(await ProfilePage());
    expect(html).toContain("ADDRESS_BOOK");
    expect(mocks.findUniqueOrThrow).toHaveBeenCalledExactlyOnceWith({
      where: { id: "session-owner" }, select: { name: true, email: true, image: true, website: true, passwordHash: true },
    });
    expect(mocks.profileForm).toHaveBeenCalledExactlyOnceWith({ initialName: "Nama", email: "buyer@example.test", initialImage: "https://example.test/avatar.webp", initialWebsite: "https://buyer.example.test" });
    expect(mocks.passwordForm).toHaveBeenCalledExactlyOnceWith({ hasPassword: Boolean(passwordHash) });
    expect(mocks.history).toHaveBeenCalledExactlyOnceWith({ userId: "session-owner" });
    expect(html).not.toContain("stored-fixture");
  });

  it("rejects a session without an id before loading profile data", async () => {
    mocks.auth.mockResolvedValue({ user: {} });
    await expect(ProfilePage()).rejects.toThrow("NEXT_REDIRECT:/login?callbackUrl=/profile");
    expect(mocks.findUniqueOrThrow).not.toHaveBeenCalled();
  });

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
