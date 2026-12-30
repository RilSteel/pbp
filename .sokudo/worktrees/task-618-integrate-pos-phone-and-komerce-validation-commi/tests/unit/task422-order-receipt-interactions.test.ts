import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderDetailResponse } from "@/lib/api-types";

type ReceiveButton = { onClick?: () => void };
type ConfirmDialogState = {
  open: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

const mocks = vi.hoisted(() => ({
  cursor: 0,
  states: [] as unknown[],
  fetch: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
  receiveButton: null as ReceiveButton | null,
  confirmDialog: null as ConfirmDialogState | null,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: <T,>(initial: T) => {
      const index = mocks.cursor++;
      const value = index in mocks.states ? (mocks.states[index] as T) : initial;
      const setValue = (next: T | ((current: T) => T)) => {
        const current = mocks.states[index] as T;
        mocks.states[index] = typeof next === "function"
          ? (next as (current: T) => T)(current)
          : next;
      };
      return [value, setValue] as const;
    },
    useRef: <T,>(initial: T) => ({ current: initial }),
    useEffect: () => undefined,
  };
});

vi.mock("next-auth/react", () => ({ useSession: () => ({ status: "authenticated" }) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));
vi.mock("next/link", () => ({
  default: ({ children }: { children: ReactNode }) => createElement("a", null, children),
}));
vi.mock("lucide-react", () => ({
  ArrowLeft: () => null,
  Package: () => null,
}));
vi.mock("@/lib/format", () => ({ formatIndonesianDate: () => "1 Oktober 2026" }));
vi.mock("@/components/ui/Button", () => ({
  default: ({ children, onClick }: { children?: ReactNode; onClick?: () => void }) => {
    if (children === "Pesanan Diterima") mocks.receiveButton = { onClick };
    return null;
  },
}));
vi.mock("@/components/ui/ConfirmDialog", () => ({
  default: (props: typeof mocks.confirmDialog) => {
    mocks.confirmDialog = props;
    return null;
  },
}));

import OrderDetailPage from "@/app/(storefront)/orders/[id]/page";

const order: OrderDetailResponse = {
  id: "order-1",
  status: "SHIPPED",
  channel: "ONLINE",
  paymentMethod: "midtrans",
  paymentTransactionId: "transaction-1",
  paymentStatus: "settlement",
  userEmailSnapshot: "buyer@example.test",
  recipientName: "Pembeli",
  recipientPhone: "081234567890",
  fullAddress: "Jalan Mawar 1",
  provinceName: "Jawa Barat",
  cityName: "Bandung",
  districtName: "Coblong",
  postalCode: "40132",
  subtotal: 100000,
  shippingCost: 10000,
  rajaOngkirCityId: "1",
  courier: "jne",
  service: "reg",
  total: 110000,
  items: [{
    id: "item-1",
    parfumId: "parfum-1",
    parfumName: "Parfum Uji",
    priceAtOrder: 100000,
    quantity: 1,
    weightGramsSnapshot: 100,
  }],
  createdAt: "2026-10-01T04:30:00.000Z",
  expiresAt: null,
  paidAt: "2026-10-01T04:35:00.000Z",
  processingAt: "2026-10-01T05:00:00.000Z",
  shippedAt: "2026-10-02T05:00:00.000Z",
  completedAt: null,
  trackingNumber: "JNE123",
  cancelledAt: null,
  cancelReason: null,
  processedBy: null,
  timeline: [{ status: "SHIPPED", at: "2026-10-02T05:00:00.000Z" }],
};

function renderOrder(confirmOpen = false): {
  receiveButton: ReceiveButton;
  confirmDialog: ConfirmDialogState;
} {
  mocks.cursor = 0;
  mocks.states = [order, false, false, false, null, false, null, confirmOpen, 0, false, null, false, 0];
  mocks.receiveButton = null;
  mocks.confirmDialog = null;
  const tree = OrderDetailPage({ params: Promise.resolve({ id: order.id }) });
  renderToStaticMarkup(tree);
  const receiveButton = mocks.receiveButton;
  const confirmDialog = mocks.confirmDialog;
  if (!receiveButton || !confirmDialog) {
    throw new Error("Kontrol pesanan diterima tidak ter-render.");
  }
  return { receiveButton, confirmDialog };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", mocks.fetch);
  mocks.fetch.mockReset();
  mocks.states = [];
});

describe("TASK-422 receipt confirmation interactions", () => {
  it("does not POST when the buyer cancels the confirmation", () => {
    const initial = renderOrder(false);
    initial.receiveButton.onClick?.();

    const opened = renderOrder(true);
    opened.confirmDialog.onCancel();

    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("POSTs once after confirmation and refreshes the order", async () => {
    mocks.fetch
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(order), { status: 200 }));
    const { confirmDialog } = renderOrder(true);

    await confirmDialog.onConfirm();

    expect(mocks.fetch).toHaveBeenCalledTimes(2);
    expect(mocks.fetch).toHaveBeenNthCalledWith(1, "/api/orders/order-1/receive", { method: "POST" });
    expect(mocks.fetch).toHaveBeenNthCalledWith(2, "/api/orders/order-1");
  });

  it("shows clear Indonesian feedback for a receive HTTP failure", async () => {
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ error: "Pesanan terkunci." }), { status: 409 }));
    const { confirmDialog } = renderOrder(true);

    await confirmDialog.onConfirm();

    expect(mocks.states[6]).toBe("Pesanan terkunci.");
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
  });

  it("shows clear Indonesian feedback when the refresh request fails", async () => {
    mocks.fetch
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Server sibuk." }), { status: 503 }));
    const { confirmDialog } = renderOrder(true);

    await confirmDialog.onConfirm();

    expect(mocks.states[6]).toBe("Gagal memperbarui status pesanan. Coba lagi.");
  });

  it("shows clear Indonesian feedback for a network failure", async () => {
    mocks.fetch.mockRejectedValueOnce(new Error("offline"));
    const { confirmDialog } = renderOrder(true);

    await confirmDialog.onConfirm();

    expect(mocks.states[6]).toBe("Gagal mengonfirmasi pesanan. Coba lagi.");
  });
});
