export function isOwnerRole(role: unknown): boolean {
  return typeof role === "string" && role.toLowerCase() === "owner";
}

export function isAdminRole(role: unknown): boolean {
  if (typeof role !== "string") return false;
  const normalizedRole = role.toLowerCase();
  return normalizedRole === "admin" || normalizedRole === "owner";
}
