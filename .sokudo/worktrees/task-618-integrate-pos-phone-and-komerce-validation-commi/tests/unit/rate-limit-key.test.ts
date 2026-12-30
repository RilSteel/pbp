import { describe, it, expect, vi, afterEach } from "vitest";
import {
  buildAnonKey,
  resolveRateLimitIdentity,
} from "@/lib/rate-limit-key";


const SALT = "salt-uji-coba-38";

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.RATE_LIMIT_IP_SALT;
});

describe("buildAnonKey", () => {
  it("dua IP beda di route sama → bucket beda", () => {
    const a = buildAnonKey({ ip: "1.1.1.1", route: "login", salt: SALT });
    const b = buildAnonKey({ ip: "2.2.2.2", route: "login", salt: SALT });
    expect(a).not.toBe(b);
    expect(a).toMatch(/^rate:anon:[0-9a-f]{64}:login$/);
  });

  it("IP sama di route beda → bucket beda (per-route)", () => {
    const a = buildAnonKey({ ip: "1.1.1.1", route: "login", salt: SALT });
    const b = buildAnonKey({ ip: "1.1.1.1", route: "register", salt: SALT });
    expect(a).not.toBe(b);
  });

  it("tanpa IP → cabang UA/AL deterministik (bukan unknown bersama)", () => {
    const opts = {
      ip: null,
      userAgent: "Mozilla/5.0",
      acceptLanguage: "id-ID",
      route: "login",
      salt: SALT,
    };
    expect(buildAnonKey(opts)).toBe(buildAnonKey(opts));
    expect(buildAnonKey(opts)).not.toBe(
      buildAnonKey({ ...opts, userAgent: "curl/8.0" }),
    );
    expect(buildAnonKey(opts)).toMatch(/^rate:anon:[0-9a-f]{64}:login$/);
    expect(buildAnonKey(opts)).not.toMatch(/unknown|127\.0\.0\.1/);
  });

  it("cabang tanpa-IP dilarang memakai formula IP dengan string kosong", async () => {
    const { createHash } = await import("node:crypto");
    const route = "login";
    const forbidden = createHash("sha256")
      .update("" + ":" + route + ":" + SALT)
      .digest("hex");
    const anon = buildAnonKey({
      ip: null,
      userAgent: "Mozilla/5.0",
      acceptLanguage: "id-ID",
      route,
      salt: SALT,
    });
    expect(anon).toBe(
      `rate:anon:${createHash("sha256")
        .update("Mozilla/5.0|id-ID|" + route + ":" + SALT)
        .digest("hex")}:${route}`,
    );
    expect(anon).not.toContain(forbidden);
  });

  it("tanpa IP + tanpa UA/AL tetap bukan 127.0.0.1 / unknown", () => {
    const key = buildAnonKey({ ip: null, route: "login", salt: SALT });
    expect(key).not.toMatch(/unknown|127\.0\.0\.1/);
  });
});

describe("resolveRateLimitIdentity", () => {
  it("tanpa salt di route sensitif → 400 cannot determine client identity", () => {
    delete process.env.RATE_LIMIT_IP_SALT;
    const h = new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" });
    const res = resolveRateLimitIdentity(h, "login", { sensitive: true });
    expect(res.ok).toBe(false);
    if (!res.ok && !res.skipped) {
      expect(res.status).toBe(400);
      expect(res.error).toMatch(/cannot determine client identity/);
    } else {
      throw new Error("harusnya 400, bukan skip diam-diam");
    }
  });

  it("tanpa salt di route publik → skip + warn (bukan 400)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    delete process.env.RATE_LIMIT_IP_SALT;
    const res = resolveRateLimitIdentity(new Headers({}), "katalog", {
      sensitive: false,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.skipped).toBe(true);
    else throw new Error("route publik kosong harusnya skip");
    expect(warn).toHaveBeenCalled();
  });

  it("salt dari env dipakai bila argumen tidak diisi", () => {
    process.env.RATE_LIMIT_IP_SALT = SALT;
    const h = new Headers({ "x-forwarded-for": "9.9.9.9" });
    const res = resolveRateLimitIdentity(h, "login");
    expect(res.ok).toBe(true);
  });

  it("salt terpisah: reuse AUTH_SECRET sebagai salt dilarang di kode", async () => {
    const fs = await import("node:fs");
    for (const f of ["src/lib/rate-limit-key.ts", "src/lib/rate-limit.ts"]) {
      const src = fs.readFileSync(f, "utf8");
      expect(src).not.toMatch(/AUTH_SECRET/);
    }
  });
});
