"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { changePasswordSchema, registerSchema } from "@/lib/validation";

export default function ChangePasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError(null);
    setSaved(false);
    const form = event.currentTarget;
    const values = new FormData(form);
    const parsed = changePasswordSchema.safeParse({
      currentPassword: values.get("currentPassword"),
      newPassword: values.get("newPassword"),
      confirmPassword: values.get("confirmPassword"),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Isian password tidak valid.");
      return;
    }

    submitting.current = true;
    setLoading(true);
    try {
      const response = await fetch("/api/profile/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
          ? data.error : "Gagal mengubah password. Coba lagi.";
        setError(message);
        return;
      }
      if (!data || typeof data !== "object" || !("ok" in data) || data.ok !== true) {
        setError("Respons server tidak valid. Silakan masuk kembali untuk memeriksa perubahan.");
        return;
      }
      form.reset();
      setSaved(true);
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi dan coba lagi.");
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="change-password-heading" className="mt-8">
      <h2 id="change-password-heading" className="font-cormorant text-2xl font-light text-heading mb-4">Ubah Password</h2>
      {!hasPassword ? (
        <p className="text-sm text-text-muted">Akun ini belum memiliki password. Password tidak dapat diubah melalui fitur ini.</p>
      ) : <form onSubmit={handleSubmit} className="bg-background border border-border rounded-2xl p-6 space-y-5" aria-busy={loading}>
        <p id="password-rules" className="text-sm text-text-muted">Password baru harus 8 sampai 72 karakter. Spasi ikut dihitung.</p>
        {([
          ["currentPassword", "Password lama", "current-password"],
          ["newPassword", "Password baru", "new-password"],
          ["confirmPassword", "Konfirmasi password baru", "new-password"],
        ] as const).map(([name, label, autoComplete]) => (
          <div key={name}>
            <label htmlFor={name} className="block text-sm text-heading mb-1">{label}</label>
            <input
              id={name} name={name} type="password" autoComplete={autoComplete} required disabled={loading}
              minLength={name === "currentPassword" ? 1 : registerSchema.shape.password.minLength ?? undefined}
              maxLength={name === "currentPassword" ? undefined : registerSchema.shape.password.maxLength ?? undefined}
              aria-describedby="password-rules"
              className="w-full border border-border rounded-lg bg-background px-3 py-2 text-sm text-heading focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        ))}
        <Button type="submit" disabled={loading}>{loading ? "Menyimpan..." : "Ubah Password"}</Button>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {saved && <p role="status" className="text-sm text-heading">Password berhasil diubah. Silakan masuk kembali dengan password baru. Sesi lama berakhir saat pemeriksaan sesi berikutnya.</p>}
      </form>}
    </section>
  );
}
