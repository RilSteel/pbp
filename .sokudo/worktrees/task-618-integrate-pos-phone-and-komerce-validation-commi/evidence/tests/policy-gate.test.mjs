import { mkdtempSync, chmodSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { BOOTSTRAP_OPERATION, RETENTION_BINDING, computePolicyBundle, validatePolicyApproval } from "../tools/policy-gate.mjs";

const ROOT = resolve(new URL("../..", import.meta.url).pathname);

function makeRoot(mode = 0o700) {
  const root = mkdtempSync(join(tmpdir(), "task-447-policy-gate-"));
  chmodSync(root, mode);
  return root;
}

function writeApproval(root, text) {
  const path = join(root, "approval.json");
  writeFileSync(path, text, { mode: 0o600 });
  chmodSync(path, 0o600);
  return path;
}

function approvalFor({ artifactRoot, paths = ["evidence/policy.md"], incidentOwner = "incident-owner-task-446" }) {
  const bundle = computePolicyBundle(ROOT);
  return JSON.stringify({
    version: "FF-POLICY-APPROVAL-1",
    status: "APPROVED",
    reviewerId: "reviewer-task-447",
    scope: "TASK-446",
    approvedAtUtc: "2026-10-26T00:00:00Z",
    policyBundleHash: bundle.hash,
    binding: {
      artifactRoot,
      allowlistedPaths: [...paths].sort(),
      operation: BOOTSTRAP_OPERATION,
      retention: RETENTION_BINDING,
      incidentOwner,
    },
  });
}

test("policy gate accepts a matching immutable approval", () => {
  const artifactRoot = makeRoot();
  const approvalRoot = makeRoot();
  const approval = writeApproval(approvalRoot, approvalFor({ artifactRoot }));
  const result = validatePolicyApproval({
    repoRoot: ROOT,
    artifactRoot,
    approvalPath: approval,
    allowlistedPaths: ["evidence/policy.md"],
    operation: BOOTSTRAP_OPERATION,
    incidentOwner: "incident-owner-task-446",
  });
  assert.equal(result.status, "APPROVED");
  assert.equal(result.binding.artifactRoot, artifactRoot);
});

test("policy gate binds approval to root, operation, allowlist, retention, and incident owner", () => {
  const artifactRoot = makeRoot();
  const approval = writeApproval(makeRoot(), approvalFor({ artifactRoot }));
  const base = {
    repoRoot: ROOT,
    artifactRoot,
    approvalPath: approval,
    allowlistedPaths: ["evidence/policy.md"],
    operation: BOOTSTRAP_OPERATION,
    incidentOwner: "incident-owner-task-446",
  };
  assert.throws(() => validatePolicyApproval({ ...base, artifactRoot: makeRoot() }), /capture binding mismatch/);
  assert.throws(() => validatePolicyApproval({ ...base, allowlistedPaths: ["evidence/README.md"] }), /capture binding mismatch/);
  assert.throws(() => validatePolicyApproval({ ...base, incidentOwner: "different-owner" }), /capture binding mismatch/);
  assert.throws(() => validatePolicyApproval({ ...base, operation: "TASK-446.other-operation" }), /operation mismatch/);

  const alteredApproval = JSON.parse(approvalFor({ artifactRoot }));
  alteredApproval.binding.retention.retainedMinimumDays = 1;
  const alteredPath = writeApproval(makeRoot(), JSON.stringify(alteredApproval));
  assert.throws(() => validatePolicyApproval({ ...base, approvalPath: alteredPath }), /capture binding mismatch/);
});

test("policy gate rejects duplicate approval keys", () => {
  const artifactRoot = makeRoot();
  const approval = writeApproval(makeRoot(), '{"version":"FF-POLICY-APPROVAL-1","version":"FF-POLICY-APPROVAL-1"}');
  assert.throws(
    () => validatePolicyApproval({
      repoRoot: ROOT,
      artifactRoot,
      approvalPath: approval,
      allowlistedPaths: ["evidence/policy.md"],
      operation: BOOTSTRAP_OPERATION,
      incidentOwner: "incident-owner-task-446",
    }),
    /duplicate object key/,
  );
});

test("policy gate rejects an existing artifact root with broad permissions", () => {
  const artifactRoot = makeRoot(0o755);
  const approval = writeApproval(makeRoot(), "{}");
  assert.throws(
    () => validatePolicyApproval({ repoRoot: ROOT, artifactRoot, approvalPath: approval }),
    /mode 0700/,
  );
});
