import { describe, it, expect } from "vitest";
import { buildOrderEmailHtml } from "@/lib/email";
import type { OrderDetailResponse } from "@/lib/api-types";

function baseOrder(overrides: Partial<OrderDetailResponse> = {}): OrderDetailResponse {
  return {
    id: "order-12345678",
    status: "PENDING_PAYMENT",
    channel: "ONLINE",
    paymentMethod: "cash",
    paymentTransactionId: null,
    paymentStatus: "pending",
    userEmailSnapshot: "buyer@test.dev",
    recipientName: "Budi Santoso",
    recipientPhone: "081234567890",
    fullAddress: "Jl. Merdeka No. 1",
    provinceName: "Jawa Barat",
    cityName: "Bandung",
    districtName: "Cicendo",
    postalCode: "40171",
    subtotal: 100000,
    shippingCost: 12000,
    rajaOngkirCityId: "123",
    courier: "jne",
    service: "REG",
    total: 112000,
    items: [
      {
        id: "item-1",
        parfumId: "parfum-1",
        parfumName: "Afnan 9PM",
        priceAtOrder: 100000,
        quantity: 1,
        weightGramsSnapshot: 1000,
      },
    ],
    createdAt: new Date().toISOString(),
    expiresAt: null,
    paidAt: null,
    processingAt: null,
    shippedAt: null,
    completedAt: null,
    trackingNumber: null,
    cancelledAt: null,
    cancelReason: null,
    processedBy: null,
    ...overrides,
  };
}

describe("buildOrderEmailHtml: cabang template (TASK-007)", () => {
  it("midtrans = link Snap + expiry, TANPA teks cash/WhatsApp", () => {
    const html = buildOrderEmailHtml(baseOrder({ paymentMethod: "midtrans" }), {
      snapPayUrl: "https://app.sandbox.midtrans.com/snap/v2/vtweb/tok-1",
      snapExpiry: "2026-09-21T00:00:00.000Z",
    });
    expect(html).toContain("https://app.sandbox.midtrans.com/snap/v2/vtweb/tok-1");
    expect(html).toContain("2026-09-21T00:00:00.000Z");
    expect(html).toContain("Bayar Sekarang");
    expect(html).not.toMatch(/WhatsApp/i);
    expect(html).not.toMatch(/manual/i);
  });

  it("cash = teks manual/WhatsApp legacy, TANPA link Snap", () => {
    const html = buildOrderEmailHtml(baseOrder({ paymentMethod: "cash" }));
    expect(html).toMatch(/WhatsApp/);
    expect(html).toMatch(/24 jam/);
    expect(html).not.toContain("snap/v2/vtweb");
    expect(html).not.toContain("Bayar Sekarang");
  });

  it("unknown (qris) = default aman tetap terkirim, tanpa klaim channel", () => {
    const html = buildOrderEmailHtml(baseOrder({ paymentMethod: "qris" }));
    expect(html).toContain("sedang diproses");
    expect(html).not.toContain("snap/v2/vtweb");
    expect(html).not.toMatch(/WhatsApp/i);
  });

  it("escape nama penerima agar tidak injeksi HTML", () => {
    const html = buildOrderEmailHtml(
      baseOrder({ recipientName: "<img src=x onerror=alert(1)>" })
    );
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img");
  });
});
