import { createHash } from "node:crypto";
import { closeSync, fstatSync, lstatSync, openSync, readFileSync, realpathSync } from "node:fs";
import { constants as fsConstants } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

export const POLICY_BUNDLE_FILES = Object.freeze([
  "evidence/README.md",
  "evidence/policy.md",
  "evidence/approval-hash-policy.md",
  "evidence/verification/sanitizer.md",
  "evidence/tools/policy-gate.mjs",
  "evidence/tools/sanitize.mjs",
  "evidence/tools/strict-json.mjs",
  "evidence/fixtures/sanitizer/remove-canary.json",
  "evidence/fixtures/sanitizer/safe.json",
  "evidence/fixtures/sanitizer/malformed.json",
  "scripts/evidence-policy-gate.mjs",
  "scripts/capture-bootstrap.mjs",
]);

const APPROVAL_VERSION = "FF-POLICY-APPROVAL-1";
const APPROVAL_STATUS = "APPROVED";
const PACKAGE_HASH_RE = /^sha256:package:[0-9a-f]{64}$/;
const UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
export const BOOTSTRAP_OPERATION = "TASK-446.bootstrap-git-baseline";
export const RETENTION_BINDING = Object.freeze({
  rawTemporaryMaxDays: 7,
  retainedMinimumDays: 90,
});

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function stringEnd(input, start) {
  let index = start + 1;
  while (index < input.length) {
    if (input[index] === "\\") {
      index += 2;
      continue;
    }
    if (input[index] === '"') return index + 1;
    index += 1;
  }
  throw new Error("approval contains an unterminated string");
}

function rejectDuplicateKeys(input) {
  let index = 0;
  const skipWhitespace = () => {
    while (/\s/.test(input[index] ?? "")) index += 1;
  };
  const parseValue = () => {
    skipWhitespace();
    const token = input[index];
    if (token === '"') {
      index = stringEnd(input, index);
      return;
    }
    if (token === "{") {
      index += 1;
      skipWhitespace();
      const keys = new Set();
      if (input[index] === "}") {
        index += 1;
        return;
      }
      while (index < input.length) {
        skipWhitespace();
        if (input[index] !== '"') throw new Error("approval object key is invalid");
        const end = stringEnd(input, index);
        const key = JSON.parse(input.slice(index, end));
        if (keys.has(key)) throw new Error("approval contains duplicate object key");
        keys.add(key);
        index = end;
        skipWhitespace();
        if (input[index] !== ":") throw new Error("approval object separator is invalid");
        index += 1;
        parseValue();
        skipWhitespace();
        if (input[index] === "}") {
          index += 1;
          return;
        }
        if (input[index] !== ",") throw new Error("approval object delimiter is invalid");
        index += 1;
      }
      throw new Error("approval object is unterminated");
    }
    if (token === "[") {
      index += 1;
      skipWhitespace();
      if (input[index] === "]") {
        index += 1;
        return;
      }
      while (index < input.length) {
        parseValue();
        skipWhitespace();
        if (input[index] === "]") {
          index += 1;
          return;
        }
        if (input[index] !== ",") throw new Error("approval array delimiter is invalid");
        index += 1;
      }
      throw new Error("approval array is unterminated");
    }
    const start = index;
    while (index < input.length && !/[\s,\]}]/.test(input[index])) index += 1;
    if (start === index) throw new Error("approval value is invalid");
  };
  parseValue();
  skipWhitespace();
  if (index !== input.length) throw new Error("approval has trailing data");
}

function safeRelativePath(path) {
  if (path.includes("\\") || path.startsWith("/") || path.includes("\0")) {
    throw new Error("unsafe relative path");
  }
  const parts = path.split("/");
  if (parts.some((part) => part === "" || part === "." || part === "..")) {
    throw new Error("unsafe relative path");
  }
  return path;
}

function canonicalAllowlist(paths) {
  if (!Array.isArray(paths) || paths.length === 0) throw new Error("approval allowlist is required");
  const canonical = paths.map((path) => safeRelativePath(path));
  return [...new Set(canonical)].sort();
}

