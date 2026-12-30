import type { Metadata } from "next";
import AccountSettingsNav from "@/components/profile/AccountSettingsNav";
export const metadata: Metadata = {
  robots: { index: false },
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-20 pt-24 md:pt-28 md:px-8 lg:px-12">
      <header className="mb-8">
        <h1 className="font-cormorant text-2xl md:text-3xl font-light text-heading">Pengaturan Akun</h1>
        <p className="mt-2 text-sm text-text-muted">
          Kelola profil, pesanan, alamat, dan keamanan akunmu.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 md:gap-8 md:grid-cols-[13rem_1fr]">
        <AccountSettingsNav/>
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </main>
  );
}