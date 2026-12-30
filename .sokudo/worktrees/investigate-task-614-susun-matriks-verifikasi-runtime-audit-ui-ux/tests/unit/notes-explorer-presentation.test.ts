import {
  createElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const stateHarness = vi.hoisted(() => {
  let cursor = 0;
  let states: unknown[] = [];

  return {
    beginRender() {
      cursor = 0;
    },
    reset() {
      cursor = 0;
      states = [];
    },
    useState<T>(initial: T | (() => T)) {
      const index = cursor;
      cursor += 1;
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

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, useState: stateHarness.useState };
});

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: Record<string, unknown>) =>
    createElement("a", { href, ...props }, children as ReactNode),
}));

import NotesExplorer from "@/components/home/NotesExplorer";
import Button from "@/components/ui/Button";
import NoteChip from "@/components/ui/NoteChip";

type ElementProps = Record<string, unknown> & { children?: ReactNode };

const expectedNotes = [
  ["Rose", "🌹"],
  ["Oud", "🪵"],
  ["Bergamot", "🍋"],
  ["Vetiver", "🌿"],
  ["Jasmine", "🌸"],
  ["Ambergris", "🌊"],
  ["Sandalwood", "🫚"],
  ["Tonka Bean", "🌰"],
  ["Saffron", "🧄"],
  ["Vanilla", "🍦"],
  ["Cedar", "🌲"],
  ["Black Pepper", "🌶️"],
  ["Neroli", "🍊"],
  ["Musk", "🌬️"],
  ["Peach", "🍑"],
  ["Patchouli", "🌱"],
  ["Iris", "🪷"],
  ["Labdanum", "🫐"],
] as const;

function renderExplorer() {
  stateHarness.beginRender();
  return NotesExplorer();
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

function noteChips(tree: ReactNode) {
  return findElements(tree, (element) => element.type === NoteChip);
}

function noteChip(tree: ReactNode, label: string) {
  const chip = noteChips(tree).find((element) => element.props.label === label);
  expect(chip).toBeDefined();
  return chip as ReactElement<ElementProps>;
}

describe("NotesExplorer and NoteChip presentation contract", () => {
  beforeEach(() => {
    stateHarness.reset();
    vi.unstubAllGlobals();
  });

  it("renders NoteChip through the real non-submit Button with pressed semantics", () => {
    const longLabel = "EkstrakBungaPutihSangatPanjangTanpaSpasiUntukLayarMobile";
    const inactiveTree = NoteChip({ label: longLabel, emoji: "🌸" });
    const activeTree = NoteChip({ label: "Rose", emoji: "🌹", active: true });
    const inactiveMarkup = renderToStaticMarkup(inactiveTree);
    const activeMarkup = renderToStaticMarkup(activeTree);
    const formMarkup = renderToStaticMarkup(
      createElement("form", null, createElement(NoteChip, { label: longLabel, emoji: "🌸" })),
    );

    expect(inactiveTree.type).toBe(Button);
    expect(inactiveTree.props.variant).toBe("secondary");
    expect(inactiveTree.props.size).toBe("sm");
    expect(activeTree.props.variant).toBe("primary");
    expect(inactiveMarkup).toContain('type="button"');
    expect(inactiveMarkup).toContain('aria-pressed="false"');
    expect(activeMarkup).toContain('aria-pressed="true"');
    expect(formMarkup).toContain('<form><button type="button"');
    expect(inactiveMarkup).toContain(longLabel);
    expect(inactiveMarkup).toContain("🌸");
  });

  it("keeps the optional callback safe and calls a provided callback exactly once", () => {
    expect(() => renderToStaticMarkup(createElement(NoteChip, {
      label: "Rose",
      emoji: "🌹",
    }))).not.toThrow();

    const onClick = vi.fn();
    const tree = NoteChip({ label: "Rose", emoji: "🌹", onClick });
    (tree.props.onClick as () => void)();

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders all notes in order with Rose as the only initial selection", () => {
    const tree = renderExplorer();
    const chips = noteChips(tree);
    const markup = renderToStaticMarkup(tree);

    expect(chips).toHaveLength(18);
    expect(chips.map((chip) => [chip.props.label, chip.props.emoji])).toEqual(expectedNotes);
    expect(chips.filter((chip) => chip.props.active === true).map((chip) => chip.props.label)).toEqual([
      "Rose",
    ]);
    expect((markup.match(/<button\b/gu) ?? [])).toHaveLength(18);
    expect((markup.match(/aria-pressed="true"/gu) ?? [])).toHaveLength(1);
    expect((markup.match(/aria-pressed="false"/gu) ?? [])).toHaveLength(17);
    expect(markup).toContain('href="/notes"');
    expect(markup).toContain("Note pilihan:");
    expect(markup).toContain("Lihat parfum");
    expect(markup).toContain('href="/notes/rose"');

    let previousIndex = -1;
    for (const [label, emoji] of expectedNotes) {
      const labelIndex = markup.indexOf(label, previousIndex + 1);
      expect(labelIndex).toBeGreaterThan(previousIndex);
      expect(markup.slice(previousIndex + 1, labelIndex)).toContain(emoji);
      previousIndex = labelIndex;
    }
  });

  it("keeps exactly one selection while changing and reselecting multiword notes", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    let tree = renderExplorer();
    (noteChip(tree, "Tonka Bean").props.onClick as () => void)();
    tree = renderExplorer();

    let markup = renderToStaticMarkup(tree);
    expect(noteChips(tree).filter((chip) => chip.props.active === true).map((chip) => chip.props.label)).toEqual([
      "Tonka Bean",
    ]);
    expect((markup.match(/aria-pressed="true"/gu) ?? [])).toHaveLength(1);
    expect(markup).toContain('href="/notes/tonka-bean"');
    expect(markup).toContain("Tonka Bean");

    (noteChip(tree, "Black Pepper").props.onClick as () => void)();
    tree = renderExplorer();
    (noteChip(tree, "Black Pepper").props.onClick as () => void)();
    tree = renderExplorer();

    markup = renderToStaticMarkup(tree);
    expect(noteChips(tree).filter((chip) => chip.props.active === true).map((chip) => chip.props.label)).toEqual([
      "Black Pepper",
    ]);
    expect((markup.match(/aria-pressed="true"/gu) ?? [])).toHaveLength(1);
    expect((markup.match(/aria-pressed="false"/gu) ?? [])).toHaveLength(17);
    expect(markup).toContain('href="/notes/black-pepper"');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
