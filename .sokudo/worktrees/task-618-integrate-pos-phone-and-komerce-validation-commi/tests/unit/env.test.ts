import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { validateEnv } from "@/lib/env";


let originalEnv: NodeJS.ProcessEnv;

function setEnv(key: string, value: string): void {
  (process.env as Record<string, string>)[key] = value;
}

beforeEach(() => {
  originalEnv = process.env;
  process.env = { ...process.env };
});

afterEach(() => {
  process.env = originalEnv;
});

describe("validateEnv", () => {
  it("meng-throw kalau DATABASE_URL atau AUTH_SECRET kosong (semua env)", () => {
    delete process.env.DATABASE_URL;
    process.env.AUTH_SECRET = "xkcd-secret";
    expect(() => validateEnv()).toThrow(/DATABASE_URL/);

    process.env.DATABASE_URL = "postgres://x";
    delete process.env.AUTH_SECRET;
    expect(() => validateEnv()).toThrow(/AUTH_SECRET/);
  });

  it("meng-throw di production kalau RESEND_API_KEY kosong", () => {
    setEnv("NODE_ENV", "production");
    process.env.DATABASE_URL = "postgres://x";
    process.env.AUTH_SECRET = "xkcd-secret";
    delete process.env.RESEND_API_KEY;

    expect(() => validateEnv()).toThrow(/RESEND_API_KEY/);
  });

  it("tidak throw di development kalau RESEND_API_KEY kosong", () => {
    setEnv("NODE_ENV", "development");
    process.env.DATABASE_URL = "postgres://x";
    process.env.AUTH_SECRET = "xkcd-secret";
    delete process.env.RESEND_API_KEY;

    expect(() => validateEnv()).not.toThrow();
  });

  it("tidak throw di production kalau RESEND_API_KEY terisi", () => {
    setEnv("NODE_ENV", "production");
    process.env.DATABASE_URL = "postgres://x";
    process.env.AUTH_SECRET = "xkcd-secret";
    process.env.RESEND_API_KEY = "re_xyz";

    expect(() => validateEnv()).not.toThrow();
  });
});