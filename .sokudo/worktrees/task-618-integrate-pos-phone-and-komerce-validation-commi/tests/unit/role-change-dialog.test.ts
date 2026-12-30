import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import RoleChangeDialog from "@/components/admin/RoleChangeDialog";

describe("RoleChangeDialog", () => {
  it("shows the target, role transition, loading state, and error feedback", () => {
    const markup = renderToStaticMarkup(createElement(RoleChangeDialog, {
      open: true,
      targetName: "Target",
      targetEmail: "target@example.test",
      currentRole: "admin",
      nextRole: "owner",
      isLoading: true,
      error: "Perubahan gagal.",
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
    }));

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain("Target (target@example.test)");
    expect(markup).toContain("dari Admin menjadi Pemilik");
    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Perubahan gagal.");
    expect(markup).toContain('aria-busy="true"');
  });
});
