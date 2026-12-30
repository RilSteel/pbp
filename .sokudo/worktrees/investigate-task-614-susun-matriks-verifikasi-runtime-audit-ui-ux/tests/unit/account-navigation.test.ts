import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

type LinkProps = { href: string; children?: ReactNode; [key: string]: unknown };

const mocks = vi.hoisted(() => ({
  session: null as { user?: { id: string; name?: string | null; image?: string | null } } | null,
  status: "authenticated" as "authenticated" | "unauthenticated",
  auth: vi.fn(),
  findUniqueOrThrow: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: LinkProps) => createElement("a", { href, ...props }, children),
}));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => createElement("img", props) }));
vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: mocks.session, status: mocks.status }),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`NEXT_REDIRECT:${url}`); },
  usePathname: () => "/",
}));
vi.mock("@/context/CartContext", () => ({ useCart: () => ({ totalItems: 0 }) }));
vi.mock("@/lib/format", () => ({ isSafeImageSrc: () => false }));
vi.mock("@/lib/roles", () => ({ isAdminRole: () => false }));
vi.mock("@/components/ui/ThemeToggle", () => ({ default: () => null }));
vi.mock("@/components/ui/Logo", () => ({ LogoFull: () => createElement("span", null, "LOGO") }));
vi.mock("@/components/layout/SearchSuggest", () => ({ default: () => null }));
vi.mock("@/components/ui/Button", () => ({
  default: ({ children, asChild, ...props }: { children?: ReactNode; asChild?: boolean; [key: string]: unknown }) =>
    asChild ? children : createElement("button", props, children),
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUniqueOrThrow: mocks.findUniqueOrThrow } } }));
vi.mock("@/components/profile/ProfileForm", () => ({ default: () => createElement("div", null, "PROFILE_FORM") }));
vi.mock("@/components/profile/ProfileOrders", () => ({ default: () => createElement("div", null, "PROFILE_ORDERS") }));
vi.mock("@/components/profile/AddressBook", () => ({ default: () => createElement("div", null, "ADDRESS_BOOK") }));
vi.mock("@/components/profile/ChangePasswordForm", () => ({ default: () => createElement("div", null, "CHANGE_PASSWORD") }));
vi.mock("@/components/profile/InvoiceHistory", () => ({ default: () => createElement("div", null, "INVOICE_HISTORY") }));

import Navbar from "@/components/layout/Navbar";
import BottomNav from "@/components/layout/BottomNav";
import Footer from "@/components/layout/Footer";
import { metadata as profileMetadata } from "@/app/(storefront)/profile/layout";
import ProfilePage from "@/app/(storefront)/profile/page";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.session = { user: { id: "user-42", name: "Pembeli" } };
  mocks.status = "authenticated";
  mocks.auth.mockResolvedValue({ user: { id: "user-42" } });
  mocks.findUniqueOrThrow.mockResolvedValue({
    name: "Pembeli",
    email: "buyer@example.test",
    image: null,
    passwordHash: "stored-hash",
  });
});

describe("T8 account navigation", () => {
  it("routes the logged-in Navbar avatar and BottomNav account item to /profile", () => {
    const navbar = renderToStaticMarkup(createElement(Navbar));
    const bottomNav = renderToStaticMarkup(createElement(BottomNav));

    expect(navbar).toContain('href="/profile"');
    expect(navbar).not.toContain('href="/user/user-42"');
    expect(bottomNav).toContain('href="/profile"');
    expect(bottomNav).not.toContain('href="/user/user-42"');
  });

  it("keeps guest account links pointed at /login", () => {
    mocks.session = null;
    mocks.status = "unauthenticated";

    expect(renderToStaticMarkup(createElement(Navbar))).toContain('href="/login"');
    expect(renderToStaticMarkup(createElement(BottomNav))).toContain('href="/login"');
  });

  it("renders the account hub with five exact section links and no embedded account features", async () => {
    const html = renderToStaticMarkup(await ProfilePage());
    const links = [
      ["Profil", "/profile/details"],
      ["Pesanan", "/profile/orders"],
      ["Alamat", "/profile/addresses"],
      ["Keamanan", "/profile/security"],
      ["Invoice", "/profile/invoices"],
    ] as const;

    expect(html).toMatch(/<h1[^>]*>Akun<\/h1>/);
    expect(html).toContain('aria-label="Menu Akun"');
    for (const [label, href] of links) {
      expect(html).toContain(`href="${href}"`);
      expect(html).toContain(label);
    }
    expect((html.match(/min-h-11/g) ?? []).length).toBe(5);
    expect((html.match(/focus-visible:/g) ?? []).length).toBeGreaterThanOrEqual(5);
    for (const component of ["PROFILE_FORM", "PROFILE_ORDERS", "ADDRESS_BOOK", "CHANGE_PASSWORD", "INVOICE_HISTORY"]) {
      expect(html).not.toContain(component);
    }
  });

  it("keeps the account route tree out of search indexes", () => {
    expect(profileMetadata.robots).toEqual({ index: false });
  });

  it("redirects unauthenticated visitors back to the account hub after login", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(ProfilePage()).rejects.toThrow("NEXT_REDIRECT:/login?callbackUrl=/profile");
    expect(mocks.findUniqueOrThrow).not.toHaveBeenCalled();
  });

  it("adds exactly one canonical Footer link to Akun Saya", () => {
    const html = renderToStaticMarkup(createElement(Footer));
    expect((html.match(/href="\/profile"/g) ?? []).length).toBe(1);
    expect(html).toContain("Akun Saya");
  });
});
