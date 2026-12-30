import { redirect } from "next/navigation";
import Link from "next/link";
import { LogoFull } from "@/components/ui/Logo";
import { auth } from "@/auth";
import LoginButton from "@/components/auth/LoginButton";
import LoginForm from "@/components/auth/LoginForm";
import { sanitizeCallbackUrl } from "@/lib/utils";

export const metadata = { robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; reset?: string }>;
}) {
  const session = await auth();
  const { callbackUrl, reset } = await searchParams;
  const safeCallbackUrl = sanitizeCallbackUrl(callbackUrl);

  if (session?.user) {
    redirect(safeCallbackUrl);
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
            Masuk ke akun kamu
          </h1>
          <p className="text-sm text-text-muted mb-8 text-center">
            Buat nulis review, kasih vote, dan simpan koleksi favorit kamu.
          </p>

          {reset === "ok" && (
            <p className="text-xs text-success bg-success/10 border border-success/20 rounded-lg px-4 py-3 mb-6 text-center">
              Password berhasil direset. Silakan masuk dengan password baru kamu.
            </p>
          )}

          <LoginForm callbackUrl={safeCallbackUrl} />

          <p className="text-xs text-text-muted text-center mt-2">
            <Link href="/lupa-password" className="text-primary hover:underline">
              Lupa password?
            </Link>
          </p>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-text-muted">atau</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <LoginButton callbackUrl={safeCallbackUrl} />

          <p className="text-xs text-text-muted text-center mt-6">
            Belum punya akun?{" "}
            <Link href="/register" className="text-primary hover:underline">
              Daftar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
