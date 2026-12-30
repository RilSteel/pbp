"use client";

import { useEffect, useRef, useState } from "react";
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

type MutationAction = "decrease" | "increase" | "remove";

export default function CartPage() {
  const { status } = useSession();
  const router = useRouter();
  const { cart, loading, updateItemQuantity, removeItem } = useCart();
  const [pendingMutation, setPendingMutation] = useState<{
    itemId: string;
    action: MutationAction;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mutationLockRef = useRef(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
  }, [status, router]);

  async function runMutation(
    itemId: string,
    action: MutationAction,
    mutation: () => Promise<void>,
  ) {
    if (mutationLockRef.current) return;

    mutationLockRef.current = true;
    setPendingMutation({ itemId, action });
    setError(null);
    try {
      await mutation();
    } catch (mutationError) {
      setError(
        mutationError instanceof Error
          ? mutationError.message
          : "Gagal mengubah keranjang. Coba lagi.",
      );
    } finally {
      mutationLockRef.current = false;
      setPendingMutation(null);
    }
  }

  function updateQuantity(
    itemId: string,
    quantity: number,
    action: Exclude<MutationAction, "remove">,
  ) {
    if (quantity < 1) return;
    return runMutation(
      itemId,
      action,
      () => updateItemQuantity(itemId, quantity),
    );
  }

  function handleRemove(itemId: string) {
    return runMutation(itemId, "remove", () => removeItem(itemId));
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
        <div className="px-4 sm:px-8 md:px-12 pt-16 pb-28 md:py-16 max-w-4xl mx-auto">
          <h1 className="font-cormorant text-4xl font-light text-heading mb-8">
            Keranjang
          </h1>

          {error ? (
            <p
              role="alert"
              className="mb-6 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-4 mb-8">
            {cart.items.map((item) => {
              const isMutating = pendingMutation !== null;
              return (
                <div
                  key={item.id}
                  className="bg-background border border-border rounded-2xl p-4 grid grid-cols-[4rem_minmax(0,1fr)] gap-x-4 gap-y-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:items-center"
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
                      <h3 className="text-sm font-medium text-heading break-words leading-snug">
                        {item.parfumName}
                      </h3>
                    </Link>
                    <p className="text-xs text-text-muted mt-0.5">
                      {item.parfumPrice
                        ? `Rp ${(item.parfumPrice * item.quantity).toLocaleString("id-ID")}`
                        : "Harga belum ditentukan"}
                    </p>
                  </div>

                  <div className="col-span-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 sm:col-span-1 sm:justify-end sm:border-t-0 sm:pt-0">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => updateQuantity(item.id, item.quantity - 1, "decrease")}
                        disabled={isMutating || item.quantity <= 1}
                        isLoading={pendingMutation?.itemId === item.id && pendingMutation.action === "decrease"}
                        aria-label={`Kurangi jumlah ${item.parfumName}`}
                        className="size-11 min-h-11 min-w-11 p-0"
                      >
                        <Minus size={14} />
                      </Button>
                      <span
                        className="w-8 text-center text-sm font-medium text-heading"
                        aria-live="polite"
                        aria-atomic="true"
                      >
                        {item.quantity}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => updateQuantity(item.id, item.quantity + 1, "increase")}
                        disabled={isMutating}
                        isLoading={pendingMutation?.itemId === item.id && pendingMutation.action === "increase"}
                        aria-label={`Tambah jumlah ${item.parfumName}`}
                        className="size-11 min-h-11 min-w-11 p-0"
                      >
                        <Plus size={14} />
                      </Button>
                    </div>

                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleRemove(item.id)}
                      disabled={isMutating}
                      isLoading={pendingMutation?.itemId === item.id && pendingMutation.action === "remove"}
                      aria-label={`Hapus ${item.parfumName} dari keranjang`}
                      className="size-11 min-h-11 min-w-11 p-0"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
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

      <div className="md:hidden fixed inset-x-0 bottom-[var(--bottom-chrome-offset)] z-40 px-4 sm:px-8 py-3 bg-background/95 backdrop-blur border-t border-border">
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
