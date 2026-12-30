"use client";

import { useState } from "react";
import Link from "next/link";
import { LogoFull } from "@/components/ui/Logo";
import Button from "@/components/ui/Button";

export default function LupaPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal.");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-6">
      <div className="max-w-sm w-full">
        <Link
          href="/"
          className="no-underline block text-center mb-10"
        >
          <LogoFull className="h-12 w-auto object-contain mx-auto" />
        </Link>

        <div className="bg-background border border-border rounded-2xl px-8 py-10">
          {sent ? (
            <>
              <h1 className="font-cormorant text-2xl font-light text-heading mb-2 text-center">
                Cek Email Kamu
              </h1>
              <p className="text-sm text-text-muted text-center">
                Kalau email terdaftar, kami udah kirim link reset password ke{" "}
                <strong className="text-heading">{email}</strong>.
              </p>
              <p className="text-xs text-text-muted text-center mt-6">
                <Link href="/login" className="text-primary hover:underline">
                  Kembali ke login
                </Link>
              </p>
            </>
          ) : (
            <>
              <h1 className="font-cormorant text-2xl font-light text-heading mb-2 text-center">
                Lupa Password
              </h1>
              <p className="text-sm text-text-muted mb-8 text-center">
                Masukin email kamu, kami kirim link buat reset password.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="forgot-email" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
                    Email
                  </label>
                  <input
                    id="forgot-email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                {error && <p className="text-xs text-danger">{error}</p>}

                <Button variant="primary" className="w-full hover:bg-primary disabled:opacity-40" disabled={loading} type="submit">
                  {loading ? "Mengirim..." : "Kirim Link Reset"}
                </Button>
              </form>

              <p className="text-xs text-text-muted text-center mt-6">
                <Link href="/login" className="text-primary hover:underline">
                  Kembali ke login
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
