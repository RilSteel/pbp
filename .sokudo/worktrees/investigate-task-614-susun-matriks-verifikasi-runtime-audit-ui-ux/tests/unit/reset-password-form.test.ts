import { Children, isValidElement, type FormEvent, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  state: ["", "", null, false] as unknown[],
  cursor: 0,
  fetch: vi.fn(),
  push: vi.fn(),
}));

vi.mock("react", async (importOriginal) => ({
  ...await importOriginal<typeof import("react")>(),
  useState: <T,>() => {
    const index = mocks.cursor++;
    return [mocks.state[index] as T, (value: T) => { mocks.state[index] = value; }];
  },
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ token: "reset-token" }),
  useRouter: () => ({ push: mocks.push }),
}));

import ResetPasswordPage from "@/app/reset-password/[token]/page";

type ResetForm = ReactElement<{
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}>;

function findForm(node: ReactNode): ResetForm | undefined {
  if (!isValidElement(node)) return undefined;
  if (node.type === "form") return node as ResetForm;

  const children = Children.toArray((node.props as { children?: ReactNode }).children);
  for (const child of children) {
    const form = findForm(child);
    if (form) return form;
  }
  return undefined;
}

function render() {
  mocks.cursor = 0;
  const tree = ResetPasswordPage();
  const form = findForm(tree);
  if (!form) throw new Error("Form reset password tidak ditemukan.");
  return {
    markup: renderToStaticMarkup(tree),
    submit: form.props.onSubmit,
  };
}

function event() {
  return { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.state = ["password", "password", null, false];
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ ok: true })));
  vi.stubGlobal("fetch", mocks.fetch);
});

afterEach(() => vi.unstubAllGlobals());

describe("T6 reset password form (SSR and callback mocks)", () => {
  it("renders registration password boundaries on both password fields", () => {
    const { markup } = render();
    expect(markup.match(/minLength="8" maxLength="72"/g)).toHaveLength(2);
  });

  it.each([
    [7, "Password minimal 8 karakter"],
    [73, "Password maksimal 72 karakter"],
  ])("rejects a %i-character password before fetch", async (length, message) => {
    const password = "a".repeat(length);
    mocks.state = [password, password, null, false];

    await render().submit(event());

    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(render().markup).toContain(message);
  });

  it.each([8, 72])("accepts a %i-character password without trimming", async (length) => {
    const password = ` ${"a".repeat(length - 2)} `;
    mocks.state = [password, password, null, false];

    await render().submit(event());

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: "reset-token", password }),
    });
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/login?reset=ok");
  });

  it("rejects a mismatched confirmation before fetch", async () => {
    mocks.state = ["password", "different", null, false];

    await render().submit(event());

    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(render().markup).toContain("Password tidak cocok.");
  });
});
