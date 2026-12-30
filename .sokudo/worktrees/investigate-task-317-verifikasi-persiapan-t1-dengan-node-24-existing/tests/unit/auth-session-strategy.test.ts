import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { authConfig, SESSION_STRATEGY } from "@/auth.config";
import { resolveSession } from "@/lib/auth-callbacks";


describe("session strategy eksplisit (Req 13.1)", () => {
  it("authConfig.session.strategy === 'jwt'", () => {
    expect(authConfig.session.strategy).toBe("jwt");
  });

  it("SESSION_STRATEGY === 'jwt' (kontrak bernama, single source of truth)", () => {
    expect(SESSION_STRATEGY).toBe("jwt");
    expect(authConfig.session.strategy).toBe(SESSION_STRATEGY);
  });

  it("sumber: strategy ditulis eksplisit di src/auth.config.ts", () => {
    const src = readFileSync(
      path.join(process.cwd(), "src/auth.config.ts"),
      "utf8",
    );
    expect(src).toContain('strategy: SESSION_STRATEGY');
    expect(src).toContain('"jwt"');
  });

  it("sumber: src/auth.ts memakai authConfig.session (bukan literal terpisah)", () => {
    const src = readFileSync(path.join(process.cwd(), "src/auth.ts"), "utf8");
    expect(src).toContain("authConfig.session");
    expect(
      src.replace(/\/\/.*$/gm, ""),
      "src/auth.ts tidak boleh mendefinisikan strategy sendiri",
    ).not.toMatch(/strategy\s*:/);
  });
});

describe("session() enrich dari token tanpa DB lookup (Req 13.2)", () => {
  it("memetakan token.sub → session.user.id dan token.role → session.user.role", () => {
    const res = resolveSession({
      session: {
        user: { name: "A", email: "a@test.dev", image: null },
        expires: "2099-01-01T00:00:00.000Z",
      },
      token: { sub: "u-1", role: "admin" },
    });
    expect(res.user.id).toBe("u-1");
    expect(res.user.role).toBe("admin");
    expect(res.expires).toBe("2099-01-01T00:00:00.000Z");
  });

  it("default aman: sub undefined → id '', role undefined → 'user'", () => {
    const res = resolveSession({
      session: { user: {}, expires: "2099-01-01T00:00:00.000Z" },
      token: {},
    });
    expect(res.user.id).toBe("");
    expect(res.user.role).toBe("user");
  });

  it("sinkron (bukan Promise) — bukti tidak ada I/O async di dalamnya", () => {
    const res = resolveSession({
      session: { user: {}, expires: "x" },
      token: { sub: "u-9", role: "user" },
    });
    expect(res).not.toBeInstanceOf(Promise);
    expect(res.user.id).toBe("u-9");
  });

  it("sumber: resolveSession tanpa findUnique/prisma/fetch/await", () => {
    const src = readFileSync(
      path.join(process.cwd(), "src/lib/auth-callbacks.ts"),
      "utf8",
    );
    const start = src.indexOf("export function resolveSession");
    expect(start).toBeGreaterThan(-1);
    const end = src.indexOf("export async function resolveJwtToken", start);
    expect(end).toBeGreaterThan(start);
    const body = src.slice(start, end).replace(/\/\/.*$/gm, "");
    expect(body).not.toContain("findUnique");
    expect(body).not.toContain("prisma");
    expect(body).not.toContain("fetch(");
    expect(body).not.toMatch(/await\b/);
  });

  it("sumber: callback session() di src/auth.ts tanpa findUnique/prisma/await/fetch", () => {
    const src = readFileSync(path.join(process.cwd(), "src/auth.ts"), "utf8");
    const start = src.indexOf("session({ session");
    expect(start).toBeGreaterThan(-1);
    const end = src.indexOf("async redirect", start);
    expect(end).toBeGreaterThan(start);
    const block = src.slice(start, end).replace(/\/\/.*$/gm, "");
    expect(block).toContain("resolveSession");
    expect(block).not.toContain("findUnique");
    expect(block).not.toContain("prisma");
    expect(block).not.toContain("fetch(");
    expect(block).not.toMatch(/await\b/);
  });
});
