import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderStatus } from "@prisma/client";

const mocks = vi.hoisted(() => ({ getProfileOrderSummary: vi.fn() }));
vi.mock("@/lib/profile-order-service", () => ({
  getProfileOrderSummary: mocks.getProfileOrderSummary,
}));

import ProfileOrders from "@/components/profile/ProfileOrders";

beforeEach(() => vi.resetAllMocks());

describe("ProfileOrders", () => {
  it("renders five exact shortcuts and up to five scoped latest orders", async () => {
    mocks.getProfileOrderSummary.mockResolvedValue({
      counts: {
        PENDING_PAYMENT: 1,
        PAID: 2,
        PROCESSING: 3,
        SHIPPED: 4,
        COMPLETED: 5,
      },
      latest: [
        { id: "order-1", status: "PAID" as OrderStatus, createdAt: new Date("2026-10-01T04:30:00Z"), total: 275000 },
        { id: "order-2", status: "SHIPPED" as OrderStatus, createdAt: new Date("2026-10-02T04:30:00Z"), total: 125000 },
      ],
    });

    const html = renderToStaticMarkup(await ProfileOrders({ userId: "owner-1" }));

    expect(html).toContain("Pesanan Terbaru");
    expect(html).toContain('href="/orders?status=PENDING_PAYMENT"');
    expect(html).toContain('href="/orders?status=PAID"');
    expect(html).toContain('href="/orders?status=PROCESSING"');
    expect(html).toContain('href="/orders?status=SHIPPED"');
    expect(html).toContain('href="/orders?status=COMPLETED"');
    expect(html).toContain("Belum Bayar");
    expect(html).toContain("Dibayar");
    expect(html).toContain("Diproses");
    expect(html).toContain("Dikirim");
    expect(html).toContain("Selesai");
    expect(html).not.toContain("Dikemas");
    expect(html).not.toContain("Dibatalkan");
    expect(html).toContain('href="/orders/order-1"');
    expect(html).toContain('href="/orders/order-2"');
    expect(html).toContain("275.000");
    expect(html).toContain("WIB");
    expect(html).toContain('href="/orders"');
  });

  it("keeps zero counts visible and shows a clear empty state", async () => {
    mocks.getProfileOrderSummary.mockResolvedValue({
      counts: {
        PENDING_PAYMENT: 0,
        PAID: 0,
        PROCESSING: 0,
        SHIPPED: 0,
        COMPLETED: 0,
      },
      latest: [],
    });

    const html = renderToStaticMarkup(await ProfileOrders({ userId: "owner-1" }));

    expect((html.match(/>0</g) ?? []).length).toBe(5);
    expect(html).toContain("Belum ada pesanan online.");
  });

  it("shows a generic error and profile reload action when the read fails", async () => {
    mocks.getProfileOrderSummary.mockRejectedValue(new Error("synthetic database failure"));

    const html = renderToStaticMarkup(await ProfileOrders({ userId: "owner-1" }));

    expect(html).toContain('role="alert"');
    expect(html).toContain("Gagal memuat ringkasan pesanan.");
    expect(html).toContain('href="/profile"');
    expect(html).not.toContain("synthetic database failure");
  });
});
