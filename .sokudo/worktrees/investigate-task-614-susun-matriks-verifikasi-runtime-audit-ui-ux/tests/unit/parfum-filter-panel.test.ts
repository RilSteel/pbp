import {
  createElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hookHarness = vi.hoisted(() => {
  const state: unknown[] = [];
  const refs: Array<{ current: unknown }> = [];
  const effects: Array<() => void | (() => void)> = [];
  let stateCursor = 0;
  let refCursor = 0;

  return {
    state,
    refs,
    effects,
    beginRender() {
      stateCursor = 0;
      refCursor = 0;
      effects.length = 0;
    },
    reset() {
      state.length = 0;
      refs.length = 0;
      effects.length = 0;
      stateCursor = 0;
      refCursor = 0;
    },
    useState<T>(initial: T | (() => T)) {
      const index = stateCursor;
      stateCursor += 1;
      if (!(index in state)) {
        state[index] = typeof initial === "function"
          ? (initial as () => T)()
          : initial;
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
  };
});

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useEffect: (effect: () => void | (() => void)) => {
      hookHarness.effects.push(effect);
    },
    useRef: hookHarness.useRef,
    useState: hookHarness.useState,
  };
});

import ParfumFilter from "@/components/parfum/ParfumFilter";
import ParfumFilterPanel from "@/components/parfum/ParfumFilterPanel";

type ElementPredicate = (element: ReactElement<Record<string, unknown>>) => boolean;
type FilterProps = Parameters<typeof ParfumFilter>[0];

function findElements(node: ReactNode, predicate: ElementPredicate): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) {
    return node.flatMap((child) => findElements(child, predicate));
  }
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

function renderPanel(children: ReactNode = createElement("select", { "aria-label": "Isi panel" })) {
  hookHarness.beginRender();
  return ParfumFilterPanel({ children });
}

function baseFilterProps(): FilterProps {
  return {
    accords: ["Semua", "Floral", "Woody"],
    active: "Semua",
    onChange: vi.fn(),
    sort: "popular",
    onSortChange: vi.fn(),
    resultCount: 12,
    brands: [
      { id: "brand-1", name: "Afnan", slug: "afnan" },
      { id: "brand-2", name: "Lattafa", slug: "lattafa" },
    ],
    activeBrand: "brand-1",
    onBrandChange: vi.fn(),
    activeGender: "PRIA",
    onGenderChange: vi.fn(),
    activePrice: "500000-1000000",
    onPriceChange: vi.fn(),
  };
}

function renderFilterControls(props = baseFilterProps()) {
  hookHarness.beginRender();
  const filterTree = ParfumFilter(props);
  const panel = findElement(filterTree, (element) => element.type === ParfumFilterPanel);
  const controls = panel.props.children as ReactElement<Record<string, unknown>>;
  expect(typeof controls.type).toBe("function");
  return (controls.type as (input: Record<string, unknown>) => ReactNode)(controls.props);
}

