import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createLogger } from "@/lib/logger";
import { IdempotencyError } from "@/lib/idempotency-errors";
import {
  HEADER_X_FORWARDED_FOR,
  HEADER_X_REAL_IP,
} from "@/lib/get-client-ip";

const logger = createLogger("idempotency-service");

export const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
export const RECLAIM_AFTER_MS = 5 * 60 * 1000;

const UUID_V4_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;


export function hashPayload(data: unknown): string {
  return createHash("sha256").update(stableStringify(data)).digest("hex");
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`);
  return `{${entries.join(",")}}`;
}

export function parseIdempotencyKey(headerValue: string | null | undefined): string {
  const key = (headerValue ?? "").trim();
  if (!UUID_V4_RE.test(key)) {
    throw new IdempotencyError(
      "MISSING_KEY",
      "Idempotency-Key UUID v4 required",
    );
  }
  return key;
}

export function normalizeFingerprint(
  userAgent: string | null | undefined,
  acceptLanguage: string | null | undefined,
): string {
  const { ua, al } = normalizeUaAl(userAgent, acceptLanguage);
  return createHash("sha256").update(`${ua}|${al}`).digest("hex");
}

function normalizeUaAl(
  userAgent: string | null | undefined,
  acceptLanguage: string | null | undefined,
): { ua: string; al: string } {
  const stripVersions = (s: string): string =>
    s
      .toLowerCase()
      .replace(/[0-9]+(?:[._-][0-9]+)*/g, "")
      .trim();
  return {
    ua: stripVersions(userAgent ?? "").slice(0, 128),
    al: stripVersions(acceptLanguage ?? "").slice(0, 32),
  };
}

export function extractClientIp(headers: Headers): string | null {
  const realIp = headers.get(HEADER_X_REAL_IP)?.trim();
  if (realIp && isValidIp(realIp)) return realIp;
  const xff = headers.get(HEADER_X_FORWARDED_FOR);
  if (xff) {
    const parts = xff
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && isValidIp(last)) return last;
  }
  return null;
}

function isValidIp(value: string): boolean {
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return value.split(".").every((n) => Number(n) <= 255);
  }
  return value.includes(":");
}

export function fallbackFingerprintHash(input: {
  userAgent: string | null | undefined;
  acceptLanguage: string | null | undefined;
  route: string;
  salt: string;
}): string {
  const { ua, al } = normalizeUaAl(input.userAgent, input.acceptLanguage);
  return createHash("sha256")
    .update(`${ua}|${al}|${input.route}:${input.salt}`)
    .digest("hex");
}


export type IdempotencyContext = {
  userId: string | null;
  clientIp: string | null;
  userAgent: string | null | undefined;
  acceptLanguage: string | null | undefined;
  route: string;
  salt: string;
};

export type IdempotencyOutcome =
  | { action: "proceed" }
  | { action: "replay"; orderId: string };

function fingerprintFor(c: IdempotencyContext): string {
  if (c.clientIp) return normalizeFingerprint(c.userAgent, c.acceptLanguage);
  return fallbackFingerprintHash({
    userAgent: c.userAgent,
    acceptLanguage: c.acceptLanguage,
    route: c.route,
    salt: c.salt,
  });
}

type KeyRow = {
  key: string;
  userId: string | null;
  clientIp: string | null;
  fingerprintHash: string | null;
  status: string;
  orderId: string | null;
  payloadHash: string | null;
  expiresAt: Date;
  createdAt: Date;
};

function isOwner(row: KeyRow, c: IdempotencyContext, fp: string): boolean {
  if (c.userId) return row.userId === c.userId;
  return (
    row.userId == null && row.clientIp === c.clientIp && row.fingerprintHash === fp
  );
}

export async function handleIdempotency(
  rawKey: string | null | undefined,
  c: IdempotencyContext,
  payloadHash?: string | null,
): Promise<IdempotencyOutcome> {
  const key = parseIdempotencyKey(rawKey);
  const fp = fingerprintFor(c);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + IDEMPOTENCY_TTL_MS);

  return prisma.$transaction(async (tx) => {
    const inserted = await tx.$queryRaw<Array<{ key: string }>>`
      INSERT INTO "idempotency_keys"
        ("key", "userId", "clientIp", "fingerprintHash", "status", "orderId", "payloadHash", "expiresAt", "updatedAt")
      VALUES (${key}, ${c.userId}, ${c.clientIp}, ${fp}, 'PENDING', NULL, ${payloadHash ?? null}, ${expiresAt}, NOW())
      ON CONFLICT ("key") DO NOTHING
      RETURNING "key"
    `;
    if (inserted.length === 1) return { action: "proceed" } as const;

    const rows = await tx.$queryRaw<KeyRow[]>`
      SELECT "key", "userId", "clientIp", "fingerprintHash", "status", "orderId", "payloadHash", "expiresAt", "createdAt"
      FROM "idempotency_keys" WHERE "key" = ${key} FOR UPDATE
    `;
    const row = rows[0];
    if (!row) {
      throw new IdempotencyError("EXPIRED", "Idempotency key expired.");
    }
    if (row.expiresAt.getTime() <= now.getTime()) {
      throw new IdempotencyError("EXPIRED", "Idempotency key expired.");
    }
    if (!isOwner(row, c, fp)) {
      throw new IdempotencyError(
        "OWNERSHIP",
        c.userId
          ? "Idempotency key owned by another user."
          : "Idempotency key owned by another session.",
      );
    }
    if (
      payloadHash != null &&
      row.payloadHash != null &&
      row.payloadHash !== payloadHash
    ) {
      throw new IdempotencyError(
        "CONFLICT",
        "Idempotency key dipakai ulang dengan data berbeda. Gunakan key baru.",
      );
    }
    if (row.orderId) {
      if (payloadHash != null && row.payloadHash == null) {
        await tx.$executeRaw`
          UPDATE "idempotency_keys" SET "payloadHash" = ${payloadHash}
          WHERE "key" = ${key} AND "payloadHash" IS NULL
        `;
      }
      return { action: "replay", orderId: row.orderId } as const;
    }

    const ageMs = now.getTime() - row.createdAt.getTime();
    if (ageMs < RECLAIM_AFTER_MS) {
      throw new IdempotencyError(
        "IN_PROGRESS",
        "Checkout already in progress.",
        Math.max(1, Math.ceil((RECLAIM_AFTER_MS - ageMs) / 1000)),
      );
    }
    const affected = await tx.$executeRaw`
      UPDATE "idempotency_keys"
      SET "updatedAt" = NOW(), "clientIp" = ${c.clientIp}, "fingerprintHash" = ${fp}, "payloadHash" = COALESCE(${payloadHash ?? null}, "payloadHash")
      WHERE "key" = ${key}
        AND "status" = 'PENDING'
        AND "createdAt" < NOW() - INTERVAL '5 minutes'
        AND "expiresAt" > NOW()
    `;
    if (affected === 0) {
      throw new IdempotencyError("IN_PROGRESS", "Checkout already in progress.", 60);
    }
    return { action: "proceed" } as const;
  });
}

export async function completeIdempotency(
  key: string,
  orderId: string,
): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "idempotency_keys"
    SET "status" = 'COMPLETED', "orderId" = ${orderId}, "updatedAt" = NOW()
    WHERE "key" = ${key} AND "status" = 'PENDING'
  `;
}

export async function cleanupExpiredIdempotencyKeys(
  batchSize = 1000,
): Promise<{ deleted: number }> {
  const deleted = await prisma.$executeRaw`
    DELETE FROM "idempotency_keys" WHERE "key" IN (
      SELECT "key" FROM "idempotency_keys" WHERE "expiresAt" < NOW() LIMIT ${batchSize}
    )
  `;
  if (deleted > 0) {
    logger.info("cleanup idempotency batch", { deleted });
  }
  return { deleted };
}
