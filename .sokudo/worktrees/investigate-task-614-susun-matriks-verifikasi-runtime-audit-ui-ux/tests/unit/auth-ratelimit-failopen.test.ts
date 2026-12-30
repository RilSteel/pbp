import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { RateLimitStoreError } from "@/lib/rate-limit";
import {
  authorizeCredentials,
  isRateLimitStoreFailure,
} from "@/lib/auth-callbacks";


function prismaRaw(code: string): Error {
  const e = new Error(`raw prisma ${code}`) as Error & { code: string };
  e.name = "PrismaClientKnownRequestError";
  e.code = code;
  return e;
}

const VALID_USER = {
  id: "u-1",
  email: "a@test.dev",
  name: "A",
  image: null,
  passwordHash: "$2b$10$abcdefghijklmnopqrstuuVALIDHASH",
};

describe("isRateLimitStoreFailure — dua sumber, tidak conflated (Req 3.1)", () => {
  it("RateLimitStoreError (instance & name-only) → true", () => {
    expect(isRateLimitStoreFailure(new RateLimitStoreError("mati"))).toBe(true);
    const duck = new Error("mati");
    duck.name = "RateLimitStoreError";
    expect(isRateLimitStoreFailure(duck)).toBe(true);
  });

  it("raw Prisma P1001/P1017/P1002/P2002 → true", () => {
    for (const code of ["P1001", "P1017", "P1002", "P2002"]) {
      expect(isRateLimitStoreFailure(prismaRaw(code))).toBe(true);
    }
  });

  it("error lain (P2025, generic, TypeError) → false", () => {
    expect(isRateLimitStoreFailure(prismaRaw("P2025"))).toBe(false);
    expect(isRateLimitStoreFailure(new Error("boom"))).toBe(false);
    expect(isRateLimitStoreFailure(new TypeError("x"))).toBe(false);
    expect(isRateLimitStoreFailure("string")).toBe(false);
    expect(isRateLimitStoreFailure(undefined)).toBe(false);
  });
});

describe("authorize() fail-open — store mati → bypass, login dilanjut (Req 3.2)", () => {
  it("mock rateLimitByEmail throw RateLimitStoreError + user tak ada → return null (gagal biasa, bukan throw)", async () => {
    const res = await authorizeCredentials(
      { email: "a@test.dev", password: "rahasia123" },
      {
        isLimited: async () => {
          throw new RateLimitStoreError("store mati total");
        },
        findUserByEmail: async () => null,
        onFailedAttempt: async () => {},
      },
    );
    expect(res).toBeNull();
  });

  it("mock raw P1001 dari findUnique → sama: return null, bukan throw (bukti tidak conflated Req 3.1)", async () => {
    const res = await authorizeCredentials(
      { email: "a@test.dev", password: "rahasia123" },
      {
        isLimited: async () => {
          throw prismaRaw("P1001");
        },
        findUserByEmail: async () => null,
        onFailedAttempt: async () => {},
      },
    );
    expect(res).toBeNull();
  });

  it("fail-open BUKAN fail-closed: kredensial valid + store mati → tetap login (user object)", async () => {
    for (const boom of [
      new RateLimitStoreError("store mati total"),
      prismaRaw("P1001"),
      prismaRaw("P1017"),
    ]) {
      const res = await authorizeCredentials(
        { email: "a@test.dev", password: "rahasia123" },
        {
          isLimited: async () => {
            throw boom;
          },
          findUserByEmail: async () => VALID_USER,
          comparePassword: async () => true,
          onResetLimit: async () => {},
        },
      );
      expect(res).toMatchObject({ id: "u-1", email: "a@test.dev" });
    }
  });

  it("error generik dari isLimited tetap → null via catch terluar (tidak di-fail-open-kan)", async () => {
    const res = await authorizeCredentials(
      { email: "a@test.dev", password: "rahasia123" },
      {
        isLimited: async () => {
          throw new Error("bug generik");
        },
        findUserByEmail: async () => VALID_USER,
        comparePassword: async () => true,
        onResetLimit: async () => {},
      },
    );
    expect(res).toBeNull();
  });

  it('me-log code literal "rate_limit_store_failed" saat bypass', () => {
    const src = readFileSync(
      path.join(process.cwd(), "src/lib/auth-callbacks.ts"),
      "utf8",
    );
    expect(src).toContain('"rate_limit_store_failed"');
    expect(src).toContain("isRateLimitStoreFailure");
  });
});

describe("rate-limit.ts top-level bebas side-effect (Req 3.3)", () => {
  it("tidak ada fetch/DB write di top-level — hanya di dalam export async function", () => {
    const src = readFileSync(
      path.join(process.cwd(), "src/lib/rate-limit.ts"),
      "utf8",
    );
    const lines = src.split("\n");
    const topLevel = lines
      .map((l) => l.replace(/\/\/.*$/, ""))
      .filter((l) => l.trim().length > 0 && !/^\s/.test(l));
    for (const l of topLevel) {
      expect(l).not.toMatch(/\bfetch\s*\(/);
      expect(l).not.toMatch(/prisma\.\$/);
      expect(l).not.toMatch(/prisma\.\w+\.(find|create|update|upsert|delete)/);
      expect(l).not.toMatch(/\bnew Redis\s*\(/);
    }
    expect(src).toMatch(/export async function rateLimitByEmail/);
    const emailFn = src.slice(src.indexOf("export async function rateLimitByEmail"));
    expect(emailFn).toContain("isEmailLimited");
  });

  it("const metrics/circuit dan function getRedis() bukan side-effect", () => {
    const src = readFileSync(
      path.join(process.cwd(), "src/lib/rate-limit.ts"),
      "utf8",
    );
    expect(src).toContain("const metrics: RateLimitMetrics = {");
    expect(src).toContain("const circuit: {");
    const metricsBlock = src.slice(
      src.indexOf("const metrics: RateLimitMetrics"),
      src.indexOf("export function getRateLimitMetrics"),
    );
    expect(metricsBlock).not.toMatch(/\bfetch\s*\(/);
    expect(metricsBlock).not.toMatch(/prisma/);
    expect(src).toMatch(/export function getRedis\(\): Redis/);
    for (const line of src.split("\n")) {
      if (line.includes("new Redis(")) {
        expect(line).toMatch(/^\s+\S/);
      }
    }
  });
});
