import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pathname: "/admin",
  auth: vi.fn(),
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
}));

vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname, redirect: mocks.redirect }));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/components/ui/Logo", () => ({ LogoIcon: () => createElement("span", null, "LOGO") }));

import AdminNav from "@/components/admin/AdminNav";
import AdminUsersLayout from "@/app/admin/users/layout";

describe("owner-only account management UI guards", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows account management navigation only to owners", () => {
    const adminMarkup = renderToStaticMarkup(createElement(AdminNav, { role: "admin" }));
    const ownerMarkup = renderToStaticMarkup(createElement(AdminNav, { role: "owner" }));

    expect(adminMarkup).toContain('href="/admin/parfum"');
    expect(adminMarkup).not.toContain('href="/admin/users"');
    expect(ownerMarkup).toContain('href="/admin/parfum"');
    expect(ownerMarkup).toContain('href="/admin/users"');
  });

  it("redirects an admin away from the users page and renders it for an owner", async () => {
    mocks.auth.mockResolvedValueOnce({ user: { id: "admin-1", role: "admin" } });
    await expect(AdminUsersLayout({ children: createElement("p", null, "DAFTAR_AKUN") })).rejects.toThrow(
      "redirect:/admin",
    );

    mocks.auth.mockResolvedValueOnce({ user: { id: "owner-1", role: "owner" } });
    const result = await AdminUsersLayout({ children: createElement("p", null, "DAFTAR_AKUN") });
    expect(renderToStaticMarkup(result as ReactNode)).toContain("DAFTAR_AKUN");
  });
});
