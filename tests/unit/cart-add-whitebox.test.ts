// White box test: addToCart (src/lib/cart-service.ts), proses S3-3-A Mengelola Keranjang Belanja
// Decision node:
//   D1  quantity bukan integer ATAU quantity < 1          (2 predikat)
//   D2  quantity > 20                                    (1)
//   D3  cart belum ada                                   (1)
//   D4  create cart gagal P2002                          (exception handler)
//   D5  parfum tidak ditemukan                           (1)
//   D6  stok <= 0                                        (1)
//   D7  desired > stok                                   (1)
//   D8  desired > 20                                     (1)
//   D9  upsert gagal P2002                               (exception handler)
// Basis path: 13 jalur uji (P1 sampai P13). Predikat total 10, ditambah jalur pengecualian dari dua try/catch.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prisma } from "@prisma/client";

const h = vi.hoisted(() => {
  const tx = {
    parfum: { findUnique: vi.fn() },
    $queryRaw: vi.fn(),
    cartItem: { findUnique: vi.fn(), upsert: vi.fn(), update: vi.fn() },
  };
  const prisma = {
    cart: { findUnique: vi.fn(), create: vi.fn(), findUniqueOrThrow: vi.fn() },
    $transaction: vi.fn(),
  };
  return { prisma, tx };
});

vi.mock("@/lib/prisma", () => ({ prisma: h.prisma }));

import { addToCart, CartError } from "@/lib/cart-service";
import { StockError } from "@/lib/stock-service";

function p2002() {
  return new Prisma.PrismaClientKnownRequestError("Unique constraint", {
    code: "P2002",
    clientVersion: "test",
  });
}

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  totalItems: 0,
  totalWeightGram: 0,
};

beforeEach(() => {
  vi.resetAllMocks();
  h.prisma.$transaction.mockImplementation(
    async (fn: (t: unknown) => Promise<unknown>) => fn(h.tx),
  );
  h.tx.$queryRaw.mockResolvedValue([]);
  h.tx.cartItem.findUnique.mockResolvedValue(null);
  h.tx.cartItem.upsert.mockResolvedValue({});
  h.tx.cartItem.update.mockResolvedValue({});
  // Pemanggilan pertama: cart milik addToCart. Pemanggilan berikutnya: getCart (default null -> keranjang kosong).
  h.prisma.cart.findUnique.mockResolvedValueOnce({ id: "c1" });
  h.prisma.cart.findUnique.mockResolvedValue(null);
});

