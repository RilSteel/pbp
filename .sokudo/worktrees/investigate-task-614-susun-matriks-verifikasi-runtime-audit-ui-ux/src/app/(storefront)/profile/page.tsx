import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AccountPageShell from "@/components/profile/AccountPageShell";

export const revalidate = 0;

const accountMenuItems = [
  { label: "Profil", href: "/profile/details" },
  { label: "Pesanan", href: "/profile/orders" },
  { label: "Alamat", href: "/profile/addresses" },
  { label: "Keamanan", href: "/profile/security" },
  { label: "Invoice", href: "/profile/invoices" },
] as const;

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/profile");
  }

  return (
    <AccountPageShell title="Akun" description="Pilih bagian akun yang ingin kamu kelola.">
      <nav aria-label="Menu Akun">
        <ul className="overflow-hidden rounded-2xl border border-border bg-background">
          {accountMenuItems.map(({ label, href }) => (
            <li key={href} className="border-b border-border last:border-b-0">
              <Link
                href={href}
                className="flex min-h-11 items-center px-5 py-4 text-heading transition-colors hover:bg-surface-soft hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </AccountPageShell>
  );
}
