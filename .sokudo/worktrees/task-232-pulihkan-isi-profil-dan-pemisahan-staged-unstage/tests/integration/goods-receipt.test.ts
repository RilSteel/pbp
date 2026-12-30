import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { POST as receivePost } from "@/app/api/admin/purchase-orders/[id]/receive/route";
import { POST as cancelPost } from "@/app/api/admin/purchase-orders/[id]/cancel/route";
import { prisma } from "@/lib/prisma";
import { assertLedgerInvariant, resetDb, seedProduct, unique } from "../helpers/db";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: vi.fn() }));

function request(body: unknown) {
  return new NextRequest("http://localhost/api/admin/purchase-orders/po/receive", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

async function makeOrderedPurchaseOrder(qtyOrdered = 5) {
  const { user, parfum } = await seedProduct({ stock: 2, quantity: 0 });
  const supplier = await prisma.supplier.create({ data: { name: unique("supplier") } });
  const order = await prisma.purchaseOrder.create({
    data: {
      poNumber: `PO-20261005-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      supplierId: supplier.id,
      createdBy: user.id,
      status: "ORDERED",
      items: {
        create: { parfumId: parfum.id, parfumName: parfum.name, qtyOrdered, unitCost: 55000 },
      },
    },
    include: { items: true },
  });
  vi.mocked(auth).mockResolvedValue({ user: { id: user.id, role: "admin" } } as never);
  return { user, parfum, order, item: order.items[0] };
}

describe("goods receipt API", () => {
  beforeEach(async () => resetDb());
  afterEach(() => vi.clearAllMocks());

  it("receives partially, then fully, and updates the stock ledger", async () => {
    const { user, parfum, order, item } = await makeOrderedPurchaseOrder();
    const partial = await receivePost(request({
      requestId: unique("receive-partial"),
      note: "Kiriman pertama",
      items: [{ purchaseOrderItemId: item.id, qty: 2 }],
    }), context(order.id));
    expect(partial.status).toBe(201);
    expect(await partial.json()).toMatchObject({ purchaseOrderStatus: "PARTIALLY_RECEIVED" });
    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).toMatchObject({ stock: 4 });
    expect((await prisma.purchaseOrderItem.findUniqueOrThrow({ where: { id: item.id } })).qtyReceived).toBe(2);

    const final = await receivePost(request({
      requestId: unique("receive-final"),
      items: [{ purchaseOrderItemId: item.id, qty: 3 }],
    }), context(order.id));
    expect(final.status).toBe(201);
    expect(await final.json()).toMatchObject({ purchaseOrderStatus: "RECEIVED" });
    expect((await prisma.purchaseOrder.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("RECEIVED");
    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).toMatchObject({ stock: 7 });

    const movements = await prisma.stockMovement.findMany({ where: { parfumId: parfum.id, type: "PO_RECEIPT" } });
    expect(movements).toHaveLength(2);
    expect(movements).toEqual(expect.arrayContaining([
      expect.objectContaining({ delta: 2, stockAfter: 4, reason: `Penerimaan PO ${order.poNumber}`, createdBy: user.id }),
      expect.objectContaining({ delta: 3, stockAfter: 7, reason: `Penerimaan PO ${order.poNumber}`, createdBy: user.id }),
    ]));
    await assertLedgerInvariant(parfum.id);
  });

  it("rejects over-receipt and cancellation after any receipt", async () => {
    const { parfum, order, item } = await makeOrderedPurchaseOrder(3);
    const tooMany = await receivePost(request({
      requestId: unique("receive-over"),
      items: [{ purchaseOrderItemId: item.id, qty: 4 }],
    }), context(order.id));
    expect(tooMany.status).toBe(400);
    expect(await prisma.goodsReceipt.count()).toBe(0);
    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).toMatchObject({ stock: 2 });

    const partial = await receivePost(request({
      requestId: unique("receive-one"),
      items: [{ purchaseOrderItemId: item.id, qty: 1 }],
    }), context(order.id));
    expect(partial.status).toBe(201);
    expect((await cancelPost(request({}), context(order.id))).status).toBe(409);
    expect(await prisma.purchaseOrder.count({ where: { id: order.id, status: "PARTIALLY_RECEIVED" } })).toBe(1);
    await assertLedgerInvariant(parfum.id);
  });

  it("replays the same requestId once, including concurrent deliveries", async () => {
    const { parfum, order, item } = await makeOrderedPurchaseOrder();
    const body = {
      requestId: unique("receive-race"),
      items: [{ purchaseOrderItemId: item.id, qty: 3 }],
    };
    const responses = await Promise.all([
      receivePost(request(body), context(order.id)),
      receivePost(request(body), context(order.id)),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 201]);
    const receiptBodies = await Promise.all(responses.map((response) => response.json()));
    expect(receiptBodies[0].id).toBe(receiptBodies[1].id);
    expect(await prisma.goodsReceipt.count({ where: { requestId: body.requestId } })).toBe(1);
    expect(await prisma.stockMovement.count({ where: { goodsReceiptId: receiptBodies[0].id } })).toBe(1);
    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).toMatchObject({ stock: 5 });
    expect((await prisma.purchaseOrderItem.findUniqueOrThrow({ where: { id: item.id } })).qtyReceived).toBe(3);
    await assertLedgerInvariant(parfum.id);
  });

  it.each([
    { label: "tanpa sesi", session: null },
    { label: "role user", session: { user: { id: "user-1", role: "user" } } },
  ])("blocks $label without changing stock", async ({ session }) => {
    const { parfum, order, item } = await makeOrderedPurchaseOrder();
    vi.mocked(auth).mockResolvedValue(session as never);
    const response = await receivePost(request({
      requestId: unique("unauthorized"),
      items: [{ purchaseOrderItemId: item.id, qty: 1 }],
    }), context(order.id));
    expect(response.status).toBe(403);
    expect(await prisma.goodsReceipt.count()).toBe(0);
    expect(await prisma.parfum.findUniqueOrThrow({ where: { id: parfum.id } })).toMatchObject({ stock: 2 });
  });
});