function expectedBinding({ artifactRoot, allowlistedPaths, operation, incidentOwner }) {
  if (operation !== BOOTSTRAP_OPERATION) throw new Error("approval operation mismatch");
  if (typeof incidentOwner !== "string" || !/^[A-Za-z0-9._-]{1,128}$/.test(incidentOwner)) {
    throw new Error("incident owner is unsafe");
  }
  return {
    artifactRoot,
    allowlistedPaths: canonicalAllowlist(allowlistedPaths),
    operation,
    retention: RETENTION_BINDING,
    incidentOwner,
  };
}

function canonicalApprovalBinding(binding) {
  if (!binding || typeof binding !== "object" || Array.isArray(binding)) {
    throw new Error("approval capture binding is invalid");
  }
  const keys = Object.keys(binding).sort();
  if (keys.join(",") !== "allowlistedPaths,artifactRoot,incidentOwner,operation,retention") {
    throw new Error("approval capture binding keys are invalid");
  }
  if (!binding.retention || typeof binding.retention !== "object" || Array.isArray(binding.retention)) {
    throw new Error("approval retention binding is invalid");
  }
  return {
    artifactRoot: binding.artifactRoot,
    allowlistedPaths: canonicalAllowlist(binding.allowlistedPaths),
    operation: binding.operation,
    retention: {
      rawTemporaryMaxDays: binding.retention.rawTemporaryMaxDays,
      retainedMinimumDays: binding.retention.retainedMinimumDays,
    },
    incidentOwner: binding.incidentOwner,
  };
}

function assertOwnedPrivateFile(info, label) {
  if (!info.isFile()) throw new Error(`${label} is not a regular file`);
  if ((info.mode & 0o077) !== 0) throw new Error(`${label} permissions are too broad`);
  if (typeof process.getuid === "function" && info.uid !== process.getuid()) {
    throw new Error(`${label} owner mismatch`);
  }
  return info;
}

function openPrivateFile(path, label) {
  const fd = openSync(path, fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0));
  const info = assertOwnedPrivateFile(fstatSync(fd), label);
  return { fd, info };
}

function assertArtifactRoot(rootPath, repoRoot) {
  if (!isAbsolute(rootPath)) throw new Error("ARTIFACT_ROOT must be absolute");
  const resolvedRoot = realpathSync(rootPath);
  const rootInfo = lstatSync(resolvedRoot);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    throw new Error("ARTIFACT_ROOT must resolve to a directory");
  }
  if ((rootInfo.mode & 0o077) !== 0) {
    throw new Error("ARTIFACT_ROOT must have mode 0700 or stricter");
  }
  if (typeof process.getuid === "function" && rootInfo.uid !== process.getuid()) {
    throw new Error("ARTIFACT_ROOT owner mismatch");
  }

  const repo = realpathSync(repoRoot);
  const outsideRepo = relative(repo, resolvedRoot);
  if (outsideRepo === "" || (!outsideRepo.startsWith("..") && !isAbsolute(outsideRepo))) {
    throw new Error("ARTIFACT_ROOT must be outside the source checkout");
  }

  const rootFd = openSync(resolvedRoot, fsConstants.O_RDONLY | (fsConstants.O_DIRECTORY ?? 0) | (fsConstants.O_NOFOLLOW ?? 0));
  const rootStat = fstatSync(rootFd);
  return { path: resolvedRoot, fd: rootFd, stat: rootStat };
}

export function computePolicyBundle(repoRoot) {
  const entries = POLICY_BUNDLE_FILES.map((relativePath) => {
    const safePath = safeRelativePath(relativePath);
    const absolutePath = resolve(repoRoot, safePath);
    const info = lstatSync(absolutePath);
    if (!info.isFile() || info.isSymbolicLink()) throw new Error(`policy bundle member is not a regular file: ${safePath}`);
    const bytes = readFileSync(absolutePath);
    return {
      path: safePath,
      sizeBytes: bytes.byteLength,
      sha256: sha256(bytes),
    };
  });
  const indexBytes = Buffer.from(
    entries.map((entry) => `${entry.path}\0${entry.sizeBytes}\0${entry.sha256}\n`).join(""),
    "utf8",
  );
  return {
    entries,
    hash: `sha256:package:${sha256(indexBytes)}`,
  };
}

