import { NextRequest, NextResponse } from "next/server";
import { processMidtransNotification } from "@/lib/order-service";
import { notifyOrderStatusChange } from "@/lib/order-notifications";
import {
  verifySignature,
  MidtransConfigError,
} from "@/lib/midtrans-service";
import { parseBody, webhookSchema } from "@/lib/validation";
import { createLogger } from "@/lib/logger";

const logger = createLogger("api/webhook/midtrans");

export async function POST(request: NextRequest) {
  let rawText = "";
  try {
    rawText = await request.clone().text();
  } catch {
    rawText = "";
  }

  let gross_amount_raw = "";
  try {
    const rawVal = (JSON.parse(rawText) as { gross_amount?: unknown })
      .gross_amount;
    if (typeof rawVal === "string") gross_amount_raw = rawVal;
  } catch {
    gross_amount_raw = "";
  }

  const parsed = await parseBody(request, webhookSchema);
  if (!parsed.ok) {
    const detail = await parsed.response
      .json()
      .catch(() => ({ error: "Payload webhook tidak valid." }));
    logger.warn("Webhook Midtrans payload tidak valid", {});
    return NextResponse.json(detail, { status: 200 });
  }
  const {
    order_id: orderId,
    status_code: statusCode,
    signature_key: signatureKey,
    transaction_id: transactionId,
    transaction_status: transactionStatus,
  } = parsed.data;

  let valid: boolean;
  try {
    valid = verifySignature(orderId, statusCode, gross_amount_raw, signatureKey);
  } catch (err) {
    if (err instanceof MidtransConfigError) {
      logger.error("Webhook Midtrans gagal: MIDTRANS_SERVER_KEY belum di-set", {
        orderId,
      });
      return NextResponse.json(
        { error: "Konfigurasi pembayaran belum tersedia." },
        { status: 500 }
      );
    }
    throw err;
  }
  if (!valid) {
    logger.warn("Webhook Midtrans signature tidak valid (401)", { orderId });
    return NextResponse.json({ error: "Invalid signature" }, { status: 200 });
  }

  try {
    const result = await processMidtransNotification({
      orderId,
      midtransTransactionId: transactionId,
      transactionStatus,
      fraudStatus: parsed.data.fraud_status,
      grossAmount: parsed.data.gross_amount,
    });

    switch (result.outcome) {
      case "capture-not-accepted":
        return NextResponse.json(
          { error: "Capture belum diterima: fraud_status harus accept." },
          { status: 200 },
        );
      case "not-found":
        logger.warn("Webhook Midtrans untuk order tidak ditemukan", { orderId });
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      case "final-noop":
        return NextResponse.json(
          { error: "Order sudah final dan tidak bisa diubah." },
          { status: 200 },
        );
      case "gross-mismatch":
        return NextResponse.json(
          { error: "Nominal pembayaran tidak sesuai." },
          { status: 200 },
        );
      case "empty-order":
        return NextResponse.json(
          { error: "Order tanpa item tidak bisa dibayar." },
          { status: 500 },
        );
      case "duplicate":
        return NextResponse.json(
          { error: "duplicate notification" },
          { status: 200 },
        );
      case "illegal-transition":
        return NextResponse.json(
          {
            error: `Gak bisa ubah status pesanan dari ${result.from} ke ${result.to}.`,
          },
          { status: 200 },
        );
      case "applied":
        await notifyOrderStatusChange(orderId);
        return new NextResponse("OK", {
          status: 200,
          headers: { "Content-Type": "text/plain" },
        });
      case "recorded":
        return new NextResponse("OK", {
          status: 200,
          headers: { "Content-Type": "text/plain" },
        });
    }
  } catch (err) {
    logger.error("Webhook Midtrans gagal diproses", {
      orderId,
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Gagal memverifikasi pembayaran. Coba lagi." },
      { status: 500 },
    );
  }
}
