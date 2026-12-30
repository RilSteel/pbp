import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Linter } from "eslint";


const RULE = {
  selector:
    "Program > ExpressionStatement > CallExpression[callee.name='fetch']",
  message: "fetch only in handlers/useEffect",
} as const;

function lint(code: string) {
  const linter = new Linter();
  return linter.verify(
    code,
    {
      languageOptions: { ecmaVersion: 2022, sourceType: "module" },
      rules: { "no-restricted-syntax": ["error", { ...RULE }] },
    },
  );
}

describe("aturan larangan fetch top-level (TASK-005)", () => {
  it("aturan ada di eslint.config.mjs (grep kontrak 5.0)", () => {
    const config = readFileSync(join(process.cwd(), "eslint.config.mjs"), "utf8");
    expect(config).toContain("CallExpression[callee.name='fetch']");
    expect(config).toContain("fetch only in handlers/useEffect");
  });

  it("merah: fetch(...) top-level ditolak", () => {
    const messages = lint(`fetch("https://x.test");`);
    expect(messages.length).toBeGreaterThan(0);
    expect(messages[0].message).toContain("fetch only in handlers/useEffect");
  });

  it("hijau: fetch di dalam handler route lolos", () => {
    const messages = lint(
      `export async function POST() { await fetch("https://x.test"); return Response.json({}); }`,
    );
    expect(messages).toEqual([]);
  });

  it("hijau: fetch di dalam useEffect lolos", () => {
    const messages = lint(
      `useEffect(() => { fetch("/api/cart").then((r) => r.json()); }, []);`,
    );
    expect(messages).toEqual([]);
  });
});
