import { describe, it, expect, vi, afterEach } from "vitest";
import {
  checkRateLimit,
  incrementRateLimitCounter,
  rateLimitErrorResponse,
  getRateLimitMetrics,
  getRateLimitCircuitState,
  resetRateLimitStateForTest,
  RATE_LIMIT_CIRCUIT_THRESHOLD,
} from "@/lib/rate-limit";
import type { PostgresStore, RedisLike } from "@/lib/rate-limit";


const SALT = "salt-uji-coba-38";
const HEADERS = new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" });

function okRedis(): RedisLike & { calls: string[] } {
  const calls: string[] = [];
  const counts = new Map<string, number>();
  return {
    calls,
    async get(k: string) {
      calls.push(`get:${k}`);
      return counts.get(k) ?? null;
    },
    async incr(k: string) {
      calls.push(`incr:${k}`);
      const n = (counts.get(k) ?? 0) + 1;
      counts.set(k, n);
      return n;
    },
    async expire(k: string) {
      calls.push(`expire:${k}`);
      return true;
    },
  };
}

function deadRedis(): RedisLike {
  return {
    async get() {
      throw new Error("redis mati");
    },
    async incr() {
      throw new Error("redis mati");
    },
    async expire() {
      throw new Error("redis mati");
    },
  };
}

function memStore(): PostgresStore & { counts: Map<string, number> } {
  const counts = new Map<string, number>();
  return {
    counts,
    async getCount(key: string) {
      return counts.get(key) ?? 0;
    },
    async incrCount(key: string) {
      const n = (counts.get(key) ?? 0) + 1;
      counts.set(key, n);
      return n;
    },
  };
}

function deadStore(): PostgresStore {
  return {
    async getCount() {
      throw new Error("postgres mati");
    },
    async incrCount() {
      throw new Error("postgres mati");
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  resetRateLimitStateForTest();
});

describe("failover Redis → Postgres", () => {
  it("Redis down tetap limit via Postgres (bukan fail-open)", async () => {
    const store = memStore();
    const deps = { redis: deadRedis(), store };
    await incrementRateLimitCounter(HEADERS, "login", { max: 2, salt: SALT, deps });
    await incrementRateLimitCounter(HEADERS, "login", { max: 2, salt: SALT, deps });
    const limited = await checkRateLimit(HEADERS, "login", { max: 2, salt: SALT, deps });
    expect(limited.allowed).toBe(false);
    expect(store.counts.size).toBe(1);
    expect(getRateLimitMetrics().redisFallback).toBeGreaterThan(0);
  });

  it("keduanya down → error 500 (larang fail-open 200)", async () => {
    const deps = { redis: deadRedis(), store: deadStore() };
    const err = await checkRateLimit(HEADERS, "login", { salt: SALT, deps }).catch((e) => e);
    expect(err?.status).toBe(500);
    const res = rateLimitErrorResponse(err);
    expect(res?.status).toBe(500);
    expect(res?.status).not.toBe(200);
    expect(getRateLimitMetrics().bothDown).toBeGreaterThan(0);
  });
});

describe("circuit-breaker", () => {
  it(`open setelah ${RATE_LIMIT_CIRCUIT_THRESHOLD} gagal beruntun, Redis tak lagi disentuh`, async () => {
    const redis = okRedis();
    const flop: RedisLike = {
      async get() {
        redis.calls.push("get");
        throw new Error("redis mati");
      },
      async incr() {
        redis.calls.push("incr");
        throw new Error("redis mati");
      },
      async expire() {
        redis.calls.push("expire");
        throw new Error("redis mati");
      },
    };
    const store = memStore();
    for (let i = 0; i < RATE_LIMIT_CIRCUIT_THRESHOLD; i++) {
      await incrementRateLimitCounter(HEADERS, "login", {
        salt: SALT,
        deps: { redis: flop, store },
      }).catch(() => {});
    }
    expect(getRateLimitCircuitState()).toBe("open");
    const before = redis.calls.length;
    await incrementRateLimitCounter(HEADERS, "login", {
      salt: SALT,
      deps: { redis: flop, store },
    }).catch(() => {});
    expect(redis.calls.length).toBe(before);
  });

  it("half-open probe sukses → circuit closed lagi", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const store = memStore();
    for (let i = 0; i < RATE_LIMIT_CIRCUIT_THRESHOLD; i++) {
      await incrementRateLimitCounter(HEADERS, "login", {
        salt: SALT,
        deps: { redis: deadRedis(), store },
      }).catch(() => {});
    }
    expect(getRateLimitCircuitState()).toBe("open");
    vi.mocked(Date.now).mockReturnValue(1_000_000 + 60_000);
    await incrementRateLimitCounter(HEADERS, "login", {
      salt: SALT,
      deps: { redis: okRedis(), store },
    });
    expect(getRateLimitCircuitState()).toBe("closed");
  });
});

describe("audit grep (Req 11.x)", () => {
  it("x-forwarded-for langsung hanya di get-client-ip.ts", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) {
          const src = fs.readFileSync(p, "utf8");
          if (src.includes("x-forwarded-for") && !p.endsWith("src/lib/get-client-ip.ts")) {
            hits.push(p);
          }
        }
      }
    };
    walk("src");
    expect(hits).toEqual([]);
  });

  it("larang req.ip di src/", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name) && fs.readFileSync(p, "utf8").match(/req\.ip\b/)) {
          hits.push(p);
        }
      }
    };
    walk("src");
    expect(hits).toEqual([]);
  });

  it("larang new Redis top-level & Map in-memory di rate-limit.ts", async () => {
    const fs = await import("node:fs");
    const src = fs.readFileSync("src/lib/rate-limit.ts", "utf8");
    for (const line of src.split("\n")) {
      if (line.includes("new Redis(")) {
        expect(line).toMatch(/^\s+\S/);
      }
    }
    expect(src).not.toMatch(/new Map\(/);
  });
});
