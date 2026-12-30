import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
import { resolveRateLimitIdentity } from "@/lib/rate-limit-key";
import { HEADER_X_FORWARDED_FOR, HEADER_X_REAL_IP } from "@/lib/get-client-ip";


const WINDOW_MS = 15 * 60 * 1000;
const IP_MAX = 5;
const EMAIL_MAX = 5;

const NAMESPACE_LIMITS: Record<string, { max: number; windowMs: number }> = {
  "shipping-cost": { max: 10, windowMs: 60 * 1000 },
  "cloudinary-sign": { max: 20, windowMs: 60 * 1000 },
  chat: { max: 20, windowMs: 60 * 1000 },
  "orders-admin": { max: 120, windowMs: 60 * 1000 },
};

function getNamespaceConfig(namespace: string): { max: number; windowMs: number } {
  return NAMESPACE_LIMITS[namespace] ?? { max: IP_MAX, windowMs: WINDOW_MS };
}

export const RATE_LIMIT_CIRCUIT_THRESHOLD = 5;
export const RATE_LIMIT_CIRCUIT_COOLDOWN_MS = 30_000;

export function getClientIp(request: NextRequest): string {
  const realIp = request.headers.get(HEADER_X_REAL_IP);
  if (realIp) return realIp;

  const forwardedFor = request.headers.get(HEADER_X_FORWARDED_FOR);
  if (forwardedFor) {
    const ips = forwardedFor.split(",").map((ip) => ip.trim());
    return ips[ips.length - 1];
  }

  return "unknown";
}

export const REVIEW_WINDOW_MS = 60 * 60 * 1000;
export const REVIEW_MAX = 5;


export class RateLimitError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "RateLimitError";
    this.status = status;
  }
}

export class RateLimitIdentityError extends RateLimitError {
  constructor(message = "cannot determine client identity") {
    super(400, message);
    this.name = "RateLimitIdentityError";
  }
}

export class RateLimitStoreError extends RateLimitError {
  constructor(message = "Rate limit store tidak tersedia. Coba lagi nanti.") {
    super(500, message);
    this.name = "RateLimitStoreError";
  }
}

export function rateLimitErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof RateLimitError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return null;
}


export function getRedis(): Redis {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error(
      "UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN belum diisi — fallback ke Postgres.",
    );
  }
  return new Redis({ url, token });
}

export type RedisLike = {
  get(key: string): Promise<unknown>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<unknown>;
};

export type PostgresStore = {
  getCount(key: string, windowMs: number): Promise<number>;
  incrCount(key: string, windowMs: number): Promise<number>;
};

async function getPrisma() {
  return (await import("@/lib/prisma")).prisma;
}

async function postgresGetCount(key: string, windowMs: number): Promise<number> {
  const prisma = await getPrisma();
  const cutoff = new Date(Date.now() - windowMs);
  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    SELECT "count" FROM "rate_limit_buckets"
    WHERE "key" = ${key} AND "window_start" > ${cutoff}`;
  return rows[0]?.count ?? 0;
}

async function postgresIncrCount(key: string, windowMs: number): Promise<number> {
  const prisma = await getPrisma();
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "rate_limit_buckets" ("key", "count", "window_start")
    VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "rate_limit_buckets"."window_start" > ${cutoff}
        THEN "rate_limit_buckets"."count" + 1 ELSE 1 END,
      "window_start" = CASE
        WHEN "rate_limit_buckets"."window_start" > ${cutoff}
        THEN "rate_limit_buckets"."window_start" ELSE ${now} END
    RETURNING "count"`;

  if (Math.random() < 0.01) {
    await prisma.$executeRaw`
      DELETE FROM "rate_limit_buckets"
      WHERE "window_start" < ${new Date(now.getTime() - windowMs * 2)}`;
  }

  return rows[0]?.count ?? 1;
}

const defaultPostgresStore: PostgresStore = {
  getCount: (key, windowMs) => postgresGetCount(key, windowMs),
  incrCount: (key, windowMs) => postgresIncrCount(key, windowMs),
};


export type RateLimitMetrics = {
  redisFallback: number;
  bothDown: number;
  identityError: number;
  skipped: number;
};

const metrics: RateLimitMetrics = {
  redisFallback: 0,
  bothDown: 0,
  identityError: 0,
  skipped: 0,
};

const circuit: {
  failures: number;
  state: "closed" | "open" | "half-open";
  openedAt: number;
} = { failures: 0, state: "closed", openedAt: 0 };

