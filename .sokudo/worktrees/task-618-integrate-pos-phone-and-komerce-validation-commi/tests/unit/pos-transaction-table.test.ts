import { describe, expect, it } from "vitest";
import { formatPaymentMethod } from "@/components/admin/kasir/TransactionHistoryTable";

describe("label metode pembayaran riwayat POS", () => {
  it("menampilkan QRIS untuk transaksi lama", () => {
    expect(formatPaymentMethod("qris")).toBe("QRIS");
  });

  it("menampilkan metode tak dikenal tanpa menyembunyikan data lama", () => {
    expect(formatPaymentMethod("metode_lama")).toBe("metode_lama");
    expect(formatPaymentMethod(null)).toBe("—");
  });
});
