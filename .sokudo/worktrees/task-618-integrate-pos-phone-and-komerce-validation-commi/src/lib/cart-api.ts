import type { CartResponse } from "@/lib/api-types";

async function unwrap(res: Response): Promise<CartResponse> {
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : "Permintaan ke keranjang gagal.");
    throw new Error(msg);
  }
  return data as CartResponse;
}

export async function fetchCart(): Promise<CartResponse> {
  return unwrap(await fetch("/api/cart"));
}

export async function addItemToCart(parfumId: string, quantity: number): Promise<CartResponse> {
  return unwrap(
    await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parfumId, quantity }),
    })
  );
}

export async function updateCartItemQty(itemId: string, quantity: number): Promise<CartResponse> {
  return unwrap(
    await fetch(`/api/cart/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    })
  );
}

export async function removeCartItem(itemId: string): Promise<CartResponse> {
  return unwrap(await fetch(`/api/cart/${itemId}`, { method: "DELETE" }));
}

export async function emptyCart(): Promise<CartResponse> {
  return unwrap(await fetch("/api/cart", { method: "DELETE" }));
}
