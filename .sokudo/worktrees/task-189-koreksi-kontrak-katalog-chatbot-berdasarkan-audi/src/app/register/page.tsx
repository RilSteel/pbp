"use client";

import { useState } from "react";
import Link from "next/link";
import { LogoFull } from "@/components/ui/Logo";
import Button from "@/components/ui/Button";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Password tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal mendaftar.");
      setSuccess("Pendaftaran diterima. Kalau email kamu baru, langsung aja masuk; kalau sudah terdaftar, pakai akun lama.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mendaftar.");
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
          <h1 className="font-cormorant text-2xl font-light text-heading mb-2 text-center">
            Daftar Akun Baru
          </h1>
          <p className="text-sm text-text-muted mb-8 text-center">
            Buat akun untuk belanja dan simpan parfum favoritmu.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="register-name" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
                Nama
              </label>
              <input
                id="register-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="register-email" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
                Email
              </label>
              <input
                id="register-email"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="register-password" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
                Password
              </label>
              <input
                id="register-password"
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="register-confirm" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
                Konfirmasi Password
              </label>
              <input
                id="register-confirm"
                required
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-danger">{error}</p>
            )}
            {success && (
              <p role="status" className="text-xs text-primary">{success}</p>
            )}

            <Button variant="primary" className="w-full hover:bg-primary disabled:opacity-40" disabled={loading} type="submit">
              {loading ? "Mendaftarkan..." : "Daftar"}
            </Button>
          </form>

          <p className="text-xs text-text-muted text-center mt-6">
            Sudah punya akun?{" "}
            <Link href="/login" className="text-primary hover:underline">
              Masuk
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
