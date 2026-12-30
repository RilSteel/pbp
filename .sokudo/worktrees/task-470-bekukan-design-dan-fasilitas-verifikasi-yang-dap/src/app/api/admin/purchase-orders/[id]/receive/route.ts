import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/revalidate";
import { receiveStock } from "@/lib/stock-service";
import { sameOriginGuard } from "@/lib/csrf";
import { parseBody, goodsReceiptCreateSchema } from "@/lib/validation";
import { isAdminRole } from "@/lib/roles";

type RouteContext = { params: Promise<{ id: string }> };

function isUniqueConstraintError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa mencatat penerimaan barang." }, { status: 403 });
  }

  const parsed = await parseBody(request, goodsReceiptCreateSchema);
  if (!parsed.ok) return parsed.response;
  const { id } = await params;

  let outcome;
  try {
    outcome = await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string; status: string; poNumber: string }[]>`
        SELECT "id", "status", "poNumber" FROM "purchase_orders" WHERE "id" = ${id} FOR UPDATE
      `;
      if (locked.length === 0) return { kind: "missing" as const };

      const replay = await tx.goodsReceipt.findUnique({
        where: { requestId: parsed.data.requestId },
        include: { items: true },
      });
      if (replay) {
        return replay.purchaseOrderId === id
          ? { kind: "replay" as const, receipt: replay }
          : { kind: "request-conflict" as const };
      }

      if (locked[0].status !== "ORDERED" && locked[0].status !== "PARTIALLY_RECEIVED") {
        return { kind: "invalid-status" as const };
      }

      const requestedIds = parsed.data.items.map((item) => item.purchaseOrderItemId);
      const poItems = await tx.purchaseOrderItem.findMany({
        where: { id: { in: requestedIds } },
        select: { id: true, purchaseOrderId: true, parfumId: true, parfumName: true, qtyOrdered: true, qtyReceived: true },
      });
      const itemById = new Map(poItems.map((item) => [item.id, item]));
      if (poItems.length !== requestedIds.length || poItems.some((item) => item.purchaseOrderId !== id)) {
        return { kind: "item-missing" as const };
      }

      for (const requested of parsed.data.items) {
        const item = itemById.get(requested.purchaseOrderItemId)!;
        if (requested.qty > item.qtyOrdered - item.qtyReceived) return { kind: "over-receive" as const };
        if (!item.parfumId) return { kind: "parfum-missing" as const };
      }

      const receipt = await tx.goodsReceipt.create({
        data: {
          purchaseOrderId: id,
          requestId: parsed.data.requestId,
          note: parsed.data.note ?? null,
          createdBy: session.user.id,
          items: { create: parsed.data.items },
        },
        include: { items: true },
      });

      for (const requested of [...parsed.data.items].sort((a, b) => {
        const parfumA = itemById.get(a.purchaseOrderItemId)!.parfumId!;
        const parfumB = itemById.get(b.purchaseOrderItemId)!.parfumId!;
        return parfumA.localeCompare(parfumB);
      })) {
        const item = itemById.get(requested.purchaseOrderItemId)!;
        await tx.purchaseOrderItem.update({
          where: { id: item.id },
          data: { qtyReceived: { increment: requested.qty } },
        });
        await receiveStock(tx, item.parfumId!, requested.qty, locked[0].poNumber, receipt.id, session.user.id);
      }

      const allItems = await tx.purchaseOrderItem.findMany({ where: { purchaseOrderId: id } });
      const fullyReceived = allItems.every((item) => item.qtyReceived >= item.qtyOrdered);
      const order = await tx.purchaseOrder.update({
        where: { id },
        data: { status: fullyReceived ? "RECEIVED" : "PARTIALLY_RECEIVED" },
      });
      return { kind: "created" as const, receipt, order };
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    const replay = await prisma.goodsReceipt.findUnique({
      where: { requestId: parsed.data.requestId },
      include: { items: true },
    });
    if (replay?.purchaseOrderId === id) outcome = { kind: "replay" as const, receipt: replay };
    else if (replay) outcome = { kind: "request-conflict" as const };
    else throw error;
  }

  if (outcome.kind === "missing") return NextResponse.json({ error: "Purchase order gak ketemu." }, { status: 404 });
  if (outcome.kind === "request-conflict") return NextResponse.json({ error: "requestId sudah dipakai penerimaan lain." }, { status: 409 });
  if (outcome.kind === "invalid-status") return NextResponse.json({ error: "Penerimaan hanya bisa dicatat untuk PO yang sudah dipesan." }, { status: 409 });
  if (outcome.kind === "item-missing") return NextResponse.json({ error: "Item PO tidak ditemukan pada purchase order ini." }, { status: 400 });
  if (outcome.kind === "over-receive") return NextResponse.json({ error: "Jumlah penerimaan melebihi sisa jumlah PO." }, { status: 400 });
  if (outcome.kind === "parfum-missing") return NextResponse.json({ error: "Parfum item ini sudah dihapus; stok tidak dapat ditambahkan." }, { status: 409 });
  if (outcome.kind === "created") {
    revalidateCatalog();
    return NextResponse.json({ ...outcome.receipt, purchaseOrderStatus: outcome.order.status }, { status: 201 });
  }
  return NextResponse.json({ ...outcome.receipt, replayed: true }, { status: 200 });
}