export function getRateLimitMetrics(): RateLimitMetrics {
  return { ...metrics };
}

export function getRateLimitCircuitState(): "closed" | "open" | "half-open" {
  return circuit.state;
}

export function resetRateLimitStateForTest(): void {
  metrics.redisFallback = 0;
  metrics.bothDown = 0;
  metrics.identityError = 0;
  metrics.skipped = 0;
  circuit.failures = 0;
  circuit.state = "closed";
  circuit.openedAt = 0;
}

function circuitAllowsRedis(): boolean {
  if (circuit.state === "closed") return true;
  if (circuit.state === "open") {
    if (Date.now() - circuit.openedAt >= RATE_LIMIT_CIRCUIT_COOLDOWN_MS) {
      circuit.state = "half-open";
      return true;
    }
    return false;
  }
  return true;
}

function recordRedisSuccess(): void {
  circuit.failures = 0;
  circuit.state = "closed";
}

function recordRedisFailure(): void {
  circuit.failures += 1;
  if (circuit.state === "half-open" || circuit.failures >= RATE_LIMIT_CIRCUIT_THRESHOLD) {
    circuit.state = "open";
    circuit.openedAt = Date.now();
  }
}


export type RateLimitOptions = {
  max?: number;
  windowMs?: number;
  sensitive?: boolean;
  salt?: string;
  deps?: {
    redis?: RedisLike | null;
    store?: PostgresStore;
  };
};

type ResolvedKey = { key: string } | { skipped: true };

function resolveKey(
  headers: Headers,
  route: string,
  options?: RateLimitOptions,
): ResolvedKey {
  const identity = resolveRateLimitIdentity(headers, route, {
    sensitive: options?.sensitive,
    salt: options?.salt,
  });
  if (!identity.ok) {
    if (identity.skipped) {
      metrics.skipped += 1;
      return { skipped: true };
    }
    metrics.identityError += 1;
    throw new RateLimitIdentityError(identity.error);
  }
  return { key: identity.key };
}

function pickRedis(deps?: RateLimitOptions["deps"]): RedisLike | null {
  if (deps && "redis" in deps) return deps.redis ?? null;
  try {
    return getRedis() as unknown as RedisLike;
  } catch {
    return null;
  }
}

async function readCount(
  key: string,
  windowMs: number,
  deps?: RateLimitOptions["deps"],
): Promise<number> {
  const redis = pickRedis(deps);
  if (redis && circuitAllowsRedis()) {
    try {
      const raw = await redis.get(key);
      recordRedisSuccess();
      return typeof raw === "number" ? raw : Number(raw ?? 0);
    } catch {
      recordRedisFailure();
      metrics.redisFallback += 1;
    }
  }
  const store = deps?.store ?? defaultPostgresStore;
  try {
    return await store.getCount(key, windowMs);
  } catch (error) {
    metrics.bothDown += 1;
    throw new RateLimitStoreError(
      error instanceof Error ? `Rate limit store tidak tersedia: ${error.message}` : undefined,
    );
  }
}

async function writeCount(
  key: string,
  windowMs: number,
  deps?: RateLimitOptions["deps"],
): Promise<number> {
  const redis = pickRedis(deps);
  if (redis && circuitAllowsRedis()) {
    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, Math.ceil(windowMs / 1000));
      }
      recordRedisSuccess();
      return count;
    } catch {
      recordRedisFailure();
      metrics.redisFallback += 1;
    }
  }
  const store = deps?.store ?? defaultPostgresStore;
  try {
    return await store.incrCount(key, windowMs);
  } catch (error) {
    metrics.bothDown += 1;
    throw new RateLimitStoreError(
      error instanceof Error ? `Rate limit store tidak tersedia: ${error.message}` : undefined,
    );
  }
}

export async function checkRateLimit(
  headers: Headers,
  route: string,
  options?: RateLimitOptions,
): Promise<{ allowed: boolean; key?: string; skipped?: boolean }> {
  const resolved = resolveKey(headers, route, options);
  if ("skipped" in resolved) return { allowed: true, skipped: true };
  const cfg = getNamespaceConfig(route);
  const max = options?.max ?? cfg.max;
  const windowMs = options?.windowMs ?? cfg.windowMs;
  const count = await readCount(resolved.key, windowMs, options?.deps);
  return { allowed: count < max, key: resolved.key };
}

