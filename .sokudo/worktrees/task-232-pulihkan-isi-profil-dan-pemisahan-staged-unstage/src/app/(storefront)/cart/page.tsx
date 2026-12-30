"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, Trash2, Minus, Plus } from "lucide-react";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import TrustBlock from "@/components/ui/TrustBlock";
import { useCart } from "@/context/CartContext";
import Button from "@/components/ui/Button";

export default function CartPage() {
  const { status } = useSession();
  const router = useRouter();
  const { cart, loading, refreshCart } = useCart();
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
  }, [status, router]);

  async function updateQuantity(itemId: string, quantity: number) {
    if (quantity < 0) return;
    setSavingIds((prev) => new Set(prev).add(itemId));

    try {
      const res = await fetch(`/api/cart/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      if (res.ok) {
        await refreshCart();
      }
    } finally {
      setSavingIds((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  }

  async function removeItem(itemId: string) {
    setSavingIds((prev) => new Set(prev).add(itemId));

    try {
      const res = await fetch(`/api/cart/${itemId}`, { method: "DELETE" });
      if (res.ok) {
        await refreshCart();
      }
    } finally {
      setSavingIds((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  }

  if (status === "loading" || loading) {
    return (
      <>
        <main className="pt-20 min-h-screen">
          <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto">
            <div className="h-8 w-48 bg-surface animate-pulse rounded mb-8" />
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-20 bg-surface animate-pulse rounded-2xl" />
              ))}
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <>
        <main className="pt-20 min-h-screen">
          <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto text-center">
            <ShoppingCart size={48} className="mx-auto text-border mb-4" />
            <h1 className="font-cormorant text-3xl font-light text-heading mb-2">
              Keranjangmu Kosong
            </h1>
            <p className="text-sm text-text-muted mb-6">
              Belum ada parfum yang kamu tambahkan ke keranjang.
            </p>
            <Button variant="primary" asChild>
              <Link href="/parfum">Jelajahi Parfum</Link>
            </Button>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <main className="pt-20 min-h-screen">
        <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto">
          <h1 className="font-cormorant text-4xl font-light text-heading mb-8">
            Keranjang
          </h1>

          <div className="flex flex-col gap-4 mb-8">
            {cart.items.map((item) => {
              const isSaving = savingIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-background border border-border rounded-2xl p-4 flex items-center gap-4"
                >
                  <Link href={`/parfum/${item.parfumSlug}`} className="shrink-0">
                    <div className="w-16 h-16 rounded-xl bg-surface flex items-center justify-center overflow-hidden">
                      {isSafeImageSrc(item.parfumImage) ? (
                        <Image src={cldUrl(item.parfumImage, 120)} alt={item.parfumName} width={64} height={64} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-2xl opacity-60">{item.parfumEmoji}</span>
                      )}
                    </div>
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link href={`/parfum/${item.parfumSlug}`} className="no-underline">
                      <h3 className="text-sm font-medium text-heading truncate">
                        {item.parfumName}
                      </h3>
                    </Link>
                    <p className="text-xs text-text-muted mt-0.5">
                      {item.parfumPrice
                        ? `Rp ${(item.parfumPrice * item.quantity).toLocaleString("id-ID")}`
                        : "Harga belum ditentukan"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      disabled={isSaving || item.quantity <= 1}
                      aria-label={`Kurangi jumlah ${item.parfumName}`}
                      className="w-11 h-11 rounded-full border border-border flex items-center justify-center bg-transparent cursor-pointer hover:border-primary hover:text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="text-sm font-medium text-heading w-8 text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={isSaving}
                      aria-label={`Tambah jumlah ${item.parfumName}`}
                      className="w-11 h-11 rounded-full border border-border flex items-center justify-center bg-transparent cursor-pointer hover:border-primary hover:text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    disabled={isSaving}
                    aria-label={`Hapus ${item.parfumName} dari keranjang`}
                    className="w-11 h-11 flex items-center justify-center rounded-full text-text-muted hover:text-danger hover:bg-primary/5 transition-colors bg-transparent border-none cursor-pointer p-0 disabled:opacity-40"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="bg-background border border-border rounded-2xl p-6 mb-8">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-text-muted">Subtotal</span>
              <span className="text-lg font-cormorant font-semibold text-heading">
                Rp {cart.subtotal.toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          <div className="mb-8">
            <TrustBlock />
          </div>

          <Button variant="primary" size="lg" className="hidden md:block w-full text-sm disabled:opacity-40" disabled={cart.items.length === 0} onClick={() => router.push("/checkout")}>
            Lanjut ke Pembayaran
          </Button>
        </div>
      </main>

      <div className="md:hidden sticky bottom-[60px] z-40 px-4 sm:px-8 py-3 bg-background/95 backdrop-blur border-t border-border">
        <div className="flex items-center gap-4">
          <div className="shrink-0">
            <p className="text-[0.7rem] tracking-[0.12em] uppercase text-text-muted">Subtotal</p>
            <p className="text-lg font-cormorant font-semibold text-heading">
              Rp {cart.subtotal.toLocaleString("id-ID")}
            </p>
          </div>
          <Button variant="primary" size="lg" className="flex-1 text-sm disabled:opacity-40" disabled={cart.items.length === 0} onClick={() => router.push("/checkout")}>
            Lanjut ke Pembayaran
          </Button>
        </div>
      </div>
    </>
  );
}
