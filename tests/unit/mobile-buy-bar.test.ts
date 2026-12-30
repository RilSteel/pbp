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
  const effects: Array<{
    cleanup?: () => void;
    deps?: readonly unknown[];
    pending?: {
      effect: () => void | (() => void);
      deps?: readonly unknown[];
    };
  }> = [];
  let stateCursor = 0;
  let effectCursor = 0;

  function depsChanged(previous?: readonly unknown[], next?: readonly unknown[]) {
    if (previous === undefined || next === undefined) return true;
    return previous.length !== next.length
      || previous.some((value, index) => !Object.is(value, next[index]));
  }

  return {
    beginRender() {
      stateCursor = 0;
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
      effects.length = 0;
      stateCursor = 0;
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
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      const index = effectCursor;
      effectCursor += 1;
      const slot = effects[index] ??= {};
      if (depsChanged(slot.deps, deps)) slot.pending = { effect, deps };
    },
  };
});

const mocks = vi.hoisted(() => ({
  addToCart: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useEffect: hookHarness.useEffect,
    useState: hookHarness.useState,
  };
});

vi.mock("@/components/parfum/AddToCartButton", () => ({
  default: (props: { parfumId: string; outOfStock: boolean }) => {
    mocks.addToCart(props);
    return createElement("button", { type: "button" }, "+ Keranjang");
  },
}));

import MobileBuyBar from "@/components/parfum/MobileBuyBar";

type BuyBarProps = Parameters<typeof MobileBuyBar>[0];
type ElementPredicate = (element: ReactElement<Record<string, unknown>>) => boolean;

const DEFAULT_PROPS: BuyBarProps = {
  parfumId: "parfum-1",
  name: "Parfum Uji",
  price: 250_000,
  outOfStock: false,
};

function findElements(node: ReactNode, predicate: ElementPredicate): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap((child) => findElements(child, predicate));
  if (!isValidElement(node)) return [];

  const element = node as ReactElement<Record<string, unknown>>;
  const matches = predicate(element) ? [element] : [];
  return matches.concat(findElements(element.props.children as ReactNode, predicate));
}

function renderBuyBar(props: BuyBarProps = DEFAULT_PROPS) {
  hookHarness.beginRender();
  return MobileBuyBar(props);
}

function buyBar(tree: ReactNode) {
  const element = findElements(
    tree,
    (candidate) => candidate.props["data-testid"] === "mobile-buy-bar",
  )[0];
  expect(element).toBeDefined();
  return element;
}

function rect(top: number, bottom: number): DOMRectReadOnly {
  return {
    x: 0,
    y: top,
    top,
    bottom,
    left: 0,
    right: 320,
    width: 320,
    height: bottom - top,
    toJSON: () => ({}),
  };
}

function entry({
  isIntersecting,
  top,
  bottom,
  rootBounds = rect(0, 800),
}: {
  isIntersecting: boolean;
  top: number;
  bottom: number;
  rootBounds?: DOMRectReadOnly | null;
}): IntersectionObserverEntry {
  return {
    time: 0,
    target: { id: "pdp-hero-cta" } as Element,
    rootBounds,
    boundingClientRect: rect(top, bottom),
    intersectionRect: isIntersecting ? rect(Math.max(top, 0), Math.min(bottom, 800)) : rect(0, 0),
    isIntersecting,
    intersectionRatio: isIntersecting ? 1 : 0,
  };
}

describe("MobileBuyBar", () => {
  const target = { id: "pdp-hero-cta" } as HTMLElement;
  const observe = vi.fn();
  const disconnect = vi.fn();
  const observer = {
    root: null,
    rootMargin: "0px 0px -15% 0px",
    thresholds: [0],
    observe,
    disconnect,
    unobserve: vi.fn(),
    takeRecords: vi.fn(() => []),
  } as IntersectionObserver;
  let callback: IntersectionObserverCallback | undefined;
  let options: IntersectionObserverInit | undefined;

  beforeEach(() => {
    hookHarness.reset();
    mocks.addToCart.mockReset();
    observe.mockReset();
    disconnect.mockReset();
    callback = undefined;
    options = undefined;

    vi.stubGlobal("document", {
      getElementById: vi.fn((id: string) => id === "pdp-hero-cta" ? target : null),
    });
    vi.stubGlobal("IntersectionObserver", vi.fn(function (
      observerCallback: IntersectionObserverCallback,
      observerOptions?: IntersectionObserverInit,
    ) {
      callback = observerCallback;
      options = observerOptions;
      return observer;
    }));
  });

  afterEach(() => {
    hookHarness.reset();
    vi.unstubAllGlobals();
  });

  function emit(nextEntry: IntersectionObserverEntry) {
    expect(callback).toBeDefined();
    callback?.([nextEntry], observer);
  }

  it("starts hidden and preserves the observer, cleanup, and commerce contracts", () => {
    const initialTree = renderBuyBar();
    expect(buyBar(initialTree).props.inert).toBe(true);
    expect(String(buyBar(initialTree).props.className)).toContain("translate-y-full");

    hookHarness.commitEffects();
    expect(document.getElementById).toHaveBeenCalledWith("pdp-hero-cta");
    expect(IntersectionObserver).toHaveBeenCalledTimes(1);
    expect(options).toEqual({ rootMargin: "0px 0px -15% 0px" });
    expect(observe).toHaveBeenCalledWith(target);

    expect(renderToStaticMarkup(initialTree)).toContain("Rp 250.000");
    expect(mocks.addToCart).toHaveBeenCalledWith({ parfumId: "parfum-1", outOfStock: false });

    hookHarness.unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("stays hidden while the CTA is below the viewport or intersecting", () => {
    renderBuyBar();
    hookHarness.commitEffects();

    emit(entry({ isIntersecting: false, top: 900, bottom: 980 }));
    expect(buyBar(renderBuyBar()).props.inert).toBe(true);

    emit(entry({ isIntersecting: true, top: 120, bottom: 200 }));
    expect(buyBar(renderBuyBar()).props.inert).toBe(true);
  });

  it("shows only after the CTA is fully above the viewport and hides when it returns", () => {
    renderBuyBar();
    hookHarness.commitEffects();

    emit(entry({ isIntersecting: false, top: -80, bottom: 0 }));
    const visibleTree = renderBuyBar();
    expect(buyBar(visibleTree).props.inert).toBe(false);
    expect(String(buyBar(visibleTree).props.className)).toContain("translate-y-0");

    emit(entry({ isIntersecting: true, top: -20, bottom: 60 }));
    expect(buyBar(renderBuyBar()).props.inert).toBe(true);
  });

  it("uses the viewport top as a safe fallback when rootBounds is null", () => {
    renderBuyBar();
    hookHarness.commitEffects();

    emit(entry({ isIntersecting: false, top: 900, bottom: 980, rootBounds: null }));
    expect(buyBar(renderBuyBar()).props.inert).toBe(true);

    emit(entry({ isIntersecting: false, top: -80, bottom: 0, rootBounds: null }));
    expect(buyBar(renderBuyBar()).props.inert).toBe(false);
  });
});
