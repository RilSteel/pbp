"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Plus, Minus, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Button from "@/components/ui/Button";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import type { CartResponse } from "@/lib/api-types";
import { updateCartItemQty, removeCartItem, emptyCart } from "@/lib/cart-api";

type Props = {
  initialCart: CartResponse;
  checkoutHref?: string;
};

export default function CartView({ initialCart, checkoutHref = "/admin/kasir/checkout" }: Props) {
  const router = useRouter();
  const [cart, setCart] = useState<CartResponse>(initialCart);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function run<T>(fn: () => Promise<T>, fallBack: string): Promise<T | null> {
    setError(null);
    try {
      return await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallBack);
      return null;
    }
  }

  async function handleQty(itemId: string, next: number) {
    setBusyId(itemId);
    const updated = await run(() => updateCartItemQty(itemId, next), "Gagal memperbarui kuantitas.");
    if (updated) setCart(updated);
    setBusyId(null);
  }

  async function handleRemove(itemId: string) {
    setBusyId(itemId);
    const updated = await run(() => removeCartItem(itemId), "Gagal menghapus item.");
    if (updated) setCart(updated);
    setBusyId(null);
  }

  async function handleClear() {
    const updated = await run(() => emptyCart(), "Gagal mengosongkan keranjang.");
    if (updated) setCart(updated);
  }

  return (
    <div className="bg-background border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-cormorant text-xl text-heading">
          Keranjang ({cart.totalItems})
        </h2>
        {cart.items.length > 0 && (
          <Button variant="secondary" size="sm" onClick={handleClear}>
            Clear
          </Button>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-danger mb-3">{error}</p>}

      {cart.items.length === 0 ? (
        <div className="text-center py-10 text-text-muted text-sm">
          <ShoppingCart size={32} className="mx-auto mb-2 opacity-50" />
          Keranjang kosong.
        </div>
      ) : (
        <div className="space-y-4">
          {cart.items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-surface flex items-center justify-center overflow-hidden shrink-0 relative">
                {isSafeImageSrc(item.parfumImage) ? (
                  <Image
                    src={cldUrl(item.parfumImage, 80)}
                    alt={item.parfumName}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                ) : (
                  <span className="text-xl opacity-60">{item.parfumEmoji}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-heading">{item.parfumName}</p>
                <p className="text-xs text-text-muted">
                  Rp {(item.parfumPrice ?? 0).toLocaleString("id-ID")} × {item.quantity}
                </p>
              </div>
              <div className="flex items-center gap-0.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busyId === item.id}
                  onClick={() => handleQty(item.id, item.quantity - 1)}
                >
                  <Minus size={12} />
                </Button>
                <span className="w-6 text-center text-xs">{item.quantity}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busyId === item.id}
                  onClick={() => handleQty(item.id, item.quantity + 1)}
                >
                  <Plus size={12} />
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busyId === item.id}
                  onClick={() => handleRemove(item.id)}
                >
                  <Trash2 size={12} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-border pt-3 mt-4 flex justify-between">
        <span className="text-sm text-text-muted">Subtotal</span>
        <span className="font-cormorant text-lg font-semibold text-heading">
          Rp {cart.subtotal.toLocaleString("id-ID")}
        </span>
      </div>

      <Button
        variant="primary"
        className="w-full mt-4"
        disabled={cart.items.length === 0}
        onClick={() => router.push(checkoutHref)}
      >
        Ke Checkout
      </Button>
    </div>
  );
}
