import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pendingChange = {
  user: { id: "user-2", name: "Target", email: "target@example.test", role: "user", reviewCount: 0, createdAt: "2026-10-01T00:00:00.000Z" },
  role: "admin" as const,
};
const mocks = vi.hoisted(() => ({
  setPending: vi.fn(),
  setSaving: vi.fn(),
  setError: vi.fn(),
  refresh: vi.fn(),
  fetch: vi.fn(),
  dialogProps: undefined as ComponentProps<typeof import("@/components/admin/RoleChangeDialog").default> | undefined,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: <T,>(initial: T) => {
      if (initial === null) return [pendingChange, mocks.setPending];
      if (initial === false) return [false, mocks.setSaving];
      if (initial === "") return ["", mocks.setError];
      return actual.useState(initial);
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("@/components/admin/RoleChangeDialog", () => ({
  default: (props: typeof mocks.dialogProps) => {
    mocks.dialogProps = props;
    return null;
  },
}));

import AdminUserRoleTable from "@/components/admin/AdminUserRoleTable";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.dialogProps = undefined;
  vi.stubGlobal("fetch", mocks.fetch);
});
afterEach(() => vi.unstubAllGlobals());

describe("AdminUserRoleTable", () => {
  it("closes a pending role change without making a request", () => {
    renderToStaticMarkup(createElement(AdminUserRoleTable, {
      users: [pendingChange.user],
      currentUserId: "owner-1",
      query: "",
    }));

    expect(mocks.dialogProps).toBeDefined();
    mocks.dialogProps!.onCancel();

    expect(mocks.setPending).toHaveBeenCalledExactlyOnceWith(null);
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("submits the confirmed role and refreshes the server list", async () => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ ...pendingChange.user, role: "admin" })));
    renderToStaticMarkup(createElement(AdminUserRoleTable, {
      users: [pendingChange.user],
      currentUserId: "owner-1",
      query: "",
    }));

    await mocks.dialogProps!.onConfirm();

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/admin/users/user-2", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "admin" }),
    });
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });
});
