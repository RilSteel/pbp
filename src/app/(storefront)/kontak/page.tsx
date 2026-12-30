import type { Metadata } from "next";
import { MessageCircle, Mail, Clock } from "lucide-react";
import ContactForm from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Kontak",
  description: "Hubungi Fragrance de la Vie untuk pertanyaan pesanan, pembayaran, retur, dan produk.",
};

const SERVICE_HOURS = "Senin sampai Sabtu, 09.00 sampai 17.00 WIB";

export default function KontakPage() {
  const waNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const waHref = waNumber ? `https://wa.me/${waNumber}` : undefined;
  const publicEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

  return (
    <main className="mx-auto max-w-4xl px-4 pb-20 pt-28 md:px-8 lg:px-12">
      <header className="mb-10">
        <h1 className="font-cormorant text-4xl font-light text-heading">Kontak</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-muted">
          Pertanyaan tentang pesanan, pembayaran, retur, atau produk bisa kamu kirim lewat WhatsApp
          untuk jawaban tercepat, atau lewat form di bawah.
        </p>
      </header>

      <section aria-labelledby="channels-heading" className="mb-12">
        <h2 id="channels-heading" className="sr-only">Kanal layanan</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          <li className="rounded-2xl border border-border bg-background p-5">
            <MessageCircle size={20} aria-hidden="true" className="text-success" />
            <p className="mt-3 text-sm font-medium text-heading">WhatsApp</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">Tercepat untuk pertanyaan singkat.</p>
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
              >
                Chat sekarang
              </a>
            ) : null}
          </li>

          <li className="rounded-2xl border border-border bg-background p-5">
            <Mail size={20} aria-hidden="true" className="text-primary" />
            <p className="mt-3 text-sm font-medium text-heading">Email</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">Untuk pertanyaan yang perlu lampiran.</p>
            {publicEmail ? (
              <a
                href={`mailto:${publicEmail}`}
                className="mt-4 inline-flex min-h-11 items-center break-all text-sm font-medium text-primary underline underline-offset-4"
              >
                {publicEmail}
              </a>
            ) : null}
          </li>

          <li className="rounded-2xl border border-border bg-background p-5">
            <Clock size={20} aria-hidden="true" className="text-text-muted" />
            <p className="mt-3 text-sm font-medium text-heading">Jam layanan</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">{SERVICE_HOURS}</p>
            <p className="mt-2 text-xs leading-relaxed text-text-muted">Balasan maksimal 1×24 jam kerja.</p>
          </li>
        </ul>
      </section>

      <section aria-labelledby="form-heading">
        <h2 id="form-heading" className="font-cormorant text-2xl font-light text-heading mb-4">
          Kirim pesan
        </h2>
        <ContactForm />
      </section>
    </main>
  );
}