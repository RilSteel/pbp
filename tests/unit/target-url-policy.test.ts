import { describe, expect, it } from "vitest";
import {
  validateTargetUrl,
  type TargetUrlProfile,
} from "../helpers/target-url-policy";

const profiles = [
  { profile: "non-destructive", database: "fragrance_test", criterion: 1 },
  { profile: "destructive-ci", database: "fragrance_ci_test", criterion: 2 },
] as const;

function expectRejected(input: string, profile: TargetUrlProfile): void {
  const result = validateTargetUrl(input, profile);
  expect(result.accepted).toBe(false);
  if (result.accepted) throw new Error("Expected rejection.");
  expect(result.reason.length).toBeGreaterThan(0);
  expect(result.reason.length).toBeLessThan(100);
  expect([
    "Unknown target profile.",
    "Invalid PostgreSQL URL.",
    "PostgreSQL protocol required.",
    "Target is not approved for this profile.",
  ]).toContain(result.reason);
  for (const secret of [input, "user", "dummy", "d%75mmy", "alias", "du@mmy", "du:mmy", "usér", "dümmy"]) {
    if (secret) expect(result.reason).not.toContain(secret);
  }
}

describe.each(profiles)("target URL policy: $profile", ({ profile, database, criterion }) => {
  const target = `postgres://user:dummy@127.0.0.1:5544/${database}`;

  it.each([
    ["postgres", ""],
    ["postgres", "?schema=public"],
    ["postgresql", ""],
    ["postgresql", "?schema=public"],
  ])(`M${criterion}: accepts the approved target (%s, %s)`, (protocol, query) => {
    const input = `${protocol}://user:dummy@127.0.0.1:5544/${database}${query}`;
    expect(validateTargetUrl(input, profile)).toEqual({ accepted: true });
  });

  it.each([
    [5432, "fragrance_test"],
    [5432, "fragrance_ci_test"],
    [5432, "other"],
    [5433, "fragrance_test"],
    [5433, "fragrance_ci_test"],
    [5433, "other"],
  ])("M4: rejects port %s with database %s", (port, name) => {
    expectRejected(`postgres://user:dummy@127.0.0.1:${port}/${name}`, profile);
  });

  it("M5: rejects fragrance_dev", () => {
    expectRejected("postgres://user:dummy@127.0.0.1:5544/fragrance_dev", profile);
  });

  it.each([
    "fhreiz_test",
    "fragrance_test_copy",
    "other_fragrance_test",
    `${database}/`,
    `other/../${database}`,
    database.replace("fragrance", "%66ragrance"),
    database.toUpperCase(),
  ])("M6: rejects a non-exact database path (%s)", (name) => {
    expectRejected(`postgres://user:dummy@127.0.0.1:5544/${name}`, profile);
  });

  it.each([
    "postgres://fragrance_test:dummy@127.0.0.1:5544/other",
    "postgres://user:dummy_fragrance_test@127.0.0.1:5544/other",
    "postgres://user:dummy@127.0.0.1:5544/other?database=fragrance_test",
    "postgres://user:dummy@127.0.0.1:5544/other#fragrance_test",
    `${target}#fragrance_test`,
    `${target}#`,
    `${target}?schema=public#fragrance_test`,
    `${target}?schema=public#`,
  ])("M7: rejects credential/query/fragment decoys (%#)", (input) => {
    expectRejected(input, profile);
  });

  it.each([
    "localhost",
    "db.example.invalid",
    "[::1]",
    "[::ffff:127.0.0.1]",
    "127.1",
    "2130706433",
    "0x7f000001",
    "127.0.0.1.example.invalid",
  ])("M8: rejects an unapproved host (%s)", (host) => {
    expectRejected(`postgres://user:dummy@${host}:5544/${database}`, profile);
  });

  it.each(["", ":", ":0", ":05544"])("M9: requires literal explicit port 5544 (%s)", (port) => {
    expectRejected(`postgres://user:dummy@127.0.0.1${port}/${database}`, profile);
  });

  it.each([
    `http://user:dummy@127.0.0.1:5544/${database}`,
    `https://user:dummy@127.0.0.1:5544/${database}`,
    `mysql://user:dummy@127.0.0.1:5544/${database}`,
    `file://user:dummy@127.0.0.1:5544/${database}`,
    `prisma+postgres://user:dummy@127.0.0.1:5544/${database}`,
    `postgres:127.0.0.1:5544/${database}`,
    `user:dummy@127.0.0.1:5544/${database}`,
    "",
    "not a URL",
  ])("M10: rejects a wrong protocol or non-URL (%#)", (input) => {
    expectRejected(input, profile);
  });

  it.each([
    "host=db.example.invalid",
    "port=5432",
    "database=fragrance_dev",
    "dbname=fragrance_dev",
    "hostaddr=192.0.2.1",
    "service=dummy",
    "options=dummy",
    "schema=public&host=db.example.invalid",
    "%68ost=db.example.invalid",
    "target_session_attrs=read-write",
  ])("M11: rejects target override parameters (%s)", (query) => {
    expectRejected(`${target}?${query}`, profile);
  });

  it.each(["postgres", "postgresql"])(
    "M11: rejects query overrides before a decoy database path (%s)",
    (protocol) => {
      expectRejected(
        `${protocol}://user:dummy@127.0.0.1:5544?host=db.example.invalid&port=5432&x=@127.0.0.1:5544/${database}`,
        profile,
      );
    },
  );

  it.each([
    "?sslmode=disable",
    "?schema=private",
    "?schema=",
    "?schema=public&schema=public",
    "?schema=public&",
    "?%73chema=public",
    "?schema=%70ublic",
    "?",
    "?schema=PUBLIC",
    "?SCHEMA=public",
  ])("M12: rejects every query except literal schema=public (%s)", (query) => {
    expectRejected(`${target}${query}`, profile);
  });

  it.each(["postgres", "postgresql"])(
    "M12: rejects a query containing a decoy authority and path (%s)",
    (protocol) => {
      expectRejected(
        `${protocol}://user:dummy@127.0.0.1:5544?schema=public&x=@127.0.0.1:5544/${database}`,
        profile,
      );
    },
  );

  it.each([
    "postgres://user:dummy@[invalid",
    `https://user:dummy@127.0.0.1:5544/${database}`,
    `postgres://user:dummy@127.0.0.1:5432/${database}`,
    "postgres://user:dummy@127.0.0.1:5544/other",
    `${target}?host=db.example.invalid`,
    `${target}#`,
    "postgres://user:d%75mmy@127.0.0.1:5544/other",
  ])("M13: returns a short rejection without fixture credentials (%#)", (input) => {
    expectRejected(input, profile);
  });

  it.each([` ${target}`, `${target}\n`, target.replace("127.0.0.1", "127.0.\t0.1")])(
    "M10: rejects whitespace that URL parsing could normalize (%#)",
    (input) => expectRejected(input, profile),
  );

  describe.each(["postgres", "postgresql"])("WHATWG regressions: %s", (protocol) => {
    const authority = `${protocol}://user:dummy@127.0.0.1:5544`;
    const approved = `${authority}/${database}`;

    it.each(["fragrance_test", "fragrance_ci_test"])(
      "R1: rejects a query before a decoy path (%s)",
      (decoy) => expectRejected(`${authority}?x=/${decoy}`, profile),
    );

    it.each(["fragrance_test", "fragrance_ci_test"])(
      "R2: rejects host and port overrides before a decoy path (%s)",
      (decoy) => expectRejected(
        `${authority}?host=db.example.invalid&port=5432&x=@127.0.0.1:5544/${decoy}`,
        profile,
      ),
    );

    it("R3: rejects @ in a query after a valid authority and path", () => {
      expectRejected(`${approved}?x=@127.0.0.1:5544`, profile);
    });

    it.each(["fragrance_test", "fragrance_ci_test"])(
      "R4: rejects a fragment before a decoy path (%s)",
      (decoy) => expectRejected(`${authority}#/${decoy}`, profile),
    );

    it.each(["#", "#fragment"])("R5: rejects a fragment after the path (%s)", (fragment) => {
      expectRejected(`${approved}${fragment}`, profile);
    });

    it.each(["host=db.example.invalid", "port=5432"])(
      "R6: rejects schema=public followed by another parameter (%s)",
      (parameter) => expectRejected(`${approved}?schema=public&${parameter}`, profile),
    );

    it("R7: rejects schema=public without a database path", () => {
      expectRejected(`${authority}?schema=public`, profile);
    });

    it.each([
      "user@alias:dummy@",
      "user:du@mmy@",
      "user:du:mmy@",
      "usér:dummy@",
      "user:dümmy@",
      "user:@",
      "@",
      ":@",
    ])("R8: rejects credentials normalized by the authority parser (%#)", (credentials) => {
      expectRejected(`${protocol}://${credentials}127.0.0.1:5544/${database}`, profile);
    });

    it.each([
      "",
      "user@",
      ":dummy@",
      "user:d%75mmy@",
      "user%40alias:du%3Ammy@",
      "us%C3%A9r:d%C3%BCmmy@",
    ])("R9: accepts credentials preserved by the authority parser (%#)", (credentials) => {
      expect(validateTargetUrl(
        `${protocol}://${credentials}127.0.0.1:5544/${database}?schema=public`,
        profile,
      )).toEqual({ accepted: true });
    });
  });
});

it("M3: destructive CI rejects the non-destructive acceptance database", () => {
  expectRejected("postgres://user:dummy@127.0.0.1:5544/fragrance_test", "destructive-ci");
});

it("M1: non-destructive rejects the destructive CI database", () => {
  expectRejected("postgres://user:dummy@127.0.0.1:5544/fragrance_ci_test", "non-destructive");
});

it("M13: rejects an unknown runtime profile without exposing credentials", () => {
  expectRejected("postgres://user:dummy@127.0.0.1:5544/fragrance_test", "CI" as TargetUrlProfile);
});
