import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  sameOriginGuard: vi.fn(),
  updateCartItemQuantity: vi.fn(),
  print: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/csrf", () => ({ sameOriginGuard: mocks.sameOriginGuard }));
vi.mock("@/lib/cart-service", () => ({
  updateCartItemQuantity: mocks.updateCartItemQuantity,
  removeCartItem: vi.fn(),
}));

import { NextRequest } from "next/server";
import { PATCH } from "@/app/api/cart/[itemId]/route";
import PrintReceiptButton from "@/components/admin/kasir/PrintReceiptButton";

const ORDER_PAGE = join(process.cwd(), "src/app/(storefront)/orders/[id]/page.tsx");
const COLLECTION_BUTTON = join(process.cwd(), "src/components/parfum/detail/CollectionButton.tsx");
const REVIEW_DELETE_BUTTON = join(process.cwd(), "src/components/admin/ReviewDeleteButton.tsx");
const RECEIPT_PAGE = join(process.cwd(), "src/app/admin/kasir/receipt/[orderId]/page.tsx");

function patchRequest(body: string): NextRequest {
  return new NextRequest("http://localhost/api/cart/item-1", {
    method: "PATCH",
    headers: { host: "localhost", "content-type": "application/json" },
    body,
  });
}

function context() {
  return { params: Promise.resolve({ itemId: "item-1" }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "user-1" } });
  mocks.sameOriginGuard.mockReturnValue(null);
  mocks.updateCartItemQuantity.mockResolvedValue({ items: [], subtotal: 0, totalItems: 0, totalWeightGram: 0 });
});

describe("PATCH /api/cart/[itemId]", () => {
  it.each([
    ["malformed JSON", "{", "Body request bukan JSON valid."],
    ["null JSON", "null", "Data pembaruan keranjang harus berupa objek."],
    ["negative quantity", JSON.stringify({ quantity: -1 }), "quantity: quantity minimal 0."],
    ["fractional quantity", JSON.stringify({ quantity: 1.5 }), "quantity: quantity harus berupa angka bulat."],
    ["string quantity", JSON.stringify({ quantity: "2" }), "quantity: quantity harus berupa angka bulat."],
  ])("rejects %s with Indonesian 400 and no mutation", async (_case, body, message) => {
    const response = await PATCH(patchRequest(body), context());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: message });
    expect(mocks.updateCartItemQuantity).not.toHaveBeenCalled();
  });

  it("passes a valid quantity to the service and preserves the response", async () => {
    const cart = { items: [], subtotal: 0, totalItems: 2, totalWeightGram: 0 };
    mocks.updateCartItemQuantity.mockResolvedValue(cart);

    const response = await PATCH(patchRequest(JSON.stringify({ quantity: 2 })), context());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(cart);
    expect(mocks.updateCartItemQuantity).toHaveBeenCalledExactlyOnceWith("user-1", "item-1", 2);
  });

  it("keeps CSRF and authentication guards ahead of parsing and mutation", async () => {
    const csrfResponse = Response.json({ error: "Forbidden" }, { status: 403 });
    mocks.sameOriginGuard.mockReturnValue(csrfResponse);
    const csrfResult = await PATCH(patchRequest("{"), context());
    expect(csrfResult).toBe(csrfResponse);
    expect(mocks.updateCartItemQuantity).not.toHaveBeenCalled();

    vi.clearAllMocks();
    mocks.auth.mockResolvedValue(null);
    mocks.sameOriginGuard.mockReturnValue(null);
    const authResult = await PATCH(patchRequest("{"), context());
    expect(authResult.status).toBe(401);
    expect(mocks.updateCartItemQuantity).not.toHaveBeenCalled();
  });
});

describe("Paket A UI behavior contracts", () => {
  it("requires confirmation before receiving an order and prevents duplicate/non-shipped POSTs", () => {
    const source = readFileSync(ORDER_PAGE, "utf8");

    expect(source).toContain('import ConfirmDialog from "@/components/ui/ConfirmDialog";');
    expect(source).toContain("onClick={openReceiveConfirm}");
    expect(source).toContain('onCancel={() => setReceiveConfirmOpen(false)}');
    expect(source).toContain('if (!order || order.status !== "SHIPPED" || receiveLoading) return;');
    expect(source).toContain('method: "POST"');
    expect(source).toContain('Gagal mengonfirmasi pesanan. Coba lagi.');
  });

  it("moves receipt printing into a client Button boundary", () => {
    const pageSource = readFileSync(RECEIPT_PAGE, "utf8");
    expect(pageSource).toContain("PrintReceiptButton");
    expect(pageSource).not.toContain("window.print");

    vi.stubGlobal("window", { print: mocks.print });
    const button = PrintReceiptButton();
    expect(renderToStaticMarkup(createElement(PrintReceiptButton))).toContain("Cetak");
    button.props.onClick();
    expect(mocks.print).toHaveBeenCalledExactlyOnceWith();
    expect(button.props.type).toBe("button");
  });

  it("redirects guests to login with the current path/query and preserves logged-in toggle flow", () => {
    const source = readFileSync(COLLECTION_BUTTON, "utf8");
    expect(source).toContain("usePathname");
    expect(source).toContain("useSearchParams");
    expect(source).toContain("/login?callbackUrl=");
    expect(source).toContain("encodeURIComponent(callbackUrl)");
    expect(source).not.toContain('signIn("google")');
    expect(source).toContain('method: "POST"');
    expect(source).toContain("setInCollection(data.added)");
    expect(source).toContain("setSaving(false)");
  });

  it("uses the project Button for review deletion without changing feedback flow", () => {
    const source = readFileSync(REVIEW_DELETE_BUTTON, "utf8");
    expect(source).toContain('import Button from "@/components/ui/Button";');
    expect(source).toContain("<Button");
    expect(source).not.toContain("<button");
    expect(source).toContain("toast.success");
    expect(source).toContain("toast.error");
    expect(source).toContain("router.refresh()");
  });
});
