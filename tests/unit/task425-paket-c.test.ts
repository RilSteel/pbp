import {
  Children,
  createElement,
  isValidElement,
  type ChangeEvent,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type WidgetOptions = {
  clientAllowedFormats?: string[];
  maxImageFileSize?: number;
};

type ConfirmDialogState = {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUnique: vi.fn(),
  transaction: vi.fn(),
  updateReview: vi.fn(),
  recompute: vi.fn(),
  revalidate: vi.fn(),
  sameOriginGuard: vi.fn(),
  fetch: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  cursor: 0,
  states: [] as unknown[],
  buttons: {} as Record<string, { onClick?: () => void }>,
  widgetOptions: [] as WidgetOptions[],
  confirmDialog: null as ConfirmDialogState | null,
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useEffect: vi.fn(),
    useRef: <T,>(initial: T) => ({ current: initial }),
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
vi.mock("next-auth/react", () => ({
  useSession: () => ({
    data: {
      user: {
        id: "user-1",
        name: "Pembeli",
        image: null,
        role: "user",
      },
    },
    status: "authenticated",
  }),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    review: { findUnique: mocks.findUnique },
    $transaction: mocks.transaction,
  },
}));
vi.mock("@/lib/parfum-service", () => ({ recomputeParfumRating: mocks.recompute }));
vi.mock("@/lib/revalidate", () => ({ revalidateCatalog: mocks.revalidate }));
vi.mock("@/lib/csrf", () => ({ sameOriginGuard: mocks.sameOriginGuard }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("next-cloudinary", () => ({
  CldUploadWidget: ({ children, options }: {
    children: (props: { open: () => void }) => ReactElement;
    options: WidgetOptions;
  }) => {
    mocks.widgetOptions.push(options);
    return children({ open: vi.fn() });
  },
}));
vi.mock("@/components/ui/Button", () => ({
  default: ({ children, onClick }: {
    children?: ReactNode;
    onClick?: () => void;
    variant?: string;
    size?: string;
    isLoading?: boolean;
  }) => {
    if (typeof children === "string") mocks.buttons[children] = { onClick };
    return createElement("button", { onClick }, children);
  },
}));
vi.mock("@/components/ui/ConfirmDialog", () => ({
  default: (props: ConfirmDialogState) => {
    mocks.confirmDialog = props;
    return null;
  },
}));

import { PATCH } from "@/app/api/reviews/[id]/route";
import NoteForm from "@/components/admin/NoteForm";
import ParfumForm from "@/components/admin/ParfumForm";
import ReviewComposer from "@/components/parfum/detail/ReviewComposer";
import ReviewSection from "@/components/parfum/detail/ReviewSection";
import { createReviewSchema, reviewUpdateSchema } from "@/lib/validation";
import type { ParfumReviewDTO } from "@/lib/api-types";

const existingReview = {
  id: "review-1",
  parfumId: "parfum-1",
  userId: "user-1",
  rating: 4,
};

const updatedReview = {
  ...existingReview,
  text: "a".repeat(2000),
  helpful: 0,
  createdAt: new Date("2026-10-25T00:00:00.000Z"),
  user: { name: "Pembeli", image: null },
};

const initialParfum = {
  id: "parfum-1",
  name: "Parfum Uji",
  brandId: "brand-1",
  gender: "UNISEX" as const,
  concentration: "",
  sillage: "",
  projection: "",
  longevityLabel: "",
  year: null,
  description: "Deskripsi parfum yang valid.",
  dupeInfo: "",
  price: "100000",
  volume: "100",
  weightGram: "1000",
  stock: "10",
  imageUrl: "https://example.test/parfum.jpg",
};

function reviewRequest(body: unknown) {
  return new NextRequest("http://localhost/api/reviews/review-1", {
    method: "PATCH",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function reviewContext() {
  return { params: Promise.resolve({ id: existingReview.id }) };
}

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

function renderParfumForm() {
  mocks.cursor = 0;
  mocks.buttons = {};
  mocks.widgetOptions = [];
  mocks.confirmDialog = null;
  const tree = ParfumForm({ brands: [{ id: "brand-1", name: "Brand" }], initial: initialParfum });
  renderToStaticMarkup(tree);
  const form = findElement(tree, (element) => element.type === "form");
  if (!form) throw new Error("Form parfum tidak ditemukan.");
  return form as ReactElement<{ onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void> }>;
}

function renderNoteForm() {
  mocks.cursor = 0;
  mocks.buttons = {};
  mocks.widgetOptions = [];
  const tree = NoteForm({});
  renderToStaticMarkup(tree);
  return tree;
}

function submitEvent() {
  return { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;
}

function renderReviewComposer() {
  mocks.cursor = 0;
  mocks.buttons = {};
  const tree = ReviewComposer({ parfumId: "parfum-1", onSubmit: vi.fn() });
  const form = findElement(tree, (element) => element.type === "form");
  const textarea = findElement(tree, (element) =>
    element.type === "textarea" && (element.props as { id?: string }).id === "review-text"
  );
  const ratingButton = findElement(tree, (element) =>
    element.type === "button"
      && (element.props as { "aria-label"?: string })["aria-label"] === "Beri rating 5 bintang"
  );
  if (!form || !textarea || !ratingButton) throw new Error("Kontrol ReviewComposer tidak ditemukan.");
  const markup = renderToStaticMarkup(tree);
  return {
    form: form as ReactElement<{ onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void> }>,
    textarea: textarea as ReactElement<{
      maxLength?: number;
      onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
    }>,
    ratingButton: ratingButton as ReactElement<{ onClick?: () => void }>,
    markup,
  };
}

const clientReview: ParfumReviewDTO = {
  id: "review-1",
  userId: "user-1",
  user: "Pembeli",
  avatar: "P",
  date: "2026-10-25",
  rating: 4,
  text: "Review awal yang valid.",
  helpful: 0,
  verifiedPurchase: false,
};

function renderReviewSection() {
  mocks.cursor = 0;
  mocks.buttons = {};
  const tree = ReviewSection({
    parfumId: "parfum-1",
    reviews: [clientReview],
    rating: 4,
    total: 1,
  });
  const editButton = findElement(tree, (element) =>
    element.type === "button"
      && (element.props as { "aria-label"?: string })["aria-label"] === "Edit review dari Pembeli"
  );
  const textarea = findElement(tree, (element) => element.type === "textarea");
  const markup = renderToStaticMarkup(tree);
  return {
    editButton: editButton as ReactElement<{ onClick?: () => void }> | undefined,
    textarea: textarea as ReactElement<{
      maxLength?: number;
      onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
    }> | undefined,
    markup,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "user-1", role: "user" } });
  mocks.sameOriginGuard.mockReturnValue(null);
  mocks.findUnique.mockResolvedValue(existingReview);
  mocks.updateReview.mockResolvedValue(updatedReview);
  mocks.transaction.mockImplementation(async (callback: (tx: {
    review: { update: typeof mocks.updateReview };
  }) => Promise<unknown>) => callback({ review: { update: mocks.updateReview } }));
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify({}), { status: 200 }));
  mocks.cursor = 0;
  mocks.states = [];
  mocks.buttons = {};
  mocks.widgetOptions = [];
  mocks.confirmDialog = null;
  vi.stubGlobal("fetch", mocks.fetch);
});

afterEach(() => vi.unstubAllGlobals());

describe("TASK-425 review validation parity", () => {
  it.each([1999, 2000, 2001])("keeps POST and PATCH text limits equal at %i characters", (length) => {
    const text = "a".repeat(length);
    const post = createReviewSchema.safeParse({ parfumId: "parfum-1", rating: 4, text });
    const patch = reviewUpdateSchema.safeParse({ rating: 4, text });

    expect(post.success).toBe(length <= 2000);
    expect(patch.success).toBe(post.success);
  });

  it.each([
    { text: "a".repeat(9), rating: 4 },
    { text: 123, rating: 4 },
    { text: "Review yang cukup panjang", rating: "4" },
  ])("rejects the same invalid shared input for POST and PATCH: $text", (input) => {
    expect(createReviewSchema.safeParse({ parfumId: "parfum-1", ...input }).success).toBe(false);
    expect(reviewUpdateSchema.safeParse(input).success).toBe(false);
  });

  it("keeps PATCH-specific fields partial without requiring parfumId or rating", () => {
    expect(reviewUpdateSchema.safeParse({ text: "Review yang cukup panjang" }).success).toBe(true);
  });

  it("rejects a 2001-character PATCH before starting a transaction", async () => {
    const response = await PATCH(reviewRequest({ text: "a".repeat(2001) }), reviewContext());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: expect.stringContaining("text: ") });
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("accepts a 2000-character PATCH and preserves the existing update flow", async () => {
    const response = await PATCH(reviewRequest({ text: "a".repeat(2000) }), reviewContext());

    expect(response.status).toBe(200);
    expect(mocks.updateReview).toHaveBeenCalledExactlyOnceWith({
      where: { id: "review-1" },
      data: { text: "a".repeat(2000) },
      include: { user: true },
    });
    expect(mocks.recompute).not.toHaveBeenCalled();
    expect(mocks.revalidate).toHaveBeenCalledExactlyOnceWith();
  });

  it("rejects a 2001-character POST in the client before fetch", async () => {
    const initial = renderReviewComposer();
    expect(initial.textarea.props.maxLength).toBe(2000);
    initial.ratingButton.props.onClick?.();
    initial.textarea.props.onChange?.({
      target: { value: "a".repeat(2001) },
    } as ChangeEvent<HTMLTextAreaElement>);

    await renderReviewComposer().form.props.onSubmit(submitEvent());

    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(renderReviewComposer().markup).toContain("Review maksimal 2000 karakter");
  });

  it("rejects a 2001-character PATCH in the client before fetch", async () => {
    const initial = renderReviewSection();
    initial.editButton?.props.onClick?.();

    const editing = renderReviewSection();
    expect(editing.textarea?.props.maxLength).toBe(2000);
    editing.textarea?.props.onChange?.({
      target: { value: "a".repeat(2001) },
    } as ChangeEvent<HTMLTextAreaElement>);

    renderReviewSection();
    await mocks.buttons.Simpan?.onClick?.();

    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(renderReviewSection().markup).toContain("Review maksimal 2000 karakter");
  });

  it("trims valid client POST text before fetch", async () => {
    const initial = renderReviewComposer();
    initial.ratingButton.props.onClick?.();
    initial.textarea.props.onChange?.({
      target: { value: "  Review POST yang valid.  " },
    } as ChangeEvent<HTMLTextAreaElement>);

    await renderReviewComposer().form.props.onSubmit(submitEvent());

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        parfumId: "parfum-1",
        rating: 5,
        text: "Review POST yang valid.",
      }),
    });
  });

  it("trims valid client PATCH text before fetch", async () => {
    const initial = renderReviewSection();
    initial.editButton?.props.onClick?.();
    renderReviewSection().textarea?.props.onChange?.({
      target: { value: "  Review PATCH yang valid.  " },
    } as ChangeEvent<HTMLTextAreaElement>);

    renderReviewSection();
    await mocks.buttons.Simpan?.onClick?.();

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/reviews/review-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Review PATCH yang valid.", rating: 4 }),
    });
  });
});

