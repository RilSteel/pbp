export type IdempotencyErrorCode =
  | "MISSING_KEY"
  | "OWNERSHIP"
  | "IN_PROGRESS"
  | "EXPIRED"
  | "CONFLICT";

export class IdempotencyError extends Error {
  readonly code: IdempotencyErrorCode;
  readonly retryAfterSeconds?: number;

  constructor(
    code: IdempotencyErrorCode,
    message: string,
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "IdempotencyError";
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function idempotencyStatusFor(code: IdempotencyErrorCode): number {
  switch (code) {
    case "MISSING_KEY":
      return 400;
    case "OWNERSHIP":
    case "IN_PROGRESS":
    case "CONFLICT":
      return 409;
    case "EXPIRED":
      return 422;
  }
}
