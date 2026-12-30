"use server";

import { sendContactEmails } from "@/lib/contact-email";

export type ContactState = {
  ok: boolean;
  message?: string;
  errors?: Partial<Record<"name" | "email" | "category" | "message" | "consent", string>>;
};

const CATEGORIES = ["pesanan", "pembayaran", "retur", "lainnya"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_MESSAGE = 1000;

export async function submitContact(
  _prev: ContactState,
  formData: FormData
): Promise<ContactState> {
  if (String(formData.get("website") ?? "") !== "") {
    return { ok: true, message: "Pesan kamu sudah kami terima." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const orderNumber = String(formData.get("orderNumber") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const consent = formData.get("consent") === "on";

  const errors: NonNullable<ContactState["errors"]> = {};
  if (name.length < 2 || name.length > 80) errors.name = "Nama harus 2 sampai 80 karakter.";
  if (!EMAIL_RE.test(email) || email.length > 120) errors.email = "Masukkan alamat email yang valid.";
  if (!CATEGORIES.includes(category)) errors.category = "Pilih kategori pertanyaan.";
  if (message.length < 10) errors.message = "Pesan minimal 10 karakter.";
  if (message.length > MAX_MESSAGE) errors.message = `Pesan maksimal ${MAX_MESSAGE} karakter.`;
  if (!consent) errors.consent = "Kamu perlu menyetujui penggunaan data untuk membalas pesan ini.";

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, message: "Periksa kembali isian yang ditandai." };
  }

  try {
    await sendContactEmails({
      name,
      email,
      category,
      orderNumber: orderNumber || undefined,
      message,
    });
  } catch {
    return {
      ok: false,
      message: "Pesan belum terkirim. Coba lagi, atau hubungi kami lewat WhatsApp.",
    };
  }

  return {
    ok: true,
    message: "Pesan kamu sudah kami terima. Kami balas maksimal 1×24 jam kerja.",
  };
}