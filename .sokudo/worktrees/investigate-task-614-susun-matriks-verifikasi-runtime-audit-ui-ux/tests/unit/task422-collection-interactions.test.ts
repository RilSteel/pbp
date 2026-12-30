import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

type CollectionButtonState = { onClick?: () => Promise<void> | void };

const mocks = vi.hoisted(() => ({
  status: "unauthenticated" as "authenticated" | "unauthenticated",
  pathname: "/parfum/mawar",
  query: "sort=latest&page=2",
  states: [] as unknown[],
  cursor: 0,
  fetch: vi.fn(),
  push: vi.fn(),
  button: null as { onClick?: () => Promise<void> | void } | null,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: <T,>(initial: T) => {
      const index = mocks.cursor++;
      const value = index in mocks.states ? (mocks.states[index] as T) : initial;
      const setValue = (next: T | ((current: T) => T)) => {
        const current = mocks.states[index] as T;
        mocks.states[index] = typeof next === "function"
          ? (next as (current: T) => T)(current)
          : next;
      };
      return [value, setValue] as const;
    },
    useEffect: () => undefined,
  };
});

vi.mock("next-auth/react", () => ({ useSession: () => ({ status: mocks.status }) }));
vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useSearchParams: () => ({ toString: () => mocks.query }),
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("lucide-react", () => ({ Heart: () => null }));
vi.mock("@/components/ui/Button", () => ({
  default: ({ children, onClick }: { children?: ReactNode; onClick?: () => Promise<void> | void }) => {
    mocks.button = { onClick };
    return createElement("button", null, children);
  },
}));

import CollectionButton from "@/components/parfum/detail/CollectionButton";

function renderCollection(): CollectionButtonState {
  mocks.cursor = 0;
  mocks.states = [false, true, false];
  mocks.button = null;
  renderToStaticMarkup(createElement(CollectionButton, { parfumId: "parfum-1" }));
  const button = mocks.button as CollectionButtonState | null;
  if (!button) throw new Error("Tombol koleksi tidak ter-render.");
  return button;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", mocks.fetch);
  mocks.fetch.mockReset();
  mocks.status = "unauthenticated";
});

describe("TASK-422 collection interactions", () => {
  it("redirects a guest with the current path and query as callbackUrl", async () => {
    const button = renderCollection();

    await button.onClick?.();

    expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
      "/login?callbackUrl=%2Fparfum%2Fmawar%3Fsort%3Dlatest%26page%3D2",
    );
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("keeps the authenticated toggle POST and applies the returned state", async () => {
    mocks.status = "authenticated";
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ added: true }), { status: 200 }));
    const button = renderCollection();

    await button.onClick?.();

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parfumId: "parfum-1" }),
    });
    expect(mocks.states[0]).toBe(true);
    expect(mocks.states[2]).toBe(false);
  });
});
