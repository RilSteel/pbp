import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";


const PAGE = join(process.cwd(), "src/app/(storefront)/orders/[id]/page.tsx");
const src = () => readFileSync(PAGE, "utf8");

describe("kontrak polling order-detail (TASK-006)", () => {
  it("nominal 5000ms dengan jitter [4000,6000]ms pada DELAY saja", () => {
    const s = src();
    expect(s).toContain("4000 + Math.random() * 2000");
    expect(s.match(/setInterval\(/g)?.length).toBe(1);
  });

  it("tepat 24 attempts (bukan rentang [20,26])", () => {
    const s = src();
    expect(s).toContain("tries >= 24");
    expect(s).toContain("(percobaan {pollAttempts}/24)");
    expect(s).toContain("Pemeriksaan otomatis selesai (24x)");
  });

  it("clearInterval tepat sekali per terminal/unmount/cap (penjaga tunggal)", () => {
    const s = src();
    expect(s).toContain("function clearOnce");
    expect(s.match(/clearOnce\(timer\)/g)?.length).toBeGreaterThanOrEqual(3);
    expect(s.match(/clearInterval\(/g)?.length).toBe(1);
  });

  it("banner gagal + sticky-3 + reset saat sukses + tombol Refresh status", () => {
    const s = src();
    expect(s).toContain("Gagal memuat status. Mencoba lagi…");
    expect(s).toContain("failStreakRef.current >= 3");
    expect(s).toContain("poll-banner-sticky");
    expect(s).toContain("Refresh status");
  });

  it("network error tidak memakan jatah attempt (tries hanya +1 saat sukses)", () => {
    const s = src();
    const tryBlock = s.slice(s.indexOf("const timer = setInterval"), s.indexOf("document.addEventListener"));
    expect(tryBlock).toContain("tries += 1");
    const catchBlock = tryBlock.slice(tryBlock.indexOf("} catch {"));
    expect(catchBlock).not.toContain("tries +=");
  });

  it("Snap query param: validasi order_id==pageId + refetch tunggal + hapus SEMUA param", () => {
    const s = src();
    expect(s).toContain("qOrderId && qOrderId === id");
    expect(s).toContain("router.replace(window.location.pathname)");
    expect(s).toContain("transaction_status");
    expect(s).toContain("status_code");
  });

  it("visibilitychange: hidden jeda + resume refetch + removeEventListener saat unmount", () => {
    const s = src();
    expect(s).toContain('document.addEventListener("visibilitychange", onVisibility)');
    expect(s).toContain('document.removeEventListener("visibilitychange", onVisibility)');
    expect(s).toContain("if (document.hidden) return;");
  });

  it("tanpa link WhatsApp order; fallback generik untuk order lama non-midtrans", () => {
    const s = src();
    expect(s).not.toContain("buildWhatsAppOrderLink");
    expect(s).not.toContain("Konfirmasi via WhatsApp");
    expect(s).not.toContain("wa.me");
    expect(s).toContain('order.paymentMethod !== "midtrans"');
    expect(s).toContain("Hubungi admin untuk konfirmasi pembayaran");
  });

  it("tombol bayar Midtrans tetap POST + Idempotency-Key", () => {
    const s = src();
    expect(s).toContain('order.paymentMethod === "midtrans"');
    expect(s).toContain('method: "POST"');
    expect(s).toContain('"/api/payment/midtrans/checkout"');
    expect(s).toContain('"Idempotency-Key"');
  });

  it("whatsapp.ts: order-link dicabut, PDP/kontak tetap ada", () => {
    const w = readFileSync(join(process.cwd(), "src/lib/whatsapp.ts"), "utf8");
    expect(w).not.toContain("buildWhatsAppOrderLink");
    expect(w).not.toContain("WhatsAppOrder");
    expect(w).toContain("buildWhatsAppLink");
    expect(w).toContain("isWhatsAppConfigured");
  });

  it("tanpa fetch/setInterval top-level module", () => {
    const lines = src().split("\n");
    for (const line of lines) {
      expect(line).not.toMatch(/^fetch\s*\(/);
      expect(line).not.toMatch(/^setInterval\s*\(/);
      expect(line).not.toMatch(/^setTimeout\s*\(/);
      expect(line).not.toMatch(/^clearInterval\s*\(/);
    }
  });
});
