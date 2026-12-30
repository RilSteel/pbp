import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type DeleteButtonType from "@/components/admin/DeleteButton";

type ItemType = React.ComponentProps<typeof DeleteButtonType>["itemType"];
type ConfirmDialogState = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const mocks = vi.hoisted(() => ({
  cursor: 0,
  states: [] as unknown[],
  fetch: vi.fn(),
  refresh: vi.fn(),
  confirmDialog: null as ConfirmDialogState | null,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: <T,>(initial: T) => {
      const index = mocks.cursor++;
      if (!(index in mocks.states)) mocks.states[index] = initial;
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
vi.mock("lucide-react", () => ({ Trash2: () => null }));
vi.mock("@/components/ui/ConfirmDialog", () => ({
  default: (props: ConfirmDialogState) => {
    mocks.confirmDialog = props;
    return null;
  },
}));

import DeleteButton from "@/components/admin/DeleteButton";

function findElement(
  node: ReactNode,
  predicate: (element: ReactElement) => boolean,
): ReactElement | undefined {
  if (!isValidElement(node)) return undefined;
  if (predicate(node)) return node;
  for (const child of Children.toArray((node.props as { children?: ReactNode }).children)) {
    const match = findElement(child, predicate);
    if (match) return match;
  }
  return undefined;
}

function renderDeleteButton(itemType: ItemType, confirmOpen = true): {
  trigger: ReactElement;
  confirmDialog: ConfirmDialogState;
} {
  mocks.cursor = 0;
  mocks.states = [false, confirmOpen, null];
  mocks.confirmDialog = null;

  const tree = DeleteButton({
    endpoint: "/api/admin/items/item-1",
    itemName: "Item Uji",
    itemType,
  });
  const trigger = findElement(
    tree,
    (element) => element.type === "button" && (element.props as { title?: string }).title === "Hapus",
  );
  renderToStaticMarkup(tree);
  const confirmDialog = mocks.confirmDialog as ConfirmDialogState | null;

  if (!trigger || !confirmDialog) {
    throw new Error("Kontrol hapus tidak ter-render.");
  }

  return { trigger, confirmDialog };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", mocks.fetch);
  mocks.fetch.mockResolvedValue(new Response(null, { status: 204 }));
});

afterEach(() => vi.unstubAllGlobals());

describe("DeleteButton", () => {
  it.each<[ItemType, string]>([
    ["parfum", '"Item Uji" bakal dihapus permanen — review/vote/koleksi yang nempel ikut kehapus dan gak bisa dibatalin.'],
    ["brand", '"Item Uji" akan dihapus permanen'],
    ["note", '"Item Uji" akan dihapus permanen'],
    ["accord", '"Item Uji" akan dihapus permanen'],
    ["artikel", '"Item Uji" akan dihapus permanen beserta isinya'],
  ])("shows the %s confirmation message", (itemType, expectedMessage) => {
    const { confirmDialog } = renderDeleteButton(itemType);

    expect(confirmDialog).toMatchObject({
      open: true,
      title: "Yakin mau hapus?",
      message: expectedMessage,
      confirmLabel: "Hapus",
      cancelLabel: "Batal",
    });
  });

  it("closes on cancel without sending a request", () => {
    const { confirmDialog } = renderDeleteButton("brand");

    confirmDialog.onCancel();

    expect(mocks.states[1]).toBe(false);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("sends the mocked DELETE only after confirmation", async () => {
    const { confirmDialog } = renderDeleteButton("artikel");

    confirmDialog.onConfirm();

    await vi.waitFor(() => {
      expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith(
        "/api/admin/items/item-1",
        { method: "DELETE" },
      );
      expect(mocks.refresh).toHaveBeenCalledOnce();
    });
    expect(mocks.states[1]).toBe(false);
  });
});
