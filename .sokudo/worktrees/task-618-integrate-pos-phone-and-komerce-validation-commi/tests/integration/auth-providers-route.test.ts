import { describe, it, expect, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";


afterEach(() => {
  vi.resetModules();
});

describe("GET /api/auth/providers", () => {
  it("callbackUrl Google = http://localhost:3000/api/auth/callback/google kalau env lengkap", async () => {
    vi.resetModules();
    process.env.AUTH_GOOGLE_ID = "test-google-id";
    process.env.AUTH_GOOGLE_SECRET = "test-google-secret";
    const { handlers } = await import("@/auth");

    const res = await handlers.GET(new NextRequest("http://localhost:3000/api/auth/providers"));
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, { callbackUrl?: string }>;
    expect(json.google.callbackUrl).toBe("http://localhost:3000/api/auth/callback/google");
    expect(json.credentials).toBeDefined();
  });

  it("Credentials tetap 200 tanpa Google kalau env Google kosong", async () => {
    vi.resetModules();
    delete process.env.AUTH_GOOGLE_ID;
    delete process.env.AUTH_GOOGLE_SECRET;
    const { handlers } = await import("@/auth");

    const res = await handlers.GET(new NextRequest("http://localhost:3000/api/auth/providers"));
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.google).toBeUndefined();
    expect(json.credentials).toBeDefined();
  });
});
