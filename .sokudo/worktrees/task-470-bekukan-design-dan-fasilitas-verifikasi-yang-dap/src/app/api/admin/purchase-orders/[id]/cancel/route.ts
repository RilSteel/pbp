import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!isAdminRole(session?.user?.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa membatalkan purchase order." }, { status: 403 });
  }

  const { id } = await params;
  const outcome = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string; status: string }[]>`
      SELECT "id", "status" FROM "purchase_orders" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) return { kind: "missing" as const };
    if (locked[0].status !== "DRAFT" && locked[0].status !== "ORDERED") {
      return { kind: "invalid" as const };
    }
    const order = await tx.purchaseOrder.update({
      where: { id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });
    return { kind: "ok" as const, order };
  });

  if (outcome.kind === "missing") return NextResponse.json({ error: "Purchase order gak ketemu." }, { status: 404 });
  if (outcome.kind === "invalid") return NextResponse.json({ error: "PO hanya bisa dibatalkan sebelum penerimaan." }, { status: 409 });
  return NextResponse.json(outcome.order);
}
