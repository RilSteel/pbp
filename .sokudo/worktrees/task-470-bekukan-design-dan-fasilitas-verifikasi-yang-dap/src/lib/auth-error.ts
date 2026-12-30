
import { RateLimitStoreError } from "@/lib/rate-limit";

export type AuthErrorCode =
  | "env_validation_failed"
  | "prisma_adapter_failed"
  | "rate_limit_store_failed"
  | "credentials_signin_failed"
  | "jwt_refresh_failed"
  | "google_config_mismatch"
  | "google_callback_failed"
  | "csrf_failed";

export type AuthErrorCodeFase1 = "rate_limit_store_failed" | "credentials_signin_failed" | "jwt_refresh_failed";

export function classifyAuthorizeError(e: unknown): Exclude<AuthErrorCodeFase1, "jwt_refresh_failed"> {
  if (e instanceof RateLimitStoreError) return "rate_limit_store_failed";
  return "credentials_signin_failed";
}

export function maskAuthErrorMessage(message: string): string {
  return message
    .slice(0, 500)
    .replace(/password\s*[:=]\s*\S+/gi, "password=***")
    .replace(/secret\s*[:=]\s*\S+/gi, "secret=***")
    .replace(/DATABASE_URL\s*=\s*\S+/g, "DATABASE_URL=***")
    .replace(/AUTH_SECRET\s*=\s*\S+/g, "AUTH_SECRET=***")
    .replace(/AUTH_GOOGLE_SECRET\s*=\s*\S+/g, "AUTH_GOOGLE_SECRET=***");
}
