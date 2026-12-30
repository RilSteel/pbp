import {
  createElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ParfumListItem, ParfumListResponse } from "@/lib/api-types";

const hookHarness = vi.hoisted(() => {
  const state: unknown[] = [];
  const refs: Array<{ current: unknown }> = [];
  const callbacks: Array<{ callback: unknown; deps: readonly unknown[] }> = [];
  const effects: Array<{
    cleanup?: () => void;
    deps?: readonly unknown[];
    pending?: {
      effect: () => void | (() => void);
      deps?: readonly unknown[];
    };
  }> = [];
  let stateCursor = 0;
  let refCursor = 0;
  let callbackCursor = 0;
  let effectCursor = 0;

  function depsChanged(previous?: readonly unknown[], next?: readonly unknown[]) {
    if (previous === undefined || next === undefined) return true;
    return previous.length !== next.length
      || previous.some((value, index) => !Object.is(value, next[index]));
  }

  return {
    beginRender() {
      stateCursor = 0;
      refCursor = 0;
      callbackCursor = 0;
      effectCursor = 0;
    },
    commitEffects() {
      for (const slot of effects) {
        if (!slot.pending) continue;
        slot.cleanup?.();
        const pending = slot.pending;
        slot.pending = undefined;
        slot.deps = pending.deps;
        const cleanup = pending.effect();
        slot.cleanup = typeof cleanup === "function" ? cleanup : undefined;
      }
    },
    unmount() {
      for (const slot of effects) slot.cleanup?.();
      effects.length = 0;
    },
    reset() {
      for (const slot of effects) slot.cleanup?.();
      state.length = 0;
      refs.length = 0;
      callbacks.length = 0;
      effects.length = 0;
      stateCursor = 0;
      refCursor = 0;
      callbackCursor = 0;
      effectCursor = 0;
    },
    useState<T>(initial: T | (() => T)) {
      const index = stateCursor;
      stateCursor += 1;
      if (!(index in state)) {
        state[index] = typeof initial === "function" ? (initial as () => T)() : initial;
      }
      const setState = (next: T | ((previous: T) => T)) => {
        const previous = state[index] as T;
        state[index] = typeof next === "function"
          ? (next as (value: T) => T)(previous)
          : next;
      };
      return [state[index] as T, setState] as const;
    },
    useRef<T>(initial: T) {
      const index = refCursor;
      refCursor += 1;
      refs[index] ??= { current: initial };
      return refs[index] as { current: T };
    },
    useCallback<T>(callback: T, deps: readonly unknown[]) {
      const index = callbackCursor;
      callbackCursor += 1;
      const slot = callbacks[index];
      if (!slot || depsChanged(slot.deps, deps)) {
        callbacks[index] = { callback, deps };
        return callback;
      }
      return slot.callback as T;
    },
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      const index = effectCursor;
      effectCursor += 1;
      const slot = effects[index] ??= {};
      if (depsChanged(slot.deps, deps)) slot.pending = { effect, deps };
    },
  };
});

const mocks = vi.hoisted(() => ({
  query: "",
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useCallback: hookHarness.useCallback,
    useEffect: hookHarness.useEffect,
    useRef: hookHarness.useRef,
    useState: hookHarness.useState,
  };
});

vi.mock("next/navigation", () => ({
  usePathname: () => "/parfum",
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
  useSearchParams: () => new URLSearchParams(mocks.query),
}));

vi.mock("@/components/parfum/ParfumFilter", () => ({
  default: () => null,
  PARFUM_SORT_OPTIONS: [
    { value: "popular", label: "Populer" },
    { value: "rating", label: "Rating" },
  ],
}));

vi.mock("@/components/ui/ParfumCard", () => ({
  default: ({ name, slug }: { name: string; slug: string }) =>
    createElement("article", { "data-card": slug }, name),
  ParfumCardSkeleton: () => createElement("div", { "aria-hidden": true, "data-card-skeleton": true }),
}));

vi.mock("@/components/ui/Button", () => ({
  default: ({ children, isLoading, ...props }: {
    children: ReactNode;
    isLoading?: boolean;
    [key: string]: unknown;
  }) => createElement(
    "button",
    { ...props, disabled: Boolean(props.disabled) || isLoading, "aria-busy": isLoading || false },
    children,
  ),
}));

import ParfumBrowser from "@/components/parfum/ParfumBrowser";

