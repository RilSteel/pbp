import { describe, expect, it } from "vitest";
import { databaseHost, parseSetOwnerArgs } from "../../scripts/set-owner";

describe("set-owner bootstrap arguments", () => {
  it("accepts one email with an optional --yes flag", () => {
    expect(parseSetOwnerArgs(["owner@example.test"])).toEqual({ email: "owner@example.test", confirmed: false });
    expect(parseSetOwnerArgs(["--yes", "OWNER@EXAMPLE.TEST"])).toEqual({ email: "owner@example.test", confirmed: true });
  });

  const invalidArgs: Array<[string[]]> = [
    [[]],
    [["not-an-email"]],
    [["a@example.test", "b@example.test"]],
    [["--unknown", "a@example.test"]],
  ];

  it.each(invalidArgs)("rejects invalid arguments: %j", (args) => {
    expect(() => parseSetOwnerArgs(args)).toThrow();
  });

  it("returns only the database host without credentials", () => {
    const host = databaseHost("postgres://user:secret@db.example.test:5432/fragrance");
    expect(host).toBe("db.example.test:5432");
    expect(host).not.toContain("user");
    expect(host).not.toContain("secret");
  });
});
