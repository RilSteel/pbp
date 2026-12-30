import {
  createElement,
  isValidElement,
  type FormEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Suggestion = {
  slug: string;
  name: string;
  brand: string;
  emoji: string;
  rating: number;
};

const hookHarness = vi.hoisted(() => {
  const effects: Array<() => void | (() => void)> = [];
  const ids: string[] = [];
  const refs: Array<{ current: unknown }> = [];
  let states: unknown[] = [];
  let effectCursor = 0;
  let idCursor = 0;
  let refCursor = 0;
  let stateCursor = 0;

  return {
    seed(values: unknown[]) {
      states = values;
    },
    state(index: number) {
      return states[index];
    },
    beginRender() {
      effectCursor = 0;
      idCursor = 0;
      refCursor = 0;
      stateCursor = 0;
      effects.length = 0;
    },
    reset() {
      states = [];
      effects.length = 0;
      ids.length = 0;
      refs.length = 0;
      effectCursor = 0;
      idCursor = 0;
      refCursor = 0;
      stateCursor = 0;
    },
    effect(index: number) {
      return effects[index];
    },
    ref(index: number) {
      return refs[index];
    },
    useCallback<T>(callback: T) {
      return callback;
    },
    useEffect(effect: () => void | (() => void)) {
      effects[effectCursor] = effect;
      effectCursor += 1;
    },
    useId() {
      const index = idCursor;
      idCursor += 1;
      ids[index] ??= `search-test-${index}`;
      return ids[index];
    },
    useRef<T>(initial: T) {
      const index = refCursor;
      refCursor += 1;
      refs[index] ??= { current: initial };
      return refs[index] as { current: T };
    },
    useState<T>(initial: T | (() => T)) {
      const index = stateCursor;
      stateCursor += 1;
      if (!(index in states)) {
        states[index] = typeof initial === "function" ? (initial as () => T)() : initial;
      }
      const setState = (next: T | ((previous: T) => T)) => {
        const previous = states[index] as T;
        states[index] = typeof next === "function"
          ? (next as (value: T) => T)(previous)
          : next;
      };
      return [states[index] as T, setState] as const;
    },
  };
});

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useCallback: hookHarness.useCallback,
    useEffect: hookHarness.useEffect,
    useId: hookHarness.useId,
    useRef: hookHarness.useRef,
    useState: hookHarness.useState,
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

import SearchSuggest from "@/components/layout/SearchSuggest";
import Button from "@/components/ui/Button";

type ElementProps = Record<string, unknown> & { children?: ReactNode };

const longSuggestion: Suggestion = {
  slug: "mawar-oud-intense",
  name: "Mawar Oud Intense dengan nama parfum yang sangat panjang",
  brand: "Rumah Parfum Nusantara dengan nama brand yang sangat panjang",
  emoji: "🌹",
  rating: 4.8,
};

function seedState({
  query = "",
  items = [],
  total = items.length,
  loading = false,
  open = false,
  activeIndex = -1,
  error = false,
}: {
  query?: string;
  items?: Suggestion[];
  total?: number;
  loading?: boolean;
  open?: boolean;
  activeIndex?: number;
  error?: boolean;
} = {}) {
  hookHarness.seed([query, items, total, loading, open, activeIndex, error]);
}

function renderSearch(mobile = false) {
  hookHarness.beginRender();
  return SearchSuggest({ mobile });
}

function renderSearchPair() {
  hookHarness.beginRender();
  return createElement(
    "div",
    null,
    SearchSuggest({}),
    SearchSuggest({ mobile: true }),
  );
}

function findElements(
  node: ReactNode,
  predicate: (element: ReactElement<ElementProps>) => boolean,
): ReactElement<ElementProps>[] {
  if (Array.isArray(node)) return node.flatMap((child) => findElements(child, predicate));
  if (!isValidElement(node)) return [];

  const element = node as ReactElement<ElementProps>;
  const matches = predicate(element) ? [element] : [];
  return matches.concat(findElements(element.props.children, predicate));
}

function findElement(
  node: ReactNode,
  predicate: (element: ReactElement<ElementProps>) => boolean,
) {
  const element = findElements(node, predicate)[0];
  expect(element).toBeDefined();
  return element;
}

describe("SearchSuggest presentation and behavior lock", () => {
  beforeEach(() => {
    hookHarness.reset();
    mocks.push.mockReset();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([false, true])("renders real non-submit Button controls in %s mode", (mobile) => {
    seedState({
      query: "mawar oud dengan query yang sangat panjang",
      items: [longSuggestion],
      total: 7,
      open: true,
      activeIndex: 0,
    });

    const markup = renderToStaticMarkup(renderSearch(mobile));

    expect(markup.match(/<button/g)).toHaveLength(2);
    expect(markup.match(/type="button"/g)).toHaveLength(2);
    expect(markup.match(/aria-busy="false"/g)).toHaveLength(2);
    expect(markup).toContain('role="listbox"');
    expect(markup).toMatch(/<button[^>]*role="option"[^>]*aria-selected="true"/);
    expect(markup).not.toMatch(/<li[^>]*role="option"/);
    expect(markup).toContain(longSuggestion.name);
    expect(markup).toContain(longSuggestion.brand);
    expect(markup).toContain("★4.8");
    expect(markup).toContain("Lihat semua hasil (7)");
  });

  it("keeps a long empty-state query intact and preserves the accessible search contract", () => {
    const query = "mawar putih & oud dengan pencarian yang sangat panjang";
    seedState({ query, open: true });

    const markup = renderToStaticMarkup(renderSearch(true));

    expect(markup).toContain(
      "Tidak ada hasil untuk &quot;mawar putih &amp; oud dengan pencarian yang sangat panjang&quot;.",
    );
    expect(markup).toContain('action="/search"');
    expect(markup).toContain('name="q"');
    expect(markup).toContain('aria-label="Cari parfum, brand, atau note"');
    expect(markup).toMatch(/aria-controls="search-test-0-search-suggestions"/);
    expect(markup).toContain('role="combobox"');
  });

  it("gives both Navbar instances unique combobox relations in the same render tree", () => {
    const first = ["mawar", [longSuggestion], 1, false, true, 0, false];
    const second = ["oud", [longSuggestion], 1, false, true, 0, false];
    hookHarness.seed([...first, ...second]);

    const markup = renderToStaticMarkup(renderSearchPair());
    const comboboxIds = Array.from(
      markup.matchAll(/<input[^>]*id="([^"]+)"[^>]*role="combobox"/g),
      (match) => match[1],
    );
    const controls = Array.from(markup.matchAll(/aria-controls="([^"]+)"/g), (match) => match[1]);
    const activeDescendants = Array.from(
      markup.matchAll(/aria-activedescendant="([^"]+)"/g),
      (match) => match[1],
    );

    expect(comboboxIds).toHaveLength(2);
    expect(new Set(comboboxIds).size).toBe(2);
    expect(controls).toHaveLength(2);
    expect(new Set(controls).size).toBe(2);
    expect(activeDescendants).toHaveLength(2);
    expect(new Set(activeDescendants).size).toBe(2);
    controls.forEach((id) => expect(markup).toContain(`id="${id}"`));
    activeDescendants.forEach((id) => expect(markup).toContain(`id="${id}"`));
  });

  it("declares the 44px minimum on the input without retaining vertical shell padding", () => {
    seedState();
    const tree = renderSearch(true);
    const form = findElement(tree, (element) => element.type === "form");
    const input = findElement(tree, (element) => element.type === "input");

    expect(input.props.className).toContain("min-h-11");
    expect(input.props.className).toContain("min-w-0");
    expect(form.props.className).not.toContain("py-2");
  });

  it("keeps item and trimmed all-results navigation routes", () => {
    seedState({
      query: "  mawar & oud  ",
      items: [longSuggestion],
      total: 7,
      open: true,
    });
    const tree = renderSearch(true);
    const buttons = findElements(tree, (element) => element.type === Button);

    expect(buttons).toHaveLength(2);
    (buttons[0]?.props.onClick as () => void)();
    expect(mocks.push).toHaveBeenLastCalledWith("/parfum/mawar-oud-intense");

    (buttons[1]?.props.onClick as () => void)();
    expect(mocks.push).toHaveBeenLastCalledWith("/search?q=mawar%20%26%20oud");
  });

  it("opens a relevant result list with ArrowDown and selects its active option with Enter", () => {
    seedState({ query: "mawar", items: [longSuggestion], open: false });
    let tree = renderSearch();
    let input = findElement(tree, (element) => element.type === "input");
    const preventArrow = vi.fn();

    (input.props.onKeyDown as (event: KeyboardEvent<HTMLInputElement>) => void)({
      key: "ArrowDown",
      preventDefault: preventArrow,
    } as unknown as KeyboardEvent<HTMLInputElement>);

    expect(preventArrow).toHaveBeenCalledOnce();
    expect(hookHarness.state(4)).toBe(true);
    expect(hookHarness.state(5)).toBe(0);

    tree = renderSearch();
    input = findElement(tree, (element) => element.type === "input");
    const preventEnter = vi.fn();
    (input.props.onKeyDown as (event: KeyboardEvent<HTMLInputElement>) => void)({
      key: "Enter",
      preventDefault: preventEnter,
    } as unknown as KeyboardEvent<HTMLInputElement>);

    expect(preventEnter).toHaveBeenCalledOnce();
    expect(mocks.push).toHaveBeenCalledWith("/parfum/mawar-oud-intense");
  });

  it("wraps ArrowUp, mirrors hover in aria state, and clears the active descendant on Escape", () => {
    seedState({ query: "mawar", items: [longSuggestion], open: false });
    let tree = renderSearch();
    let input = findElement(tree, (element) => element.type === "input");

    (input.props.onKeyDown as (event: KeyboardEvent<HTMLInputElement>) => void)({
      key: "ArrowUp",
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent<HTMLInputElement>);

    tree = renderSearch();
    let markup = renderToStaticMarkup(tree);
    expect(markup).toContain('aria-expanded="true"');
    expect(markup).toMatch(/aria-activedescendant="search-test-0-search-suggestions-option-0"/);

    const option = findElement(tree, (element) => element.type === Button && element.props.role === "option");
    (option.props.onMouseEnter as () => void)();
    tree = renderSearch();
    markup = renderToStaticMarkup(tree);
    expect(markup).toMatch(/<button[^>]*role="option"[^>]*aria-selected="true"/);

    input = findElement(tree, (element) => element.type === "input");
    const preventEscape = vi.fn();
    (input.props.onKeyDown as (event: KeyboardEvent<HTMLInputElement>) => void)({
      key: "Escape",
      preventDefault: preventEscape,
    } as unknown as KeyboardEvent<HTMLInputElement>);

    expect(preventEscape).toHaveBeenCalledOnce();
    expect(hookHarness.state(4)).toBe(false);
    expect(hookHarness.state(5)).toBe(-1);
    expect(renderToStaticMarkup(renderSearch())).not.toContain("aria-activedescendant");
  });

  it("leaves Enter native when the list is closed or the current request failed", () => {
    seedState({ query: "mawar", items: [longSuggestion], open: false, activeIndex: 0 });
    let input = findElement(renderSearch(), (element) => element.type === "input");
    const closedPrevent = vi.fn();
    (input.props.onKeyDown as (event: KeyboardEvent<HTMLInputElement>) => void)({
      key: "Enter",
      preventDefault: closedPrevent,
    } as unknown as KeyboardEvent<HTMLInputElement>);

    expect(closedPrevent).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();

    seedState({
      query: "mawar",
      items: [longSuggestion],
      open: true,
      activeIndex: 0,
      error: true,
    });
    input = findElement(renderSearch(), (element) => element.type === "input");
    const errorPrevent = vi.fn();
    (input.props.onKeyDown as (event: KeyboardEvent<HTMLInputElement>) => void)({
      key: "Enter",
      preventDefault: errorPrevent,
    } as unknown as KeyboardEvent<HTMLInputElement>);

    expect(errorPrevent).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("prevents blank submission while leaving nonblank GET submission native", () => {
    let formDataValue = "   ";
    vi.stubGlobal("FormData", class {
      get() {
        return formDataValue;
      }
    });
    seedState();
    const form = findElement(renderSearch(), (element) => element.type === "form");
    const onSubmit = form.props.onSubmit as (event: FormEvent<HTMLFormElement>) => void;
    const blankPreventDefault = vi.fn();

    onSubmit({
      currentTarget: {},
      preventDefault: blankPreventDefault,
    } as unknown as FormEvent<HTMLFormElement>);
    expect(blankPreventDefault).toHaveBeenCalledOnce();

    formDataValue = "  afnan  ";
    const nonblankPreventDefault = vi.fn();
    onSubmit({
      currentTarget: {},
      preventDefault: nonblankPreventDefault,
    } as unknown as FormEvent<HTMLFormElement>);
    expect(nonblankPreventDefault).not.toHaveBeenCalled();
  });

  it("keeps the 300 ms encoded suggestion request and two-character minimum", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [longSuggestion], total: 1 }),
    });
    vi.stubGlobal("fetch", fetchMock);
    seedState({ query: "afnan & oud" });
    renderSearch();

    hookHarness.effect(0)?.();
    await vi.advanceTimersByTimeAsync(299);
    expect(fetchMock).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "/api/search/suggest?q=afnan%20%26%20oud",
    );

    fetchMock.mockClear();
    seedState({ query: "a" });
    renderSearch();
    hookHarness.effect(0)?.();
    await vi.advanceTimersByTimeAsync(300);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("separates request failure from empty success and recovers on the next request", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: [], total: 0 }),
      });
    vi.stubGlobal("fetch", fetchMock);
    seedState({
      query: "mawar",
      items: [longSuggestion],
      total: 1,
      open: true,
      activeIndex: 0,
    });
    renderSearch();
    hookHarness.effect(0)?.();
    await vi.advanceTimersByTimeAsync(300);

    let markup = renderToStaticMarkup(renderSearch());
    expect(markup).toContain("Saran pencarian gagal dimuat. Tekan Enter untuk mencari.");
    expect(markup).not.toContain('role="listbox"');
    expect(markup).not.toContain("aria-activedescendant");
    expect(markup).toMatch(/aria-describedby="search-test-0-search-suggestions-error"/);
    expect(hookHarness.state(5)).toBe(-1);

    let input = findElement(renderSearch(), (element) => element.type === "input");
    (input.props.onChange as (event: { target: { value: string } }) => void)({
      target: { value: "oud" },
    });
    expect(hookHarness.state(1)).toEqual([]);
    expect(hookHarness.state(2)).toBe(0);
    expect(hookHarness.state(4)).toBe(false);
    expect(hookHarness.state(6)).toBe(false);

    renderSearch();
    hookHarness.effect(0)?.();
    await vi.advanceTimersByTimeAsync(300);
    markup = renderToStaticMarkup(renderSearch());
    expect(markup).toContain('Tidak ada hasil untuk &quot;oud&quot;.');
    expect(markup).not.toContain("Saran pencarian gagal dimuat");
    expect(markup).toContain('role="listbox"');

    input = findElement(renderSearch(), (element) => element.type === "input");
    (input.props.onChange as (event: { target: { value: string } }) => void)({
      target: { value: "a" },
    });
    renderSearch();
    hookHarness.effect(0)?.();
    await vi.advanceTimersByTimeAsync(300);
    expect(hookHarness.state(4)).toBe(false);
    expect(hookHarness.state(5)).toBe(-1);
    expect(hookHarness.state(6)).toBe(false);
  });

  it("treats non-OK as an explicit error and clears stale popup state while loading", async () => {
    vi.useFakeTimers();
    let resolveFetch: ((value: { ok: boolean; json: () => Promise<never> }) => void) | undefined;
    const fetchMock = vi.fn().mockImplementation(() => new Promise((resolve) => {
      resolveFetch = resolve;
    }));
    vi.stubGlobal("fetch", fetchMock);
    seedState({
      query: "mawar",
      items: [longSuggestion],
      open: true,
      activeIndex: 0,
      error: true,
    });
    renderSearch();
    hookHarness.effect(0)?.();
    await vi.advanceTimersByTimeAsync(300);

    expect(hookHarness.state(3)).toBe(true);
    expect(hookHarness.state(4)).toBe(false);
    expect(hookHarness.state(5)).toBe(-1);
    expect(hookHarness.state(6)).toBe(false);
    let markup = renderToStaticMarkup(renderSearch());
    expect(markup).not.toContain('role="listbox"');
    expect(markup).not.toContain("aria-activedescendant");
    expect(markup).not.toContain("Saran pencarian gagal dimuat");

    resolveFetch?.({
      ok: false,
      json: async () => {
        throw new Error("must not parse non-OK");
      },
    });
    await vi.runAllTimersAsync();
    await Promise.resolve();

    markup = renderToStaticMarkup(renderSearch());
    expect(hookHarness.state(3)).toBe(false);
    expect(markup).toContain("Saran pencarian gagal dimuat. Tekan Enter untuk mencari.");
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain('role="listbox"');
  });

  it("closes an error panel and clears stale selection on outside pointer down", () => {
    const listeners = new Map<string, EventListener>();
    vi.stubGlobal("document", {
      addEventListener(type: string, listener: EventListener) {
        listeners.set(type, listener);
      },
      removeEventListener() {
        return undefined;
      },
    });
    seedState({
      query: "mawar",
      items: [longSuggestion],
      open: true,
      activeIndex: 0,
      error: true,
    });
    renderSearch();
    const containerRef = hookHarness.ref(0);
    expect(containerRef).toBeDefined();
    containerRef!.current = { contains: () => false };
    hookHarness.effect(1)?.();

    listeners.get("mousedown")?.({ target: {} } as unknown as Event);

    expect(hookHarness.state(4)).toBe(false);
    expect(hookHarness.state(5)).toBe(-1);
    expect(renderToStaticMarkup(renderSearch())).not.toContain("Saran pencarian gagal dimuat");
  });
});