type ElementPredicate = (element: ReactElement<Record<string, unknown>>) => boolean;
type FetchResult = { ok: true; json: () => Promise<ParfumListResponse> };

function findElements(node: ReactNode, predicate: ElementPredicate): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap((child) => findElements(child, predicate));
  if (!isValidElement(node)) return [];

  const element = node as ReactElement<Record<string, unknown>>;
  const matches = predicate(element) ? [element] : [];
  return matches.concat(findElements(element.props.children as ReactNode, predicate));
}

function findElement(node: ReactNode, predicate: ElementPredicate) {
  const match = findElements(node, predicate)[0];
  expect(match).toBeDefined();
  return match;
}

function item(slug: string, name = slug): ParfumListItem {
  return {
    id: slug,
    slug,
    name,
    brand: "Afnan",
    accord: "Woody",
    rating: 4.5,
    longevity: "8 jam",
    emoji: "🌲",
    bgGradient: "linear-gradient(#eee, #ddd)",
    large: false,
    imageUrl: null,
    stock: 3,
  };
}

function response(items: ParfumListItem[], overrides: Partial<ParfumListResponse> = {}): ParfumListResponse {
  return {
    items,
    total: items.length,
    page: 1,
    pageSize: 8,
    hasMore: false,
    ...overrides,
  };
}

function renderBrowser(initialData = response([item("awal", "Parfum awal")]), dataKey = "default::1") {
  hookHarness.beginRender();
  const tree = ParfumBrowser({
    accords: ["Semua", "Floral"],
    initialData,
    brands: [{ id: "brand-1", name: "Afnan", slug: "afnan" }],
    dataKey,
  });
  hookHarness.commitEffects();
  return tree;
}

async function flushPromises() {
  await new Promise<void>((resolve) => setImmediate(resolve));
}

