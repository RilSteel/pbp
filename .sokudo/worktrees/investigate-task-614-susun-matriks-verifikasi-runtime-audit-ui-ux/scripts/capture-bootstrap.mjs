import { createHash, randomBytes } from "node:crypto";
import { closeSync, fstatSync, mkdirSync, readFileSync, lstatSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sanitizeText } from "../evidence/tools/sanitize.mjs";
import { BOOTSTRAP_OPERATION, POLICY_BUNDLE_FILES, validatePolicyApproval } from "../evidence/tools/policy-gate.mjs";

const SCRIPT_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const MAX_OUTPUT_BYTES = 1024 * 1024;
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const SENSITIVE_PATH = /(?:^|\/)(?:\.env(?:\..*)?|\.npmrc|.*\.pem|.*\.key|.*credential.*|.*cookie.*|.*session.*|.*secret.*|.*token.*)$/i;
const FACILITY_FILES = POLICY_BUNDLE_FILES;

function fail(message) {
  throw new Error(message);
}

function parseArgs(argv) {
  const args = { paths: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) fail("invalid capture arguments");
    const key = token.slice(2);
    if (key === "path") {
      const value = argv[index + 1];
      if (!value) fail("--path requires a value");
      args.paths.push(value);
    } else {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) fail(`${token} requires a value`);
      args[key] = value;
    }
    index += 1;
  }
  return args;
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function safeRepoPath(repoRoot, candidate) {
  if (!candidate || candidate.includes("\\") || candidate.startsWith("/") || /[\u0000-\u001f\u007f]/.test(candidate)) {
    fail("allowlisted path is not a safe repository-relative path");
  }
  const normalized = candidate.split("/");
  if (normalized.some((part) => part === "" || part === "." || part === "..")) {
    fail("allowlisted path contains traversal");
  }
  if (SENSITIVE_PATH.test(candidate)) fail("sensitive path is not allowlisted");
  const absolute = resolve(repoRoot, candidate);
  const rel = relative(repoRoot, absolute);
  if (rel.startsWith("..") || rel.includes("\\")) fail("allowlisted path escapes repository");
  let current = repoRoot;
  for (const part of normalized) {
    current = join(current, part);
    const info = lstatSync(current);
    if (info.isSymbolicLink()) fail("symlink allowlisted path is not safe");
  }
  if (!lstatSync(absolute).isFile()) fail("allowlisted path must name one regular file");
  return candidate;
}

function assertRootStable(rootPath, rootFd, rootStat) {
  const current = statSync(rootPath);
  const pinned = fstatSync(rootFd);
  if (current.dev !== rootStat.dev || current.ino !== rootStat.ino || pinned.dev !== rootStat.dev || pinned.ino !== rootStat.ino) {
    fail("ARTIFACT_ROOT changed during capture");
  }
}

