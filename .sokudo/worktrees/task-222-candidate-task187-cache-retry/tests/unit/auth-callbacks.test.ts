import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { RateLimitStoreError } from "@/lib/rate-limit";
import { normalizeSessionVersion } from "@/lib/session-version";
import {
  authorizeCredentials,
  resolveJwtToken,
} from "@/lib/auth-callbacks";


function prismaUnreachable(code: string): Error {
  const e = new Error(`Can't reach database server (${code})`) as Error & {
    code: string;
  };
  e.name = "PrismaClientKnownRequestError";
  e.code = code;
  return e;
}

const noDb: Record<string, never> = {};

describe("authorize() classification — return null tanpa throw (Req 1.4)", () => {
  it("prisma.user.findUnique throw P1001 (DB unreachable) → null, bukan throw", async () => {
    const res = await authorizeCredentials(
      { email: "a@test.dev", password: "rahasia123" },
      {
        isLimited: async () => false,
        findUserByEmail: async () => {
          throw prismaUnreachable("P1001");
        },
        onFailedAttempt: async () => {},
      },
    );
    expect(res).toBeNull();
  });

  it("prisma.user.findUnique throw P1017 (server closed connection) → null", async () => {
    const res = await authorizeCredentials(
      { email: "a@test.dev", password: "rahasia123" },
      {
        isLimited: async () => false,
        findUserByEmail: async () => {
          throw prismaUnreachable("P1017");
        },
        onFailedAttempt: async () => {},
      },
    );
    expect(res).toBeNull();
  });

  it("rateLimitByEmail throw RateLimitStoreError (src/lib/rate-limit.ts:98-103) → null", async () => {
    const res = await authorizeCredentials(
      { email: "a@test.dev", password: "rahasia123" },
      {
        isLimited: async () => {
          throw new RateLimitStoreError("store mati total");
        },
        findUserByEmail: async () => noDb as never,
      },
    );
    expect(res).toBeNull();
  });

  it("bcrypt.compare throw (hash malformed) → null", async () => {
    const res = await authorizeCredentials(
      { email: "a@test.dev", password: "rahasia123" },
      {
        isLimited: async () => false,
        findUserByEmail: async () => ({
          id: "u-1",
          email: "a@test.dev",
          name: "A",
          image: null,
          passwordHash: "bukan-bcrypt-hash-valid",
        }),
        comparePassword: async () => {
          throw new Error("Invalid salt version");
        },
        onFailedAttempt: async () => {},
      },
    );
    expect(res).toBeNull();
  });

  it("catch broad (e: unknown) — generic Error & TypeError juga → null, bukan cuma RateLimitStoreError", async () => {
    for (const boom of [
      new Error("boom generik"),
      new TypeError("cannot read properties of null"),
      "string-thrown",
      undefined,
    ]) {
      const res = await authorizeCredentials(
        { email: "a@test.dev", password: "rahasia123" },
        {
          isLimited: async () => {
            throw boom;
          },
          findUserByEmail: async () => noDb as never,
        },
      );
      expect(res).toBeNull();
    }
  });

  it("sumber: catch (e: unknown) broad, tanpa narrow instanceof RateLimitStoreError", () => {
    const src = readFileSync(
      path.join(process.cwd(), "src/lib/auth-callbacks.ts"),
      "utf8",
    );
    expect(src).toContain("catch (e: unknown)");
    const catchTail = src.slice(src.indexOf("catch (e: unknown)"));
    expect(catchTail).not.toContain("instanceof RateLimitStoreError");
  });
});

describe("jwt() guard & sessionVersion null (Req 2.1, 9.2)", () => {
  it("normalizeSessionVersion(null) === 0", () => {
    expect(normalizeSessionVersion(null)).toBe(0);
  });

  it("prisma.user.findUnique throw di jalur refresh → return token existing tanpa throw/retry", async () => {
    const token = {
      sub: "u-1",
      role: "user",
      sessionVersion: 0,
      roleFetchedAt: 0,
    };
    const findUserById = vi.fn(async () => {
      throw prismaUnreachable("P1001");
    });
    const res = await resolveJwtToken({ token: { ...token } }, { findUserById });
    expect(findUserById).toHaveBeenCalledTimes(1);
    expect(res).toMatchObject({ sub: "u-1", role: "user", sessionVersion: 0 });
  });

  it("token.sub === undefined → return token tanpa query DB (tanpa throw/retry)", async () => {
    const token = { role: "user", sessionVersion: 0, roleFetchedAt: 0 };
    const findUserById = vi.fn(async () => null);
    const res = await resolveJwtToken({ token: { ...token } }, { findUserById });
    expect(findUserById).not.toHaveBeenCalled();
    expect(res).toMatchObject({ role: "user", sessionVersion: 0 });
  });

  it("sessionVersion DB null (anomali pasca-backfill) → dinormalisasi 0, sesi tetap valid", async () => {
    const token = {
      sub: "u-1",
      role: "user",
      sessionVersion: 0,
      roleFetchedAt: 0,
    };
    const res = await resolveJwtToken(
      { token: { ...token } },
      {
        findUserById: async () => ({ role: "user", sessionVersion: null }),
      },
    );
    expect(res).toMatchObject({ sessionVersion: 0, role: "user" });
  });
});

describe("propagasi role admin saat login Credentials (regresi Kelola Situs hilang)", () => {
  it("authorizeCredentials membawa role dari DB", async () => {
    const res = await authorizeCredentials(
      { email: "iqbal@test.dev", password: "rahasia123" },
      {
        isLimited: async () => false,
        findUserByEmail: async () => ({
          id: "admin-1",
          email: "iqbal@test.dev",
          name: "Iqbal",
          image: null,
          passwordHash: "hash",
          role: "admin",
        }),
        comparePassword: async () => true,
        onFailedAttempt: async () => {},
        onResetLimit: async () => {},
      },
    );
    expect(res).toMatchObject({ id: "admin-1", role: "admin" });
  });

  it("resolveJwtToken jalur login pakai role DB (source of truth), bukan fallback user", async () => {
    const res = await resolveJwtToken(
      { token: {}, user: { id: "admin-1" } },
      {
        findLoginVersion: async () => ({ role: "admin", sessionVersion: 0 }),
      },
    );
    expect(res).toMatchObject({ role: "admin", sessionVersion: 0 });
  });

  it("user biasa tetap role user (tidak keangkat jadi admin)", async () => {
    const res = await resolveJwtToken(
      { token: {}, user: { id: "u-2", role: "user" } },
      {
        findLoginVersion: async () => ({ role: "user", sessionVersion: 0 }),
      },
    );
    expect(res).toMatchObject({ role: "user" });
  });
});
