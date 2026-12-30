import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  decidePosPoll,
  POS_POLL_INTERVAL_MS,
  POS_POLL_MAX_ATTEMPTS,
} from "@/lib/pos-payment-client";


function src(rel: string): string {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("batas polling kasir (P2 Item 3)", () => {
  it("interval dikunci 5 detik (dari P1, tidak diubah)", () => {
    expect(POS_POLL_INTERVAL_MS).toBe(5000);
  });

  it("batas 24 percobaan = 2 menit pemantauan UI", () => {
    expect(POS_POLL_MAX_ATTEMPTS).toBe(24);
    expect(POS_POLL_MAX_ATTEMPTS * (POS_POLL_INTERVAL_MS / 1000)).toBe(120);
  });

  it("PAID/CANCELLED menang atas hitungan — berhenti dengan aksi benar", () => {
    expect(decidePosPoll("PAID", 1)).toBe("paid");
    expect(decidePosPoll("CANCELLED", 1)).toBe("cancelled");
    expect(decidePosPoll("PAID", 24)).toBe("paid");
    expect(decidePosPoll("CANCELLED", 99)).toBe("cancelled");
  });

  it("sebelum batas dan belum final → keep (fetch jalan terus)", () => {
    expect(decidePosPoll("PENDING_PAYMENT", 1)).toBe("keep");
    expect(decidePosPoll("PENDING_PAYMENT", 23)).toBe("keep");
    expect(decidePosPoll(null, 5)).toBe("keep");
  });

  it("tepat di batas tanpa status final → timeout (fetch berhenti, tampil pesan)", () => {
    expect(decidePosPoll("PENDING_PAYMENT", 24)).toBe("timeout");
    expect(decidePosPoll(null, 24)).toBe("timeout");
    expect(decidePosPoll("PENDING_PAYMENT", 25)).toBe("timeout");
  });
});

describe("teks kedaluwarsa ikut server 2 jam (P2 Item 3)", () => {
  it("CheckoutForm menulis '2 jam', tidak ada lagi '2 menit' sebagai batas bayar", () => {
    const form = src("src/components/cashier/CheckoutForm.tsx");
    expect(form).toContain("dalam 2 jam");
    expect(form).not.toContain("dalam 2 menit");
    expect(form).toContain("order-service.ts:459-460");
  });

  it("server tidak disentuh: POS non-cash tetap 2 jam", () => {
    const service = src("src/lib/order-service.ts");
    expect(service).toContain("isPOS ? 2 : ORDER_PAYMENT_LIMIT_HOURS");
  });

  it("pesan timeout + tombol pantau-ulang ada di layar tunggu", () => {
    const form = src("src/components/cashier/CheckoutForm.tsx");
    expect(form).toContain("belum terkonfirmasi otomatis setelah 2 menit");
    expect(form).toContain("tetap berlaku 2 jam");
    expect(form).toContain("Pantau Lagi 2 Menit");
    expect(form).toContain("decidePosPoll");
    expect(form).toContain("POS_POLL_INTERVAL_MS");
  });
});
