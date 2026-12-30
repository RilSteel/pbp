"use client";

import { useActionState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { submitContact, type ContactState } from "@/app/(storefront)/kontak/actions";

const initial: ContactState = { ok: false };

const inputClass =
  "w-full min-h-11 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-heading placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-[invalid=true]:border-danger";

const labelClass = "block text-sm font-medium text-heading mb-1.5";
const errorClass = "mt-1.5 text-xs text-danger";
const hintClass = "mt-1.5 text-xs text-text-muted";

export default function ContactForm() {
  const [state, action, pending] = useActionState(submitContact, initial);

  if (state.ok) {
    return (
      <div role="status" className="rounded-2xl border border-border bg-background p-6">
        <p className="font-cormorant text-2xl font-light text-heading">Terima kasih</p>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">{state.message}</p>
      </div>
    );
  }

  const err = state.errors ?? {};

  return (
    <form action={action} noValidate className="space-y-6 rounded-2xl border border-border bg-background p-6">
      {state.message && !state.ok && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {state.message}
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={labelClass}>Nama lengkap</label>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            required
            maxLength={80}
            aria-invalid={Boolean(err.name)}
            aria-describedby={err.name ? "contact-name-error" : undefined}
            className={inputClass}
          />
          {err.name && <p id="contact-name-error" className={errorClass}>{err.name}</p>}
        </div>

        <div>
          <label htmlFor="contact-email" className={labelClass}>Email</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(err.email)}
            aria-describedby={err.email ? "contact-email-error" : "contact-email-hint"}
            className={inputClass}
          />
          {err.email
            ? <p id="contact-email-error" className={errorClass}>{err.email}</p>
            : <p id="contact-email-hint" className={hintClass}>Kami membalas ke alamat ini.</p>}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="contact-category" className={labelClass}>Kategori</label>
          <select
            id="contact-category"
            name="category"
            defaultValue=""
            required
            aria-invalid={Boolean(err.category)}
            aria-describedby={err.category ? "contact-category-error" : undefined}
            className={inputClass}
          >
            <option value="" disabled>Pilih kategori</option>
            <option value="pesanan">Pesanan</option>
            <option value="pembayaran">Pembayaran</option>
            <option value="retur">Retur atau kerusakan</option>
            <option value="lainnya">Lainnya</option>
          </select>
          {err.category && <p id="contact-category-error" className={errorClass}>{err.category}</p>}
        </div>

        <div>
          <label htmlFor="contact-order" className={labelClass}>
            Nomor pesanan <span className="font-normal text-text-muted">(opsional)</span>
          </label>
          <input
            id="contact-order"
            name="orderNumber"
            className={inputClass}
            aria-describedby="contact-order-hint"
          />
          <p id="contact-order-hint" className={hintClass}>
            Bisa dilihat di halaman Pesanan pada akunmu.
          </p>
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className={labelClass}>Pesan</label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          maxLength={1000}
          aria-invalid={Boolean(err.message)}
          aria-describedby={err.message ? "contact-message-error" : undefined}
          className={`${inputClass} min-h-32 py-3`}
        />
        {err.message && <p id="contact-message-error" className={errorClass}>{err.message}</p>}
      </div>

      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="contact-website">Jangan isi kolom ini</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label className="flex min-h-11 items-start gap-3 text-sm text-text-muted">
          <input
            type="checkbox"
            name="consent"
            aria-invalid={Boolean(err.consent)}
            aria-describedby={err.consent ? "contact-consent-error" : undefined}
            className="mt-1 h-4 w-4 accent-primary"
          />
          <span>
            Saya setuju data yang saya isi dipakai untuk membalas pesan ini, sesuai{" "}
            <Link href="/kebijakan/privasi" className="text-primary underline underline-offset-4">
              Kebijakan Privasi
            </Link>
            .
          </span>
        </label>
        {err.consent && <p id="contact-consent-error" className={errorClass}>{err.consent}</p>}
      </div>

      <Button type="submit" variant="primary" isLoading={pending} disabled={pending} className="min-h-11 w-full md:w-auto">
        {pending ? "Mengirim..." : "Kirim pesan"}
      </Button>
    </form>
  );
}