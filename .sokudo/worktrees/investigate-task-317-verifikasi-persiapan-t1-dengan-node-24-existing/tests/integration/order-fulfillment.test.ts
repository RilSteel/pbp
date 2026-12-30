import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  createOrder,
  getOrderById,
  transitionOrder,
  OrderTransitionError,
} from "@/lib/order-service";
import { sendOrderStatusEmail } from "@/lib/email";
import { POST as receivePost } from "@/app/api/orders/[id]/receive/route";
import { resetDb, seedProduct, buildAddressInput } from "../helpers/db";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: vi.fn() }));
vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email")>()),
  sendOrderStatusEmail: vi.fn().mockResolvedValue(undefined),
}));

async function makeOrder(stock = 10, quantity = 2) {
  const seeded = await seedProduct({ price: 100000, stock, quantity });
  const order = await createOrder(seeded.user.id, buildAddressInput());
  return { ...seeded, order };
}

function receiveRequest(id: string) {
  return [
    new NextRequest(`http://localhost/api/orders/${id}/receive`, { method: "POST" }),
    { params: Promise.resolve({ id }) },
  ] as const;
}

describe("alur fulfillment: Diproses → Dikirim (resi) → Selesai", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("PAID→SHIPPED langsung ditolak (harus lewat PROCESSING)", async () => {
    const { order } = await makeOrder();
    await transitionOrder(order.id, "PAID", "admin-x");
    await expect(
      transitionOrder(order.id, "SHIPPED", "admin-x", undefined, { trackingNumber: "JNE1" }),
    ).rejects.toThrow(OrderTransitionError);
  });

  it("SHIPPED tanpa/dengan resi tidak valid ditolak tanpa efek samping", async () => {
    const { order } = await makeOrder();
    await transitionOrder(order.id, "PAID", "admin-x");
    await transitionOrder(order.id, "PROCESSING", "admin-x");
    const historyBefore = await prisma.orderStatusHistory.count({ where: { orderId: order.id } });

    for (const tn of [undefined, null, "   ", "x".repeat(65)]) {
      await expect(
        transitionOrder(order.id, "SHIPPED", "admin-x", undefined, { trackingNumber: tn }),
      ).rejects.toThrow(OrderTransitionError);
    }

    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.status).toBe("PROCESSING");
    expect(row.shippedAt).toBeNull();
    expect(row.trackingNumber).toBeNull();
    expect(await prisma.orderStatusHistory.count({ where: { orderId: order.id } })).toBe(historyBefore);
  });

  it("perjalanan penuh menyimpan resi + timestamp dan timeline lewat getOrderById", async () => {
    const { order, user } = await makeOrder();
    await transitionOrder(order.id, "PAID", "admin-x");
    await transitionOrder(order.id, "PROCESSING", "admin-x");
    await transitionOrder(order.id, "SHIPPED", "admin-x", undefined, { trackingNumber: "  JNE001  " });
    await transitionOrder(order.id, "COMPLETED", user.id);

    const row = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(row.trackingNumber).toBe("JNE001");
    expect(row.processingAt).not.toBeNull();
    expect(row.shippedAt).not.toBeNull();
    expect(row.completedAt).not.toBeNull();

    const detail = await getOrderById(order.id, user.id);
    expect(detail!.trackingNumber).toBe("JNE001");
    expect(detail!.timeline!.map((t) => t.status)).toEqual([
      "PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "COMPLETED",
    ]);
    expect(JSON.stringify(detail)).not.toContain("admin-x");
  });

  it("cancel dari PROCESSING mengembalikan stok", async () => {
    const { order, parfum } = await makeOrder(10, 2);
    await transitionOrder(order.id, "PAID", "admin-x");
    await transitionOrder(order.id, "PROCESSING", "admin-x");
    await transitionOrder(order.id, "CANCELLED", "admin-x");
    const p = await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } });
    expect(p.stock).toBe(10);
  });

  it("email status terkirim sekali per transisi nyata, tidak untuk panggilan idempoten", async () => {
    const { order, user } = await makeOrder();
    await transitionOrder(order.id, "PAID", "admin-x");
    await transitionOrder(order.id, "PAID", "admin-x");
    await transitionOrder(order.id, "PROCESSING", "admin-x");

    const send = vi.mocked(sendOrderStatusEmail);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][0]).toBe(user.email);
    expect(send.mock.calls.map((c) => c[1].status)).toEqual(["PAID", "PROCESSING"]);
  });

  it("kegagalan kirim email tidak menggagalkan transisi", async () => {
    const { order } = await makeOrder();
    vi.mocked(sendOrderStatusEmail).mockRejectedValueOnce(new Error("resend down"));
    const res = await transitionOrder(order.id, "PAID", "admin-x");
    expect(res.status).toBe("PAID");
  });

  it("order POS tidak dikirimi email status", async () => {
    const { order } = await makeOrder();
    await prisma.order.update({ where: { id: order.id }, data: { channel: "POS" } });
    await transitionOrder(order.id, "PAID", "admin-x");
    expect(sendOrderStatusEmail).not.toHaveBeenCalled();
  });
});

describe("POST /api/orders/[id]/receive", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  async function shippedOrder() {
    const ctx = await makeOrder();
    await transitionOrder(ctx.order.id, "PAID", "admin-x");
    await transitionOrder(ctx.order.id, "PROCESSING", "admin-x");
    await transitionOrder(ctx.order.id, "SHIPPED", "admin-x", undefined, { trackingNumber: "JNE001" });
    return ctx;
  }

  it("tanpa sesi → 401", async () => {
    const { order } = await shippedOrder();
    vi.mocked(auth).mockResolvedValue(null as never);
    const res = await receivePost(...receiveRequest(order.id));
    expect(res.status).toBe(401);
  });

  it("bukan pemilik → 404 dan status tidak berubah", async () => {
    const { order } = await shippedOrder();
    const other = await prisma.user.create({ data: { email: "other@test.dev", name: "Other" } });
    vi.mocked(auth).mockResolvedValue({ user: { id: other.id, role: "user" } } as never);
    const res = await receivePost(...receiveRequest(order.id));
    expect(res.status).toBe(404);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("SHIPPED");
  });

  it("status belum SHIPPED → 400", async () => {
    const { order, user } = await makeOrder();
    await transitionOrder(order.id, "PAID", "admin-x");
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, role: "user" } } as never);
    const res = await receivePost(...receiveRequest(order.id));
    expect(res.status).toBe(400);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("PAID");
  });

  it("pemilik + SHIPPED → 200, COMPLETED, history changedBy = pembeli", async () => {
    const { order, user } = await shippedOrder();
    vi.mocked(auth).mockResolvedValue({ user: { id: user.id, role: "user" } } as never);
    const res = await receivePost(...receiveRequest(order.id));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, status: "COMPLETED" });
    const last = await prisma.orderStatusHistory.findFirstOrThrow({
      where: { orderId: order.id },
      orderBy: { createdAt: "desc" },
    });
    expect(last).toMatchObject({ from: "SHIPPED", to: "COMPLETED", changedBy: user.id });

    const again = await receivePost(...receiveRequest(order.id));
    expect(again.status).toBe(400);
  });
});
