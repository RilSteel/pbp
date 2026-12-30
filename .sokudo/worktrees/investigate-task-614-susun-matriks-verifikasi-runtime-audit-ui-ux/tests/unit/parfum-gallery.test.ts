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
  let effectCursor = 0;

  function depsChanged(previous?: readonly unknown[], next?: readonly unknown[]) {
    if (previous === undefined || next === undefined) return true;
    return previous.length !== next.length
      || previous.some((value, index) => !Object.is(value, next[index]));
  }

  return {
    state,
    refs,
    beginRender() {
      stateCursor = 0;
      refCursor = 0;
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
      effects.length = 0;
      stateCursor = 0;
      refCursor = 0;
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
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      const index = effectCursor;
      effectCursor += 1;
      const slot = effects[index] ??= {};
      if (depsChanged(slot.deps, deps)) slot.pending = { effect, deps };
    },
  };
});

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useEffect: hookHarness.useEffect,
    useRef: hookHarness.useRef,
    useState: hookHarness.useState,
  };
});

vi.mock("react-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-dom")>();
  return {
    ...actual,
    createPortal: (children: ReactNode) => createElement("div", { "data-portal": true }, children),
  };
});

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const imageProps = { ...props };
    Reflect.deleteProperty(imageProps, "fill");
    return createElement("img", imageProps);
  },
}));

vi.mock("@/lib/cloudinary", () => ({
  cldUrl: (src: string, width: number) => `${src}?w=${width}`,
}));

vi.mock("@/components/ui/Button", () => ({
  default: ({ children, ...props }: { children: ReactNode; [key: string]: unknown }) =>
    createElement("button", props, children),
}));

import ParfumGallery from "@/components/parfum/detail/ParfumGallery";

type ElementPredicate = (element: ReactElement<Record<string, unknown>>) => boolean;
type GalleryProps = Parameters<typeof ParfumGallery>[0];

const DEFAULT_PROPS: GalleryProps = {
  images: ["/foto-1.jpg", "/foto-2.jpg"],
  emoji: "🌲",
  name: "Parfum uji",
  bgGradient: "linear-gradient(#eee, #ddd)",
};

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

function renderGallery(props: Partial<GalleryProps> = {}) {
  hookHarness.beginRender();
  return ParfumGallery({ ...DEFAULT_PROPS, ...props });
}

function openGallery(props: Partial<GalleryProps> = {}) {
  const closedTree = renderGallery(props);
  hookHarness.commitEffects();
  const trigger = findElement(
    closedTree,
    (element) => element.props["aria-label"] === "Perbesar foto Parfum uji",
  );
  (trigger.props.onClick as () => void)();
  return renderGallery(props);
}

