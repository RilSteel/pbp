import { parseArgs, validatePolicyApproval } from "../evidence/tools/policy-gate.mjs";
import { closeSync } from "node:fs";

try {
  const args = parseArgs(process.argv.slice(2));
  if (!args["repo-root"] || !args["artifact-root"] || !args.approval || !args["incident-owner"] || !args.operation || !args.path?.length) {
    throw new Error("--repo-root, --artifact-root, --approval, --incident-owner, --operation, and at least one --path are required");
  }
  const result = validatePolicyApproval({
    repoRoot: args["repo-root"],
    artifactRoot: args["artifact-root"],
    approvalPath: args.approval,
    allowlistedPaths: args.path,
    operation: args.operation,
    incidentOwner: args["incident-owner"],
  });
  process.stdout.write(`POLICY_GATE=PASS reviewer=${result.reviewerId} hash=${result.policyBundleHash}\n`);
  closeSync(result.artifactRootFd);
} catch (error) {
  process.stderr.write(`POLICY_GATE=HOLD_POLICY_REVIEW reason=${error instanceof Error ? error.message : "unknown"}\n`);
  process.exitCode = 42;
}
