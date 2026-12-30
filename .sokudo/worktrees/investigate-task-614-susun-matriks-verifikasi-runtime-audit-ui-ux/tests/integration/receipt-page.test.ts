import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/revalidate", () => ({
  revalidateCatalog: vi.fn(),
}));

import ReceiptPage from "@/app/admin/kasir/receipt/[orderId]/page";
import { createOrder } from "@/lib/order-service";
import { resetDb, seedProduct } from "../helpers/db";

function containsText(node: unknown, text: string, seen = new Set()): boolean {
  if (typeof node === "string") return node.includes(text);
  if (typeof node === "number") return String(node).includes(text);
  if (!node || typeof node !== "object") return false;
  if (seen.has(node)) return false;
  seen.add(node);
  if (Array.isArray(node)) return node.some((c) => containsText(c, text, seen));
  const record = node as Record<string, unknown>;
  if ("props" in record) return containsText(record.props, text, seen);
  return Object.values(record).some((v) => containsText(v, text, seen));
}

describe("admin/kasir/receipt/[orderId]: params orderId", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("order POS valid → halaman kembali (tidak 404/500)", async () => {
    const { user } = await seedProduct({ price: 50000, stock: 10, quantity: 2 });
    const order = await createOrder(user.id, {
      channel: "POS",
      paymentMethod: "cash",
      recipientName: "POS Customer",
      recipientPhone: "081234567890",
    });
    const el = await ReceiptPage({
      params: Promise.resolve({ orderId: order.id }),
    });
    expect(el).toBeTruthy();
    expect(containsText(el, order.id)).toBe(true);
  });

  it("order tidak ada → notFound (NEXT_NOT_FOUND)", async () => {
    await expect(
      ReceiptPage({ params: Promise.resolve({ orderId: "tidak-ada" }) }),
    ).rejects.toThrowError(/NEXT_HTTP_ERROR_FALLBACK|NOT_FOUND|not-found/i);
  });
});
