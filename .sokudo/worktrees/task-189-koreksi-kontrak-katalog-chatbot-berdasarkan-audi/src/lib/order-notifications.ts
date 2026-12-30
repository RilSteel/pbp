import { prisma } from "@/lib/prisma";
import { createLogger } from "@/lib/logger";
import { sendOrderStatusEmail } from "@/lib/email";

const logger = createLogger("order-notifications");

export async function notifyOrderStatusChange(orderId: string): Promise<void> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        status: true,
        channel: true,
        userEmailSnapshot: true,
        recipientName: true,
        courier: true,
        service: true,
        trackingNumber: true,
        cancelReason: true,
      },
    });
    if (!order || order.channel !== "ONLINE" || !order.userEmailSnapshot) return;
    await sendOrderStatusEmail(order.userEmailSnapshot, order);
  } catch (err) {
    logger.error("Gagal kirim email status pesanan", {
      orderId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
