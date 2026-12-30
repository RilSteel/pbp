import { Resend } from "resend";
import { getResendApiKey } from "@/lib/env";
import { createLogger } from "@/lib/logger";

const logger = createLogger("contact-email");
const resend = getResendApiKey() ? new Resend(getResendApiKey()) : null;

const FROM = process.env.EMAIL_FROM ?? "Fragrance de la Vie <onboarding@resend.dev>";

export type ContactInput = {
  name: string;
  email: string;
  category: string;
  orderNumber?: string;
  message: string;
};

const CATEGORY_LABEL: Record<string, string> = {
  pesanan: "Pesanan",
  pembayaran: "Pembayaran",
  retur: "Retur atau kerusakan",
  lainnya: "Lainnya",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendContactEmails(input: ContactInput): Promise<void> {
  const to = process.env.CONTACT_RECIPIENT_EMAIL;

  if (!resend || !to) {
    if (process.env.NODE_ENV === "production") {
      logger.error("pesan kontak tidak terkirim: RESEND_API_KEY atau CONTACT_RECIPIENT_EMAIL kosong");
      throw new Error("Layanan email belum dikonfigurasi");
    }
    console.log(`[DEV] pesan kontak dari ${input.email} (${input.category})`);
    return;
  }

  const category = CATEGORY_LABEL[input.category] ?? "Lainnya";
  const name = escapeHtml(input.name);
  const message = escapeHtml(input.message).replaceAll("\n", "<br>");
  const orderLine = input.orderNumber
    ? `<p><strong>Nomor pesanan:</strong> ${escapeHtml(input.orderNumber)}</p>`
    : "";

  await resend.emails.send({
    from: FROM,
    to,
    replyTo: input.email,
    subject: `[Kontak – ${category}] dari ${input.name}`,
    html: `
      <p><strong>Nama:</strong> ${name}</p>
      <p><strong>Email:</strong> ${escapeHtml(input.email)}</p>
      <p><strong>Kategori:</strong> ${category}</p>
      ${orderLine}
      <p><strong>Pesan:</strong></p>
      <p>${message}</p>
    `,
  });

  await resend.emails.send({
    from: FROM,
    to: input.email,
    subject: "Pesan kamu sudah kami terima",
    html: `
      <p>Halo ${name},</p>
      <p>Terima kasih sudah menghubungi Fragrance de la Vie. Pesanmu sudah kami terima dan kami balas maksimal 1×24 jam kerja.</p>
      <p>Kalau ada tambahan informasi, balas email ini saja.</p>
    `,
  });
}