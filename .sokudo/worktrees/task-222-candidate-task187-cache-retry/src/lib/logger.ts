import * as Sentry from "@sentry/nextjs";


export type LogContext = Record<string, unknown>;

type Logger = {
  debug(message: string, ctx?: LogContext): void;
  info(message: string, ctx?: LogContext): void;
  warn(message: string, ctx?: LogContext): void;
  error(message: string, ctx?: LogContext): void;
};

export function createLogger(scope: string): Logger {
  function write(level: "debug" | "info" | "warn" | "error", message: string, ctx?: LogContext) {
    const line = JSON.stringify({
      ts: new Date().toISOString(),
      level,
      scope,
      message,
      ...ctx,
    });

    switch (level) {
      case "error":
        console.error(line);
        break;
      case "warn":
        console.warn(line);
        break;
      case "debug":
        console.debug(line);
        break;
      default:
        console.log(line);
    }

    if (level === "error" && process.env.SENTRY_DSN) {
      const error = ctx?.error instanceof Error ? ctx.error : undefined;
      const extras = error ? { ...ctx, error: undefined } : ctx;
      if (error) {
        Sentry.captureException(error, { extra: extras });
      } else {
        Sentry.captureMessage(message, { extra: extras, level: "error" });
      }
    }
  }

  return {
    debug: (m, c) => write("debug", m, c),
    info: (m, c) => write("info", m, c),
    warn: (m, c) => write("warn", m, c),
    error: (m, c) => write("error", m, c),
  };
}
