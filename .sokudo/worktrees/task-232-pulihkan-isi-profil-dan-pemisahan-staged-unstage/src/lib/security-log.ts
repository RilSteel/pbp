import * as Sentry from "@sentry/nextjs";
import { createLogger } from "@/lib/logger";

export function logSecurityEvent(
  category: string,
  message: string,
  ctx?: Record<string, unknown>
): void {
  const logger = createLogger(`security/${category}`);
  logger.warn(message, ctx);
  if (process.env.SENTRY_DSN) {
    Sentry.captureMessage(`[SECURITY:${category}] ${message}`, {
      extra: ctx,
      level: "warning",
    });
  }
}
