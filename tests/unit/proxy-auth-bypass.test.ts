import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { proxy } from "@/proxy";

function req(
  path: string,
  init?: { method?: string; headers?: Record<string, string>; cookies?: string },
): NextRequest {
  const headers = new Headers(init?.headers);
  if (init?.cookies) headers.set("cookie", init.cookies);
  return new NextRequest(`http://localhost${path}`, {
    method: init?.method ?? "GET",
    headers,
  });
}

describe("proxy bypass /api/auth/*", () => {
  it("POST /api/auth/callback/credentials lolos ke handler (bukan 401/redirect/error)", async () => {
    const res = await proxy(
      req("/api/auth/callback/credentials", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          authorization: "Bearer dummy",
        },
        cookies: "authjs.csrf-token=dummy",
      }),
    );

    expect(res.status).toBe(200);
    const location = res.headers.get("location") ?? "";
    expect(location).not.toMatch(/\/login/);
    expect(location).not.toMatch(/\/api\/auth\/error/);
    expect(res.status).not.toBe(401);
  });

  it("GET /api/auth/session tanpa cookie sesi tetap lolos (bukan redirect /login)", async () => {
    const res = await proxy(req("/api/auth/session"));
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("header Authorization/Cookie/Content-Type tidak di-strip untuk /api/auth/* (CSP di-exclude)", async () => {
    const res = await proxy(
      req("/api/auth/csrf", {
        headers: {
          "content-type": "application/json",
          authorization: "Bearer dummy",
        },
        cookies: "next-auth.csrf-token=dummy",
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Security-Policy")).toBeNull();
  });

  it("gate admin tetap jalan: /admin tanpa sesi → redirect /login, /api/admin tanpa sesi → 401", async () => {
    const page = await proxy(req("/admin"));
    expect(page.status).toBe(307);
    expect(page.headers.get("location")).toMatch(/\/login/);

    const api = await proxy(req("/api/admin/parfum"));
    expect(api.status).toBe(401);
  });

  it("halaman normal tetap dapat CSP nonce + x-nonce diteruskan", async () => {
    const res = await proxy(req("/"));
    const csp = res.headers.get("Content-Security-Policy");
    expect(csp).toContain("script-src");
    expect(csp).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
  });
});

describe("proxy CSP: direktif Trusted Types valid", () => {
  const src = readFileSync(join(process.cwd(), "src/proxy.ts"), "utf8");

  it("tidak mengandung direktif invalid `require-trusted-types` (tanpa `-for`)", () => {
    const kode = src
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    expect(kode).not.toMatch(/require-trusted-types(?!-for)/);
  });

  it("tidak meng-strip header auth di level source (tidak ada headers.delete/set otorisasi)", () => {
    expect(src).not.toMatch(/headers\.delete\s*\(/);
    expect(src).not.toMatch(/set\s*\(\s*["']authorization["']/i);
    expect(src).not.toMatch(/set\s*\(\s*["']cookie["']/i);
    expect(src).not.toMatch(/set\s*\(\s*["']content-type["']/i);
  });

  it("tanpa efek samping top-level: hanya deklarasi (import/fungsi/ekspor) di luar proxy()", () => {
    const lines = src.split("\n");
    const deklarasi =
      /^\s*(import |export |function |const |let |var |type |interface |\/\/|\/\*|\*|\}|\{|\)|\(|$)/;
    const efekSamping = /\b(fetch\(|axios\.|prisma\.|eval\(|console\.(log|warn|error)\()/;
    const pelanggar = lines.filter((l) => !deklarasi.test(l) && efekSamping.test(l));
    expect(pelanggar).toEqual([]);
  });
});
