// White box test: adjustStock (src/lib/stock-service.ts), proses S2-2-E Penyesuaian Stok Parfum
// Decision node: D1 locked kosong | D2 mode delta/target (ternary) | D3 delta tidak integer atau nol |
//                D3b di dalam: mode target dan delta nol | D4 stok akhir negatif
// Basis path: 8 jalur (V(G) = 7 predikat + 1)
import { describe, it, expect, vi, beforeEach } from "vitest";
import { adjustStock, StockError } from "@/lib/stock-service";

type Locked = { id: string; name: string; stock: number }[];

function makeTx(locked: Locked) {
  return {
    $queryRaw: vi.fn().mockResolvedValue(locked),
    parfum: {
      update: vi.fn().mockImplementation(async ({ data }: { data: { stock: number } }) => ({
        stock: data.stock,
        name: "Oud Royal",
      })),
    },
    stockMovement: { create: vi.fn().mockResolvedValue({}) },
  };
}

const META = { reason: "Stok opname bulanan", createdBy: "admin-1" };

describe("adjustStock - white box basis paths", () => {
  let tx: ReturnType<typeof makeTx>;

  beforeEach(() => {
    tx = makeTx([{ id: "p1", name: "Oud Royal", stock: 10 }]);
  });

  it("P1 (baseline): mode delta, delta 5 valid, stok 10 -> 15", async () => {
    const res = await adjustStock(tx as never, "p1", { delta: 5 }, META);

    expect(res).toEqual({ stockAfter: 15, delta: 5 });
    expect(tx.parfum.update).toHaveBeenCalledWith({
      where: { id: "p1" },
      data: { stock: 15 },
      select: { stock: true, name: true },
    });
    expect(tx.stockMovement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        parfumId: "p1",
        delta: 5,
        stockAfter: 15,
        type: "ADJUSTMENT",
        reason: "Stok opname bulanan",
        createdBy: "admin-1",
      }),
    });
  });

  it("P2 (D1 true): parfum tidak ditemukan di FOR UPDATE -> StockError, tidak ada update", async () => {
    tx = makeTx([]);

    await expect(adjustStock(tx as never, "p404", { delta: 5 }, META)).rejects.toThrow(
      "Parfum tidak ditemukan untuk penyesuaian stok.",
    );
    await expect(adjustStock(tx as never, "p404", { delta: 5 }, META)).rejects.toBeInstanceOf(
      StockError,
    );
    expect(tx.parfum.update).not.toHaveBeenCalled();
  });

  it("P3 (D2 false): mode target, target 20 dari stok 10 -> delta 10, stok 20", async () => {
    const res = await adjustStock(tx as never, "p1", { targetStock: 20 }, META);

    expect(res).toEqual({ stockAfter: 20, delta: 10 });
    expect(tx.stockMovement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ delta: 10, stockAfter: 20 }),
    });
  });

  it("P4 (D3 true, tidak integer): delta 1.5 -> StockError bilangan bulat", async () => {
    await expect(adjustStock(tx as never, "p1", { delta: 1.5 }, META)).rejects.toThrow(
      "Delta penyesuaian harus bilangan bulat tidak nol.",
    );
    expect(tx.parfum.update).not.toHaveBeenCalled();
  });

  it("P5 (D3 true, delta nol di mode delta): delta 0 -> StockError bilangan bulat", async () => {
    await expect(adjustStock(tx as never, "p1", { delta: 0 }, META)).rejects.toThrow(
      "Delta penyesuaian harus bilangan bulat tidak nol.",
    );
    expect(tx.parfum.update).not.toHaveBeenCalled();
  });

  it("P6 (D3b true, mode target): target sama dengan stok -> StockError tidak ada perubahan", async () => {
    await expect(adjustStock(tx as never, "p1", { targetStock: 10 }, META)).rejects.toThrow(
      "Stok sudah sama dengan target, tidak ada perubahan.",
    );
    expect(tx.parfum.update).not.toHaveBeenCalled();
  });

  it("P7 (D4 true): delta -20 dari stok 10 -> StockError stok negatif", async () => {
    await expect(adjustStock(tx as never, "p1", { delta: -20 }, META)).rejects.toThrow(
      "Penyesuaian ditolak: stok Oud Royal akan negatif (10 + -20).",
    );
    expect(tx.parfum.update).not.toHaveBeenCalled();
  });

  it("P8 (D3 true karena bukan integer, mode target): target 12.5 -> delta 2.5 -> StockError", async () => {
    await expect(adjustStock(tx as never, "p1", { targetStock: 12.5 }, META)).rejects.toThrow(
      "Delta penyesuaian harus bilangan bulat tidak nol.",
    );
    expect(tx.parfum.update).not.toHaveBeenCalled();
  });
});

describe("adjustStock - nilai batas (boundary)", () => {
  it("delta yang menghabiskan stok tepat 0 diterima", async () => {
    const tx = makeTx([{ id: "p1", name: "Oud Royal", stock: 10 }]);
    const res = await adjustStock(tx as never, "p1", { delta: -10 }, META);
    expect(res).toEqual({ stockAfter: 0, delta: -10 });
  });

  it("target 0 dari stok 5 diterima sebagai delta -5", async () => {
    const tx = makeTx([{ id: "p1", name: "Oud Royal", stock: 5 }]);
    const res = await adjustStock(tx as never, "p1", { targetStock: 0 }, META);
    expect(res).toEqual({ stockAfter: 0, delta: -5 });
  });
});