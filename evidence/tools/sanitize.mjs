import { readFileSync, writeFileSync, lstatSync } from "node:fs";
import { TextDecoder } from "node:util";
import { parseStrictJson } from "./strict-json.mjs";

export const MAX_INPUT_BYTES = 1024 * 1024;
export const REDACTION_MARKER = "[REDACTED]";

const SENSITIVE_NAME = "(?:password|passwd|secret|token|authorization|cookie|set-cookie|api[_-]?key|private[_-]?key|client[_-]?secret|credential|session|access[_-]?token|refresh[_-]?token|database[_-]?url|connection[_-]?string|dsn)";
const SENSITIVE_KEY = new RegExp(SENSITIVE_NAME, "i");
function strictUtf8(bytes) {
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function redactString(value) {
  let output = value.replace(/([A-Za-z][A-Za-z0-9+.-]*:\/\/)([^/\s:@]+):([^@\s/]+)@/gi, `$1${REDACTION_MARKER}@`);
  output = output.replace(new RegExp(`([?&](?:${SENSITIVE_NAME})=)[^&\\s]*`, "gi"), `$1${REDACTION_MARKER}`);
  output = output.replace(new RegExp(`((?:${SENSITIVE_NAME})\\s*:\\s*)(?:Bearer\\s+)?[^,;\\r\\n]+`, "gi"), `$1${REDACTION_MARKER}`);
  output = output.replace(new RegExp(`((?:${SENSITIVE_NAME})\\s*=\\s*)(?:Bearer\\s+)?[^,;\\r\\n]+`, "gi"), `$1${REDACTION_MARKER}`);
  output = output.replace(new RegExp(`([\"']?${SENSITIVE_NAME}[\"']?\\s*:\\s*)(?:\"(?:\\\\.|[^\"\\\\])*\"|'[^'\\r\\n]*'|[^,;}\\s]+)`, "gi"), `$1\"${REDACTION_MARKER}\"`);
  output = output.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, REDACTION_MARKER);

  if (SENSITIVE_KEY.test(output)) return REDACTION_MARKER;
  return output;
}

function redactValue(value, key = "") {
  if (SENSITIVE_KEY.test(key)) return REDACTION_MARKER;
  if (typeof value === "string") return redactString(value);
  if (Array.isArray(value)) return value.map((item) => redactValue(item));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([childKey, childValue]) => [childKey, redactValue(childValue, childKey)]));
  }
  return value;
}

export function sanitizeJson(bytes) {
  if (bytes.byteLength > MAX_INPUT_BYTES) throw new Error("input exceeds sanitizer limit");
  const input = strictUtf8(bytes);
  let value;
  try {
    value = parseStrictJson(input);
  } catch {
    throw new Error("malformed JSON");
  }
  const output = redactValue(value);
  const encoded = Buffer.from(JSON.stringify(output), "utf8");
  return { bytes: encoded, redactionApplied: encoded.includes(Buffer.from(REDACTION_MARKER)) };
}

export function sanitizeText(bytes) {
  if (bytes.byteLength > MAX_INPUT_BYTES) throw new Error("input exceeds sanitizer limit");
  const input = strictUtf8(bytes);
  const withoutPrivateKey = input.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, REDACTION_MARKER);
  const output = withoutPrivateKey.split("\n").map(redactString).join("\n");
  const encoded = Buffer.from(output, "utf8");
  return { bytes: encoded, redactionApplied: encoded.includes(Buffer.from(REDACTION_MARKER)) };
}

function assertOutputIsNew(path) {
  try {
    const info = lstatSync(path);
    if (info.isSymbolicLink() || !info.isFile()) throw new Error("output path is not a new regular file");
    throw new Error("output already exists");
  } catch (error) {
    if (error?.code === "ENOENT") return;
    throw error;
  }
}

export function sanitizeFile({ inputPath, outputPath, format }) {
  const inputBytes = readFileSync(inputPath);
  const result = format === "json" ? sanitizeJson(inputBytes) : format === "text" ? sanitizeText(inputBytes) : (() => { throw new Error("unsupported format"); })();
  assertOutputIsNew(outputPath);
  writeFileSync(outputPath, result.bytes, { flag: "wx", mode: 0o600 });
  return { bytes: result.bytes.byteLength, redactionApplied: result.redactionApplied };
}

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--") || index + 1 >= argv.length) throw new Error("invalid sanitizer arguments");
    args[token.slice(2)] = argv[index + 1];
    index += 1;
  }
  return args;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (!args.input || !args.output || !args.format) throw new Error("--input, --output, and --format are required");
    const result = sanitizeFile({ inputPath: args.input, outputPath: args.output, format: args.format });
    process.stdout.write(`SANITIZER=PASS bytes=${result.bytes} redaction=${result.redactionApplied ? "applied" : "none"}\n`);
  } catch (error) {
    process.stderr.write(`SANITIZER=FAIL reason=${error instanceof Error ? error.message : "unknown"}\n`);
    process.exitCode = 43;
  }
}
