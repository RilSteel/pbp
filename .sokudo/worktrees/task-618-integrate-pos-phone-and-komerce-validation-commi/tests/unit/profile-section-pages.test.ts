import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

type LinkProps = { href: string; children?: ReactNode; [key: string]: unknown };

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUniqueOrThrow: vi.fn(),
  profileForm: vi.fn(),
  passwordForm: vi.fn(),
  profileOrders: vi.fn(),
  invoiceHistory: vi.fn(),
  addressBook: vi.fn(),
  suspendOrders: false,
  suspendInvoices: false,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: LinkProps) => createElement("a", { href, ...props }, children),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`NEXT_REDIRECT:${url}`); },
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUniqueOrThrow: mocks.findUniqueOrThrow } },
}));
vi.mock("@/components/profile/ProfileForm", () => ({
  default: (props: unknown) => {
    mocks.profileForm(props);
    return createElement("div", null, "PROFILE_FORM");
  },
}));
vi.mock("@/components/profile/ChangePasswordForm", () => ({
  default: (props: unknown) => {
    mocks.passwordForm(props);
    return createElement("div", null, "CHANGE_PASSWORD_FORM");
  },
}));
vi.mock("@/components/profile/ProfileOrders", () => ({
  default: (props: unknown) => {
    mocks.profileOrders(props);
    if (mocks.suspendOrders) throw new Promise(() => undefined);
    return createElement("div", null, "PROFILE_ORDERS");
  },
}));
vi.mock("@/components/profile/InvoiceHistory", () => ({
  default: (props: unknown) => {
    mocks.invoiceHistory(props);
    if (mocks.suspendInvoices) throw new Promise(() => undefined);
    return createElement("div", null, "INVOICE_HISTORY");
  },
}));
vi.mock("@/components/profile/AddressBook", () => ({
  default: () => {
    mocks.addressBook();
    return createElement("div", null, "ADDRESS_BOOK");
  },
}));

import * as AddressesModule from "@/app/(storefront)/profile/addresses/page";
import * as DetailsModule from "@/app/(storefront)/profile/details/page";
import * as InvoicesModule from "@/app/(storefront)/profile/invoices/page";
import * as OrdersModule from "@/app/(storefront)/profile/orders/page";
import * as SecurityModule from "@/app/(storefront)/profile/security/page";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "session-owner" } });
  mocks.suspendOrders = false;
  mocks.suspendInvoices = false;
});

describe("account orders and invoices pages", () => {
  it("renders only the scoped order summary with a route-specific reload target", async () => {
    const html = renderToStaticMarkup(await OrdersModule.default());

    expect(OrdersModule.revalidate).toBe(0);
    expect(mocks.profileOrders).toHaveBeenCalledExactlyOnceWith({
      userId: "session-owner",
      reloadHref: "/profile/orders",
    });
    expect(html).toMatch(/<h1[^>]*>Pesanan<\/h1>/);
    expect(html).toContain('href="/profile"');
    expect(html).toContain("PROFILE_ORDERS");
    expect(html).not.toContain("INVOICE_HISTORY");
  });

  it("renders only invoice history with a route-specific reload target", async () => {
    const html = renderToStaticMarkup(await InvoicesModule.default());

    expect(InvoicesModule.revalidate).toBe(0);
    expect(mocks.invoiceHistory).toHaveBeenCalledExactlyOnceWith({
      userId: "session-owner",
      reloadHref: "/profile/invoices",
    });
    expect(html).toMatch(/<h1[^>]*>Invoice<\/h1>/);
    expect(html).toContain('href="/profile"');
    expect(html).toContain("INVOICE_HISTORY");
    expect(html).not.toContain("PROFILE_ORDERS");
  });

  it.each([
    ["orders", OrdersModule.default],
    ["invoices", InvoicesModule.default],
  ])("redirects a visitor without a session id from /profile/%s", async (segment, page) => {
    mocks.auth.mockResolvedValue(null);

    await expect(page()).rejects.toThrow(`NEXT_REDIRECT:/login?callbackUrl=/profile/${segment}`);
    expect(mocks.profileOrders).not.toHaveBeenCalled();
    expect(mocks.invoiceHistory).not.toHaveBeenCalled();
  });

  it("shows the order fallback while the summary is suspended", async () => {
    mocks.suspendOrders = true;

    const html = renderToStaticMarkup(await OrdersModule.default());

    expect(html).toContain('role="status"');
    expect(html).toContain("Memuat ringkasan pesanan...");
  });

  it("shows the invoice fallback while history is suspended", async () => {
    mocks.suspendInvoices = true;

    const html = renderToStaticMarkup(await InvoicesModule.default());

    expect(html).toContain('role="status"');
    expect(html).toContain("Memuat riwayat invoice...");
  });
});

