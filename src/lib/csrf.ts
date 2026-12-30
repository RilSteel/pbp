import { NextRequest, NextResponse } from "next/server";
import { createLogger } from "@/lib/logger";

const csrfLogger = createLogger("auth");

export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function sameOriginGuard(request: NextRequest): NextResponse | null {
  if (isSameOrigin(request)) return null;
  csrfLogger.warn("[auth][error]", {
    code: "csrf_failed",
    route: request.nextUrl.pathname,
  });
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
