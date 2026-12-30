import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { sanitizedGitText } from "../../scripts/capture-bootstrap.mjs";

const ROOT = resolve(new URL("../..", import.meta.url).pathname);
const TOOL = join(ROOT, "evidence/tools/sanitize.mjs");
const FIXTURES = join(ROOT, "evidence/fixtures/sanitizer");

function runSanitizer(input, output, format) {
  return spawnSync(process.execPath, [TOOL, "--input", input, "--output", output, "--format", format], {
    cwd: ROOT,
    encoding: "utf8",
  });
}

test("sanitizer-removes-canary", () => {
  const root = mkdtempSync(join(tmpdir(), "task-447-sanitizer-"));
  const output = join(root, "safe.json");
  const result = runSanitizer(join(FIXTURES, "remove-canary.json"), output, "json");
  assert.equal(result.status, 0, result.stderr);
  const content = readFileSync(output, "utf8");
  assert.doesNotMatch(content, /CANARY-TASK-447/);
  assert.match(content, /fixture-safe-value/);
  assert.match(content, /\[REDACTED\]/);
  assert.equal(statSync(output).mode & 0o077, 0);
  assert.match(result.stdout, /SANITIZER=PASS/);
});

test("sanitizer-fails-closed", () => {
  const root = mkdtempSync(join(tmpdir(), "task-447-sanitizer-"));
  const output = join(root, "must-not-exist.json");
  const result = runSanitizer(join(FIXTURES, "malformed.json"), output, "json");
  assert.equal(result.status, 43);
  assert.equal(statSync(output, { throwIfNoEntry: false }), undefined);
  assert.doesNotMatch(result.stdout + result.stderr, /CANARY|safe-value/);
});

test("sanitizer-rejects-ambiguous-json", () => {
  const root = mkdtempSync(join(tmpdir(), "task-447-sanitizer-"));
  const output = join(root, "must-not-exist.json");
  const duplicate = join(root, "duplicate.json");
  const float = join(root, "float.json");
  writeFileSync(duplicate, '{"key":1,"key":2}', { mode: 0o600 });
  writeFileSync(float, '{"key":1.5}', { mode: 0o600 });
  for (const input of [duplicate, float]) {
    const result = runSanitizer(input, output, "json");
    assert.equal(result.status, 43);
    assert.equal(statSync(output, { throwIfNoEntry: false }), undefined);
  }
});

test("sanitizer-preserves-safe-evidence", () => {
  const root = mkdtempSync(join(tmpdir(), "task-447-sanitizer-"));
  const output = join(root, "safe.json");
  const result = runSanitizer(join(FIXTURES, "safe.json"), output, "json");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(output, "utf8")), {
    safeAssertion: "fixture-safe-value",
    count: 2,
    nested: ["alpha", "beta"],
  });
  assert.match(result.stdout, /redaction=none/);
});

test("sanitizer-redacts-text headers and private keys", () => {
  const root = mkdtempSync(join(tmpdir(), "task-447-sanitizer-"));
  const input = join(root, "stream.txt");
  const output = join(root, "stream-safe.txt");
  writeFileSync(input, "Authorization: Bearer CANARY-TASK-447\nclient_secret=CANARY-TASK-447\n-----BEGIN PRIVATE KEY-----\nCANARY-TASK-447\n-----END PRIVATE KEY-----\n", { mode: 0o600 });
  const result = runSanitizer(input, output, "text");
  assert.equal(result.status, 0, result.stderr);
  const content = readFileSync(output, "utf8");
  assert.doesNotMatch(content, /CANARY-TASK-447/);
  assert.match(content, /\[REDACTED\]/);
});

test("sanitizer-redacts JSON diff, database URL, and cookie canaries from retained output and transcript", () => {
  const cases = [
    ["json-diff.txt", '+  "password": "CANARY-REVIEW-446"\n', "text"],
    ["database-url.txt", "DATABASE_URL=postgres://user:CANARY-REVIEW-446@example.test/db\n", "text"],
    ["cookie-header.txt", "Cookie: first=safe; second=CANARY-REVIEW-446\n", "text"],
  ];
  for (const [name, inputText, format] of cases) {
    const root = mkdtempSync(join(tmpdir(), "task-447-sanitizer-canary-"));
    const input = join(root, name);
    const output = join(root, `${name}.safe`);
    writeFileSync(input, inputText, { mode: 0o600 });
    const result = runSanitizer(input, output, format);
    assert.equal(result.status, 0, result.stderr);
    const retained = readFileSync(output, "utf8");
    assert.doesNotMatch(retained, /CANARY-REVIEW-446/);
    assert.doesNotMatch(result.stdout + result.stderr, /CANARY-REVIEW-446/);
    assert.match(retained, /\[REDACTED\]/);
  }
});

test("Git-diff sanitizer retains only sanitized bytes", () => {
  const result = sanitizedGitText(
    Buffer.from('+  "password": "CANARY-REVIEW-446"\n+  DATABASE_URL=postgres://user:CANARY-REVIEW-446@example.test/db\n+  Cookie: first=safe; second=CANARY-REVIEW-446\n', "utf8"),
    Buffer.alloc(0),
  );
  const retained = result.bytes.toString("utf8");
  assert.doesNotMatch(retained, /CANARY-REVIEW-446/);
  assert.match(retained, /\[REDACTED\]/);
  assert.equal(result.redactionApplied, true);
});
