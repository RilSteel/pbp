"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { sanitizeCallbackUrl } from "@/lib/utils";
import Button from "@/components/ui/Button";

type Props = { callbackUrl?: string };

export default function LoginForm({ callbackUrl }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Email atau password salah.");
        return;
      }

      window.location.href = sanitizeCallbackUrl(callbackUrl);
    } catch {
      setError("Gagal masuk. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="login-email" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
          Email
        </label>
        <input
          id="login-email"
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
        />
      </div>

      <div>
        <label htmlFor="login-password" className="block text-xs uppercase tracking-wider text-text-muted mb-1">
          Password
        </label>
        <input
          id="login-password"
          required
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
        />
      </div>

      {error && <p role="alert" className="text-xs text-danger">{error}</p>}

        <Button variant="primary" className="w-full hover:bg-primary disabled:opacity-40" disabled={loading}>
          {loading ? "Memproses..." : "Masuk dengan Email"}
        </Button>
    </form>
  );
}
