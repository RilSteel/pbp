import { describe, it, expect } from "vitest";
import {
  canTransition,
  TRANSITIONS,
  ORDER_STATUSES,
  ORDER_PAYMENT_LIMIT_HOURS,
  ORDER_STATUS_LABELS,
  normalizeTrackingNumber,
  TRACKING_NUMBER_MAX_LENGTH,
} from "@/lib/order-status";

describe("order-status / canTransition", () => {
  it("mengizinkan transisi maju yang legal", () => {
    expect(canTransition("PENDING_PAYMENT", "PAID")).toBe(true);
    expect(canTransition("PENDING_PAYMENT", "CANCELLED")).toBe(true);
    expect(canTransition("PAID", "PROCESSING")).toBe(true);
    expect(canTransition("PAID", "CANCELLED")).toBe(true);
    expect(canTransition("PROCESSING", "SHIPPED")).toBe(true);
    expect(canTransition("PROCESSING", "CANCELLED")).toBe(true);
    expect(canTransition("SHIPPED", "COMPLETED")).toBe(true);
  });

  it("PROCESSING wajib dilewati: PAID→SHIPPED langsung ilegal", () => {
    expect(canTransition("PAID", "SHIPPED")).toBe(false);
    expect(canTransition("PROCESSING", "PAID")).toBe(false);
    expect(canTransition("PROCESSING", "COMPLETED")).toBe(false);
  });

  it("SHIPPED final: SHIPPED→CANCELLED ilegal (stok tidak boleh balik setelah barang dikirim)", () => {
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
    expect(canTransition("SHIPPED", "PAID")).toBe(false);
    expect(canTransition("SHIPPED", "PENDING_PAYMENT")).toBe(false);
  });

  it("matriks 6x6 exhaustive: hanya transisi legal yang true", () => {
    const legal: Array<[string, string]> = [
      ["PENDING_PAYMENT", "PAID"],
      ["PENDING_PAYMENT", "CANCELLED"],
      ["PAID", "PROCESSING"],
      ["PAID", "CANCELLED"],
      ["PROCESSING", "SHIPPED"],
      ["PROCESSING", "CANCELLED"],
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

  it("label status PROCESSING = Diproses", () => {
    expect(ORDER_STATUS_LABELS.PROCESSING).toBe("Diproses");
  });

  it("normalizeTrackingNumber: trim, 1–64 karakter, tanpa karakter kontrol", () => {
    expect(normalizeTrackingNumber("  JNE123456  ")).toBe("JNE123456");
    expect(normalizeTrackingNumber("")).toBeNull();
    expect(normalizeTrackingNumber("   ")).toBeNull();
    expect(normalizeTrackingNumber(undefined)).toBeNull();
    expect(normalizeTrackingNumber(12345)).toBeNull();
    expect(normalizeTrackingNumber("a".repeat(TRACKING_NUMBER_MAX_LENGTH))).not.toBeNull();
    expect(normalizeTrackingNumber("a".repeat(TRACKING_NUMBER_MAX_LENGTH + 1))).toBeNull();
    expect(normalizeTrackingNumber("AB\nCD")).toBeNull();
  });

  it("window pembayaran manual tetap 24 jam", () => {
    expect(ORDER_PAYMENT_LIMIT_HOURS).toBe(24);
  });
});