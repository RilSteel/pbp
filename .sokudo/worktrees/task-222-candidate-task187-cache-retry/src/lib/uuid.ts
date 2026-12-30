import { randomBytes } from "node:crypto";

export function generateId(): string {
  const ru = globalThis.crypto?.randomUUID;
  if (typeof ru === "function") return ru.call(globalThis.crypto);
  return randomBytes(16).toString("hex");
}
