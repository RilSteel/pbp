import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  normalizeSessionVersion,
  isSessionVersionValid,
} from "@/lib/session-version";

describe("isSessionVersionValid", () => {
  it("0→0 valid (kasus logout-sendiri utama)", () => {
    expect(isSessionVersionValid(0, 0)).toBe(true);
  });

  it("0→1 invalid (sesudah revoke-all / ganti password)", () => {
    expect(isSessionVersionValid(0, 1)).toBe(false);
  });

  it("1→1 valid", () => {
    expect(isSessionVersionValid(1, 1)).toBe(true);
  });

  it("null→0 valid (baris DB lama diperlakukan 0)", () => {
    expect(isSessionVersionValid(null, 0)).toBe(true);
  });

  it("undefined→0 valid", () => {
    expect(isSessionVersionValid(undefined, 0)).toBe(true);
  });

  it("null→1 invalid (token 0 tertinggal dari DB 1)", () => {
    expect(isSessionVersionValid(null, 1)).toBe(false);
  });

  it("0→null valid (DB null pasca-backfill diperlakukan 0)", () => {
    expect(isSessionVersionValid(0, null)).toBe(true);
  });

  it("token legacy tanpa field sessionVersion valid bila dbV=0", () => {
    const legacyToken: { sessionVersion?: unknown } = {};
    expect(isSessionVersionValid(legacyToken.sessionVersion, 0)).toBe(true);
  });

  it("token legacy tanpa field invalid bila dbV=1", () => {
    const legacyToken: { sessionVersion?: unknown } = {};
    expect(isSessionVersionValid(legacyToken.sessionVersion, 1)).toBe(false);
  });
});

describe("normalizeSessionVersion", () => {
  it("null/undefined jadi 0, angka finite dipertahankan", () => {
    expect(normalizeSessionVersion(null)).toBe(0);
    expect(normalizeSessionVersion(undefined)).toBe(0);
    expect(normalizeSessionVersion(0)).toBe(0);
    expect(normalizeSessionVersion(3)).toBe(3);
  });

  it("non-number finite (NaN/Infinity/string/boolean) jadi 0", () => {
    expect(normalizeSessionVersion(NaN)).toBe(0);
    expect(normalizeSessionVersion(Infinity)).toBe(0);
    expect(normalizeSessionVersion("1")).toBe(0);
    expect(normalizeSessionVersion(true)).toBe(0);
    expect(normalizeSessionVersion({})).toBe(0);
  });
});

describe("migrasi backfill_session_version", () => {
  const dir = readdirSync(path.join(process.cwd(), "prisma/migrations")).find(
    (d) => d.endsWith("_backfill_session_version"),
  );
  const sql = readFileSync(
    path.join(process.cwd(), "prisma/migrations", dir ?? "__missing__", "migration.sql"),
    "utf8",
  );

  it("file migrasi backfill ada", () => {
    expect(dir).toBeDefined();
  });

  it('backfill pakai COALESCE("sessionVersion", 0)', () => {
    expect(sql).toContain('COALESCE("sessionVersion", 0)');
  });

  it("backfill menyentuh kolom sessionVersion via UPDATE", () => {
    expect(sql).toMatch(/UPDATE\s+"users"\s+SET\s+"sessionVersion"/);
  });
});

describe("kontrak increment sessionVersion", () => {
  it("reset-password (jalur ganti password) tetap increment +1", () => {
    const src = readFileSync(
      path.join(process.cwd(), "src/app/api/auth/reset-password/route.ts"),
      "utf8",
    );
    expect(src).toContain("sessionVersion: { increment: 1 }");
  });

  it("src/auth.ts tidak increment (login/refresh dilarang increment)", () => {
    for (const f of ["src/auth.ts", "src/lib/auth-callbacks.ts"]) {
      const src = readFileSync(path.join(process.cwd(), f), "utf8");
      expect(src).not.toMatch(/\{[^}]*increment\s*:/);
    }
  });

  it("resolveJwtToken memakai compare ternormalisasi, bukan compare mentah", () => {
    const src = readFileSync(
      path.join(process.cwd(), "src/lib/auth-callbacks.ts"),
      "utf8",
    );
    expect(src).not.toContain("dbUser.sessionVersion !== token.sessionVersion");
    expect(src).toMatch(/normalizeSessionVersion|isSessionVersionValid/);
  });
});
