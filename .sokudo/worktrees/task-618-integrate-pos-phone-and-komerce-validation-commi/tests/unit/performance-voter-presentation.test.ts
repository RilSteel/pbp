import {
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type SessionStatus = "authenticated" | "loading" | "unauthenticated";
type Selection = { longevity: number; sillage: number; projection: number };
type VoterProps = {
  parfumId: string;
  initialAggregate: {
    longevity: number | null;
    sillage: number | null;
    projection: number | null;
  };
  initialTotalVotes: number;
};

const hookHarness = vi.hoisted(() => {
  const effects: Array<() => void | (() => void)> = [];
  const refs: Array<{ current: unknown }> = [];
  let states: unknown[] = [];
  let effectCursor = 0;
  let refCursor = 0;
  let stateCursor = 0;

  return {
    beginRender() {
      effectCursor = 0;
      refCursor = 0;
      stateCursor = 0;
      effects.length = 0;
    },
    effect(index: number) {
      return effects[index];
    },
    reset() {
      states = [];
      effects.length = 0;
      refs.length = 0;
      effectCursor = 0;
      refCursor = 0;
      stateCursor = 0;
    },
    state<T>(index: number) {
      return states[index] as T;
    },
    useEffect(effect: () => void | (() => void)) {
      effects[effectCursor] = effect;
      effectCursor += 1;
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
  sessionStatus: "loading" as SessionStatus,
  signIn: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useEffect: hookHarness.useEffect,
    useRef: hookHarness.useRef,
    useState: hookHarness.useState,
  };
});

vi.mock("next-auth/react", () => ({
  useSession: () => ({ status: mocks.sessionStatus }),
  signIn: mocks.signIn,
}));

import PerformanceVoter from "@/components/parfum/detail/PerformanceVoter";
import Button from "@/components/ui/Button";

type ElementProps = Record<string, unknown> & { children?: ReactNode };

const baseProps: VoterProps = {
  parfumId: "parfum-1",
  initialAggregate: {
    longevity: 72,
    sillage: 61,
    projection: 54,
  },
  initialTotalVotes: 9,
};

function renderVoter(props: VoterProps = baseProps) {
  hookHarness.beginRender();
  return PerformanceVoter(props);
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

function findButton(node: ReactNode, label: string) {
  return findElement(
    node,
    (element) => element.type === Button && element.props.children === label,
  );
}

function openVoteForm() {
  mocks.sessionStatus = "authenticated";
  const closedTree = renderVoter();
  (findButton(closedTree, "Kasih Vote Performa Kamu").props.onClick as () => void)();
  return renderVoter();
}

function selectScore(tree: ReactNode, groupName: string, label: string) {
  const group = findElement(
    tree,
    (element) => element.props.role === "group" && element.props["aria-labelledby"] === groupName,
  );
  const choice = findButton(group, label);
  (choice.props.onClick as () => void)();
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });
  return { promise, resolve };
}

describe("PerformanceVoter presentation and behavior lock", () => {
  beforeEach(() => {
    hookHarness.reset();
    mocks.sessionStatus = "loading";
    mocks.signIn.mockReset();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("keeps the meter visible without showing a login action while the session loads", () => {
    const markup = renderToStaticMarkup(renderVoter());

    expect(markup).toContain("Performa Aroma");
    expect(markup).toContain("72%");
    expect(markup).toContain("61%");
    expect(markup).toContain("54%");
    expect(markup).not.toContain("Masuk buat kasih vote performa kamu");
    expect(markup).not.toContain("<button");
  });

  it("uses a real non-submit Button to start Google sign-in when unauthenticated", () => {
    mocks.sessionStatus = "unauthenticated";
    const tree = renderVoter();
    const loginButton = findButton(tree, "Masuk buat kasih vote performa kamu");
    const markup = renderToStaticMarkup(tree);

    expect(markup).toContain('type="button"');
    expect(markup.match(/<button/g)).toHaveLength(1);
    (loginButton.props.onClick as () => void)();
    expect(mocks.signIn).toHaveBeenCalledExactlyOnceWith("google");
  });

  it("opens and closes the authenticated form with real non-submit Buttons", () => {
    mocks.sessionStatus = "authenticated";
    let tree = renderVoter();

    const openButton = findButton(tree, "Kasih Vote Performa Kamu");
    expect(renderToStaticMarkup(tree)).toContain('type="button"');
    (openButton.props.onClick as () => void)();

    tree = renderVoter();
    expect(renderToStaticMarkup(tree)).toContain("Kirim Vote");
    (findButton(tree, "Batal").props.onClick as () => void)();

    tree = renderVoter();
    expect(renderToStaticMarkup(tree)).not.toContain("Kirim Vote");
    expect(renderToStaticMarkup(tree)).toContain("Kasih Vote Performa Kamu");
  });

  it("names three groups and exposes exactly one active choice in each group", () => {
    const tree = openVoteForm();
    const groups = findElements(tree, (element) => element.props.role === "group");

    expect(groups).toHaveLength(3);
    expect(groups.map((group) => group.props["aria-labelledby"])).toEqual([
      "performance-longevity-label",
      "performance-sillage-label",
      "performance-projection-label",
    ]);

    for (const group of groups) {
      const markup = renderToStaticMarkup(group);
      expect(markup.match(/<button/g)).toHaveLength(5);
      expect(markup.match(/type="button"/g)).toHaveLength(5);
      expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
      expect(markup.match(/aria-pressed="false"/g)).toHaveLength(4);

      const choices = findElements(group, (element) => element.type === Button);
      expect(choices).toHaveLength(5);
      expect(choices.filter((choice) => choice.props.variant === "primary")).toHaveLength(1);
      expect(choices.filter((choice) => choice.props.variant === "secondary")).toHaveLength(4);
      expect(choices.every((choice) => choice.props.size === "sm")).toBe(true);
    }
  });

  it("changes only the selected dimension and keeps every form control non-submit", () => {
    let tree = openVoteForm();
    selectScore(tree, "performance-longevity-label", "Awet Seharian");

    expect(hookHarness.state<Selection>(2)).toEqual({
      longevity: 5,
      sillage: 3,
      projection: 3,
    });

    tree = renderVoter();
    const markup = renderToStaticMarkup(tree);
    expect(markup.match(/<button/g)).toHaveLength(17);
    expect(markup.match(/type="button"/g)).toHaveLength(17);

    const longevity = findElement(
      tree,
      (element) => element.props["aria-labelledby"] === "performance-longevity-label",
    );
    expect(findButton(longevity, "Awet Seharian").props["aria-pressed"]).toBe(true);
  });

  it("disables the pending vote action, preserves the request contract, then shows updated results", async () => {
    vi.useFakeTimers();
    let tree = openVoteForm();
    selectScore(tree, "performance-longevity-label", "Sangat Tahan Lama");
    tree = renderVoter();
    selectScore(tree, "performance-sillage-label", "Sedang");
    tree = renderVoter();
    selectScore(tree, "performance-projection-label", "Menyebar Luas");
    tree = renderVoter();

    const deferred = createDeferred<{
      ok: boolean;
      json: () => Promise<{
        aggregate: Selection & { totalVotes: number };
      }>;
    }>();
    const fetchMock = vi.fn().mockReturnValue(deferred.promise);
    vi.stubGlobal("fetch", fetchMock);

    const votePromise = (findButton(tree, "Kirim Vote").props.onClick as () => Promise<void>)();
    tree = renderVoter();
    const pendingMarkup = renderToStaticMarkup(tree);
    expect(pendingMarkup).toContain("Mengirim...");
    expect(findButton(tree, "Mengirim...").props.disabled).toBe(true);

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("/api/performance-votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        parfumId: "parfum-1",
        longevity: 4,
        sillage: 2,
        projection: 5,
      }),
    });

    deferred.resolve({
      ok: true,
      json: async () => ({
        aggregate: {
          longevity: 80,
          sillage: 40,
          projection: 100,
          totalVotes: 10,
        },
      }),
    });
    await votePromise;

    tree = renderVoter();
    const successMarkup = renderToStaticMarkup(tree);
    expect(successMarkup).toContain("10 vote pengguna");
    expect(successMarkup).toContain("80%");
    expect(successMarkup).toContain("40%");
    expect(successMarkup).toContain("100%");
    expect(successMarkup).toContain("Terima kasih! Vote kamu udah masuk.");
    expect(successMarkup).not.toContain("Kirim Vote");

    await vi.advanceTimersByTimeAsync(3000);
    expect(renderToStaticMarkup(renderVoter())).not.toContain("Terima kasih!");
  });

  it("recovers from a failed request while preserving the selected scores", async () => {
    let tree = openVoteForm();
    selectScore(tree, "performance-projection-label", "Sangat Jauh");
    tree = renderVoter();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Vote belum bisa disimpan." }),
    }));

    await (findButton(tree, "Kirim Vote").props.onClick as () => Promise<void>)();
    tree = renderVoter();
    const markup = renderToStaticMarkup(tree);

    expect(markup).toContain("Vote belum bisa disimpan.");
    expect(markup).toContain("Kirim Vote");
    expect(findButton(tree, "Kirim Vote").props.disabled).toBe(false);
    expect(hookHarness.state<Selection>(2)).toEqual({
      longevity: 3,
      sillage: 3,
      projection: 4,
    });
    expect(findButton(tree, "Sangat Jauh").props["aria-pressed"]).toBe(true);
  });

  it("keeps the empty aggregate readable without rendering a zero-vote count", () => {
    const markup = renderToStaticMarkup(renderVoter({
      parfumId: "parfum-empty",
      initialAggregate: { longevity: null, sillage: null, projection: null },
      initialTotalVotes: 0,
    }));

    expect(markup.match(/Belum ada data/g)).toHaveLength(3);
    expect(markup).not.toContain("vote pengguna");
  });

  it("cleans up the thanks timer when unmounted", async () => {
    vi.useFakeTimers();
    const tree = openVoteForm();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        aggregate: {
          longevity: 60,
          sillage: 60,
          projection: 60,
          totalVotes: 10,
        },
      }),
    }));

    await (findButton(tree, "Kirim Vote").props.onClick as () => Promise<void>)();
    expect(hookHarness.state<boolean>(6)).toBe(true);

    const cleanup = hookHarness.effect(0)?.();
    expect(cleanup).toBeTypeOf("function");
    cleanup?.();
    await vi.advanceTimersByTimeAsync(3000);

    expect(hookHarness.state<boolean>(6)).toBe(true);
  });
});
