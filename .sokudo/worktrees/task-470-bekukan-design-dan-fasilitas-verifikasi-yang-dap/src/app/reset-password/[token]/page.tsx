"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { LogoFull } from "@/components/ui/Logo";
import Button from "@/components/ui/Button";
import { registerSchema } from "@/lib/validation";

const passwordRule = registerSchema.shape.password;

export default function ResetPasswordPage() {
  const router = useRouter();
  const params = useParams();
  const token = params.token as string;

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Password tidak cocok.");
      return;
    }

    const passwordResult = passwordRule.safeParse(password);
    if (!passwordResult.success) {
      setError(passwordResult.error.issues[0]?.message ?? "Password tidak valid.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal reset password.");
      router.push("/login?reset=ok");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal reset password.");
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
            Reset Password
          </h1>
          <p className="text-sm text-text-muted mb-8 text-center">
            Masukin password baru kamu.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-password" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
                Password Baru
              </label>
              <input
                id="reset-password"
                required
                type="password"
                minLength={passwordRule.minLength ?? undefined}
                maxLength={passwordRule.maxLength ?? undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="reset-confirm" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
                Konfirmasi Password
              </label>
              <input
                id="reset-confirm"
                required
                type="password"
                minLength={passwordRule.minLength ?? undefined}
                maxLength={passwordRule.maxLength ?? undefined}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
              />
            </div>

            {error && <p className="text-xs text-danger">{error}</p>}

                <Button variant="primary" className="w-full hover:bg-primary disabled:opacity-40" disabled={loading} type="submit">
                  {loading ? "Menyimpan..." : "Simpan Password Baru"}
                </Button>
          </form>

          <p className="text-xs text-text-muted text-center mt-6">
            <Link href="/login" className="text-primary hover:underline">
              Kembali ke login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
