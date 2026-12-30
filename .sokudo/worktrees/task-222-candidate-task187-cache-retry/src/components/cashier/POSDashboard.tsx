"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Minus, Trash2, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Button from "@/components/ui/Button";
import ProductSearch from "@/components/cashier/ProductSearch";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import type { CartResponse, ParfumListItem } from "@/lib/api-types";
import { addItemToCart, updateCartItemQty, removeCartItem, emptyCart } from "@/lib/cart-api";

type Props = {
  initialCart: CartResponse;
  initialProducts: ParfumListItem[];
  currentUser: { id: string; name?: string | null };
  initialQuery: string;
};

export default function POSDashboard({
  initialCart,
  initialProducts,
  currentUser,
  initialQuery,
}: Props) {
  const router = useRouter();
  const [cart, setCart] = useState<CartResponse>(initialCart);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(parfum: ParfumListItem, qty: number) {
    setAddingId(parfum.id);
    setError(null);
    try {
      setCart(await addItemToCart(parfum.id, qty));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menambah ke keranjang."
      );
    } finally {
      setAddingId(null);
    }
  }

  async function handleQty(itemId: string, next: number) {
    setError(null);
    try {
      setCart(await updateCartItemQty(itemId, next));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui kuantitas."
      );
    }
  }

  async function handleRemove(itemId: string) {
    setError(null);
    try {
      setCart(await removeCartItem(itemId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus item.");
    }
  }

  async function handleClear() {
    setError(null);
    try {
      setCart(await emptyCart());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengosongkan keranjang."
      );
    }
  }

  return (
    <div className="flex flex-col gap-6 h-[calc(100vh-12rem)]">
      <div className="flex items-center justify-between">
        <h1 className="font-cormorant text-3xl text-heading">
          Kasir{" "}
          <span className="text-sm font-normal text-text-muted">
            (admin: {currentUser.name ?? "kasir"})
          </span>
        </h1>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => router.push("/admin/kasir/cart")}
        >
          Keranjang Detail
        </Button>
      </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 flex-1 overflow-hidden">
        <ProductSearch
          products={initialProducts}
          onAddItem={handleAdd}
          addingId={addingId}
          initialQuery={initialQuery}
        />

        <div className="bg-background border border-border rounded-2xl p-5 flex flex-col h-full">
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

          {cart.items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center text-text-muted text-sm">
              Belum ada produk. Cari di kiri, klik <b>+</b> untuk menambah.
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto mb-4">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center overflow-hidden shrink-0 relative">
                    {isSafeImageSrc(item.parfumImage) ? (
                      <Image
                        src={cldUrl(item.parfumImage, 80)}
                        alt={item.parfumName}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="text-xl opacity-60">{item.parfumEmoji}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-heading truncate">
                      {item.parfumName}
                    </p>
                    <p className="text-xs text-text-muted">
                      Rp {(item.parfumPrice ?? 0).toLocaleString("id-ID")} × {item.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleQty(item.id, item.quantity - 1)}
                    >
                      <Minus size={12} />
                    </Button>
                    <span className="w-5 text-center text-xs">
                      {item.quantity}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleQty(item.id, item.quantity + 1)}
                    >
                      <Plus size={12} />
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleRemove(item.id)}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-border pt-3 mt-auto">
            <div className="flex justify-between">
              <span className="text-sm text-text-muted">Subtotal</span>
              <span className="font-cormorant text-lg font-semibold text-heading">
                Rp {cart.subtotal.toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          <Button
            variant="primary"
            className="w-full mt-4"
            disabled={cart.items.length === 0}
            onClick={() => router.push("/admin/kasir/checkout")}
          >
            <ShoppingCart size={14} className="mr-1" /> Checkout
          </Button>
        </div>
      </div>
    </div>
  );
}
