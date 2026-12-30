import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), findFirst: vi.fn(), print: vi.fn() }));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { order: { findFirst: mocks.findFirst } } }));
vi.mock("next/navigation", () => ({
  notFound: () => { throw new Error("NEXT_NOT_FOUND"); },
  redirect: (url: string) => { throw new Error(`NEXT_REDIRECT:${url}`); },
}));

import InvoicePage, { revalidate } from "@/app/(storefront)/orders/[id]/invoice/page";
import PrintInvoiceButton from "@/components/orders/PrintInvoiceButton";

const snapshot = {
  id: "order-owned", createdAt: new Date("2026-10-01T04:30:00Z"), status: "PAID",
  recipientName: "Pembeli Snapshot", recipientPhone: "081234567890", userEmailSnapshot: "buyer@example.test",
  fullAddress: "Jalan Snapshot 10", provinceName: "Jawa Barat", cityName: "Bandung", districtName: "Coblong", postalCode: "40132",
  subtotal: 250000, shippingCost: 25000, total: 275000, paymentMethod: "midtrans", paymentStatus: "settlement",
  paidAt: new Date("2026-10-01T04:35:00Z"),
  items: [{ id: "item-1", parfumName: "Produk Snapshot", priceAtOrder: 125000, quantity: 2 }],
};
const page = () => InvoicePage({ params: Promise.resolve({ id: "order-owned" }) });
const markup = async () => renderToStaticMarkup(await page());
beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "owner-1", role: "user" } });
  mocks.findFirst.mockImplementation(async ({ where }: { where: { id: string; userId: string } }) =>
    where.id === "order-owned" && where.userId === "owner-1" ? snapshot : null);
});
afterEach(() => vi.unstubAllGlobals());

describe("T4 invoice server page with mocked ownership query", () => {
  it.each(["user", "admin"])("returns 404 for another owner's order even with role %s", async (role) => {
    mocks.auth.mockResolvedValue({ user: { id: "foreign-user", role } });
    await expect(page()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.findFirst.mock.calls[0][0].where).toEqual({ id: "order-owned", userId: "foreign-user" });
  });

  it("returns 404 for a missing order", async () => {
    mocks.findFirst.mockResolvedValue(null);
    await expect(page()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("redirects guests before querying private data", async () => {
    mocks.auth.mockResolvedValue(null);
    await expect(page()).rejects.toThrow("NEXT_REDIRECT:/login?callbackUrl=%2Forders%2Forder-owned%2Finvoice");
    expect(mocks.findFirst).not.toHaveBeenCalled();
  });

  it.each(["PAID", "PROCESSING", "SHIPPED", "COMPLETED"])("renders paid status %s using snapshot values", async (status) => {
    mocks.findFirst.mockResolvedValue({ ...snapshot, status });
    const html = await markup();
    for (const value of ["order-owned", "Pembeli Snapshot", "buyer@example.test", "Jalan Snapshot 10", "081234567890", "Produk Snapshot", "125.000", "250.000", "25.000", "275.000", "Lunas", "settlement", "midtrans", "Cetak Invoice"]) {
      expect(html).toContain(value);
    }
    expect(html).toContain('dateTime="2026-10-01T04:30:00.000Z"');
    expect(html).toContain('dateTime="2026-10-01T04:35:00.000Z"');
    expect(html).toMatch(/<td[^>]*>2<\/td>/);
    expect(html).toContain('scope="col"');
    expect(revalidate).toBe(0);
  });

  it("shows the exact unpaid message without rendering buyer data or print control", async () => {
    mocks.findFirst.mockResolvedValue({ ...snapshot, status: "PENDING_PAYMENT" });
    const html = await markup();
    expect(html).toContain("invoice tersedia setelah pembayaran");
    expect(html).not.toContain("Pembeli Snapshot");
    expect(html).not.toContain("275.000");
    expect(html).not.toContain("Cetak Invoice");
  });

  it.each(["Bandung", "Bogor"])("shows the snapshot city name without a type note for snapshot city %s", async (cityName) => {
    mocks.findFirst.mockResolvedValue({ ...snapshot, cityName });
    const html = await markup();
    expect(html).toContain(`Kota/Kabupaten: ${cityName}`);
    expect(html).not.toContain(`Kota ${cityName}`);
    expect(html).not.toContain(`Kabupaten ${cityName}`);
    expect(html).not.toContain(`Coblong, ${cityName}, Jawa Barat`);
    expect(html).toContain("Coblong, Jawa Barat, 40132");
  });

  it("labels a missing city snapshot without implying a known city or its type", async () => {
    mocks.findFirst.mockResolvedValue({ ...snapshot, cityName: null });
    const html = await markup();
    expect(html).toContain("Kota/Kabupaten: Tidak tercatat");
    expect(html).not.toContain("Bandung");
    expect(html).not.toContain("tipe Kota/Kabupaten tidak tercatat");
  });

  it("does not provide a cancelled invoice", async () => {
    mocks.findFirst.mockResolvedValue({ ...snapshot, status: "CANCELLED" });
    const html = await markup();
    expect(html).toContain("Invoice tidak tersedia untuk pesanan yang dibatalkan.");
    expect(html).not.toContain("Produk Snapshot");
    expect(html).not.toContain("Cetak Invoice");
  });

  it("labels absent historical fields instead of fabricating current buyer or shipping data", async () => {
    mocks.findFirst.mockResolvedValue({ ...snapshot, recipientName: null, userEmailSnapshot: null, shippingCost: null, paymentStatus: null });
    const html = await markup();
    expect(html).toContain("Tidak tercatat");
    expect(html).not.toContain("buyer@example.test");
    expect(html).not.toContain("Rp 0");
  });

  it("handles a read error without showing snapshot data", async () => {
    mocks.findFirst.mockRejectedValue(new Error("synthetic database failure"));
    const html = await markup();
    expect(html).toContain("Gagal memuat invoice.");
    expect(html).not.toContain("Produk Snapshot");
    expect(html).not.toContain("synthetic database failure");
  });

  it("prints through the client Button callback", () => {
    vi.stubGlobal("window", { print: mocks.print });
    const button = PrintInvoiceButton();
    expect(renderToStaticMarkup(createElement(PrintInvoiceButton))).toContain("Cetak Invoice");
    button.props.onClick();
    expect(mocks.print).toHaveBeenCalledExactlyOnceWith();
    expect(button.props.type).toBe("button");
  });
});
