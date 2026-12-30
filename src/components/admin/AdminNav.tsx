"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft ,Menu, X } from "lucide-react";
import { LogoIcon } from "@/components/ui/Logo";
import { isOwnerRole } from "@/lib/roles";

export const NAV_LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/parfum", label: "Parfum" },
  { href: "/admin/artikel", label: "Artikel" },
  { href: "/admin/notes", label: "Notes" },
  { href: "/admin/brands", label: "Brands" },
  { href: "/admin/accords", label: "Accords" },
  { href: "/admin/users", label: "Akun", ownerOnly: true },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/kasir", label: "Kasir" },
  { href: "/admin/suppliers", label: "Supplier" },
  { href: "/admin/purchase-orders", label: "Pengadaan" },
  { href: "/admin/laporan", label: "Laporan", ownerOnly: true },
];

export default function AdminNav({ role }: { role: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const visibleLinks = NAV_LINKS.filter((link) => !link.ownerOnly || isOwnerRole(role));

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function isActive(href: string) {
    if (href === "/admin") return pathname === href;
    return pathname.startsWith(href);
  }

  const linkClass = (href: string) =>
    `text-sm no-underline rounded-lg px-3 py-2.5 transition-colors duration-150 ${
      isActive(href)
        ? "text-primary bg-primary/5 font-medium"
        : "text-text-muted hover:text-primary hover:bg-surface"
    }`;

  return (
    <>
      <header className="admin-shell-header sticky top-0 z-50 border-b border-border bg-background px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link href="/admin" className="no-underline">
            <span className="flex items-center gap-2.5 font-[family-name:var(--font-cormorant)] text-xl text-heading whitespace-nowrap">
              <LogoIcon className="h-7 w-auto object-contain" />
              Admin
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-1 overflow-x-auto" aria-label="Navigasi admin">
            {visibleLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={linkClass(l.href)}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            title="Kembali ke toko"
            aria-label="Kembali ke toko"
            className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-lg text-text-muted hover:text-primary hover:bg-surface transition-colors duration-150"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Tutup menu admin" : "Buka menu admin"}
            aria-expanded={open}
            className="md:hidden w-11 h-11 flex items-center justify-center rounded-lg text-heading bg-transparent border-none cursor-pointer"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

       {open && (
         <div className="admin-shell-drawer fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu admin">
           <div
             className="absolute inset-0 overlay-md"
             onClick={() => setOpen(false)}
             aria-hidden="true"
           />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-background border-r border-border p-4 flex flex-col gap-1 overflow-y-auto shadow-[var(--shadow-soft)]">
            <span className="flex items-center gap-2 px-3 py-3 font-[family-name:var(--font-cormorant)] text-lg text-heading">
              <LogoIcon className="h-6 w-auto object-contain" />
              Menu Admin
            </span>
            {visibleLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={linkClass(l.href)}
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="mt-4 text-xs text-text-muted hover:text-primary no-underline px-3 py-2"
            >
              ← Kembali ke toko
            </Link>
          </div>
        </div>
      )}
    </>
  );
}