import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CartItemDTO, CartResponse, InventoryKind } from "@/lib/api-types";
import { requireWeightGram } from "@/lib/parfum-weight";
import { StockError } from "@/lib/stock-service";
import { inventoryIdentitySnapshotSchema } from "@/lib/validations/variants";

export class CartError extends Error {
  readonly status: 400 | 404 | 409;
  constructor(message: string, status: 400 | 404 | 409 = 400) {
    super(message);
    this.name = "CartError";
    this.status = status;
  }
}

export function toCartItemDTO(item: {
  id: string;
  quantity: number;
  inventoryKind: InventoryKind;
  variantId: string | null;
  variantIdSnapshot: string | null;
  variantVolumeMl: number | null;
  variantLabel: string | null;
  parfum: {
    id: string;
    name: string;
    price: number | null;
    imageUrl: string | null;
    emoji: string;
    slug: string;
    weightGram?: number | null;
  };
}): CartItemDTO {
  const identity = inventoryIdentitySnapshotSchema.safeParse({
    inventoryKind: item.inventoryKind,
    variantId: item.variantId,
    variantIdSnapshot: item.variantIdSnapshot,
    variantVolumeMl: item.variantVolumeMl,
    variantLabel: item.variantLabel,
  });
  if (!identity.success) {
    throw new Error(`Identitas inventory cart tidak valid untuk item ${item.id}.`);
  }

  const common = {
    id: item.id,
    parfumId: item.parfum.id,
    parfumName: item.parfum.name,
    parfumPrice: item.parfum.price,
    parfumImage: item.parfum.imageUrl,
    parfumEmoji: item.parfum.emoji,
    parfumSlug: item.parfum.slug,
    parfumWeightGram: requireWeightGram(item.parfum.weightGram, item.parfum.id),
    quantity: item.quantity,
  };

  return { ...common, ...identity.data };
}

export async function getCart(userId: string): Promise<CartResponse> {
  const cartQuery = {
    where: { userId },
    include: {
      items: {
        include: {
          parfum: { select: { id: true, name: true, price: true, imageUrl: true, emoji: true, slug: true, weightGram: true } },
        },
      },
    },
  } as unknown as Parameters<typeof prisma.cart.findUnique>[0];
  const cart = (await prisma.cart.findUnique(cartQuery)) as unknown as {
    items: Array<{
      id: string;
      quantity: number;
      inventoryKind: InventoryKind;
      variantId: string | null;
      variantIdSnapshot: string | null;
      variantVolumeMl: number | null;
      variantLabel: string | null;
      parfum: {
        id: string;
        name: string;
        price: number | null;
        imageUrl: string | null;
        emoji: string;
        slug: string;
        weightGram?: number | null;
      };
    }>;
  } | null;

  if (!cart) return { items: [], subtotal: 0, totalItems: 0, totalWeightGram: 0 };

  const items = cart.items.map(toCartItemDTO);
  const subtotal = items.reduce((sum, i) => sum + (i.parfumPrice ?? 0) * i.quantity, 0);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalWeightGram = items.reduce((sum, i) => sum + i.parfumWeightGram * i.quantity, 0);

  return { items, subtotal, totalItems, totalWeightGram };
}

const MAX_QUANTITY_PER_ITEM = 20;

export async function addToCart(
  userId: string,
  parfumId: string,
  quantity: number
): Promise<CartResponse> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new CartError("Jumlah harus bilangan bulat minimal 1.");
  }
  if (quantity > MAX_QUANTITY_PER_ITEM) {
    throw new CartError(`Maksimal ${MAX_QUANTITY_PER_ITEM} per item.`);
  }

  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    try {
      cart = await prisma.cart.create({ data: { userId } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        cart = await prisma.cart.findUniqueOrThrow({ where: { userId } });
      } else {
        throw err;
      }
    }
  }
  const cartId = cart.id;

  await prisma.$transaction(async (tx) => {
    const parfum = await tx.parfum.findUnique({
      where: { id: parfumId },
      select: { id: true, stock: true },
    });
    if (!parfum) {
      throw new CartError("Parfum tidak ditemukan.", 404);
    }
    if (parfum.stock <= 0) {
      throw new StockError("Parfum ini lagi habis stok. Cek lagi nanti ya!");
    }

    await tx.$queryRaw`SELECT id FROM carts WHERE id = ${cartId} FOR UPDATE`;

    const existing = await tx.cartItem.findUnique({
      where: { cartId_parfumId: { cartId, parfumId } },
    });
    const desired = (existing?.quantity ?? 0) + quantity;

    if (desired > parfum.stock) {
      throw new StockError(
        `Stok tidak cukup (sisa ${parfum.stock}). Kurangi jumlah ya!`
      );
    }
    if (desired > MAX_QUANTITY_PER_ITEM) {
      throw new CartError(`Maksimal ${MAX_QUANTITY_PER_ITEM} per item.`, 409);
    }

    try {
      await tx.cartItem.upsert({
        where: { cartId_parfumId: { cartId, parfumId } },
        create: { cartId, parfumId, quantity: desired },
        update: { quantity: desired },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        await tx.cartItem.update({
          where: { cartId_parfumId: { cartId, parfumId } },
          data: { quantity: desired },
        });
      } else {
        throw err;
      }
    }
  });

  return getCart(userId);
}

export async function updateCartItemQuantity(
  userId: string,
  itemId: string,
  quantity: number
): Promise<CartResponse | null> {
  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cart: { userId } },
    include: { parfum: { select: { stock: true } } },
  });
  if (!item) return null;

  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
  } else {
    const capped = Math.min(quantity, MAX_QUANTITY_PER_ITEM, Math.max(0, item.parfum.stock));
    if (capped < quantity) {
      throw new Error(`Stok tidak cukup. Maksimal ${item.parfum.stock} unit.`);
    }
    await prisma.cartItem.update({ where: { id: itemId }, data: { quantity: capped } });
  }

  return getCart(userId);
}

export async function removeCartItem(
  userId: string,
  itemId: string
): Promise<CartResponse | null> {
  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cart: { userId } },
  });
  if (!item) return null;

  await prisma.cartItem.delete({ where: { id: itemId } });
  return getCart(userId);
}

export async function clearCart(userId: string): Promise<void> {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) return;

  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
}
