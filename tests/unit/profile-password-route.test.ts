import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn(), compare: vi.fn(), hash: vi.fn(),
  rateLimitByIp: vi.fn(), incrementIp: vi.fn(), rateLimitErrorResponse: vi.fn(),
}));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.findUnique, updateMany: mocks.updateMany } } }));
vi.mock("bcryptjs", () => ({ default: { compare: mocks.compare, hash: mocks.hash } }));
vi.mock("@/lib/rate-limit", () => ({
  rateLimitByIp: mocks.rateLimitByIp, incrementIp: mocks.incrementIp,
  rateLimitErrorResponse: mocks.rateLimitErrorResponse,
}));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ warn: vi.fn() }) }));

import { PATCH } from "@/app/api/profile/password/route";
import { changePasswordSchema, registerSchema } from "@/lib/validation";

const input = { currentPassword: "old-fixture", newPassword: "new-fixture", confirmPassword: "new-fixture" };
function raw(body: string, origin = "http://localhost") {
  return new NextRequest("http://localhost/api/profile/password", {
    method: "PATCH", headers: { host: "localhost", origin, "content-type": "application/json" }, body,
  });
}
const request = (body: unknown = input) => raw(JSON.stringify(body));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "session-owner", role: "user" } });
  mocks.findUnique.mockResolvedValue({ passwordHash: "stored-fixture", sessionVersion: 4 });
  mocks.compare.mockResolvedValue(true);
  mocks.hash.mockResolvedValue("new-hash-fixture");
  mocks.updateMany.mockResolvedValue({ count: 1 });
  mocks.rateLimitByIp.mockResolvedValue(false);
  mocks.rateLimitErrorResponse.mockReturnValue(null);
});

describe("T4 password route (all persistence and rate-limit I/O mocked)", () => {
  it("verifies and replaces only the session owner's password with cost 12 and version increment", async () => {
    const req = request();
    const response = await PATCH(req);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(mocks.rateLimitByIp).toHaveBeenCalledExactlyOnceWith(req, "profile-password");
    expect(mocks.incrementIp).toHaveBeenCalledExactlyOnceWith(req, "profile-password");
    expect(mocks.findUnique).toHaveBeenCalledExactlyOnceWith({
      where: { id: "session-owner" }, select: { passwordHash: true, sessionVersion: true },
    });
    expect(mocks.compare).toHaveBeenCalledExactlyOnceWith(input.currentPassword, "stored-fixture");
    expect(mocks.hash).toHaveBeenCalledExactlyOnceWith(input.newPassword, 12);
    expect(mocks.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: "session-owner", passwordHash: "stored-fixture", sessionVersion: 4 },
      data: { passwordHash: "new-hash-fixture", sessionVersion: { increment: 1 } },
    });
  });

  it("rejects a wrong old password without hashing or writing", async () => {
    mocks.compare.mockResolvedValue(false);
    const response = await PATCH(request());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Password lama salah." });
    expect(mocks.compare).toHaveBeenCalledExactlyOnceWith(input.currentPassword, "stored-fixture");
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it.each([null, ""])("does not create credentials for an account without a password (%j)", async (passwordHash) => {
    mocks.findUnique.mockResolvedValue({ passwordHash, sessionVersion: 0 });
    const response = await PATCH(request());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Akun ini belum memiliki password. Password tidak dapat diubah melalui fitur ini." });
    expect(mocks.compare).not.toHaveBeenCalled();
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    { ...input, newPassword: "a".repeat(7), confirmPassword: "a".repeat(7) },
    { ...input, newPassword: "a".repeat(73), confirmPassword: "a".repeat(73) },
    { ...input, confirmPassword: "different-fixture" },
    { ...input, currentPassword: "" },
    { ...input, newPassword: null },
    { ...input, userId: "victim" },
    null,
  ])("rejects invalid inputs before any credential query: %j", async (body) => {
    const response = await PATCH(request(body));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: expect.any(String) });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.compare).not.toHaveBeenCalled();
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it.each(["{", "", '{"newPassword":'])("rejects malformed JSON (%j)", async (body) => {
    const response = await PATCH(raw(body));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Body request bukan JSON valid." });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it.each([8, 72])("reuses registration rules at boundary %i without trimming", async (length) => {
    const password = " " + "a".repeat(length - 2) + " ";
    expect(registerSchema.shape.password.safeParse(password).success).toBe(true);
    const body = { ...input, currentPassword: " old fixture ", newPassword: password, confirmPassword: password };
    expect(changePasswordSchema.parse(body)).toEqual(body);
    expect((await PATCH(request(body))).status).toBe(200);
    expect(mocks.compare).toHaveBeenCalledWith(body.currentPassword, "stored-fixture");
    expect(mocks.hash).toHaveBeenCalledWith(password, 12);
  });

  it("rejects unauthenticated requests before rate limit or persistence", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await PATCH(request())).status).toBe(401);
    expect(mocks.rateLimitByIp).not.toHaveBeenCalled();
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("rejects foreign origins before rate limit or persistence", async () => {
    expect((await PATCH(raw("{", "https://foreign.test"))).status).toBe(403);
    expect(mocks.auth).not.toHaveBeenCalled();
    expect(mocks.rateLimitByIp).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("stops blocked requests before increment, parse and credential query", async () => {
    mocks.rateLimitByIp.mockResolvedValue(true);
    const req = raw("{");
    const response = await PATCH(req);
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "Terlalu banyak percobaan. Coba lagi nanti." });
    expect(mocks.rateLimitByIp).toHaveBeenCalledExactlyOnceWith(req, "profile-password");
    expect(mocks.incrementIp).not.toHaveBeenCalled();
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it.each(["rateLimitByIp", "incrementIp"] as const)("maps domain errors from %s without writing", async (method) => {
    const error = new Error("synthetic store failure");
    mocks[method].mockRejectedValueOnce(error);
    mocks.rateLimitErrorResponse.mockReturnValueOnce(NextResponse.json({ error: "Layanan sementara tidak tersedia." }, { status: 503 }));
    const response = await PATCH(request());
    expect(response.status).toBe(503);
    expect(mocks.rateLimitErrorResponse).toHaveBeenCalledExactlyOnceWith(error);
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("rejects a missing account without hashing or writing", async () => {
    mocks.findUnique.mockResolvedValue(null);
    expect((await PATCH(request())).status).toBe(401);
    expect(mocks.hash).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("does not overwrite credentials that changed after verification", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    const response = await PATCH(request());
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Password telah berubah. Silakan masuk kembali dan coba lagi." });
    expect(mocks.updateMany.mock.calls[0][0].where).toEqual({ id: "session-owner", passwordHash: "stored-fixture", sessionVersion: 4 });
  });

  it.each(["findUnique", "compare", "hash", "updateMany"] as const)("handles a %s failure without exposing credentials", async (method) => {
    const error = new Error("synthetic persistence failure");
    mocks[method].mockRejectedValueOnce(error);
    const response = await PATCH(request());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Gagal mengubah password. Coba lagi." });
    expect(mocks.rateLimitErrorResponse).toHaveBeenCalledExactlyOnceWith(error);
    if (method !== "updateMany") expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
