import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  classifyAuthorizeError,
  maskAuthErrorMessage,
} from "@/lib/auth-error";
import { RateLimitStoreError } from "@/lib/rate-limit";


const authSrc = readFileSync(path.join(process.cwd(), "src/auth.ts"), "utf8");

function authorizeCatchTail(): string {
  const start = authSrc.indexOf("async authorize(credentials)");
  const end = authSrc.indexOf("callbacks:");
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  const body = authSrc.slice(start, end);
  return body.slice(body.indexOf("catch (e: unknown)"));
}

function jwtCatchTail(): string {
  const start = authSrc.indexOf("async jwt(");
  expect(start).toBeGreaterThan(-1);
  const body = authSrc.slice(start, authSrc.indexOf("session({ session, token })"));
  expect(body.indexOf("catch (e: unknown)")).toBeGreaterThan(-1);
  return body.slice(body.indexOf("catch (e: unknown)"));
}

describe("classifyAuthorizeError — code string literal", () => {
  it("RateLimitStoreError → rate_limit_store_failed", () => {
    expect(classifyAuthorizeError(new RateLimitStoreError())).toBe(
      "rate_limit_store_failed",
    );
  });

  it("error lain (DB down, bcrypt gagal) → credentials_signin_failed", () => {
    expect(classifyAuthorizeError(new Error("connection refused"))).toBe(
      "credentials_signin_failed",
    );
    expect(classifyAuthorizeError("string mentah")).toBe("credentials_signin_failed");
    expect(classifyAuthorizeError(undefined)).toBe("credentials_signin_failed");
  });
});

describe("maskAuthErrorMessage — masking minimal ***", () => {
  it("menyamarkan password/secret/DATABASE_URL/AUTH_SECRET/AUTH_GOOGLE_SECRET", () => {
    const masked = maskAuthErrorMessage(
      "login gagal password=s3cr3t-r4h4sia secret=abc DATABASE_URL=postgres://u:p@host/db AUTH_SECRET=xyz AUTH_GOOGLE_SECRET=g00",
    );
    expect(masked).toContain("***");
    for (const secret of ["s3cr3t-r4h4sia", "postgres://u:p@host/db", "AUTH_GOOGLE_SECRET=g00"]) {
      expect(masked).not.toContain(secret);
    }
    expect(masked).not.toContain("secret=abc");
  });

  it("memotong pesan di 500 char", () => {
    expect(maskAuthErrorMessage("x".repeat(600)).length).toBeLessThanOrEqual(500);
  });

  it("pesan biasa tanpa secret lolos utuh", () => {
    expect(maskAuthErrorMessage("connection refused")).toBe("connection refused");
  });
});

describe("authorize() catch — code literal + messageMasked tanpa bocor password", () => {
  it("me-log code literal hasil klasifikasi, bukan e.name", () => {
    const tail = authorizeCatchTail();
    expect(tail).toContain('authLogger.error("[auth][error]"');
    expect(tail).toContain("classifyAuthorizeError(e)");
    expect(tail).toContain("messageMasked");
    expect(tail).toContain("maskAuthErrorMessage(");
  });

  it("payload tidak menyentuh credentials.password", () => {
    expect(authorizeCatchTail()).not.toContain("credentials.password");
  });
});

describe("jwt() catch — jwt_refresh_failed + fail-open", () => {
  it('me-log [auth][error] dengan code literal "jwt_refresh_failed"', () => {
    const tail = jwtCatchTail();
    expect(tail).toContain('authLogger.error("[auth][error]"');
    expect(tail).toContain('"jwt_refresh_failed"');
    expect(tail).toContain("messageMasked");
  });

  it("catch mengembalikan token lama (fail-open), bukan melempar", () => {
    const tail = jwtCatchTail().replace(/\/\/.*$/gm, "");
    expect(tail).toContain("return token");
    expect(tail).not.toMatch(/throw\s/);
  });
});