describe("ParfumGallery", () => {
  beforeEach(() => {
    hookHarness.reset();
  });

  afterEach(() => {
    hookHarness.unmount();
    vi.unstubAllGlobals();
  });

  it("renders the fallback for zero safe images and hides thumbnails for one image", () => {
    const fallback = renderGallery({ images: ["javascript:alert(1)", "https://example.com/unsafe.jpg"] });
    expect(renderToStaticMarkup(fallback)).toContain("🌲");
    expect(findElements(fallback, (element) => typeof element.props.onClick === "function")).toHaveLength(0);

    hookHarness.reset();
    const single = renderGallery({ images: ["/foto-tunggal.jpg"] });
    expect(findElements(single, (element) => String(element.props["aria-label"] ?? "").startsWith("Lihat foto")))
      .toHaveLength(0);
  });

  it("filters unsafe URLs, selects a safe thumbnail, and exposes pressed semantics", () => {
    const props = {
      images: ["/foto-1.jpg", "javascript:alert(1)", "https://res.cloudinary.com/demo/foto-2.jpg"],
    };
    let tree = renderGallery(props);
    const thumbnails = findElements(
      tree,
      (element) => String(element.props["aria-label"] ?? "").startsWith("Lihat foto"),
    );

    expect(thumbnails).toHaveLength(2);
    expect(thumbnails[0]?.props["aria-pressed"]).toBe(true);
    expect(thumbnails[1]?.props["aria-pressed"]).toBe(false);

    (thumbnails[1]?.props.onClick as () => void)();
    tree = renderGallery(props);
    const selectedImage = findElement(
      tree,
      (element) => element.props.alt === "Parfum uji" && String(element.props.src).includes("w=600"),
    );
    expect(selectedImage.props.src).toContain("res.cloudinary.com/demo/foto-2.jpg");
  });

  it("opens and closes from the trigger, close control, Escape, and backdrop only", () => {
    const fakeDocument = {
      body: { style: { overflow: "auto" } },
      activeElement: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("document", fakeDocument);

    let tree = openGallery();
    const dialog = findElement(tree, (element) => element.props.role === "dialog");
    expect(dialog.props["aria-modal"]).toBe("true");

    const stopPropagation = vi.fn();
    const lightboxImage = findElement(
      tree,
      (element) => element.props.alt === "Parfum uji" && String(element.props.src).includes("w=1200"),
    );
    (lightboxImage.props.onClick as (event: { stopPropagation: () => void }) => void)({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledOnce();
    expect(hookHarness.state[0]).toBe(true);

    const lightboxThumbnail = findElement(
      tree,
      (element) => element.props["aria-label"] === "Foto 2 dari 2",
    );
    (lightboxThumbnail.props.onClick as (event: { stopPropagation: () => void }) => void)({ stopPropagation });
    expect(hookHarness.state[0]).toBe(true);
    expect(hookHarness.state[1]).toBe(1);

    (dialog.props.onClick as (event: { target: object; currentTarget: object }) => void)({
      target: {},
      currentTarget: {},
    });
    expect(hookHarness.state[0]).toBe(true);

    const backdrop = {};
    (dialog.props.onClick as (event: { target: object; currentTarget: object }) => void)({
      target: backdrop,
      currentTarget: backdrop,
    });
    expect(hookHarness.state[0]).toBe(false);

    tree = openGallery();
    const close = findElement(tree, (element) => element.props["aria-label"] === "Tutup perbesar");
    (close.props.onClick as () => void)();
    expect(hookHarness.state[0]).toBe(false);
  });

  it("focuses the close control, traps Tab, restores scroll and trigger focus, and handles Escape", () => {
    let keydownHandler: ((event: KeyboardEvent) => void) | undefined;
    const triggerFocus = vi.fn();
    const closeFocus = vi.fn();
    const firstFocus = vi.fn();
    const lastFocus = vi.fn();
    const first = { focus: firstFocus };
    const last = { focus: lastFocus };
    const fakeDocument = {
      body: { style: { overflow: "clip" } },
      activeElement: last,
      addEventListener: vi.fn((event: string, handler: (event: KeyboardEvent) => void) => {
        if (event === "keydown") keydownHandler = handler;
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("document", fakeDocument);

    const tree = openGallery();
    findElement(tree, (element) => element.props.role === "dialog");
    hookHarness.refs[0].current = { focus: triggerFocus, isConnected: true };
    hookHarness.refs[1].current = {
      contains: (element: unknown) => element === first || element === last,
      querySelectorAll: () => [first, last],
    };
    hookHarness.refs[2].current = { focus: closeFocus };
    hookHarness.commitEffects();

    expect(fakeDocument.body.style.overflow).toBe("hidden");
    expect(closeFocus).toHaveBeenCalledOnce();

    const preventDefault = vi.fn();
    keydownHandler?.({ key: "Tab", shiftKey: false, preventDefault } as unknown as KeyboardEvent);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(firstFocus).toHaveBeenCalledOnce();

    fakeDocument.activeElement = first;
    keydownHandler?.({ key: "Tab", shiftKey: true, preventDefault } as unknown as KeyboardEvent);
    expect(lastFocus).toHaveBeenCalledOnce();

    keydownHandler?.({ key: "Escape", preventDefault: vi.fn() } as unknown as KeyboardEvent);
    expect(hookHarness.state[0]).toBe(false);

    hookHarness.unmount();
    expect(fakeDocument.body.style.overflow).toBe("clip");
    expect(triggerFocus).toHaveBeenCalledOnce();
    expect(fakeDocument.removeEventListener).toHaveBeenCalledWith("keydown", keydownHandler);
  });

  it("cleans up and closes when the image list becomes empty while the lightbox is open", () => {
    vi.useFakeTimers();
    const triggerFocus = vi.fn();
    const fakeDocument = {
      body: { style: { overflow: "scroll" } },
      activeElement: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("document", fakeDocument);

    openGallery();
    hookHarness.refs[0].current = { focus: triggerFocus, isConnected: true };
    hookHarness.refs[1].current = { contains: () => false, querySelectorAll: () => [] };
    hookHarness.refs[2].current = { focus: vi.fn() };
    hookHarness.commitEffects();
    expect(fakeDocument.body.style.overflow).toBe("hidden");

    const fallback = renderGallery({ images: [] });
    hookHarness.commitEffects();
    vi.runAllTimers();

    expect(renderToStaticMarkup(fallback)).toContain("🌲");
    expect(hookHarness.state[0]).toBe(false);
    expect(fakeDocument.body.style.overflow).toBe("scroll");
    expect(triggerFocus).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
