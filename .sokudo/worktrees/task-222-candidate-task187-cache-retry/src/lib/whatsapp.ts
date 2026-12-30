const PLACEHOLDER_NUMBER = "6281234567890";

export function buildWhatsAppLink(parfum: { name: string; brand: string }): string {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || PLACEHOLDER_NUMBER;
  const message = `Halo! Saya tertarik dengan parfum *${parfum.name}* dari ${parfum.brand}. Apakah masih tersedia?`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function isWhatsAppConfigured(): boolean {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  return Boolean(number) && number !== PLACEHOLDER_NUMBER;
}
