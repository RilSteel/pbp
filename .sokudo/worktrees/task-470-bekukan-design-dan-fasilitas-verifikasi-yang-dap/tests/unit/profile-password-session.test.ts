import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/rate-limit", () => ({
  RateLimitStoreError: class extends Error {}, rateLimitByEmail: vi.fn(),
  recordFailedAttempt: vi.fn(), resetRateLimitByEmail: vi.fn(),
}));
vi.mock("@/lib/security-log", () => ({ logSecurityEvent: vi.fn() }));
vi.mock("@/lib/logger", () => ({ createLogger: () => ({ warn: vi.fn(), error: vi.fn() }) }));

import { resolveJwtToken } from "@/lib/auth-callbacks";

beforeEach(() => vi.clearAllMocks());

describe("T4 password sessionVersion effect using existing JWT callback with injected reads", () => {
  it("invalidates old sessions at the next refresh after five minutes", async () => {
    const findUserById = vi.fn().mockResolvedValue({ role: "user", sessionVersion: 5 });
    const token = { sub: "session-owner", role: "user", sessionVersion: 4, roleFetchedAt: Date.now() - 300_001 };
    expect(await resolveJwtToken({ token }, { findUserById })).toEqual({});
    expect(findUserById).toHaveBeenCalledExactlyOnceWith("session-owner");
  });

  it("retains the existing refresh window rather than claiming immediate revocation", async () => {
    const token = { sub: "session-owner", role: "user", sessionVersion: 4, roleFetchedAt: Date.now() };
    const findUserById = vi.fn();
    expect(await resolveJwtToken({ token }, { findUserById })).toEqual(token);
    expect(findUserById).not.toHaveBeenCalled();
  });

  it("uses the updated version when signing in again", async () => {
    const findLoginVersion = vi.fn().mockResolvedValue({ role: "user", sessionVersion: 5 });
    expect(await resolveJwtToken({ token: {}, user: { id: "session-owner" } }, { findLoginVersion }))
      .toMatchObject({ role: "user", sessionVersion: 5 });
    expect(findLoginVersion).toHaveBeenCalledExactlyOnceWith("session-owner");
  });
});
