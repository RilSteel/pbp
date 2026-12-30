"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { LogOut, Menu, ShoppingCart, X } from "lucide-react";
import { useSession, signOut, signIn } from "next-auth/react";
import { toast } from "sonner";
import { isSafeImageSrc } from "@/lib/format";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Button from "@/components/ui/Button";
import { LogoFull } from "@/components/ui/Logo";
import SearchSuggest from "@/components/layout/SearchSuggest";
import { useCart } from "@/context/CartContext";
import { isAdminRole } from "@/lib/roles";

function NavDropdownItem({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="block text-sm text-text-muted no-underline hover:text-primary hover:bg-surface transition-colors duration-150 rounded-lg px-3 py-2"
    >
      {label}
    </Link>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: session, status } = useSession();
  const { totalItems: cartCount } = useCart();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 md:px-12 py-3 md:py-5 bg-background/85 backdrop-blur-md border-b border-border">
      <Link href="/" className="no-underline block">
        <LogoFull className="h-9 md:h-10 w-auto object-contain" />
      </Link>

      <ul className="hidden md:flex gap-10 list-none items-center">
        <li
          className="relative group"
          onKeyDown={(e) => {
            if (e.key === "Escape") (e.target as HTMLElement).blur();
          }}
        >          <Link
            href="/parfum"
            aria-haspopup="true"
            className="text-xs font-medium tracking-widest uppercase text-text-muted no-underline hover:text-primary focus-visible:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 transition-colors duration-200"
          >
            Parfum
          </Link>
          <div className="absolute left-1/2 -translate-x-1/2 top-full pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-opacity duration-200 z-50">
            <div className="bg-background border border-border rounded-2xl shadow-[var(--shadow-soft)] p-2 w-52">
              <NavDropdownItem href="/parfum" label="Semua Parfum" />
              <div className="my-1 h-px bg-border" />
              {[
                { href: "/parfum?gender=PRIA", label: "Pria" },
                { href: "/parfum?gender=WANITA", label: "Wanita" },
                { href: "/parfum?gender=UNISEX", label: "Unisex" },
              ].map((l) => (
                <NavDropdownItem key={l.href} {...l} />
              ))}
              <div className="my-1 h-px bg-border" />
              {["Floral", "Woody", "Oriental", "Gourmand"].map((a) => (
                <NavDropdownItem key={a} href={`/parfum?accord=${a}`} label={a} />
              ))}
              <div className="my-1 h-px bg-border" />
              <NavDropdownItem href="/brand" label="Directory Brand" />
            </div>
          </div>
        </li>
        {["Notes", "Artikel"].map((item) => (
          <li key={item}>
            <Link
              href={`/${item.toLowerCase()}`}
              className="text-xs font-medium tracking-widest uppercase text-text-muted no-underline hover:text-primary transition-colors duration-200"
            >
              {item}
            </Link>
          </li>
        ))}
        {session?.user && (
          <li>
            <Link
              href="/koleksi"
              className="text-xs font-medium tracking-widest uppercase text-text-muted no-underline hover:text-primary transition-colors duration-200"
            >
              Koleksi
            </Link>
          </li>
        )}
      </ul>

      <div className="hidden md:flex items-center gap-4">
        <ThemeToggle />

        <SearchSuggest />

        {isAdminRole(session?.user?.role) && (
          <Link
            href="/admin/parfum"
            className="text-xs font-medium tracking-widest uppercase text-primary no-underline hover:opacity-70 transition-opacity duration-200"
          >
            Kelola Situs
          </Link>
        )}

        {status === "authenticated" ? (
          <Link href="/cart" aria-label="Keranjang belanja" className="relative text-text-muted hover:text-primary transition-colors no-underline">
            <ShoppingCart size={18} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-primary text-background text-[9px] font-bold flex items-center justify-center leading-none">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </Link>
        ) : (
          <button
            onClick={() =>
              toast("Silakan login terlebih dahulu", {
                description: "Kamu perlu masuk akun untuk menggunakan keranjang.",
                action: {
                  label: "Masuk",
                  onClick: () => signIn("google"),
                },
              })
            }
            aria-label="Keranjang belanja"
            className="relative text-text-muted hover:text-primary transition-colors bg-transparent border-none cursor-pointer"
          >
            <ShoppingCart size={18} />
          </button>
        )}

        {status === "loading" ? (
          <div className="w-8 h-8 rounded-full bg-surface animate-pulse" />
        ) : session?.user ? (
          <div className="flex items-center gap-2">
            <Link href="/profile" title="Akun Saya" aria-label="Akun Saya">
              {isSafeImageSrc(session.user.image ?? "") ? (
                <Image
                  src={session.user.image!}
                  alt=""
                  width={32}
                  height={32}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <span className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary">
                  {session.user.name?.charAt(0).toUpperCase() ?? "?"}
                </span>
              )}
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              title="Keluar"
              aria-label="Keluar"
              className="text-text-muted hover:text-primary transition-colors bg-transparent border-none cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="text-xs font-medium tracking-widest uppercase text-heading no-underline hover:text-primary transition-colors duration-200"
          >
            Masuk
          </Link>
        )}
      </div>

      <div className="md:hidden flex items-center gap-2">
        <SearchSuggest />
        <ThemeToggle />
        <button
          className="w-11 h-11 flex items-center justify-center rounded-lg text-heading hover:bg-surface/60 transition-colors bg-transparent border-none cursor-pointer"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Tutup menu lainnya" : "Buka menu lainnya"}
          aria-expanded={menuOpen}
          aria-haspopup="true"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {menuOpen && (
        <div className="absolute top-full left-0 right-0 bg-background border-b border-border md:hidden max-h-[calc(100dvh-4.5rem)] overflow-y-auto shadow-[var(--shadow-soft)] px-4 pt-2 pb-4 flex flex-col">
          {["Notes", "Artikel"].map((item) => (
            <Link
              key={item}
              href={`/${item.toLowerCase()}`}
              className="w-full text-left py-3 px-4 rounded-lg text-sm font-medium uppercase tracking-widest text-text-muted no-underline hover:text-primary hover:bg-surface/70 transition-colors duration-150"
              onClick={() => setMenuOpen(false)}
            >
              {item}
            </Link>
          ))}
          <Link
            href="/brand"
            className="w-full text-left py-3 px-4 rounded-lg text-sm font-medium uppercase tracking-widest text-text-muted no-underline hover:text-primary hover:bg-surface/70 transition-colors duration-150"
            onClick={() => setMenuOpen(false)}
          >
            Brand
          </Link>

          <div className="my-2 h-px bg-border" />
          {status === "authenticated" ? (
            <>
              {isAdminRole(session.user?.role) && (
                <Link
                  href="/admin/parfum"
                  className="w-full text-left py-3 px-4 rounded-lg text-sm font-medium uppercase tracking-widest text-primary no-underline hover:bg-surface/70 transition-colors duration-150"
                  onClick={() => setMenuOpen(false)}
                >
                  Kelola Situs
                </Link>
              )}
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="w-full flex items-center gap-2 text-left py-3 px-4 rounded-lg text-sm font-medium uppercase tracking-widest text-danger hover:text-danger hover:bg-danger/10 transition-colors duration-150 bg-transparent border-none cursor-pointer"
              >
                <LogOut size={16} /> Keluar
              </button>
            </>
          ) : status !== "loading" ? (
            <Button
              variant="primary"
              asChild
              className="w-full"
              onClick={() => setMenuOpen(false)}
            >
              <Link href="/login">
                Masuk
              </Link>
            </Button>
          ) : null}
        </div>
      )}
    </nav>
  );
}
