import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";


function runSetupEnv(env: Record<string, string>): { ok: boolean; output: string } {
  try {
    const output = execFileSync(
      "npx",
      ["tsx", "tests/setup-env.ts"],
      {
        env: { ...process.env, ...env },
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    return { ok: true, output: String(output) };
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; message?: string };
    return {
      ok: false,
      output: String(err.stdout ?? "") + String(err.stderr ?? "") + String(err.message ?? ""),
    };
  }
}

const BAD_URL = "postgres://postgres:postgres@127.0.0.1:5433/fhreiz_dev";
const GOOD_URL = "postgres://postgres:postgres@127.0.0.1:5433/fhreiz_test";

describe("guard tests/setup-env.ts (Req 9.4)", () => {
  it("throw kalau TEST_DATABASE_URL menunjuk DB non-test", () => {
    const res = runSetupEnv({ TEST_DATABASE_URL: BAD_URL });
    expect(res.ok).toBe(false);
    expect(res.output).toContain("Refusing to run tests");
  });

  it("throw kalau DATABASE_URL (fallback .env) menunjuk DB non-test", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-probe-"));
    const script = path.join(dir, "probe.ts");
    fs.writeFileSync(
      script,
      `async function main(): Promise<void> {\n` +
        `  await import(${JSON.stringify(path.join(process.cwd(), "tests/setup-env.ts"))});\n` +
        `  console.log("SETUP-ENV-LOLOS");\n` +
        `}\nmain();\n`,
    );
    try {
      const output = execFileSync("npx", ["tsx", script], {
        env: {
          ...process.env,
          TEST_DATABASE_URL: "",
          DATABASE_URL: BAD_URL,
        },
        encoding: "utf8",
        cwd: dir,
        stdio: ["ignore", "pipe", "pipe"],
      });
      expect(`expected throw, got: ${output}`).toBe("unreachable");
    } catch (e) {
      const err = e as { stdout?: string; stderr?: string; message?: string };
      const output = String(err.stdout ?? "") + String(err.stderr ?? "") + String(err.message ?? "");
      expect(output).toContain("Refusing to run tests");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("lolos kalau TEST_DATABASE_URL menunjuk fhreiz_test", () => {
    const res = runSetupEnv({ TEST_DATABASE_URL: GOOD_URL });
    expect(res.ok).toBe(true);
  });
});
