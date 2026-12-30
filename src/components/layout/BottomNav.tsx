"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, ShoppingCart, Heart, User } from "lucide-react";
import { useSession, signIn } from "next-auth/react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/utils";

export default function BottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { totalItems: cartCount } = useCart();

  const needLogin = (fitur: string) =>
    toast("Silakan login terlebih dahulu", {
      description: `Kamu perlu masuk akun untuk ${fitur}.`,
      action: { label: "Masuk", onClick: () => signIn("google") },
    });

  const accountHref = session?.user ? "/profile" : "/login";

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const itemCls = (active: boolean) =>
    cn(
      "relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] leading-none no-underline transition-colors",
      active ? "text-moss font-semibold" : "text-text-muted font-normal",
    );

  const badge =
    "absolute top-1 right-1/2 translate-x-4 min-w-4 h-4 px-0.5 rounded-full bg-moss text-background text-[9px] font-bold flex items-center justify-center leading-none";

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:border-t before:border-border before:content-['']"
    >
      <div className="flex h-[var(--bottom-nav-h)] items-stretch px-1">
        <Link
          href="/"
          aria-current={isActive("/") ? "page" : undefined}
          className={itemCls(isActive("/"))}
        >
          {isActive("/") && (
            <span className="absolute top-0 h-0.5 w-6 rounded-full bg-moss" />
          )}
          <Home size={20} aria-hidden />
          <span>Beranda</span>
        </Link>

        <Link
          href="/parfum"
          aria-current={isActive("/parfum") ? "page" : undefined}
          className={itemCls(isActive("/parfum"))}
        >
          {isActive("/parfum") && (
            <span className="absolute top-0 h-0.5 w-6 rounded-full bg-moss" />
          )}
          <Search size={20} aria-hidden />
          <span>Jelajah</span>
        </Link>

        {session?.user ? (
          <Link
            href="/cart"
            aria-current={isActive("/cart") ? "page" : undefined}
            aria-label={`Keranjang belanja${cartCount > 0 ? `, ${cartCount} item` : ""}`}
            className={itemCls(isActive("/cart"))}
          >
            {isActive("/cart") && (
              <span className="absolute top-0 h-0.5 w-6 rounded-full bg-moss" />
            )}
            <span className="relative">
              <ShoppingCart size={20} aria-hidden />
              {cartCount > 0 && (
                <span className={badge}>{cartCount > 9 ? "9+" : cartCount}</span>
              )}
            </span>
            <span>Keranjang</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => needLogin("menggunakan keranjang")}
            aria-label="Keranjang belanja"
            className={cn(itemCls(false), "bg-transparent border-none cursor-pointer")}
          >
            <span className="relative">
              <ShoppingCart size={20} aria-hidden />
            </span>
            <span>Keranjang</span>
          </button>
        )}

        {session?.user ? (
          <Link
            href="/koleksi"
            aria-current={isActive("/koleksi") ? "page" : undefined}
            className={itemCls(isActive("/koleksi"))}
          >
            {isActive("/koleksi") && (
              <span className="absolute top-0 h-0.5 w-6 rounded-full bg-moss" />
            )}
            <Heart size={20} aria-hidden />
            <span>Koleksi</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => needLogin("membuka koleksi")}
            aria-label="Koleksi"
            className={cn(itemCls(false), "bg-transparent border-none cursor-pointer")}
          >
            <Heart size={20} aria-hidden />
            <span>Koleksi</span>
          </button>
        )}

        <Link
          href={accountHref}
          aria-current={
            accountHref !== "/login" && isActive(accountHref) ? "page" : undefined
          }
          className={itemCls(accountHref !== "/login" && isActive(accountHref))}
        >
          {accountHref !== "/login" && isActive(accountHref) && (
            <span className="absolute top-0 h-0.5 w-6 rounded-full bg-moss" />
          )}
          <User size={20} aria-hidden />
          <span>Akun</span>
        </Link>
      </div>
    </nav>
  );
}
