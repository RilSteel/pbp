"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Minus, Trash2, ShoppingCart, History } from "lucide-react";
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

  const cartQty = Object.fromEntries(
    cart.items.map((i) => [i.parfumId, i.quantity])
  );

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
    <div className="flex flex-col gap-4 h-[calc(100vh-9rem)] pb-20 lg:pb-0 lg:relative lg:left-1/2 lg:w-[min(calc(100vw-3rem),90rem)] lg:-translate-x-1/2">
      <div className="flex items-center justify-between">
        <h1 className="font-cormorant text-3xl text-heading">
          Kasir{" "}
          <span className="text-sm font-normal text-text-muted">
            (admin: {currentUser.name ?? "kasir"})
          </span>
        </h1>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/kasir/transaksi"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 text-sm text-text-main no-underline hover:border-primary hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <History size={14} /> Riwayat Transaksi
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/kasir/cart")}
          >
            Keranjang Detail
          </Button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_23.75rem] gap-6 flex-1 min-h-0">
        <ProductSearch
          products={initialProducts}
          onAddItem={handleAdd}
          addingId={addingId}
          initialQuery={initialQuery}
          cartQty={cartQty}
        />

        <aside aria-label="Keranjang belanja" className="hidden lg:flex flex-col bg-background border border-border rounded-2xl p-5 h-full">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-cormorant text-xl font-semibold text-heading">
              Keranjang ({cart.totalItems})
            </h2>
            {cart.items.length > 0 && (
              <Button variant="secondary" size="sm" onClick={handleClear}>
                Clear
              </Button>
            )}
          </div>

          {cart.items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-text-muted">
              <ShoppingCart size={28} className="opacity-40" />
              <p>Keranjang masih kosong.</p>
              <p className="text-xs">Klik produk di sebelah kiri untuk menambahkan.</p>
            </div>
          ) : (
            <div className="mb-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-lg bg-surface flex items-center justify-center overflow-hidden shrink-0 relative">
                    {isSafeImageSrc(item.parfumImage) ? (
                      <Image
                        src={cldUrl(item.parfumImage, 80)}
                        alt={item.parfumName}
                        fill
                        sizes="44px"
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
                    <p className="text-xs tabular-nums text-text-muted">
                      Rp {(item.parfumPrice ?? 0).toLocaleString("id-ID")} × {item.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="flex items-center rounded-full border border-border">
                      <button
                        type="button"
                        aria-label={`Kurangi ${item.parfumName}`}
                        onClick={() => handleQty(item.id, item.quantity - 1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-text-main hover:text-primary"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-5 text-center text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Tambah ${item.parfumName}`}
                        onClick={() => handleQty(item.id, item.quantity + 1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-text-main hover:text-primary"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus ${item.parfumName}`}
                      onClick={() => handleRemove(item.id)}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-text-muted hover:text-danger"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-border pt-3 mt-auto">
            <div className="flex justify-between">
              <span className="text-sm text-text-muted">Subtotal</span>
              <span className="text-base font-semibold tabular-nums text-heading">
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
        </aside>
      </div>
      {cart.items.length > 0 && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-md">
          <div className="min-w-0">
            <p className="text-xs text-text-muted">{cart.totalItems} item</p>
            <p className="text-base font-semibold tabular-nums text-heading">Rp {cart.subtotal.toLocaleString("id-ID")}</p>
          </div>
          <Button variant="primary" className="min-h-11 shrink-0" onClick={() => router.push("/admin/kasir/checkout")}>
            <ShoppingCart size={14} className="mr-1" /> Checkout
          </Button>
        </div>
      )}
    </div>
  );
}
