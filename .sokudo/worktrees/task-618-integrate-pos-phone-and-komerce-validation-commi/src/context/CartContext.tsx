"use client";

import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import type { CartItemDTO, CartResponse } from "@/lib/api-types";

type CartContextValue = {
  cart: CartResponse | null;
  totalItems: number;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addItem: (parfumId: string, quantity?: number) => Promise<boolean>;
  updateItemQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

type OptimisticCartMutationOptions = {
  snapshot: CartResponse;
  optimisticCart: CartResponse;
  request: () => Promise<Response>;
  commit: (cart: CartResponse) => void;
  errorMessage: string;
};

function withAggregates(items: CartItemDTO[]): CartResponse {
  return {
    items,
    subtotal: items.reduce(
      (sum, item) => sum + (item.parfumPrice ?? 0) * item.quantity,
      0,
    ),
    totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
    totalWeightGram: items.reduce(
      (sum, item) => sum + item.parfumWeightGram * item.quantity,
      0,
    ),
  };
}

export function createOptimisticQuantityCart(
  cart: CartResponse,
  itemId: string,
  quantity: number,
): CartResponse {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Jumlah item tidak valid.");
  }

  let found = false;
  const items = cart.items.map((item) => {
    if (item.id !== itemId) return item;
    found = true;
    return { ...item, quantity };
  });

  if (!found) throw new Error("Item keranjang tidak ditemukan.");
  return withAggregates(items);
}

export function createOptimisticRemovalCart(
  cart: CartResponse,
  itemId: string,
): CartResponse {
  const items = cart.items.filter((item) => item.id !== itemId);
  if (items.length === cart.items.length) {
    throw new Error("Item keranjang tidak ditemukan.");
  }
  return withAggregates(items);
}

function isCartResponse(value: unknown): value is CartResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CartResponse>;

  return Array.isArray(candidate.items)
    && candidate.items.every(isCartItemDTO)
    && typeof candidate.subtotal === "number"
    && Number.isFinite(candidate.subtotal)
    && typeof candidate.totalItems === "number"
    && Number.isInteger(candidate.totalItems)
    && typeof candidate.totalWeightGram === "number"
    && Number.isFinite(candidate.totalWeightGram);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isCartItemDTO(value: unknown): value is CartItemDTO {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;

  const hasCommonFields = isNonEmptyString(item.id)
    && isNonEmptyString(item.parfumId)
    && typeof item.parfumName === "string"
    && (item.parfumPrice === null
      || (typeof item.parfumPrice === "number" && Number.isFinite(item.parfumPrice)))
    && (item.parfumImage === null || typeof item.parfumImage === "string")
    && typeof item.parfumEmoji === "string"
    && isNonEmptyString(item.parfumSlug)
    && typeof item.parfumWeightGram === "number"
    && Number.isFinite(item.parfumWeightGram)
    && typeof item.quantity === "number"
    && Number.isInteger(item.quantity)
    && item.quantity > 0;

  if (!hasCommonFields) return false;

  if (item.inventoryKind === "LEGACY") {
    return item.variantId === null
      && item.variantIdSnapshot === null
      && item.variantVolumeMl === null
      && item.variantLabel === null;
  }

  if (item.inventoryKind === "VARIANT") {
    return (item.variantId === null || isNonEmptyString(item.variantId))
      && isNonEmptyString(item.variantIdSnapshot)
      && typeof item.variantVolumeMl === "number"
      && Number.isInteger(item.variantVolumeMl)
      && item.variantVolumeMl > 0
      && isNonEmptyString(item.variantLabel)
      && (item.variantId === null || item.variantId === item.variantIdSnapshot);
  }

  return false;
}

export async function runOptimisticCartMutation({
  snapshot,
  optimisticCart,
  request,
  commit,
  errorMessage,
}: OptimisticCartMutationOptions): Promise<CartResponse> {
  commit(optimisticCart);

  try {
    const response = await request();
    if (!response.ok) throw new Error("Cart mutation failed");

    const payload: unknown = await response.json();
    if (!isCartResponse(payload)) throw new Error("Invalid cart response");

    commit(payload);
    return payload;
  } catch {
    commit(snapshot);
    throw new Error(errorMessage);
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const cartRef = useRef<CartResponse | null>(null);
  const mutationInFlightRef = useRef(false);

  const commitCart = useCallback((nextCart: CartResponse) => {
    cartRef.current = nextCart;
    setCart(nextCart);
  }, []);

  const refreshCart = useCallback(async () => {
    if (status !== "authenticated") {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/cart");
      if (res.ok) commitCart(await res.json());
    } catch {
    } finally {
      setLoading(false);
    }
  }, [commitCart, status]);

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

  const updateItemQuantity = useCallback(async (itemId: string, quantity: number) => {
    if (mutationInFlightRef.current) {
      throw new Error("Perubahan keranjang masih diproses.");
    }

    const snapshot = cartRef.current;
    if (!snapshot) throw new Error("Keranjang belum siap. Coba lagi.");

    mutationInFlightRef.current = true;
    try {
      await runOptimisticCartMutation({
        snapshot,
        optimisticCart: createOptimisticQuantityCart(snapshot, itemId, quantity),
        request: () => fetch(`/api/cart/${itemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity }),
        }),
        commit: commitCart,
        errorMessage: "Gagal memperbarui jumlah. Keranjang dikembalikan seperti semula.",
      });
    } finally {
      mutationInFlightRef.current = false;
    }
  }, [commitCart]);

  const removeItem = useCallback(async (itemId: string) => {
    if (mutationInFlightRef.current) {
      throw new Error("Perubahan keranjang masih diproses.");
    }

    const snapshot = cartRef.current;
    if (!snapshot) throw new Error("Keranjang belum siap. Coba lagi.");

    mutationInFlightRef.current = true;
    try {
      await runOptimisticCartMutation({
        snapshot,
        optimisticCart: createOptimisticRemovalCart(snapshot, itemId),
        request: () => fetch(`/api/cart/${itemId}`, { method: "DELETE" }),
        commit: commitCart,
        errorMessage: "Gagal menghapus item. Keranjang dikembalikan seperti semula.",
      });
    } finally {
      mutationInFlightRef.current = false;
    }
  }, [commitCart]);

  useEffect(() => {
    let cancelled = false;
    async function doRefresh() {
      if (status !== "authenticated") {
        if (!cancelled) setLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/cart");
        if (!cancelled && res.ok) commitCart(await res.json());
      } catch {
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    doRefresh();
    return () => { cancelled = true; };
  }, [commitCart, status]);

  const totalItems = cart?.totalItems ?? 0;

  return (
    <CartContext.Provider value={{
      cart,
      totalItems,
      loading,
      refreshCart,
      addItem,
      updateItemQuantity,
      removeItem,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus dipanggil di dalam <CartProvider>");
  return ctx;
}
