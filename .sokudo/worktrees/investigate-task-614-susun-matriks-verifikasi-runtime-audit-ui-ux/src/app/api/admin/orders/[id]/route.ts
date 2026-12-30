import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { transitionOrder, OrderTransitionError } from "@/lib/order-service";
import { ORDER_STATUSES, normalizeTrackingNumber } from "@/lib/order-status";
import { revalidateCatalog } from "@/lib/revalidate";
import { logSecurityEvent } from "@/lib/security-log";
import { createLogger } from "@/lib/logger";
import type { OrderStatus } from "@prisma/client";
import { sameOriginGuard } from "@/lib/csrf";
import { isAdminRole } from "@/lib/roles";

const logger = createLogger("api/admin/orders/[id]");

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;
  if (!session?.user || !isAdminRole(session.user.role)) {
    return NextResponse.json({ error: "Cuma admin yang bisa ubah status pesanan." }, { status: 403 });
  }

  const { id } = await params;

  const body = await request.json().catch(() => null);
  const status = body?.status as string | undefined;
  if (!status || !ORDER_STATUSES.includes(status as OrderStatus)) {
    return NextResponse.json({ error: "Status pesanan gak valid." }, { status: 400 });
  }

  try {
    const trackingNumber = normalizeTrackingNumber(body?.trackingNumber);
    const order = await transitionOrder(
      id,
      status as OrderStatus,
      session.user.id,
      undefined,
      { trackingNumber, manualPayment: status === "PAID" },
    );
    revalidateCatalog();
    logSecurityEvent("admin", "status order diubah", {
      adminId: session.user.id,
      orderId: id,
      to: status,
    });
    return NextResponse.json({ ok: true, status: order.status });
  } catch (err) {
    if (err instanceof OrderTransitionError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    logger.error("PATCH /api/admin/orders/[id] gagal", {
      orderId: id,
      error: err,
    });
    return NextResponse.json({ error: "Gagal mengubah status pesanan." }, { status: 500 });
  }
}
