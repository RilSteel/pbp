import { Resend } from "resend";
import type { OrderDetailResponse } from "@/lib/api-types";
import { createLogger } from "@/lib/logger";
import { getAppUrl, getResendApiKey } from "@/lib/env";

const logger = createLogger("email");

const resend = getResendApiKey() ? new Resend(getResendApiKey()) : null;

function logFallback(feature: string, email: string): void {
  if (process.env.NODE_ENV === "production") {
    logger.error(`email tidak terkirim: RESEND_API_KEY kosong di production (${feature})`, {
      email,
      hint: "Set RESEND_API_KEY di env production — server seharusnya menolak start tanpa ini.",
    });
    return;
  }
  console.log(`[DEV] ${feature} email untuk ${email}`);
}

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendPasswordResetEmail(
  email: string,
  resetLink: string,
): Promise<void> {
  if (!resend) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `[DEV] Password reset link for ${email}: ${resetLink}`,
      );
    } else {
      logFallback("password-reset", email);
    }
    return;
  }

  const from =
    process.env.RESEND_FROM ?? "Fhreiz Fragrance <noreply@fhreizfragrance.com>";

  await resend.emails.send({
    from,
    to: email,
    subject: "Reset Password — Fhreiz Fragrance",
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;">
        <h1 style="font-size:24px;color:#3e2c1b;">Fhreiz Fragrance</h1>
        <p style="color:#6b5a48;">Klik tombol di bawah buat reset password kamu:</p>
        <a href="${resetLink}" style="display:inline-block;background:#3e2c1b;color:#faf6f0;padding:12px 28px;border-radius:999px;text-decoration:none;font-size:14px;margin:16px 0;">
          Reset Password
        </a>
        <p style="color:#6b5a48;font-size:12px;">Link ini berlaku 1 jam. Kalau kamu gak minta reset, abaikan email ini.</p>
      </div>
    `,
  });
}

export type OrderEmailSnap = {
  snapPayUrl: string;
  snapExpiry: string;
};

export function buildOrderEmailHtml(
  order: OrderDetailResponse,
  snap?: OrderEmailSnap | null
): string {
  const itemsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0;color:#3e2c1b;">${escapeHtml(item.parfumName)} × ${item.quantity}</td>
        <td style="padding:8px 0;text-align:right;color:#3e2c1b;">${formatRupiah(item.priceAtOrder * item.quantity)}</td>
      </tr>`
    )
    .join("");

  const appUrl = getAppUrl();
  const method = (order.paymentMethod ?? "").toLowerCase();
  let paymentInstruction: string;
  let ctaUrl = `${appUrl}/orders/${order.id}`;
  let ctaLabel = "Lihat Pesanan";
  if (method === "midtrans") {
    const payUrl = snap?.snapPayUrl ?? `${appUrl}/orders/${order.id}`;
    const expiry = snap?.snapExpiry
      ? ` sebelum ${escapeHtml(snap.snapExpiry)}`
      : "";
    paymentInstruction =
      `Pesanan menunggu pembayaran via Midtrans${expiry}. ` +
      `Selesaikan pembayaran melalui tautan berikut:`;
    ctaUrl = payUrl;
    ctaLabel = "Bayar Sekarang";
  } else if (method === "cash") {
    paymentInstruction =
      "Pembayaran manual via WhatsApp dalam <strong>24 jam</strong> — lewat dari itu pesanan dibatalkan otomatis.";
  } else {
    paymentInstruction =
      "Pesananmu sudah masuk dan sedang diproses. Cek status terbaru di halaman pesanan.";
  }

  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;">
      <h1 style="font-size:24px;color:#3e2c1b;">Fhreiz Fragrance</h1>
      <p style="color:#6b5a48;">Halo ${escapeHtml(order.recipientName || "Pelanggan")}, pesananmu sudah masuk! 🎉</p>
      <p style="color:#6b5a48;">Nomor pesanan: <strong>${order.id.slice(0, 8).toUpperCase()}</strong></p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        ${itemsHtml}
        <tr>
          <td style="padding:8px 0;border-top:1px solid #e5d9cc;font-weight:bold;color:#3e2c1b;">Total</td>
          <td style="padding:8px 0;border-top:1px solid #e5d9cc;text-align:right;font-weight:bold;color:#3e2c1b;">${formatRupiah(order.total)}</td>
        </tr>
      </table>
      <p style="color:#6b5a48;">${paymentInstruction}</p>
      <a href="${ctaUrl}" style="display:inline-block;background:#3e2c1b;color:#faf6f0;padding:12px 28px;border-radius:999px;text-decoration:none;font-size:14px;margin:16px 0;">
        ${ctaLabel}
      </a>
    </div>
  `;
  return html;
}

export async function sendOrderConfirmationEmail(
  email: string,
  order: OrderDetailResponse,
  snap?: OrderEmailSnap | null,
): Promise<void> {
  const html = buildOrderEmailHtml(order, snap);

  if (!resend) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[DEV] Order confirmation email for ${email} (order ${order.id})`);
    } else {
      logFallback("order-confirmation", email);
    }
    return;
  }

  const from =
    process.env.RESEND_FROM ?? "Fhreiz Fragrance <noreply@fhreizfragrance.com>";

  await resend.emails.send({
    from,
    to: email,
    subject: `Pesanan ${order.id.slice(0, 8).toUpperCase()} diterima — Fhreiz Fragrance`,
    html,
  });
}
