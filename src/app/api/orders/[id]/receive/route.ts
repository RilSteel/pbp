import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { transitionOrder, OrderTransitionError } from "@/lib/order-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { createLogger } from "@/lib/logger";
import { sameOriginGuard } from "@/lib/csrf";

const logger = createLogger("api/orders/[id]/receive");

type Props = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Props) {
  const originCheck = sameOriginGuard(request);
  if (originCheck) return originCheck;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Harus login dulu." }, { status: 401 });
  }

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, userId: true, status: true, channel: true },
  });
  if (!order || order.userId !== session.user.id || order.channel !== "ONLINE") {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }
  if (order.status !== "SHIPPED") {
    return NextResponse.json(
      { error: "Pesanan hanya bisa dikonfirmasi diterima setelah berstatus Dikirim." },
      { status: 400 },
    );
  }

  try {
    const updated = await transitionOrder(id, "COMPLETED", session.user.id);
    revalidateCatalog();
    logger.info("Pembeli konfirmasi pesanan diterima", {
      userId: session.user.id,
      orderId: id,
    });
    return NextResponse.json({ ok: true, status: updated.status });
  } catch (err) {
    if (err instanceof OrderTransitionError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    logger.error("POST /api/orders/[id]/receive gagal", { orderId: id, error: err });
    return NextResponse.json({ error: "Gagal mengonfirmasi pesanan." }, { status: 500 });
  }
}