export async function incrementRateLimitCounter(
  headers: Headers,
  route: string,
  options?: RateLimitOptions,
): Promise<{ key?: string; skipped?: boolean }> {
  const resolved = resolveKey(headers, route, options);
  if ("skipped" in resolved) return { skipped: true };
  const windowMs = options?.windowMs ?? getNamespaceConfig(route).windowMs;
  await writeCount(resolved.key, windowMs, options?.deps);
  return { key: resolved.key };
}


export async function rateLimitByIp(
  request: NextRequest,
  namespace = "default",
  options?: { sensitive?: boolean },
): Promise<boolean> {
  const result = await checkRateLimit(request.headers, namespace, {
    sensitive: options?.sensitive,
  });
  return !result.allowed;
}

export async function incrementIp(
  request: NextRequest,
  namespace = "default",
  options?: { sensitive?: boolean },
): Promise<void> {
  await incrementRateLimitCounter(request.headers, namespace, {
    sensitive: options?.sensitive,
  });
}


async function isEmailLimited(email: string, max: number): Promise<boolean> {
  const prisma = await getPrisma();
  const entry = await prisma.rateLimitEntry.findUnique({
    where: { key: `email:${email.toLowerCase().trim()}` },
  });
  if (!entry || entry.resetAt.getTime() <= Date.now()) return false;
  return entry.count >= max;
}

async function incrementEmail(email: string, windowMs: number = WINDOW_MS): Promise<void> {
  const prisma = await getPrisma();
  const key = `email:${email.toLowerCase().trim()}`;
  const now = new Date();
  const updated = await prisma.rateLimitEntry.updateMany({
    where: { key, resetAt: { gt: now } },
    data: { count: { increment: 1 } },
  });

  if (updated.count === 0) {
    await prisma.rateLimitEntry.upsert({
      where: { key },
      update: { count: 1, resetAt: new Date(Date.now() + windowMs) },
      create: { key, count: 1, resetAt: new Date(Date.now() + windowMs) },
    });
  }

  if (Math.random() < 0.01) {
    await prisma.rateLimitEntry.deleteMany({
      where: { resetAt: { lt: new Date(Date.now() - WINDOW_MS * 2) } },
    });
  }
}

export async function rateLimitByEmail(email: string): Promise<boolean> {
  return isEmailLimited(email, EMAIL_MAX);
}

export async function recordFailedAttempt(email: string): Promise<void> {
  await incrementEmail(email);
}

export async function resetRateLimitByEmail(email: string): Promise<void> {
  const prisma = await getPrisma();
  await prisma.rateLimitEntry.deleteMany({
    where: { key: `email:${email.toLowerCase().trim()}` },
  });
}

async function isLimited(key: string, max: number): Promise<boolean> {
  const prisma = await getPrisma();
  const entry = await prisma.rateLimitEntry.findUnique({ where: { key } });
  if (!entry || entry.resetAt.getTime() <= Date.now()) return false;
  return entry.count >= max;
}

async function increment(key: string, windowMs: number): Promise<void> {
  const prisma = await getPrisma();
  const now = new Date();
  const updated = await prisma.rateLimitEntry.updateMany({
    where: { key, resetAt: { gt: now } },
    data: { count: { increment: 1 } },
  });

  if (updated.count === 0) {
    await prisma.rateLimitEntry.upsert({
      where: { key },
      update: { count: 1, resetAt: new Date(Date.now() + windowMs) },
      create: { key, count: 1, resetAt: new Date(Date.now() + windowMs) },
    });
  }

  if (Math.random() < 0.01) {
    await prisma.rateLimitEntry.deleteMany({
      where: { resetAt: { lt: new Date(Date.now() - windowMs * 2) } },
    });
  }
}

export async function isReviewRateLimited(userId: string): Promise<boolean> {
  return isLimited(`review:user:${userId}`, REVIEW_MAX);
}

const CHECKOUT_WINDOW_MS = 60 * 1000;
const CHECKOUT_MAX = 30;

function checkoutBucketKey(ip: string | null, userId: string | null): string {
  return `checkout:${ip ?? "no-ip"}:${userId ?? "guest"}`;
}

export async function rateLimitCheckout(
  ip: string | null,
  userId: string | null,
): Promise<boolean> {
  return isLimited(checkoutBucketKey(ip, userId), CHECKOUT_MAX);
}

export async function incrementCheckout(
  ip: string | null,
  userId: string | null,
): Promise<void> {
  await increment(checkoutBucketKey(ip, userId), CHECKOUT_WINDOW_MS);
}

export async function recordReviewAttempt(userId: string): Promise<void> {
  await increment(`review:user:${userId}`, REVIEW_WINDOW_MS);
}
