import { createElement, type ReactNode, type SetStateAction } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ParfumReviewDTO } from "@/lib/api-types";

const mocks = vi.hoisted(() => ({
  session: { data: { user: { id: "voter-1", role: "user" } } as { user: { id: string; role: string } } | null },
  push: vi.fn(), error: vi.fn(), fetch: vi.fn(), setReviews: vi.fn(),
  click: undefined as (() => Promise<void>) | undefined,
}));
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: <T,>(initial: T | (() => T)) => {
      const result = actual.useState(initial);
      return Array.isArray(initial) ? [result[0], mocks.setReviews] : result;
    },
  };
});
vi.mock("next-auth/react", () => ({ useSession: () => mocks.session }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@/components/parfum/detail/ReviewComposer", () => ({ default: () => null }));
vi.mock("@/components/ui/ConfirmDialog", () => ({ default: () => null }));
vi.mock("@/components/ui/Button", () => ({
  default: ({ children, onClick, ...props }: {
    children: ReactNode; onClick?: () => Promise<void>; disabled?: boolean;
  }) => {
    mocks.click = onClick;
    return createElement("button", { ...props, onClick }, children);
  },
}));

import ReviewSection from "@/components/parfum/detail/ReviewSection";

const reviews: ParfumReviewDTO[] = [{
  id: "review-1", userId: "author-1", user: "Pembeli", avatar: "P", date: "2026-10-01",
  rating: 5, text: "Wanginya tahan lama.", helpful: 3, verifiedPurchase: false,
}];
function render() {
  return renderToStaticMarkup(createElement(ReviewSection, { parfumId: "parfum-1", reviews, rating: 5, total: 1 }));
}
async function clickHelpful() {
  expect(mocks.click).toBeTypeOf("function");
  await mocks.click!();
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.data = { user: { id: "voter-1", role: "user" } };
  mocks.click = undefined;
  vi.stubGlobal("fetch", mocks.fetch);
});
afterEach(() => vi.unstubAllGlobals());

describe("T1 helpful vote (SSR and callback mocks)", () => {
  it("directs a guest to the existing login page without posting a vote", async () => {
    mocks.session.data = null;
    expect(render()).toContain("Membantu (3)");
    await clickHelpful();
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/login");
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(mocks.setReviews).not.toHaveBeenCalled();
  });

  it.each([400, 401, 409, 500])("shows feedback for HTTP %i and keeps the vote unchanged", async (status) => {
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ error: "Vote gagal." }), { status }));
    expect(render()).toContain("Membantu (3)");
    await clickHelpful();
    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith("/api/reviews/review-1/helpful", { method: "POST" });
    expect(mocks.error).toHaveBeenCalledExactlyOnceWith("Gagal menyimpan vote. Coba lagi.");
    expect(mocks.setReviews).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("shows feedback for a fetch exception and permits a successful retry", async () => {
    mocks.fetch.mockRejectedValueOnce(new Error("offline"));
    render();
    await clickHelpful();
    expect(mocks.error).toHaveBeenCalledExactlyOnceWith("Gagal menyimpan vote. Coba lagi.");
    expect(mocks.setReviews).not.toHaveBeenCalled();

    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ helpful: 4 })));
    await clickHelpful();
    expect(mocks.setReviews).toHaveBeenCalledTimes(1);
    const update = mocks.setReviews.mock.calls[0][0] as SetStateAction<ParfumReviewDTO[]>;
    expect(typeof update).toBe("function");
    if (typeof update !== "function") throw new Error("Expected a functional review update");
    expect(update(reviews)).toEqual([{ ...reviews[0], helpful: 4 }]);
    expect(reviews[0].helpful).toBe(3);
    expect(mocks.error).toHaveBeenCalledTimes(1);
  });

  it("shows feedback when a successful HTTP response has malformed JSON", async () => {
    mocks.fetch.mockResolvedValueOnce(new Response("{"));
    render();
    await clickHelpful();
    expect(mocks.error).toHaveBeenCalledExactlyOnceWith("Gagal menyimpan vote. Coba lagi.");
    expect(mocks.setReviews).not.toHaveBeenCalled();
  });

  it("shows feedback when an HTTP error has no JSON body", async () => {
    mocks.fetch.mockResolvedValueOnce(new Response("unavailable", { status: 503 }));
    render();
    await clickHelpful();
    expect(mocks.error).toHaveBeenCalledExactlyOnceWith("Gagal menyimpan vote. Coba lagi.");
    expect(mocks.setReviews).not.toHaveBeenCalled();
  });
});
