import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";


const AUTH_IMPL_PATH = path.join(process.cwd(), "src/lib/auth-callbacks.ts");
const authSrc = readFileSync(AUTH_IMPL_PATH, "utf8");

function authorizeBlock(): string {
  const start = authSrc.indexOf("export async function authorizeCredentials(");
  const end = authSrc.indexOf("export async function resolveJwtToken(");
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return authSrc.slice(start, end);
}

describe("authorize() — try/catch terluar (Req 1.1)", () => {
  it("merah-dulu: seluruh body dibungkus SATU try/catch (e: unknown)", () => {
    const body = authorizeBlock();
    for (const io of ["rateLimitByEmail", "findUnique", "bcrypt.compare"]) {
      expect(body.indexOf(io)).toBeGreaterThan(body.indexOf("try {"));
    }
    expect(body).toContain("catch (e: unknown)");
  });

  it("catch me-log [auth][error] {code, provider, route} lalu return null", () => {
    const body = authorizeBlock();
    const catchIdx = body.indexOf("catch (e: unknown)");
    const tail = body.slice(catchIdx);
    expect(tail).toContain('authLogger.error("[auth][error]"');
    expect(tail).toContain("code");
    expect(tail).toContain('provider: "credentials"');
    const usesLiteral = tail.includes('route: "/api/auth/callback/credentials"');
    const usesConst = tail.includes("route: CREDENTIALS_ROUTE");
    expect(usesLiteral || usesConst).toBe(true);
    if (usesConst) {
      expect(authSrc).toContain(
        'CREDENTIALS_ROUTE = "/api/auth/callback/credentials"',
      );
    }
    expect(tail).toContain("return null");
  });

  it("tidak ada throw Configuration / plain-object di dalam authorize (Req 1.4)", () => {
    const code = authorizeBlock().replace(/\/\/.*$/gm, "");
    expect(code).not.toContain("Configuration");
    expect(code).not.toMatch(/throw\s+new\s+Error/);
    expect(code).not.toMatch(/throw\s*\{/);
  });
});

describe("authorize() — validateEnv tidak di hot path (Req 1.2, 1.3)", () => {
  it("authorize tidak memanggil validateEnv()/assertConfig* sinkron sebelum I/O", () => {
    expect(authSrc).not.toContain("validateEnv");
    expect(authSrc).not.toContain("assertConfig");
    expect(authSrc).not.toContain("assertAuthConfig");
  });

  it("validateEnv() tetap sinkron dan hanya dipanggil di instrumentation register()", () => {
    const envSrc = readFileSync(path.join(process.cwd(), "src/lib/env.ts"), "utf8");
    expect(envSrc).toMatch(/export function validateEnv\(\): void/);
    expect(envSrc).not.toMatch(/export async function validateEnv/);

    const instrSrc = readFileSync(
      path.join(process.cwd(), "src/instrumentation.ts"),
      "utf8",
    );
    expect(instrSrc).toContain("validateEnv()");
  });
});

describe("authorize() — delegasi src/auth.ts (TASK-055)", () => {
  const wrapper = readFileSync(path.join(process.cwd(), "src/auth.ts"), "utf8");

  it("wrapper authorize delegasi ke authorizeCredentials (satu sumber kebenaran)", () => {
    expect(wrapper).toContain("authorizeCredentials(credentials)");
  });

  it("wrapper jwt delegasi ke resolveJwtToken", () => {
    expect(readFileSync(path.join(process.cwd(), "src/auth.ts"), "utf8")).toContain("resolveJwtToken");
  });

  it("wrapper tidak mengandung throw Configuration / throw mentah", () => {
    const code = wrapper.replace(/\/\/.*$/gm, "");
    expect(code).not.toContain("Configuration");
    expect(code).not.toMatch(/throw\s+new\s+Error/);
    expect(code).not.toMatch(/throw\s*\{/);
  });
});
