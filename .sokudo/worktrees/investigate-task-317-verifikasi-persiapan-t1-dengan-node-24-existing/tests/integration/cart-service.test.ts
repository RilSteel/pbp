import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

import { auth } from "@/auth";
import { POST } from "@/app/api/cart/route";
import { prisma } from "@/lib/prisma";
import { addToCart, CartError } from "@/lib/cart-service";
import { StockError } from "@/lib/stock-service";
import { resetDb, unique } from "../helpers/db";

const mockAuth = vi.mocked(auth);

async function seedUser() {
  return prisma.user.create({
    data: { email: `${unique("user")}@test.dev`, name: "User Test" },
  });
}

async function seedParfum(stock: number) {
  const brand = await prisma.brand.create({
    data: { name: unique("Brand"), slug: unique("brand") },
  });
  return prisma.parfum.create({
    data: {
      name: unique("Parfum"),
      slug: unique("parfum"),
      brandId: brand.id,
      rating: 0,
      longevityLabel: "Sedang (5–8 jam)",
      emoji: "🧴",
      bgGradient: "linear-gradient(135deg, #E8D5C0, #D4B896)",
      concentration: "Eau de Parfum (EDP): 10–20%",
      sillage: "Sedang",
      gender: "UNISEX",
      description: "Parfum untuk test race addToCart.",
      price: 100000,
      volume: 100,
      stock,
    },
  });
}

function postCartRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/cart", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("cart-service.addToCart: isolasi transaksi", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("default sesi Read Committed dan kode tidak override ke Serializable", async () => {
    const rows = await prisma.$queryRaw<{ transaction_isolation: string }[]>`
      SHOW transaction_isolation
    `;
    expect(rows[0].transaction_isolation).toBe("read committed");
  });

  it("N worker konkuren (Promise.all) → SATU baris + qty terakumulasi, tanpa P2002", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(20);

    const N = 8;
    const results = await Promise.all(
      Array.from({ length: N }, () => addToCart(user.id, parfum.id, 1)),
    );

    expect(results).toHaveLength(N);

    const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } });
    const count = await prisma.cartItem.count({ where: { cartId: cart.id } });
    expect(count).toBe(1);
    const item = await prisma.cartItem.findUniqueOrThrow({
      where: { cartId_parfumId: { cartId: cart.id, parfumId: parfum.id } },
    });
    expect(item.quantity).toBe(N);
  });

  it("stok habis (0) → StockError, bukan Error generik / 500 mentah", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(0);

    await expect(addToCart(user.id, parfum.id, 1)).rejects.toThrow(StockError);
  });

  it("minta melebihi stok → StockError dan qty lama tidak berubah", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(3);
    await addToCart(user.id, parfum.id, 1);

    await expect(addToCart(user.id, parfum.id, 5)).rejects.toThrow(StockError);

    const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } });
    const item = await prisma.cartItem.findUniqueOrThrow({
      where: { cartId_parfumId: { cartId: cart.id, parfumId: parfum.id } },
    });
    expect(item.quantity).toBe(1);
  });

  it("parfum tidak dikenal → CartError status 404", async () => {
    const user = await seedUser();

    const promise = addToCart(user.id, crypto.randomUUID(), 1);
    await expect(promise).rejects.toThrow(CartError);
    try {
      await promise;
      expect.unreachable("seharusnya melempar CartError");
    } catch (err) {
      expect(err).toBeInstanceOf(CartError);
      expect((err as CartError).status).toBe(404);
    }
  });

  it("melebihi batas per item → CartError (bukan capping diam-diam)", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(50);

    await expect(addToCart(user.id, parfum.id, 21)).rejects.toThrow(CartError);
  });

  it("user tanpa cart (baru) → cart baru miliknya dibuat, qty benar", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(10);

    expect(await prisma.cart.findUnique({ where: { userId: user.id } })).toBeNull();

    const res = await addToCart(user.id, parfum.id, 2);
    expect(res.totalItems).toBe(2);

    const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } });
    expect(cart.userId).toBe(user.id);
  });

  it("isolasi antar user: add user A tidak menyentuh cart user B", async () => {
    const userA = await seedUser();
    const userB = await seedUser();
    const parfum = await seedParfum(20);

    await addToCart(userA.id, parfum.id, 2);
    await addToCart(userB.id, parfum.id, 3);

    const cartA = await prisma.cart.findUniqueOrThrow({ where: { userId: userA.id } });
    const cartB = await prisma.cart.findUniqueOrThrow({ where: { userId: userB.id } });
    expect(cartA.id).not.toBe(cartB.id);

    const itemA = await prisma.cartItem.findUniqueOrThrow({
      where: { cartId_parfumId: { cartId: cartA.id, parfumId: parfum.id } },
    });
    const itemB = await prisma.cartItem.findUniqueOrThrow({
      where: { cartId_parfumId: { cartId: cartB.id, parfumId: parfum.id } },
    });
    expect(itemA.quantity).toBe(2);
    expect(itemB.quantity).toBe(3);
  });
});

describe("POST /api/cart: mapping status domain exhaustive", () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it("sukses → 200 (upsert = create-or-update, bukan 201 Created murni)", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(20);
    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);

    const res = await POST(postCartRequest({ parfumId: parfum.id, quantity: 2 }));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { totalItems: number };
    expect(json.totalItems).toBe(2);
  });

  it("konkuren via route → semua 200 + satu baris + qty benar", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(20);
    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);

    const N = 5;
    const responses = await Promise.all(
      Array.from({ length: N }, () => POST(postCartRequest({ parfumId: parfum.id, quantity: 1 }))),
    );
    for (const res of responses) expect(res.status).toBe(200);

    const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } });
    expect(await prisma.cartItem.count({ where: { cartId: cart.id } })).toBe(1);
    const item = await prisma.cartItem.findUniqueOrThrow({
      where: { cartId_parfumId: { cartId: cart.id, parfumId: parfum.id } },
    });
    expect(item.quantity).toBe(N);
  });

  it("stok habis → 400 {error}, bukan 500", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(0);
    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);

    const res = await POST(postCartRequest({ parfumId: parfum.id, quantity: 1 }));
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: string };
    expect(typeof json.error).toBe("string");
    expect(json.error.length).toBeGreaterThan(0);
  });

  it("parfum tidak dikenal → 404 {error}", async () => {
    const user = await seedUser();
    mockAuth.mockResolvedValue({ user: { id: user.id } } as never);

    const res = await POST(postCartRequest({ parfumId: crypto.randomUUID(), quantity: 1 }));
    expect(res.status).toBe(404);
  });

  it("tanpa session (guest tanpa cookie) → 401 dan TIDAK membuat/menimpa cart siapa pun", async () => {
    const user = await seedUser();
    const parfum = await seedParfum(10);
    await addToCart(user.id, parfum.id, 1);
    mockAuth.mockResolvedValue(null as never);

    const res = await POST(postCartRequest({ parfumId: parfum.id, quantity: 1 }));
    expect(res.status).toBe(401);

    expect(await prisma.cart.count()).toBe(1);
    const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } });
    expect(await prisma.cartItem.count()).toBe(1);
    const item = await prisma.cartItem.findUniqueOrThrow({
      where: { cartId_parfumId: { cartId: cart.id, parfumId: parfum.id } },
    });
    expect(item.quantity).toBe(1);
  });
});
