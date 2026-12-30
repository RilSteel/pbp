import {
  createElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hookHarness = vi.hoisted(() => {
  const state: unknown[] = [];
  const refs: Array<{ current: unknown }> = [];
  const storeCleanups: Array<(() => void) | undefined> = [];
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
  let storeCursor = 0;

  function depsChanged(previous?: readonly unknown[], next?: readonly unknown[]) {
    if (previous === undefined || next === undefined) return true;
    return previous.length !== next.length
      || previous.some((value, index) => !Object.is(value, next[index]));
  }

  return {
    beginRender() {
      stateCursor = 0;
      refCursor = 0;
      effectCursor = 0;
      storeCursor = 0;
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
    reset() {
      for (const slot of effects) slot.cleanup?.();
      for (const cleanup of storeCleanups) cleanup?.();
      state.length = 0;
      refs.length = 0;
      effects.length = 0;
      storeCleanups.length = 0;
      stateCursor = 0;
      refCursor = 0;
      effectCursor = 0;
      storeCursor = 0;
    },
    setRef(index: number, value: unknown) {
      const ref = refs[index] ??= { current: null };
      ref.current = value;
    },
    useState<T>(initial: T | (() => T)) {
      const index = stateCursor++;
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
      const index = refCursor++;
      return (refs[index] ??= { current: initial }) as { current: T };
    },
    useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
      const index = effectCursor++;
      const slot = effects[index] ??= {};
      if (depsChanged(slot.deps, deps)) slot.pending = { effect, deps };
    },
    useSyncExternalStore<T>(
      subscribe: (onStoreChange: () => void) => () => void,
      getSnapshot: () => T,
    ) {
      const index = storeCursor++;
      storeCleanups[index] ??= subscribe(() => {});
      return getSnapshot();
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
    useSyncExternalStore: hookHarness.useSyncExternalStore,
  };
});

vi.mock("lucide-react", () => ({
  ListVideo: () => createElement("span", null, "list"),
  Pause: () => createElement("span", null, "pause"),
  Play: () => createElement("span", null, "play"),
}));

vi.mock("@/components/ui/Button", () => ({
  default: ({ children, ...props }: {
    children: ReactNode;
    variant?: string;
    size?: string;
  }) => createElement("button", props, children),
}));

import HeroVideo from "@/components/home/HeroVideo";

type ElementPredicate = (element: ReactElement<Record<string, unknown>>) => boolean;

function findElements(node: ReactNode, predicate: ElementPredicate): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap((child) => findElements(child, predicate));
  if (!isValidElement(node)) return [];

  const element = node as ReactElement<Record<string, unknown>>;
  const matches = predicate(element) ? [element] : [];
  return matches.concat(findElements(element.props.children as ReactNode, predicate));
}

function findOne(node: ReactNode, predicate: ElementPredicate) {
  const match = findElements(node, predicate)[0];
  expect(match).toBeDefined();
  return match;
}

function renderVideo(clips: string[] = ["clip-1", "clip-2"]) {
  hookHarness.beginRender();
  return HeroVideo({ clips });
}

function button(tree: ReactNode, label: string) {
  return findOne(tree, (element) => element.props["aria-label"] === label);
}

function video(tree: ReactNode) {
  return findOne(tree, (element) => element.type === "video");
}

function invoke(element: ReactElement<Record<string, unknown>>, prop: string) {
  const handler = element.props[prop];
  expect(handler).toBeTypeOf("function");
  (handler as () => void)();
}

function sourcePaths(tree: ReactNode) {
  return findElements(tree, (element) => element.type === "source")
    .map((element) => element.props.src);
}

describe("HeroVideo", () => {
  const anchor = {} as HTMLDivElement;
  const play = vi.fn<() => Promise<void>>();
  const pause = vi.fn();
  const observe = vi.fn();
  const disconnect = vi.fn();
  const addMotionListener = vi.fn();
  const removeMotionListener = vi.fn();
  const addDocumentListener = vi.fn();
  const removeDocumentListener = vi.fn();
  let observerCallback: IntersectionObserverCallback | undefined;
  let visibilityCallback: (() => void) | undefined;
  let reducedMotion = false;
  let connection: { saveData?: boolean; effectiveType?: string } | undefined;
  let documentHidden = false;

  const observer = {
    root: null,
    rootMargin: "0px",
    thresholds: [0.25],
    observe,
    disconnect,
    unobserve: vi.fn(),
    takeRecords: vi.fn(() => []),
  } as IntersectionObserver;

  beforeEach(() => {
    hookHarness.reset();
    vi.clearAllMocks();
    reducedMotion = false;
    connection = undefined;
    documentHidden = false;
    observerCallback = undefined;
    visibilityCallback = undefined;
    play.mockResolvedValue(undefined);

    vi.stubGlobal("window", {
      matchMedia: vi.fn(() => ({
        matches: reducedMotion,
        addEventListener: addMotionListener,
        removeEventListener: removeMotionListener,
      })),
    });
    vi.stubGlobal("navigator", { get connection() { return connection; } });
    vi.stubGlobal("document", {
      get hidden() { return documentHidden; },
      addEventListener: vi.fn((event: string, callback: () => void) => {
        addDocumentListener(event, callback);
        if (event === "visibilitychange") visibilityCallback = callback;
      }),
      removeEventListener: vi.fn((event: string, callback: () => void) => {
        removeDocumentListener(event, callback);
      }),
    });
    vi.stubGlobal("IntersectionObserver", vi.fn(function (
      callback: IntersectionObserverCallback,
    ) {
      observerCallback = callback;
      return observer;
    }));
  });

  afterEach(() => {
    hookHarness.reset();
    vi.unstubAllGlobals();
  });

  function attachMedia() {
    hookHarness.setRef(0, { play, pause } as unknown as HTMLVideoElement);
    hookHarness.setRef(1, anchor);
  }

  function emitIntersection(isIntersecting: boolean) {
    expect(observerCallback).toBeDefined();
    observerCallback?.([{ isIntersecting } as IntersectionObserverEntry], observer);
  }

  it("uses mobile-first sources, plays only while visible, and honors pause and document visibility", async () => {
    let tree = renderVideo();
    attachMedia();
    expect(sourcePaths(tree)).toEqual([
      "/hero/clip-1-m.webm",
      "/hero/clip-1-m.mp4",
      "/hero/clip-1.webm",
      "/hero/clip-1.mp4",
    ]);

    hookHarness.commitEffects();
    expect(IntersectionObserver).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalledWith(anchor);
    expect(play).not.toHaveBeenCalled();

    emitIntersection(true);
    tree = renderVideo();
    hookHarness.commitEffects();
    expect(play).toHaveBeenCalledTimes(1);

    const pausesBeforeUserAction = pause.mock.calls.length;
    invoke(button(tree, "Jeda video"), "onClick");
    tree = renderVideo();
    hookHarness.commitEffects();
    expect(pause).toHaveBeenCalledTimes(pausesBeforeUserAction + 1);
    expect(button(tree, "Putar video")).toBeDefined();

    invoke(button(tree, "Putar video"), "onClick");
    renderVideo();
    hookHarness.commitEffects();
    expect(play).toHaveBeenCalledTimes(2);

    documentHidden = true;
    visibilityCallback?.();
    renderVideo();
    hookHarness.commitEffects();
    expect(pause).toHaveBeenCalledTimes(pausesBeforeUserAction + 2);

    documentHidden = false;
    visibilityCallback?.();
    renderVideo();
    hookHarness.commitEffects();
    expect(play).toHaveBeenCalledTimes(3);

    emitIntersection(false);
    renderVideo();
    hookHarness.commitEffects();
    expect(pause).toHaveBeenCalledTimes(pausesBeforeUserAction + 3);

    await Promise.resolve();
  });

  it.each([
    { name: "reduced motion", configure: () => { reducedMotion = true; }, clips: ["clip-1"] },
    { name: "save data", configure: () => { connection = { saveData: true }; }, clips: ["clip-1"] },
    { name: "2g", configure: () => { connection = { effectiveType: "2g" }; }, clips: ["clip-1"] },
    { name: "empty clip list", configure: () => {}, clips: [] },
  ])("keeps the photo fallback for $name", ({ configure, clips }) => {
    configure();
    expect(renderVideo(clips)).toBeNull();
  });

  it("plays without IntersectionObserver support and falls back to the photo when autoplay is blocked", async () => {
    vi.unstubAllGlobals();
    vi.stubGlobal("window", {
      matchMedia: vi.fn(() => ({
        matches: false,
        addEventListener: addMotionListener,
        removeEventListener: removeMotionListener,
      })),
    });
    vi.stubGlobal("navigator", {});
    vi.stubGlobal("document", {
      hidden: false,
      addEventListener: addDocumentListener,
      removeEventListener: removeDocumentListener,
    });
    play.mockRejectedValueOnce(new DOMException("blocked", "NotAllowedError"));

    renderVideo();
    attachMedia();
    hookHarness.commitEffects();
    renderVideo();
    hookHarness.commitEffects();
    await Promise.resolve();
    await Promise.resolve();

    expect(play).toHaveBeenCalledTimes(1);
    expect(renderVideo()).toBeNull();
  });

  it("switches clips, keeps an active clip visible, and loops a single clip", () => {
    let tree = renderVideo();
    attachMedia();
    hookHarness.commitEffects();
    emitIntersection(true);
    tree = renderVideo();
    hookHarness.commitEffects();

    invoke(video(tree), "onPlaying");
    tree = renderVideo();
    expect(String(video(tree).props.className)).toContain("opacity-100");

    invoke(button(tree, "Video 1 dari 2"), "onClick");
    tree = renderVideo();
    expect(String(video(tree).props.className)).toContain("opacity-100");

    invoke(button(tree, "Video 2 dari 2"), "onClick");
    tree = renderVideo();
    expect(sourcePaths(tree)[0]).toBe("/hero/clip-2-m.webm");
    expect(String(video(tree).props.className)).toContain("opacity-0");

    hookHarness.reset();
    tree = renderVideo(["clip-1"]);
    expect(video(tree).props.loop).toBe(true);
  });

  it("skips a failed clip and removes video controls after every clip fails", () => {
    let tree = renderVideo();
    const lastSource = () => findElements(tree, (element) => element.type === "source").at(-1)!;

    invoke(lastSource(), "onError");
    tree = renderVideo();
    expect(sourcePaths(tree)[0]).toBe("/hero/clip-2-m.webm");

    invoke(lastSource(), "onError");
    expect(renderVideo()).toBeNull();
  });

  it("keeps controls after repeated errors from the same clip", () => {
    let tree = renderVideo();
    const lastSource = () => findElements(tree, (element) => element.type === "source").at(-1)!;

    invoke(lastSource(), "onError");
    tree = renderVideo();
    expect(sourcePaths(tree)[0]).toBe("/hero/clip-2-m.webm");

    invoke(button(tree, "Video 1 dari 2"), "onClick");
    tree = renderVideo();
    invoke(lastSource(), "onError");
    tree = renderVideo();

    expect(video(tree)).toBeDefined();
    expect(button(tree, "Video 2 dari 2")).toBeDefined();
  });

  it("resets failed clip names when the clip list changes", () => {
    let tree = renderVideo(["clip-1", "clip-2"]);
    const lastSource = () => findElements(tree, (element) => element.type === "source").at(-1)!;

    invoke(lastSource(), "onError");
    tree = renderVideo(["clip-1", "clip-2"]);
    invoke(lastSource(), "onError");
    expect(renderVideo(["clip-1", "clip-2"])).toBeNull();

    tree = renderVideo(["clip-3"]);
    expect(sourcePaths(tree)[0]).toBe("/hero/clip-3-m.webm");

    tree = renderVideo(["clip-1", "clip-2"]);
    expect(video(tree)).toBeDefined();
    expect(button(tree, "Video 1 dari 2")).toBeDefined();
  });

  it("cleans up observer, motion, and document visibility listeners", () => {
    renderVideo();
    attachMedia();
    hookHarness.commitEffects();
    hookHarness.reset();

    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(removeMotionListener).toHaveBeenCalledTimes(1);
    expect(removeDocumentListener).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
  });
});
