import { isIP } from "node:net";

export const HEADER_X_FORWARDED_FOR = "x-forwarded-for";
export const HEADER_X_REAL_IP = "x-real-ip";


export function getTrustedProxyCount(explicit?: number): number {
  if (explicit !== undefined && Number.isInteger(explicit) && explicit >= 0) {
    return explicit;
  }
  const fromEnv = Number.parseInt(process.env.TRUSTED_PROXY_COUNT ?? "", 10);
  if (Number.isInteger(fromEnv) && fromEnv >= 0) return fromEnv;
  return 1;
}

function normalizeCandidate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withoutZone = trimmed.split("%", 1)[0].trim();
  if (!withoutZone || isIP(withoutZone) === 0) return null;
  return withoutZone.toLowerCase();
}

export function getClientIp(
  headers: Headers,
  trustedProxyCount?: number,
): string | null {
  const trust = getTrustedProxyCount(trustedProxyCount);

  const xffValid: string[] = [];
  for (const part of (headers.get(HEADER_X_FORWARDED_FOR) ?? "").split(",")) {
    const ip = normalizeCandidate(part);
    if (ip) xffValid.push(ip);
  }
  const realIp = normalizeCandidate(headers.get(HEADER_X_REAL_IP));

  if (xffValid.length > 0 && (xffValid.length > trust || !realIp)) {
    return xffValid[Math.max(0, xffValid.length - 1 - trust)];
  }

  if (realIp) {
    if (xffValid.length > 0) {
      console.warn(
        `[get-client-ip] rantai XFF (${xffValid.length} IP valid) lebih pendek dari trust=${trust}; pakai x-real-ip. ` +
          `Kalau deploy di balik proxy ganda, set TRUSTED_PROXY_COUNT sesuai jumlah proxy.`,
      );
    }
    return realIp;
  }

  return null;
}