function safeArgv(argv) {
  return argv.map((token) => token.replace(/[\u0000-\u001f\u007f]/g, (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`));
}

function writeExclusive(path, bytes) {
  writeFileSync(path, bytes, { flag: "wx", mode: 0o600 });
}

export function sanitizedGitText(stdout, stderr) {
  const initiallySanitized = sanitizeText(Buffer.concat([stdout, stderr]));
  const text = initiallySanitized.bytes.toString("utf8");
  const sanitized = text.split("\0").map((record) => {
    if (/^(?:\?\?|!!)\s/.test(record)) return `${record.slice(0, 3)}[REDACTED_PATH]`;
    return record.split("\n").map((line) => {
      const match = line.match(/^(..\s+)?(.+)$/);
      if (match && SENSITIVE_PATH.test(match[2])) return `${match[1] ?? ""}[REDACTED_PATH]`;
      return line;
    }).join("\n");
  }).join("\0");
  return sanitizeText(Buffer.from(sanitized, "utf8"));
}

function runGit(repoRoot, captureDir, name, args, expectedExit = 0) {
  const result = spawnSync("git", args, {
    cwd: repoRoot,
    encoding: "buffer",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: MAX_OUTPUT_BYTES,
  });
  if (result.error) fail(`${name} producer could not start`);
  const stdout = result.stdout ?? Buffer.alloc(0);
  const stderr = result.stderr ?? Buffer.alloc(0);
  if (stdout.byteLength + stderr.byteLength > MAX_OUTPUT_BYTES) fail(`${name} output exceeded limit`);
  const exitCode = result.status ?? 128;
  if (exitCode !== expectedExit || result.signal) {
    fail(`${name} producer failed; retained output rejected`);
  }
  const sanitized = sanitizedGitText(stdout, stderr);
  writeExclusive(join(captureDir, `${name}.txt`), sanitized.bytes);
  return {
    name,
    argv: safeArgv(["git", ...args]),
    producerExit: exitCode,
    sanitizerExit: 0,
    signal: result.signal ?? null,
    rawOutputSha256: sha256(Buffer.concat([stdout, stderr])),
  };
}

function inventoryFromStatus(statusText) {
  return statusText.split("\0").filter(Boolean).map((line) => {
    const status = line.slice(0, 2);
    const path = line.slice(3);
    if (path === "[REDACTED_PATH]" || SENSITIVE_PATH.test(path)) return { status, path: "[REDACTED_PATH]", classification: "EXCLUDED_SENSITIVE" };
    return { status, path, classification: "METADATA_ONLY" };
  });
}

function facilityIdentity(repoRoot) {
  return FACILITY_FILES.map((path) => {
    const safePath = safeRepoPath(repoRoot, path);
    const bytes = readFileSync(resolve(repoRoot, safePath));
    return { path: safePath, sizeBytes: bytes.byteLength, sha256: sha256(bytes) };
  });
}

function inputIdentity(repoRoot, paths) {
  return paths.map((path) => {
    const safePath = safeRepoPath(repoRoot, path);
    const bytes = readFileSync(resolve(repoRoot, safePath));
    return { path: safePath, sizeBytes: bytes.byteLength, sha256: sha256(bytes) };
  });
}

function captureId(value) {
  if (value !== undefined) {
    if (!SAFE_ID.test(value)) fail("capture ID is unsafe");
    return value;
  }
  return `bootstrap-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${randomBytes(6).toString("hex")}`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const runnerRoot = resolve(SCRIPT_ROOT);
  const repoRoot = resolve(args["repo-root"] ?? runnerRoot);
  const artifactRoot = args["artifact-root"] ?? process.env.ARTIFACT_ROOT;
  const approval = args.approval;
  const incidentOwner = args["incident-owner"];
  if (!artifactRoot || !approval || !incidentOwner) fail("--artifact-root/ARTIFACT_ROOT, --approval, and --incident-owner are required");
  if (args.paths.length === 0) fail("at least one explicit --path allowlist entry is required");
  if (realpathSync(repoRoot) !== realpathSync(runnerRoot)) fail("--repo-root must be the checkout that loaded this runner");

  const requestedPaths = [...new Set(args.paths)];

  const policy = validatePolicyApproval({
    repoRoot: runnerRoot,
    artifactRoot,
    approvalPath: resolve(approval),
    allowlistedPaths: requestedPaths,
    operation: BOOTSTRAP_OPERATION,
    incidentOwner,
  });
  const allowlistedPaths = requestedPaths.map((path) => safeRepoPath(runnerRoot, path));
  const id = captureId(args["capture-id"]);
  const captureDir = join(policy.artifactRoot, `.tmp-${id}-${randomBytes(4).toString("hex")}`);
  const finalCaptureDir = join(policy.artifactRoot, id);
  assertRootStable(policy.artifactRoot, policy.artifactRootFd, policy.artifactRootStat);
  if (lstatSync(policy.artifactRoot).isSymbolicLink()) fail("ARTIFACT_ROOT must not become a symlink");
  mkdirSync(captureDir, { mode: 0o700 });
  const onSignal = () => {
    rmSync(captureDir, { recursive: true, force: true });
    closeSync(policy.artifactRootFd);
    process.exit(130);
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  try {
    const startedAt = new Date().toISOString();
    const facilityBefore = facilityIdentity(runnerRoot);
    const inputBefore = inputIdentity(runnerRoot, allowlistedPaths);
    const beforeHead = runGit(repoRoot, captureDir, "head-before", ["rev-parse", "HEAD"]);
    const beforeBranch = runGit(repoRoot, captureDir, "branch-before", ["branch", "--show-current"]);
    const gitVersion = runGit(repoRoot, captureDir, "git-version", ["--version"]);
    const status = runGit(repoRoot, captureDir, "status", ["status", "--short", "--untracked-files=all", "-z"]);
    const log = runGit(repoRoot, captureDir, "log", ["log", "-3", "--oneline"]);
    const diff = runGit(repoRoot, captureDir, "diff", ["--literal-pathspecs", "diff", "--no-ext-diff", "--no-textconv", "--", ...allowlistedPaths]);
    const cachedDiff = runGit(repoRoot, captureDir, "diff-cached", ["--literal-pathspecs", "diff", "--cached", "--no-ext-diff", "--no-textconv", "--", ...allowlistedPaths]);
    assertRootStable(policy.artifactRoot, policy.artifactRootFd, policy.artifactRootStat);
    const afterHead = runGit(repoRoot, captureDir, "head-after", ["rev-parse", "HEAD"]);
    const afterBranch = runGit(repoRoot, captureDir, "branch-after", ["branch", "--show-current"]);
    const statusAfter = runGit(repoRoot, captureDir, "status-after", ["status", "--short", "--untracked-files=all", "-z"]);
    const diffAfter = runGit(repoRoot, captureDir, "diff-after", ["--literal-pathspecs", "diff", "--no-ext-diff", "--no-textconv", "--", ...allowlistedPaths]);
    const cachedDiffAfter = runGit(repoRoot, captureDir, "diff-cached-after", ["--literal-pathspecs", "diff", "--cached", "--no-ext-diff", "--no-textconv", "--", ...allowlistedPaths]);
    const headBefore = readFileSync(join(captureDir, "head-before.txt"), "utf8").trim();
    const headAfter = readFileSync(join(captureDir, "head-after.txt"), "utf8").trim();
    const branchBefore = readFileSync(join(captureDir, "branch-before.txt"), "utf8").trim();
    const branchAfter = readFileSync(join(captureDir, "branch-after.txt"), "utf8").trim();
    const facilityAfter = facilityIdentity(runnerRoot);
    const inputAfter = inputIdentity(runnerRoot, allowlistedPaths);
    if (headBefore !== headAfter || branchBefore !== branchAfter) fail("workspace identity changed during capture; repeat with a new ID");
    if (JSON.stringify(facilityBefore) !== JSON.stringify(facilityAfter)) fail("evidence facility changed during capture; repeat with a new ID");
    if (JSON.stringify(inputBefore) !== JSON.stringify(inputAfter)) fail("allowlisted input bytes changed during capture; repeat with a new ID");
    if (status.rawOutputSha256 !== statusAfter.rawOutputSha256 || diff.rawOutputSha256 !== diffAfter.rawOutputSha256 || cachedDiff.rawOutputSha256 !== cachedDiffAfter.rawOutputSha256) {
      fail("working tree identity changed during capture; repeat with a new ID");
    }

    const statusText = readFileSync(join(captureDir, "status.txt"), "utf8");
    const baseline = {
      schemaVersion: "FF-BOOTSTRAP-1",
      captureId: id,
      startedAtUtc: startedAt,
      finishedAtUtc: new Date().toISOString(),
      policy: {
        status: policy.status,
        reviewerId: policy.reviewerId,
        approvedAtUtc: policy.approvedAtUtc,
        policyBundleHash: policy.policyBundleHash,
      },
      source: {
        repoName: basename(repoRoot),
        head: headBefore,
        branch: branchBefore,
        facility: facilityAfter,
        runnerRoot,
      },
      runtime: { node: process.version, platform: process.platform, arch: process.arch },
      allowlist: allowlistedPaths,
      inputIdentity: inputAfter,
      inventory: inventoryFromStatus(statusText),
      commands: [beforeHead, beforeBranch, gitVersion, status, log, diff, cachedDiff, afterHead, afterBranch, statusAfter, diffAfter, cachedDiffAfter],
      outputs: ["head-before.txt", "branch-before.txt", "git-version.txt", "status.txt", "log.txt", "diff.txt", "diff-cached.txt", "head-after.txt", "branch-after.txt", "status-after.txt", "diff-after.txt", "diff-cached-after.txt"],
    };
    writeExclusive(join(captureDir, "baseline.json"), Buffer.from(`${JSON.stringify(baseline, null, 2)}\n`, "utf8"));
    assertRootStable(policy.artifactRoot, policy.artifactRootFd, policy.artifactRootStat);
    renameSync(captureDir, finalCaptureDir);
    process.stdout.write(`BOOTSTRAP_CAPTURE=PASS captureId=${id} head=${headBefore}\n`);
  } catch (error) {
    rmSync(captureDir, { recursive: true, force: true });
    throw error;
  } finally {
    process.off("SIGINT", onSignal);
    process.off("SIGTERM", onSignal);
    closeSync(policy.artifactRootFd);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`BOOTSTRAP_CAPTURE=HOLD reason=${error instanceof Error ? error.message : "unknown"}\n`);
    process.exitCode = 44;
  }
}
