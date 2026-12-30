import {
  Children,
  isValidElement,
  type ChangeEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cursor: 0,
  states: [] as unknown[],
  fetch: vi.fn(),
  refresh: vi.fn(),
  alert: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: <T,>(initial: T | (() => T)) => {
      const index = mocks.cursor++;
      if (!(index in mocks.states)) {
        mocks.states[index] = typeof initial === "function" ? (initial as () => T)() : initial;
      }
      const setValue = (next: T | ((current: T) => T)) => {
        mocks.states[index] = typeof next === "function"
          ? (next as (current: T) => T)(mocks.states[index] as T)
          : next;
      };
      return [mocks.states[index] as T, setValue] as const;
    },
  };
});
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

import ParfumNotesAccordsManager from "@/components/admin/ParfumNotesAccordsManager";

type ElementProps = {
  id?: string;
  type?: string;
  value?: string;
  checked?: boolean;
  disabled?: boolean;
  children?: ReactNode;
  "aria-label"?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onClick?: () => void | Promise<void>;
};

const props = {
  parfumId: "parfum-1",
  allNotes: [
    { id: "citrus", label: "Citrus", emoji: "🍋", category: "fresh" },
    { id: "jasmine", label: "Jasmine Sambac", emoji: "🌼", category: "floral" },
    { id: "vanilla", label: "Madagascar Vanilla", emoji: null, category: "sweet" },
    { id: "oud", label: "Oud Assam", emoji: null, category: "woody" },
  ],
  allAccordTags: [
    { id: "fresh", name: "Fresh" },
    { id: "woody", name: "Woody" },
  ],
  currentNotes: [
    { noteId: "citrus", position: "TOP", note: { id: "citrus", label: "Citrus", emoji: "🍋" } },
    { noteId: "jasmine", position: "MIDDLE", note: { id: "jasmine", label: "Jasmine Sambac", emoji: "🌼" } },
  ],
  currentAccords: [
    { tagId: "woody", order: 1, tag: { id: "woody", name: "Woody" } },
    { tagId: "fresh", order: 0, tag: { id: "fresh", name: "Fresh" } },
  ],
};

function findElement(
  node: ReactNode,
  predicate: (element: ReactElement<ElementProps>) => boolean,
): ReactElement<ElementProps> | undefined {
  if (!isValidElement<ElementProps>(node)) return undefined;
  if (predicate(node)) return node;
  for (const child of Children.toArray(node.props.children)) {
    const match = findElement(child, predicate);
    if (match) return match;
  }
  return undefined;
}

function findById(tree: ReactNode, id: string) {
  const element = findElement(tree, (candidate) => candidate.props.id === id);
  if (!element) throw new Error(`Elemen ${id} tidak ditemukan.`);
  return element;
}

function findByAriaLabel(tree: ReactNode, label: string) {
  const element = findElement(tree, (candidate) => candidate.props["aria-label"] === label);
  if (!element) throw new Error(`Kontrol ${label} tidak ditemukan.`);
  return element;
}

function findButtonByText(tree: ReactNode, text: string) {
  const element = findElement(tree, (candidate) => candidate.props.children === text);
  if (!element) throw new Error(`Button ${text} tidak ditemukan.`);
  return element;
}

function renderManager() {
  mocks.cursor = 0;
  const tree = ParfumNotesAccordsManager(props);
  return { tree, markup: renderToStaticMarkup(tree) };
}

function change(tree: ReactNode, id: string, value: string) {
  findById(tree, id).props.onChange?.({ target: { value } } as ChangeEvent<HTMLInputElement>);
}

function toggleResult(tree: ReactNode, noteId: string, checked: boolean) {
  findById(tree, `note-result-${noteId}`).props.onChange?.(
    { target: { checked } } as ChangeEvent<HTMLInputElement>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.cursor = 0;
  mocks.states = [];
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify({}), { status: 200 }));
  vi.stubGlobal("fetch", mocks.fetch);
  vi.stubGlobal("alert", mocks.alert);
});

afterEach(() => vi.unstubAllGlobals());

