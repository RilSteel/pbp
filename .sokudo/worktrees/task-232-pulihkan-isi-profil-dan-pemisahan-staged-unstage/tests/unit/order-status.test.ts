import { describe, it, expect } from "vitest";
import {
  canTransition,
  TRANSITIONS,
  ORDER_STATUSES,
  ORDER_PAYMENT_LIMIT_HOURS,
  ORDER_STATUS_LABELS,
} from "@/lib/order-status";

describe("order-status / canTransition", () => {
  it("mengizinkan transisi maju yang legal", () => {
    expect(canTransition("PENDING_PAYMENT", "PAID")).toBe(true);
    expect(canTransition("PENDING_PAYMENT", "CANCELLED")).toBe(true);
    expect(canTransition("PAID", "SHIPPED")).toBe(true);
    expect(canTransition("PAID", "CANCELLED")).toBe(true);
    expect(canTransition("SHIPPED", "COMPLETED")).toBe(true);
  });

  it("SHIPPED final: SHIPPED→CANCELLED ilegal (stok tidak boleh balik setelah barang dikirim)", () => {
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
    expect(canTransition("SHIPPED", "PAID")).toBe(false);
    expect(canTransition("SHIPPED", "PENDING_PAYMENT")).toBe(false);
  });

  it("matriks 5x5 exhaustive: hanya transisi legal yang true", () => {
    const legal: Array<[string, string]> = [
      ["PENDING_PAYMENT", "PAID"],
      ["PENDING_PAYMENT", "CANCELLED"],
      ["PAID", "SHIPPED"],
      ["PAID", "CANCELLED"],
      ["SHIPPED", "COMPLETED"],
    ];
    const legalSet = new Set(legal.map(([f, t]) => `${f}→${t}`));
    for (const from of ORDER_STATUSES) {
      for (const to of ORDER_STATUSES) {
        if (from === to) continue;
        expect(canTransition(from, to)).toBe(legalSet.has(`${from}→${to}`));
      }
    }
  });

  it("menolak lompatan status ilegal", () => {
    expect(canTransition("PENDING_PAYMENT", "SHIPPED")).toBe(false);
    expect(canTransition("PENDING_PAYMENT", "COMPLETED")).toBe(false);
    expect(canTransition("PAID", "COMPLETED")).toBe(false);
  });

  it("status terminal (COMPLETED/CANCELLED) tidak bisa pindah ke mana pun", () => {
    expect(canTransition("COMPLETED", "CANCELLED")).toBe(false);
    expect(canTransition("COMPLETED", "PAID")).toBe(false);
    expect(canTransition("CANCELLED", "PENDING_PAYMENT")).toBe(false);
    expect(canTransition("CANCELLED", "SHIPPED")).toBe(false);
  });

  it("setiap status punya entri di TRANSITIONS (exhaustiveness)", () => {
    for (const status of ORDER_STATUSES) {
      expect(Array.isArray(TRANSITIONS[status])).toBe(true);
    }
  });

  it("tidak ada status yang terlewat di ORDER_STATUSES vs TRANSITIONS", () => {
    expect(Object.keys(TRANSITIONS).sort()).toEqual([...ORDER_STATUSES].sort());
    expect(Object.keys(ORDER_STATUS_LABELS).sort()).toEqual([...ORDER_STATUSES].sort());
  });

  it("window pembayaran manual tetap 24 jam", () => {
    expect(ORDER_PAYMENT_LIMIT_HOURS).toBe(24);
  });
});