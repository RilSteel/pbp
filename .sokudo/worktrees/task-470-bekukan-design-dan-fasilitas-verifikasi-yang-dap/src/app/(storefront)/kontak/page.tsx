import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Hubungi Fragrance de la Vie untuk pertanyaan pesanan dan produk.",
};

export default function KontakPage() {
  const waNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const waHref = waNumber
    ? `https://wa.me/${waNumber}`
    : "https://wa.me/6281234567890";

  return (
    <>
      <main className="pt-28 pb-20 px-4 md:px-8 lg:px-12 max-w-3xl mx-auto">
        <h1 className="font-cormorant text-4xl font-light text-heading mb-4">
          Kontak
        </h1>
        <p className="text-sm text-text-muted leading-relaxed mb-8">
          Kalau ada pertanyaan soal pesanan, ketersediaan produk, atau hal
          lainnya, hubungi kami lewat WhatsApp.
        </p>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-success text-white dark:text-background px-8 py-3.5 text-sm font-medium rounded-full no-underline hover:brightness-95 transition-all duration-200"
        >
          <MessageCircle size={16} />
          Chat via WhatsApp
        </a>
      </main>
    </>
  );
}