describe("ParfumNotesAccordsManager notes search", () => {
  it("hydrates installed notes and searches labels case-insensitively with a trimmed query", () => {
    let rendered = renderManager();

    expect(rendered.markup).toContain("Citrus");
    expect(rendered.markup).toContain("Jasmine Sambac");
    expect(rendered.markup).toContain("Cari notes untuk menampilkan hasil.");
    expect(rendered.markup).not.toContain("Madagascar Vanilla");

    change(rendered.tree, "notes-search", "  VANILLA  ");
    rendered = renderManager();

    expect(rendered.markup).toContain("Madagascar Vanilla");
    expect(findById(rendered.tree, "note-result-vanilla").props.checked).toBe(false);
    expect(findById(rendered.tree, "note-result-vanilla").props.type).toBe("checkbox");

    change(rendered.tree, "notes-search", " citrus ");
    rendered = renderManager();

    expect(rendered.markup).toContain("Tidak ada notes tersedia untuk pencarian ini.");
    expect(() => findById(rendered.tree, "note-result-citrus")).toThrow();
  });

  it("keeps draft selections across queries and persists the bulk result only after Save", async () => {
    let rendered = renderManager();
    change(rendered.tree, "notes-search", "vanilla");
    rendered = renderManager();
    toggleResult(rendered.tree, "vanilla", true);

    rendered = renderManager();
    change(rendered.tree, "notes-search", "oud");
    rendered = renderManager();
    toggleResult(rendered.tree, "oud", true);

    rendered = renderManager();
    expect(rendered.markup).toContain("Notes terpilih (2)");
    expect(rendered.markup).toContain("Madagascar Vanilla");
    expect(rendered.markup).toContain("Oud Assam");
    change(rendered.tree, "notes-position", "BASE");

    rendered = renderManager();
    click(findByAriaLabel(rendered.tree, "Tambahkan 2 notes ke Base Notes"));
    rendered = renderManager();

    expect(rendered.markup).toContain("Notes terpilih (0)");
    expect(rendered.markup).toContain("Belum ada pilihan notes.");
    expect(rendered.markup).toContain("Madagascar Vanilla");
    expect(rendered.markup).toContain("Oud Assam");
    expect(mocks.fetch).not.toHaveBeenCalled();

    await findButtonByText(rendered.tree, "Simpan Notes & Accords").props.onClick?.();

    expect(mocks.fetch).toHaveBeenCalledWith("/api/admin/parfum/parfum-1/notes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        notes: [
          { noteId: "citrus", position: "TOP" },
          { noteId: "jasmine", position: "MIDDLE" },
          { noteId: "vanilla", position: "BASE" },
          { noteId: "oud", position: "BASE" },
        ],
      }),
    });
  });

  it("removes a note from the draft summary without installing or persisting it", () => {
    let rendered = renderManager();
    change(rendered.tree, "notes-search", "vanilla");
    rendered = renderManager();
    toggleResult(rendered.tree, "vanilla", true);

    rendered = renderManager();
    click(findByAriaLabel(rendered.tree, "Lepas Madagascar Vanilla dari pilihan"));
    rendered = renderManager();

    expect(rendered.markup).toContain("Notes terpilih (0)");
    expect(findById(rendered.tree, "note-result-vanilla").props.checked).toBe(false);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("prevents cross-position duplicates and makes a removed note available again", () => {
    let rendered = renderManager();
    change(rendered.tree, "notes-search", "citrus");
    rendered = renderManager();
    expect(rendered.markup).toContain("Tidak ada notes tersedia untuk pencarian ini.");

    click(findByAriaLabel(rendered.tree, "Lepas Citrus dari Top Notes (Head)"));
    rendered = renderManager();
    expect(findById(rendered.tree, "note-result-citrus")).toBeDefined();

    toggleResult(rendered.tree, "citrus", true);
    rendered = renderManager();
    change(rendered.tree, "notes-position", "BASE");
    rendered = renderManager();
    click(findByAriaLabel(rendered.tree, "Tambahkan 1 notes ke Base Notes"));
    rendered = renderManager();

    expect(rendered.markup).toContain("Lepas Citrus dari Base Notes");
    expect(rendered.markup).not.toContain("Lepas Citrus dari Top Notes (Head)");
  });
});

describe("ParfumNotesAccordsManager save", () => {
  it("sends hydrated notes and preserves the accord order only after Save", async () => {
    const rendered = renderManager();
    expect(mocks.fetch).not.toHaveBeenCalled();

    await findButtonByText(rendered.tree, "Simpan Notes & Accords").props.onClick?.();

    expect(mocks.fetch).toHaveBeenCalledTimes(2);
    expect(mocks.fetch).toHaveBeenCalledWith("/api/admin/parfum/parfum-1/notes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        notes: [
          { noteId: "citrus", position: "TOP" },
          { noteId: "jasmine", position: "MIDDLE" },
        ],
      }),
    });
    expect(mocks.fetch).toHaveBeenCalledWith("/api/admin/parfum/parfum-1/accords", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accords: [
          { tagId: "fresh", order: 0 },
          { tagId: "woody", order: 1 },
        ],
      }),
    });
    expect(mocks.refresh).toHaveBeenCalledExactlyOnceWith();
    expect(mocks.alert).not.toHaveBeenCalled();
  });

  it("reports a save failure without refreshing or treating it as success", async () => {
    mocks.fetch.mockImplementation(async (input: string | URL | Request) => {
      if (String(input).endsWith("/notes")) {
        return new Response(JSON.stringify({ error: "Notes gagal disimpan." }), { status: 500 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });
    const rendered = renderManager();

    await findButtonByText(rendered.tree, "Simpan Notes & Accords").props.onClick?.();

    expect(mocks.fetch).toHaveBeenCalledTimes(2);
    expect(mocks.alert).toHaveBeenCalledExactlyOnceWith("Notes gagal disimpan.");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});

function click(element: ReactElement<ElementProps>) {
  element.props.onClick?.();
}