describe("addToCart - white box basis paths", () => {
  it("P1 (baseline): quantity 2, cart ada, stok 10, item baru -> upsert quantity 2", async () => {
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 10 });

    const res = await addToCart("u1", "p1", 2);

    expect(res).toEqual(EMPTY_CART);
    expect(h.tx.cartItem.upsert).toHaveBeenCalledWith({
      where: { cartId_parfumId: { cartId: "c1", parfumId: "p1" } },
      create: { cartId: "c1", parfumId: "p1", quantity: 2 },
      update: { quantity: 2 },
    });
  });

  it("P2 (D1 true, quantity 0): CartError 400 bilangan bulat minimal 1", async () => {
    await expect(addToCart("u1", "p1", 0)).rejects.toMatchObject({
      message: "Jumlah harus bilangan bulat minimal 1.",
      status: 400,
    });
    expect(h.prisma.cart.findUnique).not.toHaveBeenCalled();
  });

  it("P3 (D1 true, quantity 1.5 bukan integer): CartError 400 bilangan bulat minimal 1", async () => {
    await expect(addToCart("u1", "p1", 1.5)).rejects.toMatchObject({
      message: "Jumlah harus bilangan bulat minimal 1.",
      status: 400,
    });
  });

  it("P4 (D2 true, quantity 21): CartError 400 maksimal 20 per item", async () => {
    await expect(addToCart("u1", "p1", 21)).rejects.toMatchObject({
      message: "Maksimal 20 per item.",
      status: 400,
    });
    expect(h.prisma.cart.findUnique).not.toHaveBeenCalled();
  });

  it("P5 (D3 true, cart belum ada, create berhasil): cart baru dibuat dan dipakai", async () => {
    h.prisma.cart.findUnique.mockReset();
    h.prisma.cart.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValue(null);
    h.prisma.cart.create.mockResolvedValue({ id: "c2" });
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 10 });

    await addToCart("u1", "p1", 1);

    expect(h.prisma.cart.create).toHaveBeenCalledWith({
      data: { userId: "u1" },
    });
    expect(h.tx.cartItem.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ cartId: "c2" }),
      }),
    );
  });

  it("P6 (D4, create gagal P2002 karena race): ambil cart yang sudah ada", async () => {
    h.prisma.cart.findUnique.mockReset();
    h.prisma.cart.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValue(null);
    h.prisma.cart.create.mockRejectedValue(p2002());
    h.prisma.cart.findUniqueOrThrow.mockResolvedValue({ id: "c3" });
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 10 });

    await addToCart("u1", "p1", 1);

    expect(h.prisma.cart.findUniqueOrThrow).toHaveBeenCalledWith({
      where: { userId: "u1" },
    });
    expect(h.tx.cartItem.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ cartId: "c3" }),
      }),
    );
  });

  it("P7 (D4, create gagal error lain): error diteruskan, tidak ada transaksi", async () => {
    h.prisma.cart.findUnique.mockReset();
    h.prisma.cart.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValue(null);
    h.prisma.cart.create.mockRejectedValue(new Error("db down"));

    await expect(addToCart("u1", "p1", 1)).rejects.toThrow("db down");
    expect(h.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("P8 (D5 true, parfum tidak ada): CartError 404", async () => {
    h.tx.parfum.findUnique.mockResolvedValue(null);

    await expect(addToCart("u1", "p404", 1)).rejects.toMatchObject({
      message: "Parfum tidak ditemukan.",
      status: 404,
    });
    expect(h.tx.cartItem.upsert).not.toHaveBeenCalled();
  });

  it("P9 (D6 true, stok 0): StockError habis stok", async () => {
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 0 });
    const err = await addToCart("u1", "p1", 1).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(StockError);
    expect((err as Error).message).toBe(
      "Parfum ini lagi habis stok. Cek lagi nanti ya!",
    );
    expect(h.tx.cartItem.upsert).not.toHaveBeenCalled();
  });

  it("P10 (D7 true, desired 5 > stok 3): StockError stok tidak cukup", async () => {
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 3 });

    await expect(addToCart("u1", "p1", 5)).rejects.toThrow(
      "Stok tidak cukup (sisa 3). Kurangi jumlah ya!",
    );
    expect(h.tx.cartItem.upsert).not.toHaveBeenCalled();
  });

  it("P11 (D8 true, desired 21 melewati cek stok): CartError 409 maksimal 20", async () => {
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 30 });
    h.tx.cartItem.findUnique.mockResolvedValue({ quantity: 18 });

    await expect(addToCart("u1", "p1", 3)).rejects.toMatchObject({
      message: "Maksimal 20 per item.",
      status: 409,
    });
    expect(h.tx.cartItem.upsert).not.toHaveBeenCalled();
  });

  it("P12 (D9, upsert gagal P2002): fallback ke cartItem.update dengan quantity desired", async () => {
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 10 });
    h.tx.cartItem.findUnique.mockResolvedValue({ quantity: 1 });
    h.tx.cartItem.upsert.mockRejectedValue(p2002());

    await addToCart("u1", "p1", 2);

    expect(h.tx.cartItem.update).toHaveBeenCalledWith({
      where: { cartId_parfumId: { cartId: "c1", parfumId: "p1" } },
      data: { quantity: 3 },
    });
  });

  it("P13 (D9, upsert gagal error lain): error diteruskan, update tidak dipanggil", async () => {
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 10 });
    h.tx.cartItem.upsert.mockRejectedValue(new Error("deadlock"));

    await expect(addToCart("u1", "p1", 1)).rejects.toThrow("deadlock");
    expect(h.tx.cartItem.update).not.toHaveBeenCalled();
  });
});

describe("addToCart - nilai batas (boundary)", () => {
  it("quantity tepat 20 dengan stok 20 diterima", async () => {
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 20 });
    await expect(addToCart("u1", "p1", 20)).resolves.toEqual(EMPTY_CART);
  });

  it("total desired tepat 20 (10 existing + 10) diterima", async () => {
    h.tx.parfum.findUnique.mockResolvedValue({ id: "p1", stock: 50 });
    h.tx.cartItem.findUnique.mockResolvedValue({ quantity: 10 });

    await addToCart("u1", "p1", 10);

    expect(h.tx.cartItem.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: { quantity: 20 } }),
    );
  });
});
