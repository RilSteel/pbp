export function normalizeSessionVersion(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function isSessionVersionValid(tokenVersion: unknown, dbVersion: unknown): boolean {
  return normalizeSessionVersion(tokenVersion) >= normalizeSessionVersion(dbVersion);
}