describe("account addresses page", () => {
  it("renders only the existing address book inside the account shell", async () => {
    const html = renderToStaticMarkup(await AddressesModule.default());

    expect(AddressesModule.revalidate).toBe(0);
    expect(mocks.addressBook).toHaveBeenCalledTimes(1);
    expect(html).toMatch(/<h1[^>]*>Alamat<\/h1>/);
    expect(html).toContain('href="/profile"');
    expect(html).toContain("Kembali ke Akun");
    expect(html).toContain("ADDRESS_BOOK");
    expect(html).not.toContain("PROFILE_FORM");
    expect(html).not.toContain("CHANGE_PASSWORD_FORM");
    expect(html).not.toContain("PROFILE_ORDERS");
    expect(html).not.toContain("INVOICE_HISTORY");
  });

  it("redirects a visitor without a session id back through the addresses callback", async () => {
    mocks.auth.mockResolvedValue({ user: {} });

    await expect(AddressesModule.default()).rejects.toThrow(
      "NEXT_REDIRECT:/login?callbackUrl=/profile/addresses",
    );
    expect(mocks.addressBook).not.toHaveBeenCalled();
  });
});

describe("account profile and security pages", () => {
  it("renders only the profile form with minimum user fields and a public profile link", async () => {
    mocks.findUniqueOrThrow.mockResolvedValue({
      name: "Nama",
      email: "buyer@example.test",
      image: "https://example.test/avatar.webp",
    });

    const html = renderToStaticMarkup(await DetailsModule.default());

    expect(DetailsModule.revalidate).toBe(0);
    expect(mocks.findUniqueOrThrow).toHaveBeenCalledExactlyOnceWith({
      where: { id: "session-owner" },
      select: { name: true, email: true, image: true },
    });
    expect(mocks.profileForm).toHaveBeenCalledExactlyOnceWith({
      initialName: "Nama",
      email: "buyer@example.test",
      initialImage: "https://example.test/avatar.webp",
    });
    expect(html).toMatch(/<h1[^>]*>Profil<\/h1>/);
    expect(html).toContain('href="/profile"');
    expect(html).toContain("Kembali ke Akun");
    expect(html).toContain('href="/user/session-owner"');
    expect(html).toContain("Profil Publik");
    expect(html).toContain("PROFILE_FORM");
    expect(html).not.toContain("CHANGE_PASSWORD_FORM");
  });

  it.each([null, "", "stored-fixture"])(
    "renders only security controls from password availability for passwordHash %j",
    async (passwordHash) => {
      mocks.findUniqueOrThrow.mockResolvedValue({ passwordHash });

      const html = renderToStaticMarkup(await SecurityModule.default());

      expect(SecurityModule.revalidate).toBe(0);
      expect(mocks.findUniqueOrThrow).toHaveBeenCalledExactlyOnceWith({
        where: { id: "session-owner" },
        select: { passwordHash: true },
      });
      expect(mocks.passwordForm).toHaveBeenCalledExactlyOnceWith({ hasPassword: Boolean(passwordHash) });
      expect(html).toMatch(/<h1[^>]*>Keamanan<\/h1>/);
      expect(html).toContain('href="/profile"');
      expect(html).toContain("CHANGE_PASSWORD_FORM");
      expect(html).not.toContain("PROFILE_FORM");
      expect(html).not.toContain("stored-fixture");
    },
  );

  it.each([
    ["details", DetailsModule.default],
    ["security", SecurityModule.default],
  ])("redirects a visitor without a session id from /profile/%s before querying", async (segment, page) => {
    mocks.auth.mockResolvedValue({ user: {} });

    await expect(page()).rejects.toThrow(`NEXT_REDIRECT:/login?callbackUrl=/profile/${segment}`);
    expect(mocks.findUniqueOrThrow).not.toHaveBeenCalled();
  });
});