describe("TASK-425 admin image upload limits", () => {
  it.each([
    ["ParfumForm", renderParfumForm],
    ["NoteForm", renderNoteForm],
  ] as const)("sets client-only format and size limits on %s", (_name, renderForm) => {
    renderForm();
    expect(mocks.widgetOptions).toHaveLength(1);
    expect(mocks.widgetOptions[0]).toMatchObject({
      clientAllowedFormats: ["jpg", "jpeg", "png", "webp"],
      maxImageFileSize: 10_000_000,
    });
  });
});

describe("TASK-425 ParfumForm photo removal confirmation", () => {
  it("keeps the current photo when removal is cancelled", () => {
    renderParfumForm();
    mocks.buttons["Hapus Foto"]?.onClick?.();

    renderParfumForm();
    expect(mocks.confirmDialog?.open).toBe(true);
    mocks.confirmDialog?.onCancel();

    renderParfumForm();
    expect(mocks.confirmDialog?.open).toBe(false);
    expect(mocks.buttons["Hapus Foto"]).toBeDefined();
    expect((mocks.states[0] as typeof initialParfum).imageUrl).toBe(initialParfum.imageUrl);
  });

  it("clears the form after confirmation and submits imageUrl as null", async () => {
    renderParfumForm();
    mocks.buttons["Hapus Foto"]?.onClick?.();

    renderParfumForm();
    mocks.confirmDialog?.onConfirm();

    const form = renderParfumForm();
    expect(mocks.buttons["Hapus Foto"]).toBeUndefined();
    await form.props.onSubmit(submitEvent());

    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith(
      "/api/admin/parfum/parfum-1",
      expect.objectContaining({ method: "PATCH" }),
    );
    const request = mocks.fetch.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(request.body))).toMatchObject({ imageUrl: null });
  });
});
