import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  RateLimitStoreError,
  rateLimitByEmail,
  recordFailedAttempt,
  resetRateLimitByEmail,
} from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/security-log";
import { normalizeSessionVersion, isSessionVersionValid } from "@/lib/session-version";
import { createLogger } from "@/lib/logger";


export const authLogger = createLogger("auth");

const CREDENTIALS_ROUTE = "/api/auth/callback/credentials";

const RATE_LIMIT_STORE_PRISMA_CODES = new Set(["P1001", "P1017", "P1002", "P2002"]);

export function isRateLimitStoreFailure(e: unknown): boolean {
  if (e instanceof RateLimitStoreError) return true;
  if (typeof e === "object" && e !== null) {
    const rec = e as { name?: unknown; code?: unknown };
    if (rec.name === "RateLimitStoreError") return true;
    if (typeof rec.code === "string" && RATE_LIMIT_STORE_PRISMA_CODES.has(rec.code)) {
      return true;
    }
  }
  return false;
}

type AuthorizeUserRow = {
  id: string;
  email: string | null;
  name: string | null;
  image: string | null;
  passwordHash: string | null;
  role?: string | null;
};

export type AuthorizeDeps = {
  isLimited?: (email: string) => Promise<boolean>;
  findUserByEmail?: (email: string) => Promise<AuthorizeUserRow | null>;
  comparePassword?: (plain: string, hash: string) => Promise<boolean>;
  onFailedAttempt?: (email: string) => Promise<void>;
  onResetLimit?: (email: string) => Promise<void>;
};

export async function authorizeCredentials(
  credentials: unknown,
  deps: AuthorizeDeps = {},
): Promise<{
  id: string;
  email: string | null;
  name: string | null;
  image: string | null;
  role: string;
} | null> {
  try {
    const raw = credentials as { email?: unknown; password?: unknown } | null;
    if (!raw?.email || !raw?.password) return null;
    const email = String(raw.email).toLowerCase().trim();

    const isLimited = deps.isLimited ?? rateLimitByEmail;
    let limited = false;
    try {
      limited = await isLimited(email);
    } catch (rateErr: unknown) {
      if (!isRateLimitStoreFailure(rateErr)) throw rateErr;
      authLogger.warn("rate-limit email store gagal — fail-open, login dilanjut tanpa limit", {
        code: "rate_limit_store_failed",
        provider: "credentials",
        route: CREDENTIALS_ROUTE,
        error: rateErr,
      });
      limited = false;
    }
    if (limited) {
      logSecurityEvent("auth", "login dibatasi rate limit", { email });
      return null;
    }

    const findUserByEmail =
      deps.findUserByEmail ??
      ((e: string) => prisma.user.findUnique({ where: { email: e } }));
    const user = await findUserByEmail(email);
    const onFailedAttempt = deps.onFailedAttempt ?? recordFailedAttempt;
    if (!user || !user.passwordHash) {
      await onFailedAttempt(email);
      logSecurityEvent("auth", "login gagal: user tidak ditemukan / tanpa password", {
        email,
      });
      return null;
    }
    const comparePassword = deps.comparePassword ?? bcrypt.compare;
    const isValid = await comparePassword(String(raw.password), user.passwordHash);
    if (!isValid) {
      await onFailedAttempt(email);
      logSecurityEvent("auth", "login gagal: password salah", { email });
      return null;
    }

    const onResetLimit = deps.onResetLimit ?? resetRateLimitByEmail;
    await onResetLimit(email);
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
      role: user.role ?? "user",
    };
  } catch (e: unknown) {
    authLogger.error("[auth][error]", {
      code: e instanceof Error ? e.name : "unknown",
      provider: "credentials",
      route: CREDENTIALS_ROUTE,
      error: e,
    });
    return null;
  }
}

type JwtDbRow = {
  role: string;
  sessionVersion: number | null;
};

export type JwtDeps = {
  findLoginVersion?: (
    userId: string,
  ) => Promise<{ role?: string | null; sessionVersion: number | null } | null>;
  findUserById?: (userId: string) => Promise<JwtDbRow | null>;
};

export type JwtToken = {
  sub?: string;
  role?: unknown;
  sessionVersion?: unknown;
  roleFetchedAt?: unknown;
  [key: string]: unknown;
};

export type SessionUser = {
  id?: string;
  role?: unknown;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  [key: string]: unknown;
};

export type SessionValue = {
  user: SessionUser;
  expires: string;
  [key: string]: unknown;
};

export function resolveSession(params: {
  session: SessionValue;
  token: JwtToken;
}): SessionValue {
  const { session, token } = params;
  session.user.id = token.sub ?? "";
  session.user.role = (token.role as string) ?? "user";
  return session;
}

export async function resolveJwtToken(
  params: { token: JwtToken; user?: { id?: string; role?: unknown; sessionVersion?: unknown } },
  deps: JwtDeps = {},
): Promise<JwtToken> {
  const { token, user } = params;
  try {
    if (user) {
      const findLoginVersion =
        deps.findLoginVersion ??
        ((id: string) =>
          prisma.user.findUnique({
            where: { id },
            select: { role: true, sessionVersion: true },
          }));
      const loginDb = user.id ? await findLoginVersion(user.id) : null;
      token.role = loginDb?.role ?? (user as { role?: string }).role ?? "user";
      const raw =
        loginDb?.sessionVersion ?? (user as { sessionVersion?: unknown }).sessionVersion;
      if (raw === null || raw === undefined) {
        authLogger.warn("sessionVersion login null — fallback 0", { userId: user.id });
      }
      token.sessionVersion = normalizeSessionVersion(raw);
      token.roleFetchedAt = Date.now();
      return token;
    }

    const FIVE_MIN = 5 * 60 * 1000;
    if (!token.roleFetchedAt || Date.now() - (token.roleFetchedAt as number) > FIVE_MIN) {
      if (!token.sub) return token;

      const findUserById =
        deps.findUserById ??
        ((id: string) =>
          prisma.user.findUnique({
            where: { id },
            select: { role: true, sessionVersion: true },
          }));
      const dbUser = await findUserById(token.sub);

      if (!dbUser) return {};

      if (dbUser.sessionVersion === null || dbUser.sessionVersion === undefined) {
        authLogger.warn("sessionVersion DB null pasca-backfill — diperlakukan 0", {
          userId: token.sub,
        });
      }

      if (!isSessionVersionValid(token.sessionVersion, dbUser.sessionVersion)) return {};

      token.role = dbUser.role;
      token.sessionVersion = normalizeSessionVersion(dbUser.sessionVersion);
      token.roleFetchedAt = Date.now();
    }

    return token;
  } catch (e: unknown) {
    authLogger.error("[auth][error]", {
      code: e instanceof Error ? e.name : "unknown",
      provider: "jwt",
      route: CREDENTIALS_ROUTE,
      error: e,
    });
    return token;
  }
}
