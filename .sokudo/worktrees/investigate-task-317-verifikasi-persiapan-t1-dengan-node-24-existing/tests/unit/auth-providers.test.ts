import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  buildProviders,
  getAuthProviders,
  buildGoogleCallbackUrl,
  GOOGLE_CALLBACK_PATH,
} from "@/lib/auth-providers";


let originalEnv: NodeJS.ProcessEnv;

beforeEach(() => {
  originalEnv = process.env;
  process.env = { ...process.env };
});

afterEach(() => {
  process.env = originalEnv;
  vi.restoreAllMocks();
});

describe("buildProviders", () => {
  it("memasang Google kalau ID dan secret dua-duanya ada", () => {
    const providers = buildProviders({ googleId: "id-123", googleSecret: "secret-abc" });
    expect(providers).toHaveLength(1);
    expect(providers[0]).toMatchObject({ id: "google", name: "Google" });
  });

  it("exclude Google + warn google_config_mismatch kalau cuma ID yang di-set", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const providers = buildProviders({ googleId: "id-123" });
    expect(providers).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalledOnce();
    expect(warnSpy.mock.calls[0][0]).toContain("google_config_mismatch");
  });

  it("exclude Google + warn google_config_mismatch kalau cuma secret yang di-set", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const providers = buildProviders({ googleSecret: "secret-abc" });
    expect(providers).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalledOnce();
    expect(warnSpy.mock.calls[0][0]).toContain("google_config_mismatch");
  });

  it("exclude Google TANPA warn kalau dua-duanya kosong (dev tanpa OAuth itu normal)", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(buildProviders({})).toHaveLength(0);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("string whitespace saja dihitung kosong (mencegah env berisi spasi lolos sebagai valid)", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const providers = buildProviders({ googleId: "   ", googleSecret: "secret-abc" });
    expect(providers).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalledOnce();
  });
});

describe("getAuthProviders", () => {
  it("membaca env live: lengkap → Google ada, kosong → Google tidak ada", () => {
    process.env.AUTH_GOOGLE_ID = "live-id";
    process.env.AUTH_GOOGLE_SECRET = "live-secret";
    const ids = getAuthProviders().map((p) => (p as { id: string }).id);
    expect(ids).toContain("google");

    delete process.env.AUTH_GOOGLE_ID;
    delete process.env.AUTH_GOOGLE_SECRET;
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(getAuthProviders()).toHaveLength(0);
    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe("redirect_uri Google (GOOGLE_CALLBACK_PATH)", () => {
  it("path callback sesuai konvensi Auth.js", () => {
    expect(GOOGLE_CALLBACK_PATH).toBe("/api/auth/callback/google");
  });

  it("dev: http://localhost:3000 + path", () => {
    expect(buildGoogleCallbackUrl("http://localhost:3000")).toBe(
      "http://localhost:3000/api/auth/callback/google",
    );
  });

  it("prod: https://<host> + path (nilai yang wajib didaftarkan di Google Console)", () => {
    expect(buildGoogleCallbackUrl("https://fhreizfragrance.com")).toBe(
      "https://fhreizfragrance.com/api/auth/callback/google",
    );
  });

  it("toleran trailing slash di base URL", () => {
    expect(buildGoogleCallbackUrl("https://fhreizfragrance.com/")).toBe(
      "https://fhreizfragrance.com/api/auth/callback/google",
    );
  });
});

describe("guard secret tidak ke client bundle", () => {
  const root = path.resolve(__dirname, "..", "..");

  it("module auth-providers tidak memakai env ber-prefix NEXT_PUBLIC_ (yang ke-inline ke client)", () => {
    const src = fs.readFileSync(path.join(root, "src/lib/auth-providers.ts"), "utf8");
    expect(src).toContain("AUTH_GOOGLE_SECRET");
    expect(src).not.toContain("NEXT_PUBLIC_");
  });

  it("tidak ada komponen client yang mereferensikan AUTH_GOOGLE_SECRET", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
          const content = fs.readFileSync(full, "utf8");
          if (content.includes("AUTH_GOOGLE_SECRET")) hits.push(path.relative(root, full));
        }
      }
    };
    walk(path.join(root, "src/components"));
    walk(path.join(root, "src/app"));
    const allowed = ["src/app/api/auth/[...nextauth]/route.ts"];
    const leaked = hits.filter(
      (h) => !allowed.some((a) => h === a) && !h.startsWith("src/app/api/"),
    );
    expect(leaked).toEqual([]);
  });
});
