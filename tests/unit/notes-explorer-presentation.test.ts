import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children?: ReactNode; [key: string]: unknown }) =>
    createElement("a", { href, ...props }, children),
}));

import NoteChip from "@/components/ui/NoteChip";
import NotesExplorer from "@/components/home/NotesExplorer";

const NOTES = [
  "Rose", "Oud", "Bergamot", "Vetiver", "Jasmine", "Ambergris", "Sandalwood", "Tonka Bean", "Saffron",
  "Vanilla", "Cedar", "Black Pepper", "Neroli", "Musk", "Peach", "Patchouli", "Iris", "Labdanum",
];

const EMOJI = /\p{Extended_Pictographic}/u;

function buttons(markup: string) {
  return [...markup.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>([^<]*)<\/button>/g)].map((m) => ({
    pressed: m[1] === "true",
    label: m[2],
  }));
}

describe("NoteChip", () => {
  it("renders the label with pressed semantics and no emoji", () => {
    const markup = renderToStaticMarkup(createElement(NoteChip, { label: "Black Pepper", active: true }));
    expect(markup).toContain("Black Pepper");
    expect(markup).toContain('type="button"');
    expect(markup).toContain('aria-pressed="true"');
    expect(EMOJI.test(markup)).toBe(false);
  });
});

describe("NotesExplorer", () => {
  const markup = renderToStaticMarkup(createElement(NotesExplorer));
  const all = buttons(markup);

  it("renders all 18 notes in order without emoji", () => {
    expect(all.slice(0, NOTES.length).map((b) => b.label)).toEqual(NOTES);
    expect(EMOJI.test(markup)).toBe(false);
  });

  it("selects only Rose as the active note", () => {
    const pressed = new Set(all.filter((b) => b.pressed).map((b) => b.label));
    expect([...pressed]).toEqual(["Rose"]);
  });

  it("keeps the feedback line and the link to the active note", () => {
    expect(markup).toContain("Note pilihan:");
    expect(markup).toContain('href="/notes/rose"');
  });
});