describe("ParfumFilterPanel", () => {
  beforeEach(() => {
    hookHarness.reset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens from the mobile trigger and closes from backdrop without discarding panel content", () => {
    const closedTree = renderPanel(createElement("p", null, "Kontrol filter"));
    const trigger = findElement(closedTree, (element) => element.props["aria-controls"] === "parfum-filter-panel");

    (trigger.props.onClick as () => void)();
    expect(hookHarness.state[0]).toBe(true);

    const openTree = renderPanel(createElement("p", null, "Kontrol filter"));
    const dialog = findElement(openTree, (element) => element.props.role === "dialog");
    expect(dialog.props["aria-modal"]).toBe(true);
    expect(renderToStaticMarkup(openTree)).toContain("Kontrol filter");

    const backdrop = findElement(
      openTree,
      (element) => element.props["aria-label"] === "Tutup panel Filter & Urutkan",
    );
    (backdrop.props.onClick as () => void)();
    expect(hookHarness.state[0]).toBe(false);
  });

  it("locks scroll, traps Tab including selects, closes with Escape, and restores focus on cleanup", () => {
    const triggerFocus = vi.fn();
    const closeFocus = vi.fn();
    const firstFocus = vi.fn();
    const lastFocus = vi.fn();
    const first = { focus: firstFocus };
    const last = { focus: lastFocus };
    let keydownHandler: ((event: KeyboardEvent) => void) | undefined;
    let breakpointHandler: ((event: MediaQueryListEvent) => void) | undefined;

    const fakeDocument = {
      activeElement: last,
      body: { style: { overflow: "auto" } },
      addEventListener: vi.fn((event: string, handler: (event: KeyboardEvent) => void) => {
        if (event === "keydown") keydownHandler = handler;
      }),
      removeEventListener: vi.fn(),
    };
    const fakeMediaQuery = {
      matches: false,
      addEventListener: vi.fn((_event: string, handler: (event: MediaQueryListEvent) => void) => {
        breakpointHandler = handler;
      }),
      removeEventListener: vi.fn(),
    };
    const fakeWindow = {
      matchMedia: vi.fn(() => fakeMediaQuery),
      requestAnimationFrame: vi.fn((callback: FrameRequestCallback) => {
        callback(0);
        return 1;
      }),
      cancelAnimationFrame: vi.fn(),
    };

    vi.stubGlobal("document", fakeDocument);
    vi.stubGlobal("window", fakeWindow);

    const closedTree = renderPanel();
    const trigger = findElement(closedTree, (element) => element.props["aria-controls"] === "parfum-filter-panel");
    (trigger.props.onClick as () => void)();

    const openTree = renderPanel();
    findElement(openTree, (element) => element.props.role === "dialog");
    hookHarness.refs[0].current = { focus: triggerFocus, isConnected: true };
    hookHarness.refs[1].current = {
      querySelectorAll: () => [first, last],
    };
    hookHarness.refs[2].current = { focus: closeFocus };

    const cleanup = hookHarness.effects[0]();
    expect(fakeDocument.body.style.overflow).toBe("hidden");
    expect(closeFocus).toHaveBeenCalledOnce();

    const preventDefault = vi.fn();
    keydownHandler?.({ key: "Tab", shiftKey: false, preventDefault } as unknown as KeyboardEvent);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(firstFocus).toHaveBeenCalledOnce();

    fakeDocument.activeElement = first;
    keydownHandler?.({ key: "Tab", shiftKey: true, preventDefault } as unknown as KeyboardEvent);
    expect(lastFocus).toHaveBeenCalledOnce();

    keydownHandler?.({ key: "Escape" } as KeyboardEvent);
    expect(hookHarness.state[0]).toBe(false);

    expect(typeof cleanup).toBe("function");
    cleanup?.();
    expect(fakeDocument.body.style.overflow).toBe("auto");
    expect(triggerFocus).toHaveBeenCalledOnce();

    hookHarness.state[0] = true;
    breakpointHandler?.({ matches: true } as MediaQueryListEvent);
    expect(hookHarness.state[0]).toBe(false);
  });
});

describe("ParfumFilter mobile and desktop controls", () => {
  beforeEach(() => {
    hookHarness.reset();
  });

  it("applies every mobile choice immediately through the existing callbacks", () => {
    const props = baseFilterProps();
    const controls = renderFilterControls(props);

    const floral = findElement(controls, (element) => element.props.label === "Floral");
    (floral.props.onClick as () => void)();
    expect(props.onChange).toHaveBeenCalledWith("Floral");

    const brand = findElement(controls, (element) => element.props.label === "Filter brand");
    (brand.props.onChange as (value: string) => void)("brand-2");
    expect(props.onBrandChange).toHaveBeenCalledWith("brand-2");

    const gender = findElement(controls, (element) => element.props.label === "Unisex");
    (gender.props.onClick as () => void)();
    expect(props.onGenderChange).toHaveBeenCalledWith("UNISEX");

    const price = findElement(controls, (element) => element.props.label === "Filter harga");
    (price.props.onChange as (value: string) => void)("2000000-5000000");
    expect(props.onPriceChange).toHaveBeenCalledWith("2000000-5000000");

    const sort = findElement(controls, (element) => element.props.label === "Urutkan parfum");
    (sort.props.onChange as (value: string) => void)("rating");
    expect(props.onSortChange).toHaveBeenCalledWith("rating");
  });

  it("uses current controlled selections when the panel is rendered again", () => {
    const firstControls = renderFilterControls(baseFilterProps());
    expect(findElement(firstControls, (element) => element.props.label === "Filter brand").props.value)
      .toBe("brand-1");

    const nextProps = {
      ...baseFilterProps(),
      active: "Woody",
      activeBrand: "brand-2",
      activeGender: "UNISEX",
      activePrice: "2000000-5000000",
      sort: "newest" as const,
    };
    const reopenedControls = renderFilterControls(nextProps);

    expect(findElement(reopenedControls, (element) => element.props.label === "Filter brand").props.value)
      .toBe("brand-2");
    expect(findElement(reopenedControls, (element) => element.props.label === "Filter harga").props.value)
      .toBe("2000000-5000000");
    expect(findElement(reopenedControls, (element) => element.props.label === "Urutkan parfum").props.value)
      .toBe("newest");
    expect(findElement(reopenedControls, (element) => element.props.label === "Woody").props.selected)
      .toBe(true);
    expect(findElement(reopenedControls, (element) => element.props.label === "Unisex").props.selected)
      .toBe(true);
  });

  it("keeps the desktop controls and result summary available", () => {
    hookHarness.beginRender();
    const markup = renderToStaticMarkup(createElement(ParfumFilter, baseFilterProps()));

    expect(markup).toContain("Filter &amp; Urutkan");
    expect(markup).toContain('data-filter-layout="desktop"');
    expect(markup).toContain("Menampilkan");
    expect(markup).toContain("12");
    expect(markup).toContain("Afnan");
  });
});
