import type { FormEvent, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  state: [null, false, false] as unknown[], cursor: 0, fetch: vi.fn(), hasPassword: true,
  values: { currentPassword: " old fixture ", newPassword: " new fixture ", confirmPassword: " new fixture " },
}));
vi.mock("react", async (importOriginal) => ({
  ...await importOriginal<typeof import("react")>(),
  useState: <T,>() => {
    const index = mocks.cursor++;
    return [mocks.state[index] as T, (value: T) => { mocks.state[index] = value; }];
  },
  useRef: <T,>(current: T) => ({ current }),
}));

import ChangePasswordForm from "@/components/profile/ChangePasswordForm";

function render() {
  mocks.cursor = 0;
  const tree = ChangePasswordForm({ hasPassword: mocks.hasPassword }) as ReactElement<{ children: ReactNode[] }>;
  const form = tree.props.children[1] as ReactElement<{ onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void> }>;
  return { markup: renderToStaticMarkup(tree), submit: form.props.onSubmit };
}
function event() {
  const reset = vi.fn();
  return { reset, value: { preventDefault: vi.fn(), currentTarget: { reset } } as unknown as FormEvent<HTMLFormElement> };
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.state = [null, false, false];
  mocks.hasPassword = true;
  mocks.values = { currentPassword: " old fixture ", newPassword: " new fixture ", confirmPassword: " new fixture " };
  vi.stubGlobal("fetch", mocks.fetch);
  vi.stubGlobal("FormData", class {
    get(name: keyof typeof mocks.values) { return mocks.values[name]; }
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("T4 change password form (SSR and callback mocks)", () => {
  it("explains why accounts without a password cannot use the form", () => {
    mocks.hasPassword = false;
    const { markup } = render();
    expect(markup).toContain("Akun ini belum memiliki password.");
    expect(markup).not.toContain('type="password"');
    expect(markup).not.toContain("<form");
  });
  it("renders labelled password fields with registration boundaries and autocomplete", () => {
    const { markup } = render();
    for (const name of ["currentPassword", "newPassword", "confirmPassword"]) {
      expect(markup).toContain(`for="${name}"`);
      expect(markup).toContain(`name="${name}"`);
    }
    expect(markup.match(/type="password"/g)).toHaveLength(3);
    expect(markup.match(/minLength="8" maxLength="72"/g)).toHaveLength(2);
    expect(markup).toContain('autoComplete="current-password"');
    expect(markup).toContain('autoComplete="new-password"');
    expect(markup).toContain('type="submit"');
  });

  it.each([
    { newPassword: "short", confirmPassword: "short" },
    { newPassword: "a".repeat(73), confirmPassword: "a".repeat(73) },
    { newPassword: "valid-fixture", confirmPassword: "other-fixture" },
    { currentPassword: "" },
  ])("validates before fetching: %j", async (values) => {
    Object.assign(mocks.values, values);
    const e = event();
    await render().submit(e.value);
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(render().markup).toContain('role="alert"');
    expect(e.reset).not.toHaveBeenCalled();
  });

  it("posts untrimmed values, clears fields and shows success", async () => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ ok: true })));
    const e = event();
    await render().submit(e.value);
    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/profile/password", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mocks.values),
    });
    expect(e.reset).toHaveBeenCalledExactlyOnceWith();
    expect(render().markup).toContain("Password berhasil diubah.");
    expect(render().markup).toContain('role="status"');
  });

  it.each([400, 401, 409, 429, 500])("shows server feedback for HTTP %i without clearing fields", async (status) => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ error: "Pesan server untuk pengguna." }), { status }));
    const e = event();
    await render().submit(e.value);
    expect(render().markup).toContain("Pesan server untuk pengguna.");
    expect(e.reset).not.toHaveBeenCalled();
  });

  it("shows HTTP fallback for a non-JSON error", async () => {
    mocks.fetch.mockResolvedValue(new Response("unavailable", { status: 503 }));
    await render().submit(event().value);
    expect(render().markup).toContain("Gagal mengubah password. Coba lagi.");
  });

  it("shows network feedback and allows retry", async () => {
    mocks.fetch.mockRejectedValueOnce(new Error("offline"));
    const { submit } = render();
    const e = event();
    await submit(e.value);
    expect(render().markup).toContain("Tidak dapat menghubungi server.");
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true })));
    await submit(e.value);
    expect(e.reset).toHaveBeenCalledExactlyOnceWith();
  });

  it.each(["{", "{}"])("does not report success for invalid success payload %s", async (body) => {
    mocks.fetch.mockResolvedValue(new Response(body));
    const e = event();
    await render().submit(e.value);
    expect(render().markup).toContain("Respons server tidak valid.");
    expect(e.reset).not.toHaveBeenCalled();
  });

  it("prevents duplicate submissions and disables inputs while awaiting the response", async () => {
    let resolve: (response: Response) => void = () => { throw new Error("No pending request"); };
    mocks.fetch.mockReturnValue(new Promise<Response>((done) => { resolve = done; }));
    const { submit } = render();
    const pending = submit(event().value);
    await submit(event().value);
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    const { markup } = render();
    expect(markup).toContain('aria-busy="true"');
    expect(markup.match(/disabled=""/g)).toHaveLength(4);
    resolve(new Response(JSON.stringify({ ok: true })));
    await pending;
    expect(mocks.state[2]).toBe(false);
  });
});