describe("ParfumBrowser states", () => {
  beforeEach(() => {
    hookHarness.reset();
    mocks.query = "";
    mocks.push.mockReset();
    mocks.refresh.mockReset();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    hookHarness.unmount();
    vi.unstubAllGlobals();
  });

  it("shows eight accessible loading skeletons and retries a failed replacement request with the same URL", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("network"));
    vi.stubGlobal("fetch", fetchMock);

    renderBrowser();
    mocks.query = "accord=Floral";
    renderBrowser();

    let tree = renderBrowser();
    let markup = renderToStaticMarkup(tree);
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('role="status"');
    expect((markup.match(/data-card-skeleton/g) ?? []).length).toBe(8);

    await flushPromises();
    tree = renderBrowser();
    markup = renderToStaticMarkup(tree);
    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Gagal memuat parfum. Coba lagi.");

    const retry = findElement(tree, (element) => element.props.children === "Coba lagi");
    (retry.props.onClick as () => void)();
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/parfum?accord=Floral");
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/parfum?accord=Floral");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("keeps existing cards after append failure and retries the same next page", async () => {
    const nextPage = response([item("kedua", "Parfum kedua")], { page: 2 });
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ ok: true, json: async () => nextPage });
    vi.stubGlobal("fetch", fetchMock);

    const initialData = response([item("awal", "Parfum awal")], { hasMore: true });
    let tree = renderBrowser(initialData);
    const loadMore = findElement(tree, (element) => element.props.children === "Muat Lebih Banyak");
    await (loadMore.props.onClick as () => Promise<void>)();

    tree = renderBrowser(initialData);
    let markup = renderToStaticMarkup(tree);
    expect(markup).toContain("Parfum awal");
    expect(markup).toContain("Gagal memuat parfum tambahan. Coba lagi.");

    const retry = findElement(tree, (element) => element.props.children === "Coba lagi");
    (retry.props.onClick as () => void)();
    await flushPromises();

    tree = renderBrowser(initialData);
    markup = renderToStaticMarkup(tree);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/parfum?page=2");
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/parfum?page=2");
    expect(markup).toContain("Parfum awal");
    expect(markup).toContain("Parfum kedua");
  });

  it("offers filter reset only for a filtered empty result", () => {
    mocks.query = "brand=brand-1";
    let tree = renderBrowser(response([]), "brand-1::1");
    expect(renderToStaticMarkup(tree)).toContain("Belum ada parfum");

    const reset = findElement(tree, (element) => element.props.children === "Reset filter");
    (reset.props.onClick as () => void)();
    expect(mocks.push).toHaveBeenCalledWith("/parfum", { scroll: false });

    hookHarness.reset();
    mocks.query = "";
    tree = renderBrowser(response([]), "default::1");
    expect(findElements(tree, (element) => element.props.children === "Reset filter")).toHaveLength(0);
  });

  it.each(["success", "failure"] as const)(
    "adopts fresh server data, finishes stale append loading, and ignores stale append %s",
    async (appendOutcome) => {
      let resolveAppend: ((value: FetchResult) => void) | undefined;
      let rejectAppend: ((reason?: unknown) => void) | undefined;
      const fetchMock = vi.fn()
        .mockImplementationOnce(() => new Promise<FetchResult>((resolve, reject) => {
          resolveAppend = resolve;
          rejectAppend = reject;
        }))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => response([item("baru-page-2", "Parfum server halaman 2")], { page: 2 }),
        });
      vi.stubGlobal("fetch", fetchMock);

      const initialData = response([item("awal", "Parfum awal")], { hasMore: true });
      const freshData = response([item("baru", "Parfum server baru")], { hasMore: true });
      let tree = renderBrowser(initialData, "default::1");
      const initialLoadMore = findElement(tree, (element) => element.props.children === "Muat Lebih Banyak");
      void (initialLoadMore.props.onClick as () => Promise<void>)();

      renderBrowser(freshData, "fresh::1");
      tree = renderBrowser(freshData, "fresh::1");
      let markup = renderToStaticMarkup(tree);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(markup).not.toContain("Memuat parfum tambahan.");

      let freshLoadMore = findElement(tree, (element) => element.props.children === "Muat Lebih Banyak");
      expect(freshLoadMore.props.disabled).toBe(false);
      expect(freshLoadMore.props.isLoading).toBe(false);

      if (appendOutcome === "success") {
        resolveAppend?.({
          ok: true,
          json: async () => response([item("basi", "Parfum basi")], { page: 2, hasMore: false }),
        });
      } else {
        rejectAppend?.(new Error("stale append failed"));
      }
      await flushPromises();

      tree = renderBrowser(freshData, "fresh::1");
      markup = renderToStaticMarkup(tree);
      expect(markup).toContain("Parfum server baru");
      expect(markup).not.toContain("Parfum awal");
      expect(markup).not.toContain("Parfum basi");
      expect(markup).not.toContain("Gagal memuat parfum tambahan. Coba lagi.");
      expect(findElements(tree, (element) => element.props.children === "Coba lagi")).toHaveLength(0);

      freshLoadMore = findElement(tree, (element) => element.props.children === "Muat Lebih Banyak");
      expect(freshLoadMore.props.disabled).toBe(false);
      expect(freshLoadMore.props.isLoading).toBe(false);
      await (freshLoadMore.props.onClick as () => Promise<void>)();

      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
        "/api/parfum?page=2",
        "/api/parfum?page=2",
      ]);
      markup = renderToStaticMarkup(renderBrowser(freshData, "fresh::1"));
      expect(markup).toContain("Parfum server baru");
      expect(markup).toContain("Parfum server halaman 2");
    },
  );

  it.each(["success", "failure"] as const)(
    "finishes stale append loading when a filter replacement starts and the append ends with %s",
    async (appendOutcome) => {
      let resolveAppend: ((value: FetchResult) => void) | undefined;
      let rejectAppend: ((reason?: unknown) => void) | undefined;
      let resolveReplacement: ((value: FetchResult) => void) | undefined;
      const fetchMock = vi.fn()
        .mockImplementationOnce(() => new Promise<FetchResult>((resolve, reject) => {
          resolveAppend = resolve;
          rejectAppend = reject;
        }))
        .mockImplementationOnce(() => new Promise<FetchResult>((resolve) => {
          resolveReplacement = resolve;
        }))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => response([item("floral-page-2", "Parfum Floral halaman 2")], { page: 2 }),
        });
      vi.stubGlobal("fetch", fetchMock);

      const initialData = response([item("awal", "Parfum awal")], { hasMore: true });
      let tree = renderBrowser(initialData);
      const initialLoadMore = findElement(tree, (element) => element.props.children === "Muat Lebih Banyak");
      void (initialLoadMore.props.onClick as () => Promise<void>)();

      mocks.query = "accord=Floral";
      renderBrowser(initialData);
      tree = renderBrowser(initialData);
      let markup = renderToStaticMarkup(tree);
      expect(markup).not.toContain("Memuat parfum tambahan.");

      resolveReplacement?.({
        ok: true,
        json: async () => response([item("floral", "Parfum Floral")], { hasMore: true }),
      });
      await flushPromises();

      if (appendOutcome === "success") {
        resolveAppend?.({
          ok: true,
          json: async () => response([item("basi", "Parfum append basi")], { page: 2, hasMore: false }),
        });
      } else {
        rejectAppend?.(new Error("stale append failed"));
      }
      await flushPromises();

      tree = renderBrowser(initialData);
      markup = renderToStaticMarkup(tree);
      expect(markup).toContain("Parfum Floral");
      expect(markup).not.toContain("Parfum awal");
      expect(markup).not.toContain("Parfum append basi");
      expect(markup).not.toContain("Gagal memuat parfum tambahan. Coba lagi.");
      expect(findElements(tree, (element) => element.props.children === "Coba lagi")).toHaveLength(0);

      const filteredLoadMore = findElement(tree, (element) => element.props.children === "Muat Lebih Banyak");
      expect(filteredLoadMore.props.disabled).toBe(false);
      expect(filteredLoadMore.props.isLoading).toBe(false);
      await (filteredLoadMore.props.onClick as () => Promise<void>)();

      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
        "/api/parfum?page=2",
        "/api/parfum?accord=Floral",
        "/api/parfum?accord=Floral&page=2",
      ]);
      markup = renderToStaticMarkup(renderBrowser(initialData));
      expect(markup).toContain("Parfum Floral");
      expect(markup).toContain("Parfum Floral halaman 2");
    },
  );

  it("runs effect cleanup when filters change and rejects the aborted response", async () => {
    let resolveFloral: ((value: FetchResult) => void) | undefined;
    let resolveWoody: ((value: FetchResult) => void) | undefined;
    let floralSignal: AbortSignal | undefined;
    let woodySignal: AbortSignal | undefined;
    const fetchMock = vi.fn()
      .mockImplementationOnce((_url: string, init?: RequestInit) => {
        floralSignal = init?.signal as AbortSignal;
        return new Promise<FetchResult>((resolve) => { resolveFloral = resolve; });
      })
      .mockImplementationOnce((_url: string, init?: RequestInit) => {
        woodySignal = init?.signal as AbortSignal;
        return new Promise<FetchResult>((resolve) => { resolveWoody = resolve; });
      });
    vi.stubGlobal("fetch", fetchMock);

    renderBrowser();
    mocks.query = "accord=Floral";
    renderBrowser();
    expect(floralSignal?.aborted).toBe(false);

    mocks.query = "accord=Woody";
    renderBrowser();
    expect(floralSignal?.aborted).toBe(true);
    expect(woodySignal?.aborted).toBe(false);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/parfum?accord=Floral",
      "/api/parfum?accord=Woody",
    ]);

    resolveFloral?.({ ok: true, json: async () => response([item("basi", "Parfum Floral basi")]) });
    resolveWoody?.({ ok: true, json: async () => response([item("woody", "Parfum Woody")]) });
    await flushPromises();

    const markup = renderToStaticMarkup(renderBrowser());
    expect(markup).toContain("Parfum Woody");
    expect(markup).not.toContain("Parfum Floral basi");
  });

  it("aborts an in-flight replacement when fresh server props arrive without fetching twice", async () => {
    let resolveRequest: ((value: FetchResult) => void) | undefined;
    let requestSignal: AbortSignal | undefined;
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      requestSignal = init?.signal as AbortSignal;
      return new Promise<FetchResult>((resolve) => { resolveRequest = resolve; });
    });
    vi.stubGlobal("fetch", fetchMock);

    renderBrowser();
    mocks.query = "accord=Floral";
    renderBrowser();
    expect(requestSignal?.aborted).toBe(false);

    const freshData = response([item("server", "Parfum server")]);
    renderBrowser(freshData, "floral::1");
    expect(requestSignal?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveRequest?.({ ok: true, json: async () => response([item("basi", "Parfum client basi")]) });
    await flushPromises();

    const markup = renderToStaticMarkup(renderBrowser(freshData, "floral::1"));
    expect(markup).toContain("Parfum server");
    expect(markup).not.toContain("Parfum client basi");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
