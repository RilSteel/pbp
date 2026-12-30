"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { useSession } from "next-auth/react";
import type { CartResponse } from "@/lib/api-types";

type CartContextValue = {
  cart: CartResponse | null;
  totalItems: number;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addItem: (parfumId: string, quantity?: number) => Promise<boolean>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshCart = useCallback(async () => {
    if (status !== "authenticated") {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/cart");
      if (res.ok) setCart(await res.json());
    } catch {
    } finally {
      setLoading(false);
    }
  }, [status]);

  const addItem = useCallback(
    async (parfumId: string, quantity = 1) => {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parfumId, quantity }),
      });
      if (res.ok) await refreshCart();
      return res.ok;
    },
    [refreshCart],
  );

  useEffect(() => {
    let cancelled = false;
    async function doRefresh() {
      if (status !== "authenticated") {
        if (!cancelled) setLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/cart");
        if (!cancelled && res.ok) setCart(await res.json());
      } catch {
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    doRefresh();
    return () => { cancelled = true; };
  }, [status]);

  const totalItems = cart?.totalItems ?? 0;

  return (
    <CartContext.Provider value={{ cart, totalItems, loading, refreshCart, addItem }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus dipanggil di dalam <CartProvider>");
  return ctx;
}
