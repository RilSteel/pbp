import { describe, expect, it } from "vitest";
import { isAdminRole, isOwnerRole } from "@/lib/roles";

describe("role helpers", () => {
  it.each(["admin", "ADMIN", "AdMiN", "owner", "OWNER", "OwNeR"])(
    "treats %s as an admin-capable role",
    (role) => {
      expect(isAdminRole(role)).toBe(true);
    },
  );

  it.each(["owner", "OWNER", "OwNeR"])("treats %s as owner", (role) => {
    expect(isOwnerRole(role)).toBe(true);
  });

  it.each([null, undefined, "", "user", "administrator", "owner-admin", 1, {}])(
    "fails closed for %j",
    (role) => {
      expect(isAdminRole(role)).toBe(false);
      expect(isOwnerRole(role)).toBe(false);
    },
  );
});