export function validatePolicyApproval({ repoRoot, artifactRoot, approvalPath, allowlistedPaths, operation, incidentOwner }) {
  const resolvedRepo = realpathSync(repoRoot);
  const root = assertArtifactRoot(artifactRoot, resolvedRepo);
  let handedOffRoot = false;
  try {
    const binding = expectedBinding({
      artifactRoot: root.path,
      allowlistedPaths,
      operation,
      incidentOwner,
    });
    const resolvedApproval = realpathSync(approvalPath);
    const approvalRelation = relative(root.path, resolvedApproval);
    if (approvalRelation === "" || (!approvalRelation.startsWith("..") && !approvalRelation.startsWith("/"))) {
      throw new Error("approval must be outside ARTIFACT_ROOT");
    }
    const approvalHandle = openPrivateFile(approvalPath, "approval");
    try {
      if (approvalHandle.info.size > 64 * 1024) throw new Error("approval is too large");

      let approval;
      const approvalText = readFileSync(approvalHandle.fd, "utf8");
      try {
        rejectDuplicateKeys(approvalText);
      } catch (error) {
        throw new Error(error instanceof Error ? error.message : "approval JSON scan failed");
      }
      try {
        approval = JSON.parse(approvalText);
      } catch {
        throw new Error("approval is not valid JSON");
      }
      if (!approval || typeof approval !== "object" || Array.isArray(approval)) {
        throw new Error("approval must be an object");
      }
      if (approval.version !== APPROVAL_VERSION) throw new Error("approval version mismatch");
      if (approval.status !== APPROVAL_STATUS) throw new Error("approval status is not APPROVED");
      if (typeof approval.reviewerId !== "string" || !/^[A-Za-z0-9._-]{1,128}$/.test(approval.reviewerId)) {
        throw new Error("approval reviewerId is unsafe");
      }
      if (approval.scope !== "TASK-446") throw new Error("approval scope mismatch");
      if (typeof approval.approvedAtUtc !== "string" || !UTC_RE.test(approval.approvedAtUtc)) {
        throw new Error("approval timestamp must be UTC");
      }
      if (!PACKAGE_HASH_RE.test(approval.policyBundleHash)) throw new Error("approval policy hash is invalid");

      const bundle = computePolicyBundle(resolvedRepo);
      if (approval.policyBundleHash !== bundle.hash) throw new Error("approval policy hash mismatch");
      if (JSON.stringify(canonicalApprovalBinding(approval.binding)) !== JSON.stringify(binding)) {
        throw new Error("approval capture binding mismatch");
      }
      handedOffRoot = true;
      return {
        status: APPROVAL_STATUS,
        reviewerId: approval.reviewerId,
        approvedAtUtc: approval.approvedAtUtc,
        policyBundleHash: bundle.hash,
        binding,
        artifactRoot: root.path,
        artifactRootFd: root.fd,
        artifactRootStat: root.stat,
      };
    } finally {
      closeSync(approvalHandle.fd);
    }
  } finally {
    if (!handedOffRoot) closeSync(root.fd);
  }
}

export function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--") || index + 1 >= argv.length) throw new Error("invalid gate arguments");
    const key = token.slice(2);
    if (key === "path") args.path = [...(args.path ?? []), argv[index + 1]];
    else args[key] = argv[index + 1];
    index += 1;
  }
  return args;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (!args["repo-root"] || !args["artifact-root"] || !args.approval) {
      throw new Error("--repo-root, --artifact-root, and --approval are required");
    }
    const result = validatePolicyApproval({
      repoRoot: args["repo-root"],
      artifactRoot: args["artifact-root"],
      approvalPath: args.approval,
    });
    process.stdout.write(`POLICY_GATE=PASS reviewer=${result.reviewerId} hash=${result.policyBundleHash}\n`);
    closeSync(result.artifactRootFd);
  } catch (error) {
    process.stderr.write(`POLICY_GATE=HOLD_POLICY_REVIEW reason=${error instanceof Error ? error.message : "unknown"}\n`);
    process.exitCode = 42;
  }
}
