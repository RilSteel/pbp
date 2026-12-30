import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";


const authSrc = readFileSync(path.join(process.cwd(), "src/auth.ts"), "utf8");

function refreshBlock(): string {
  const start = authSrc.indexOf("const FIVE_MIN");
  const end = authSrc.indexOf("session({ session");
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return authSrc.slice(start, end);
}

function refreshCatchTail(): string {
  const block = refreshBlock();
  const catchIdx = block.indexOf("catch");
  expect(catchIdx).toBeGreaterThan(-1);
  return block.slice(catchIdx);
}

describe("jwt() refresh — guard sub (Req 2.1)", () => {
  it("merah-dulu: branch refresh diawali guard `if (!token.sub) return token`", () => {
    const block = refreshBlock();
    const guardIdx = block.indexOf("if (!token.sub) return token");
    expect(guardIdx).toBeGreaterThan(-1);
    expect(guardIdx).toBeLessThan(block.indexOf("findUnique"));
  });

  it("tidak ada non-null assertion `token.sub!` di seluruh src/auth.ts", () => {
    const code = authSrc.replace(/\/\/.*$/gm, "");
    expect(code).not.toContain("token.sub!");
  });
});

describe("jwt() refresh — try/catch tahan DB transient (Req 2.2)", () => {
  it("findUnique + cek sessionVersion di dalam try", () => {
    const block = refreshBlock();
    const tryIdx = block.indexOf("try {");
    const catchIdx = block.indexOf("catch");
    expect(tryIdx).toBeGreaterThan(-1);
    expect(catchIdx).toBeGreaterThan(tryIdx);
    for (const io of ["findUnique", "isSessionVersionValid", "dbUser.sessionVersion"]) {
      const idx = block.indexOf(io);
      expect(idx).toBeGreaterThan(tryIdx);
      expect(idx).toBeLessThan(catchIdx);
    }
  });

  it("catch me-return token existing tanpa throw", () => {
    const tail = refreshCatchTail();
    expect(tail).toContain("return token");
    expect(tail.replace(/\/\/.*$/gm, "")).not.toMatch(/throw\b/);
  });
});

describe("jwt() refresh — log error ter-mask (Req 2.3)", () => {
  it('catch me-log [auth][error] code:"jwt_refresh_failed" string literal', () => {
    const tail = refreshCatchTail();
    expect(tail).toContain('authLogger.error("[auth][error]"');
    expect(tail).toContain('"jwt_refresh_failed"');
  });

  it("identifier di-log ter-mask (***/sha256/j***@e***.com), bukan sub/email mentah", () => {
    const tail = refreshCatchTail();
    expect(tail).toMatch(/mask|sha256|\*\*\*/);
    expect(authSrc).toMatch(/maskAuthIdentifier|maskEmail|j\*\*\*@/);
    const errorCalls = tail.match(/authLogger\.error\("[auth\]\[error\]"[\s\S]*?\}\);/g) ?? [];
    expect(errorCalls.length).toBeGreaterThan(0);
    for (const call of errorCalls) {
      expect(call).not.toContain("token.sub");
      expect(call).not.toContain("token.email");
    }
  });
});

describe("jwt() refresh — tanpa retry / I/O baru di hot path (Req 2.4)", () => {
  it("catch tidak query ulang, tidak fetch, tidak retry-loop", () => {
    const tail = refreshCatchTail().replace(/\/\/.*$/gm, "");
    expect(tail).not.toContain("findUnique");
    expect(tail).not.toContain("fetch(");
    expect(tail).not.toMatch(/retry|setTimeout|setInterval/);
    expect(tail).not.toMatch(/while\s*\(/);
    expect(tail).not.toContain("validateEnv");
  });
});
