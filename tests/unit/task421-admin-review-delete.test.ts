import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUnique: vi.fn(),
  transaction: vi.fn(),
  recompute: vi.fn(),
  revalidate: vi.fn(),
  logSecurityEvent: vi.fn(),
  sameOriginGuard: vi.fn(),
  deleteReview: vi.fn(),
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
vi.mock("@/lib/security-log", () => ({ logSecurityEvent: mocks.logSecurityEvent }));
vi.mock("@/lib/csrf", () => ({ sameOriginGuard: mocks.sameOriginGuard }));

import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { recomputeParfumRating } from "@/lib/parfum-service";
import { revalidateCatalog } from "@/lib/revalidate";
import { DELETE } from "@/app/api/admin/reviews/[id]/route";
import { executeReviewDelete } from "@/components/admin/ReviewDeleteButton";

const tx = { review: { delete: mocks.deleteReview } };
const existingReview = {
  id: "review-1",
  parfumId: "parfum-1",
  userId: "user-1",
};

function request() {
  return new NextRequest("http://localhost/api/admin/reviews/review-1", {
    method: "DELETE",
    headers: { host: "localhost" },
  });
}

function context() {
  return { params: Promise.resolve({ id: "review-1" }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "admin-1", role: "admin" } });
  mocks.sameOriginGuard.mockReturnValue(null);
  mocks.findUnique.mockResolvedValue(existingReview);
  mocks.deleteReview.mockResolvedValue(existingReview);
  mocks.recompute.mockResolvedValue(undefined);
  mocks.transaction.mockImplementation(async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx));
});

describe("DELETE /api/admin/reviews/[id]", () => {
  it("deletes and recomputes the rating with the same transaction client", async () => {
    const response = await DELETE(request(), context());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(mocks.deleteReview).toHaveBeenCalledExactlyOnceWith({ where: { id: "review-1" } });
    expect(recomputeParfumRating).toHaveBeenCalledExactlyOnceWith("parfum-1", tx);
    expect(revalidateCatalog).toHaveBeenCalledOnce();
    expect(mocks.logSecurityEvent).toHaveBeenCalledExactlyOnceWith("admin", "review dihapus", {
      adminId: "admin-1",
      reviewId: "review-1",
      parfumId: "parfum-1",
      authorId: "user-1",
    });
  });

  it.each(["delete", "recompute"] as const)("does not invalidate cache when %s fails", async (stage) => {
    const failure = new Error("transaction failed");
    if (stage === "delete") mocks.deleteReview.mockRejectedValueOnce(failure);
    if (stage === "recompute") mocks.recompute.mockRejectedValueOnce(failure);

    await expect(DELETE(request(), context())).rejects.toBe(failure);

    if (stage === "delete") {
      expect(recomputeParfumRating).not.toHaveBeenCalled();
    } else {
      expect(recomputeParfumRating).toHaveBeenCalledExactlyOnceWith("parfum-1", tx);
    }
    expect(revalidateCatalog).not.toHaveBeenCalled();
    expect(mocks.logSecurityEvent).not.toHaveBeenCalled();
  });

  it("keeps the admin guard before storage access", async () => {
    mocks.auth.mockResolvedValue(null);

    const response = await DELETE(request(), context());

    expect(response.status).toBe(403);
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("returns 404 without starting a transaction for a missing review", async () => {
    mocks.findUnique.mockResolvedValue(null);

    const response = await DELETE(request(), context());

    expect(response.status).toBe(404);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(revalidateCatalog).not.toHaveBeenCalled();
  });

  it("returns CSRF rejection before storage access", async () => {
    const csrfResponse = new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { "content-type": "application/json" },
    });
    mocks.sameOriginGuard.mockReturnValue(csrfResponse);

    const response = await DELETE(request(), context());

    expect(response).toBe(csrfResponse);
    expect(auth).toHaveBeenCalledOnce();
    expect(mocks.sameOriginGuard).toHaveBeenCalledOnce();
    expect(mocks.auth.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.sameOriginGuard.mock.invocationCallOrder[0],
    );
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });
});

describe("admin delete feedback", () => {
  it("calls the success feedback only after a successful DELETE", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const onSuccess = vi.fn();
    const onError = vi.fn();

    await expect(executeReviewDelete("/api/admin/reviews/review-1", { fetchImpl, onSuccess, onError })).resolves.toBe(true);

    expect(fetchImpl).toHaveBeenCalledExactlyOnceWith("/api/admin/reviews/review-1", { method: "DELETE" });
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
  });

  it("calls error feedback and no success feedback when DELETE fails", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      Response.json({ error: "Review gak ketemu." }, { status: 404 }),
    );
    const onSuccess = vi.fn();
    const onError = vi.fn();

    await expect(executeReviewDelete("/api/admin/reviews/review-1", { fetchImpl, onSuccess, onError })).resolves.toBe(false);

    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledExactlyOnceWith("Review gak ketemu.");
  });
});
