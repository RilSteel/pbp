import { describe, expect, it, vi } from "vitest";
import type { CartResponse } from "@/lib/api-types";
import {
  createOptimisticQuantityCart,
  createOptimisticRemovalCart,
  runOptimisticCartMutation,
} from "@/context/CartContext";

const initialCart: CartResponse = {
  items: [
    {
      id: "item-1",
      parfumId: "parfum-1",
      parfumName: "Afnan 9PM",
      parfumPrice: 250_000,
      parfumImage: null,
      parfumEmoji: "🌙",
      parfumSlug: "afnan-9pm",
      parfumWeightGram: 420,
      quantity: 2,
      inventoryKind: "LEGACY",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
    },
    {
      id: "item-2",
      parfumId: "parfum-2",
      parfumName: "Afnan Supremacy",
      parfumPrice: null,
      parfumImage: null,
      parfumEmoji: "🖤",
      parfumSlug: "afnan-supremacy",
      parfumWeightGram: 500,
      quantity: 1,
      inventoryKind: "LEGACY",
      variantId: null,
      variantIdSnapshot: null,
      variantVolumeMl: null,
      variantLabel: null,
    },
  ],
  subtotal: 500_000,
  totalItems: 3,
  totalWeightGram: 1_340,
};

describe("CartContext optimistic mutations", () => {
  it("recalculates every aggregate for quantity and removal without mutating the snapshot", () => {
    const quantityCart = createOptimisticQuantityCart(initialCart, "item-1", 4);
    const removalCart = createOptimisticRemovalCart(initialCart, "item-1");

    expect(quantityCart).toMatchObject({
      subtotal: 1_000_000,
      totalItems: 5,
      totalWeightGram: 2_180,
    });
    expect(quantityCart.items[0]).toMatchObject({ id: "item-1", quantity: 4 });
    expect(removalCart).toMatchObject({
      subtotal: 0,
      totalItems: 1,
      totalWeightGram: 500,
    });
    expect(removalCart.items.map((item) => item.id)).toEqual(["item-2"]);
    expect(initialCart.items[0].quantity).toBe(2);
    expect(initialCart).toMatchObject({
      subtotal: 500_000,
      totalItems: 3,
      totalWeightGram: 1_340,
    });
  });

  it("commits the server response as canonical after the optimistic state", async () => {
    const optimisticCart = createOptimisticQuantityCart(initialCart, "item-1", 3);
    const canonicalCart = {
      ...optimisticCart,
      subtotal: 749_000,
    } satisfies CartResponse;
    const commits: CartResponse[] = [];

    await expect(runOptimisticCartMutation({
      snapshot: initialCart,
      optimisticCart,
      request: async () => Response.json(canonicalCart),
      commit: (cart) => commits.push(cart),
      errorMessage: "Gagal memperbarui jumlah. Keranjang dikembalikan seperti semula.",
    })).resolves.toEqual(canonicalCart);

    expect(commits).toEqual([optimisticCart, canonicalCart]);
  });

  it.each([
    ["HTTP error", async () => Response.json({ error: "synthetic" }, { status: 500 })],
    ["invalid JSON", async () => new Response("not-json", { status: 200 })],
    ["invalid response shape", async () => Response.json({ items: [] })],
    ["cart item missing a required display field", async () => {
      const invalidItem = { ...initialCart.items[0] } as Partial<typeof initialCart.items[number]>;
      delete invalidItem.parfumSlug;
      return Response.json({ ...initialCart, items: [invalidItem, initialCart.items[1]] });
    }],
    ["invalid variant identity", async () => Response.json({
      ...initialCart,
      items: [{
        ...initialCart.items[0],
        inventoryKind: "VARIANT",
        variantId: null,
        variantIdSnapshot: null,
        variantVolumeMl: null,
        variantLabel: null,
      }, initialCart.items[1]],
    })],
    ["network error", async () => { throw new Error("socket detail"); }],
  ])("rolls back the exact snapshot and throws a safe message for %s", async (_case, request) => {
    const optimisticCart = createOptimisticRemovalCart(initialCart, "item-1");
    const commit = vi.fn<(cart: CartResponse) => void>();
    const safeMessage = "Gagal menghapus item. Keranjang dikembalikan seperti semula.";

    await expect(runOptimisticCartMutation({
      snapshot: initialCart,
      optimisticCart,
      request,
      commit,
      errorMessage: safeMessage,
    })).rejects.toThrow(safeMessage);

    expect(commit).toHaveBeenNthCalledWith(1, optimisticCart);
    expect(commit).toHaveBeenNthCalledWith(2, initialCart);
    expect(commit.mock.calls[1][0]).toBe(initialCart);
  });
});
