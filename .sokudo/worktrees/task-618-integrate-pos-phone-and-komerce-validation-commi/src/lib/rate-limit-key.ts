import { createHash } from "node:crypto";
import { getClientIp } from "@/lib/get-client-ip";


export type AnonKeyInput = {
  ip: string | null | undefined;
  userAgent?: string | null;
  acceptLanguage?: string | null;
  route: string;
  salt: string;
};

function normalizeRoute(route: string): string {
  return route.trim() || "default";
}

export function buildAnonKey(input: AnonKeyInput): string {
  const route = normalizeRoute(input.route);
  const salt = input.salt;
  const ip = input.ip?.trim().toLowerCase();

  let hashHex: string;
  if (ip) {
    hashHex = createHash("sha256").update(`${ip}:${route}:${salt}`).digest("hex");
  } else {
    const ua = input.userAgent?.trim() ?? "";
    const al = input.acceptLanguage?.trim() ?? "";
    hashHex = createHash("sha256").update(`${ua}|${al}|${route}:${salt}`).digest("hex");
  }
  return `rate:anon:${hashHex}:${route}`;
}

export function getRateLimitIpSalt(explicit?: string): string | undefined {
  const salt = (explicit ?? process.env.RATE_LIMIT_IP_SALT)?.trim();
  return salt ? salt : undefined;
}

export type RateLimitIdentity =
  | { ok: true; key: string; ip: string | null }
  | { ok: false; skipped: true }
  | { ok: false; skipped?: false; status: number; error: string };

export type ResolveIdentityOptions = {
  salt?: string;
  sensitive?: boolean;
};

export function resolveRateLimitIdentity(
  headers: Headers,
  route: string,
  options?: ResolveIdentityOptions,
): RateLimitIdentity {
  const sensitive = options?.sensitive ?? true;
  const salt = getRateLimitIpSalt(options?.salt);

  if (!salt) {
    if (sensitive) {
      return {
        ok: false,
        status: 400,
        error: "cannot determine client identity",
      };
    }
    console.warn(
      `[rate-limit] RATE_LIMIT_IP_SALT kosong di route publik "${route}" — rate limit di-skip. Set env agar limit aktif.`,
    );
    return { ok: false, skipped: true };
  }

  const ip = getClientIp(headers);
  const userAgent = headers.get("user-agent");
  const acceptLanguage = headers.get("accept-language");

  if (!sensitive && !ip && !userAgent?.trim() && !acceptLanguage?.trim()) {
    console.warn(
      `[rate-limit] identitas kosong di route publik "${route}" — rate limit di-skip.`,
    );
    return { ok: false, skipped: true };
  }

  return { ok: true, key: buildAnonKey({ ip, userAgent, acceptLanguage, route, salt }), ip };
}
