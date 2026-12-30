"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Package, Receipt, ShieldCheck, User } from "lucide-react";

const items = [
  { label: "Profil", href: "/profile", icon: User },
  { label: "Pesanan", href: "/profile/orders", icon: Package },
  { label: "Alamat", href: "/profile/addresses", icon: MapPin },
  { label: "Keamanan", href: "/profile/security", icon: ShieldCheck },
  { label: "Invoice", href: "/profile/invoices", icon: Receipt },
];

export default function AccountSettingsNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Pengaturan akun" className="min-w-0 md:sticky md:top-28 md:self-start">
      <ul className="flex flex-wrap gap-1 md:flex-col md:gap-0.5">
        {items.map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 whitespace-nowrap rounded-lg px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  active
                    ? "bg-surface font-medium text-heading"
                    : "text-text-muted hover:bg-surface-soft hover:text-heading"
                }`}
              >
                <Icon size={16} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}