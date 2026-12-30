import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseBody, stockAdjustSchema } from "@/lib/validation";
import { adjustStock, StockError } from "@/lib/stock-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { logSecurityEvent } from "@/lib/security-log";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa menyesuaikan stok." }, { status: 403 });
  }

  const { id } = await params;

  const parsed = await parseBody(request, stockAdjustSchema);
  if (!parsed.ok) return parsed.response;

  const existing = await prisma.parfum.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Parfum gak ketemu." }, { status: 404 });
  }

  const { mode, delta, targetStock, reason } = parsed.data;
  const input =
    mode === "delta"
      ? { delta: delta as number }
      : { targetStock: targetStock as number };

  try {
    const { stockAfter, movement } = await prisma.$transaction(async (tx) => {
      const result = await adjustStock(tx, id, input, {
        reason,
        createdBy: session.user.id,
      });
      const created = await tx.stockMovement.findFirst({
        where: { parfumId: id },
        orderBy: { seq: "desc" },
      });
      return { stockAfter: result.stockAfter, movement: created };
    });

    revalidateCatalog();
    logSecurityEvent("admin", "stok disesuaikan", {
      adminId: session.user.id,
      parfumId: id,
      delta: movement?.delta ?? null,
      stockAfter,
      reason,
    });
    return NextResponse.json({ stock: stockAfter, movement });
  } catch (err) {
    if (err instanceof StockError) {
      if (err.message.includes("tidak ditemukan")) {
        return NextResponse.json({ error: "Parfum gak ketemu." }, { status: 404 });
      }
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Gagal menyesuaikan stok." }, { status: 500 });
  }
}
