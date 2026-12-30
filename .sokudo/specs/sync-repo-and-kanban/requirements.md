# Requirements Document

## Introduction

This document specifies the requirements for synchronizing the local repository state with the remote origin, merging completed feature work, cleaning up stale worktrees, and aligning the kanban board with git reality. The repository has an unverified number of commits on `main` ahead of `origin/main`, three feature branches believed to be merged into `main` with corresponding stale worktrees, and a documentation reference branch (`docs/clean-port`) that must be preserved. The current working branch is `docs/onboarding-readme`.

**All quantitative claims in this document are marked as UNVERIFIED until validated by the commands specified in their respective Acceptance Criteria.**

## Assumptions (Explicit — Marked for Confirmation)

- [ ] **UNVERIFIED:** Phase 1-3 task code already merged to main (current HEAD must be verified via `git rev-parse HEAD`)
- [ ] **UNVERIFIED:** Kanban shows 24 tickets in Under Review but they correspond to already-merged commits
- [ ] **UNVERIFIED:** 3 worktrees in `.sokudo/worktrees/` are stale and can be removed (path must be verified — historical confusion between `.sokudo` vs `.bezos`)
- [ ] **UNVERIFIED:** `docs/clean-port` branch is intentionally kept for team reference
- [ ] **UNVERIFIED:** Current branch `docs/onboarding-readme` is a documentation branch and must not be pushed as `main`
- [ ] **UNVERIFIED:** No credentials/secrets in the commit history ahead of origin/main
- [ ] **UNVERIFIED:** CI `baseline_gate` job passes against current main (requires Postgres service container)
- [ ] **UNVERIFIED:** Repository merge strategy is **merge-commit** (not squash-merge) — MUST CONFIRM; affects Requirement 2 verification logic
- [ ] **UNVERIFIED:** GitHub Project ID and Project V2 Field IDs for kanban sync — MUST RETRIEVE via `gh project view` before Requirement 5

---

### Requirement 0: Pre-Flight Verification & Safety Gates

**User Story:** As a solo developer, I want to establish the true state of the repository and enforce safety gates before any mutating operations so that no work is lost, no secrets are leaked, and no broken code is pushed.

#### Acceptance Criteria

1. **Dynamic commit-ahead count:** WHEN `git fetch origin --prune` completes AND `git rev-list --count origin/main..main` is executed THEN the output SHALL be recorded as the authoritative "commits ahead" count (replaces any hardcoded value)
2. **HEAD verification:** WHEN `git rev-parse HEAD` is executed THEN the full 40-character SHA SHALL be captured as `EXPECTED_HEAD` variable — all subsequent HEAD comparisons SHALL use this variable, not a hardcoded short SHA
3. **Remote divergence guard:** WHEN `git fetch origin` completes THEN `git rev-list --count main..origin/main` SHALL return `0` — IF >0, STOP (remote has commits local doesn't; requires rebase/merge strategy before push)
4. **Secret scan (committed range):** WHEN `gitleaks detect --source . --log-opts="origin/main..main" --redact --exit-code 1` is run against the commit range THEN exit code SHALL be `0` (no secrets found) — IF non-zero, STOP and rewrite history before push
5. **Secret scan (working tree + untracked):** WHEN `git status --porcelain` returns clean (no output) AND `gitleaks detect --source . --no-git --redact --exit-code 1` is run THEN exit code SHALL be `0` — IF non-zero, STOP and remove/rotate secrets before push
6. **CI green gate (local, no DB):** WHEN `npm run lint` AND `npx tsc --noEmit` both pass locally THEN this gate passes — THESE run without database
7. **CI green gate (with DB):** WHEN `scripts/baseline-gate.sh` passes (includes `npm run build`, `npm run test:unit`, `npm run test:integration` against Postgres service container with `RATE_LIMIT_IP_SALT`, `DATABASE_URL`, `DIRECT_URL`, valid `prisma.config.ts`) THEN this gate passes — THIS requires database
8. **No force push:** All push operations in this plan SHALL use `git push` without `--force` or `--force-with-lease` — IF push is rejected, STOP and resolve per Requirement 1 AC #4
9. **Idempotency baseline — push dry-run:** WHEN `git push --dry-run origin main` is executed after a successful push THEN exit code SHALL be `0` and output SHALL indicate "Everything up-to-date" or equivalent no-op — IF the first push failed (non-fast-forward rejection), the dry-run SHALL also fail with the same rejection (idempotent failure = expected)
10. **Idempotency baseline — branch delete:** WHEN `git push origin --delete ${b}` is executed twice for the same branch THEN first run exits `0` (success), second run exits `0` with "404" or "already deleted" message (idempotent success) — `git branch -d ${b}` second run exits `0` with "branch not found" (idempotent success)

**STOP — Human review required: All 10 AC outputs captured and verified before proceeding. Review signal: comment on PR #sync-preflight with "AC 0.1-0.10 verified" or file sign-off at `docs/preflight-signoff-<timestamp>.txt`.**

---

### Requirement 1: Push Local `main` to `origin/main` (Verified Count)

**User Story:** As a solo developer, I want to push the verified commits on local `main` to `origin/main` so that the remote reflects the current completed work, with full divergence protection and rollback criteria.

#### Acceptance Criteria

1. **Prerequisite check:** REQUIREMENT 0 AC #1–#7 MUST all pass before this requirement begins
2. **Dirty-tree gate:** WHEN `git status --porcelain` is executed on `main` THEN output SHALL be empty (no uncommitted changes) — IF non-empty, STOP and commit/stash before push
3. **Fast-forward push with TOCTOU guard:** WHEN `git fetch origin main && git rev-list --count main..origin/main` returns `0` AND `git push origin main` is executed atomically (same shell, no intervening commands) THEN the push SHALL succeed as a fast-forward (no merge commit created) — IF rejected due to non-fast-forward, STOP; do NOT force push; investigate remote divergence
4. **Post-push verification — status:** WHEN push completes THEN `git status` SHALL show `main` up to date with `origin/main`
5. **Post-push verification — zero commits ahead:** WHEN `git rev-list --count origin/main..main` is executed THEN the output SHALL be `0`
6. **Post-push verification — EXPECTED_HEAD linkage:** WHEN `git ls-remote origin main` returns SHA `REMOTE_HEAD` AND `git rev-parse origin/main` returns SHA `LOCAL_REMOTE_HEAD` THEN both SHALL equal `EXPECTED_HEAD` (captured in Requirement 0 AC #2)
7. **Rollback criteria:** IF push fails at any point, the local `main` SHALL remain unchanged; a subsequent identical `git push origin main` SHALL be retryable — verified by `git push --dry-run origin main` exiting `0` with "Everything up-to-date" after successful push, or same rejection after failed push (idempotent failure)

**STOP — Human review required: Push output, `git status`, commit-ahead count = 0, EXPECTED_HEAD match verified. Review signal: comment on PR #sync-main-push with "AC 1.1-1.7 verified" or file sign-off at `docs/main-push-signoff-<timestamp>.txt`.**

---

### Requirement 2: Exhaustive Merge Verification for Feature Branches

**User Story:** As a solo developer, I want to exhaustively verify that the three feature branches (`task-028`, `task-043`, `task-046`) are fully merged into `main` both locally and on the remote, so that no work is lost during cleanup.

#### Acceptance Criteria

1. **Local merge check:** WHEN `git branch --merged main` is executed THEN `task-028`, `task-043`, `task-046` SHALL all appear in the output (exact local branch names)
2. **Local branch existence check:** FOR each branch `b` in `{task-028, task-043, task-046}`:
   - `git show-ref --verify refs/heads/${b}` SHALL exit `0` (branch exists locally) — IF not, `git fetch origin ${b}:${b}` SHALL be attempted to create local tracking branch
3. **Remote tracking verification — LOCAL checks (can run in parallel with Req 1 after Req 0):** FOR each branch `b` in `{task-028, task-043, task-046}`:
   - `git branch -r --list origin/${b}` SHALL show the remote-tracking branch exists
   - `git merge-base --is-ancestor ${b} main` SHALL exit `0` (true)
   - `git cherry -v main ${b}` SHALL show no `+` (unapplied) commits
   - `git log --oneline main..${b}` SHALL return empty (0 commits)
4. **Remote tracking verification — REMOTE checks (HARD DEPENDS on Req 1 complete):** FOR each branch `b` in `{task-028, task-043, task-046}`:
   - `git merge-base --is-ancestor origin/${b} origin/main` SHALL exit `0` (true) — **requires origin/main updated by Req 1**
   - `git log --oneline origin/main..origin/${b}` SHALL return empty (0 commits)
5. **No unpushed commits on remote:** FOR each branch, `git log --oneline ${b}..origin/${b}` SHALL return empty (0 commits) — confirms local and remote are in sync
6. **Merge strategy verification (test-driven, not assumed):** 
   - `gh pr list --state merged --head main --json number,headRefName,mergeCommit,mergedAt --limit 50` SHALL be executed to inspect recent merged PRs
   - IF `mergeCommit` is null for PRs matching `task-028|043|046` → repository uses **squash-merge**; set `MERGE_STRATEGY=squash`
   - IF `mergeCommit` is non-null → repository uses **merge-commit**; set `MERGE_STRATEGY=merge`
   - This value SHALL be recorded and used to select verification path in AC #7
7. **Squash-merge evidence (applies when MERGE_STRATEGY=squash):** FOR each branch `b`:
   - `gh pr list --head ${b} --state merged --json number,state,mergedAt` SHALL return exactly one PR with `state: "MERGED"` and non-null `mergedAt` — this is the authoritative evidence for squash-merged PRs
   - `gh api repos/{owner}/{repo}/pulls?head=${owner}:${b}&state=closed` alternative if `gh pr list` fails
8. **Explicit confirmation:** ONLY when ALL sub-checks pass for ALL three branches (including AC #7 fallback if `MERGE_STRATEGY=squash`), the branches SHALL be marked "SAFE TO DELETE" — any single failure STOPS the plan

**STOP — Human review required: All merge verification outputs captured, MERGE_STRATEGY recorded, "SAFE TO DELETE" confirmed for all three branches. Review signal: comment on PR #sync-merge-verify with "AC 2.1-2.8 verified, MERGE_STRATEGY=<value>" or file sign-off at `docs/merge-verify-signoff-<timestamp>.txt`.**

---

### Requirement 3: Conditional Deletion of Merged Feature Branches (Local & Remote)

**User Story:** As a solo developer, I want to delete the three verified-merged feature branches locally and remotely, but ONLY after Requirement 2 passes completely, with full handling of edge cases.

#### Acceptance Criteria

1. **Hard dependency:** THIS REQUIREMENT SHALL NOT START until Requirement 2 AC #8 is satisfied (explicit "SAFE TO DELETE" confirmation)
2. **Backup tags (pre-deletion safety, pushed to remote):** BEFORE any deletion, FOR each branch `b` in `{task-028, task-043, task-046}`:
   - `TAG_NAME=backup/pre-sync-$(date +%Y%m%d)-$(git rev-parse --short ${b})` SHALL be created with `git tag -f ${TAG_NAME} ${b}` (force to handle re-run collision)
   - `git push origin ${TAG_NAME}` SHALL be executed — tags MUST be on remote for durability
3. **Local deletion (safe first attempt):** FOR each branch `b` in `{task-028, task-043, task-046}`:
   - `git branch -d ${b}` SHALL be attempted — IF it succeeds (exit 0), continue
   - IF it fails with "not fully merged", STOP; do NOT use `-D` yet; investigate via Requirement 2 AC #7 evidence (`gh pr list --head ${b} --state merged --json state,mergedAt`)
4. **Local deletion (fallback with confirmation):** IF `git branch -d` failed AND `gh pr list --head ${b} --state merged --json state,mergedAt` confirms `state: "MERGED"`, THEN human MAY confirm `git branch -D ${b}` — this step requires explicit human approval per branch
5. **Remote deletion (guarded, idempotent):** FOR each branch `b`:
   - `git push origin --delete ${b}` SHALL be executed
   - IF remote returns 404 (already deleted), treat as success (idempotent)
   - IF remote returns other error, STOP and investigate
6. **Post-deletion verification:** WHEN all deletions complete:
   - `git branch -a` SHALL NOT show any of the three branches (local or remote)
   - `git fetch origin --prune` followed by `git branch -r` SHALL confirm no `origin/task-028|task-043|task-046` remain
   - Backup tags `backup/pre-sync-*` SHALL exist locally AND remotely (listed via `git tag -l 'backup/pre-sync-*'` AND `git ls-remote --tags origin 'backup/pre-sync-*'`)

**STOP — Human review required: All deletion outputs, post-deletion verification, backup tags listed locally and remotely. Review signal: comment on PR #sync-branch-delete with "AC 3.1-3.6 verified" or file sign-off at `docs/branch-delete-signoff-<timestamp>.txt`.**

---

### Requirement 4: Stale Worktree Removal with Verified Path & Failure Handling

**User Story:** As a solo developer, I want to remove the stale worktrees after verifying their exact paths and handling dirty/untracked/locked scenarios deterministically.

#### Acceptance Criteria

1. **Path discovery (not assumption):** WHEN `git worktree list --porcelain` is executed THEN the output SHALL be parsed to extract the exact paths for worktrees associated with `task-028`, `task-043`, `task-046` — the path `.sokudo/worktrees/` is a HYPOTHESIS, not a fact; use actual output
2. **Lock check:** FOR each discovered worktree, `git worktree list --porcelain` output SHALL be inspected for `locked` field — IF locked, `git worktree unlock ${p}` SHALL be executed before removal attempt
3. **Clean removal attempt:** FOR each discovered worktree path `p`:
   - `git worktree remove ${p}` SHALL be attempted first
   - IF it fails due to dirty working tree or untracked files, STOP and report the exact path and `git -C ${p} status` output from within that worktree — do NOT auto-force; human decision required
4. **Forced removal (explicit opt-in):** ONLY if human confirms after seeing the dirty-state report, `git worktree remove --force ${p}` MAY be executed
5. **Deterministic final state:** WHEN all removals complete:
   - Let `EXPECTED_WORKTREES = 1` (main worktree on current branch `docs/onboarding-readme`) `+ (1 IF git worktree list --porcelain shows worktree on docs/clean-port ELSE 0)`
   - `git worktree list` SHALL show exactly `EXPECTED_WORKTREES` worktree(s)
   - The discovered worktree directory(ies) for task branches SHALL no longer exist on filesystem (verified with `ls -la` on parent directory)

**STOP — Human review required: Worktree list output, discovered paths, removal results, final count verified. Review signal: comment on PR #sync-worktree-cleanup with "AC 4.1-4.5 verified" or file sign-off at `docs/worktree-cleanup-signoff-<timestamp>.txt`.**

---

### Requirement 5: Discrete, Testable Kanban Sync with Explicit Tooling

**User Story:** As a solo developer, I want to sync the kanban board to match git reality using a specified tool/API, with enumerated tickets, traceable mapping, and independent verification.

#### Acceptance Criteria

1. **Tool specification:** The kanban system is **GitHub Projects V2 (beta)** — the sync SHALL use `gh api graphql` (Projects V2 GraphQL API); the exact GraphQL mutation/query SHALL be documented in the plan with placeholders for `PROJECT_ID`, `FIELD_ID`, `OPTION_ID_DONE`, `OPTION_ID_UNDER_REVIEW`
2. **Project/Field ID retrieval (pre-req, documented in plan):**
   - `PROJECT_ID`: `gh project view <project-number> --owner <owner> --format json | jq -r .id`
   - `FIELD_ID` (Status field): `gh api graphql -f query='{ node(id: "PROJECT_ID") { ... on ProjectV2 { fields(first: 20) { nodes { ... on ProjectV2SingleSelectField { id name options { id name } } } } } }'` — MUST verify field `name: "Status"` and type `ProjectV2SingleSelectField`
   - `OPTION_ID_DONE`, `OPTION_ID_UNDER_REVIEW`: extracted from field options above — MUST verify option names exactly match "Done" and "Under Review"
3. **Ticket enumeration (MUST BE EXPLICIT IN PLAN BEFORE EXECUTION):** The 24 ticket IDs SHALL be explicitly listed in a table (all IDs required before STOP gate):

| # | Ticket ID | Branch | Commit/PR Pattern |
|---|-----------|--------|-------------------|
| 1 | FRA-028 | task-028 | `FRA-028:` |
| 2 | FRA-043 | task-043 | `FRA-043:` |
| 3 | FRA-046 | task-046 | `FRA-046:` |
| 4 | FRA-XXX | [branch] | [pattern] |
| ... | ... | ... | ... |
| 24 | FRA-XXX | [branch] | [pattern] |

4. **Commit→ticket mapping rule:** For each ticket ID, the plan SHALL specify the mapping rule (branch name `task-XXX` → ticket `FRA-XXX`; commit message pattern `FRA-XXX:`; PR title contains `FRA-XXX`) — this mapping SHALL be verifiable by query
5. **Pagination-handled item retrieval:** `ITEM_ID` retrieved via paginated query:
   ```graphql
   query($cursor: String) {
     node(id: "PROJECT_ID") {
       ... on ProjectV2 {
         items(first: 100, after: $cursor) {
           pageInfo { hasNextPage endCursor }
           nodes {
             id
             content { ... on Issue { number title } }
             fieldValues(first: 10) {
               nodes { ... on ProjectV2ItemFieldSingleSelectValue { name } }
             }
           }
         }
       }
     }
   }
   ```
   - Loop until `hasNextPage: false` to handle >100 items
6. **Move operation (GraphQL mutation with auth/rate-limit handling):** FOR each of the 24 tickets, the plan SHALL execute:
   ```graphql
   mutation {
     updateProjectV2ItemFieldValue(input: {
       projectId: "PROJECT_ID"
       itemId: "ITEM_ID"
       fieldId: "FIELD_ID"
       value: { singleSelectOptionId: "OPTION_ID_DONE" }
     }) { projectV2Item { id } }
   }
   ```
   - The mutation SHALL be recorded with ticket ID for audit
   - Retry with exponential backoff on rate-limit (403 with `x-ratelimit-remaining: 0`) or transient network error (5xx)
   - Exit non-zero on auth failure (401) or invalid `FIELD_ID`/`OPTION_ID`
7. **Independent verification (not self-reported):** AFTER all moves:
   - Read-only query for "Under Review" items SHALL return ZERO items matching the 24 ticket IDs
   - Read-only query for "Done" items SHALL return ALL 24 ticket IDs
   - JSON output of both queries SHALL be captured as evidence
8. **Partial failure handling:** IF any single ticket move fails, the script SHALL log the failure, continue with remaining tickets, and exit non-zero — a summary of succeeded/failed SHALL be printed; no silent partial success
9. **Race condition guard:** IF the kanban shows a ticket already moved by another actor, treat as success (idempotent) — do not error

**STOP — Human review required: All 24 ticket IDs listed in plan, move mutation outputs, verification query outputs captured. Review signal: comment on PR #sync-kanban with "AC 5.1-5.9 verified, 24 tickets moved" or file sign-off at `docs/kanban-sync-signoff-<timestamp>.txt`.**

---

### Requirement 6: Preserve `docs/clean-port` Branch with Active Guard

**User Story:** As a solo developer, I want to ensure the `docs/clean-port` branch remains intact locally and on origin throughout all operations, with an explicit negative guard against accidental deletion.

#### Acceptance Criteria

1. **Pre-existence check (local):** BEFORE any deletion operations (Req 3, Req 4), `git branch --list docs/clean-port` SHALL show the branch exists locally
2. **Pre-existence check (remote) + safe push with divergence handling:** `git branch -r --list origin/docs/clean-port` SHALL show the branch exists on origin — IF missing:
   - `git fetch origin docs/clean-port` THEN `git rev-list --left-right --count origin/docs/clean-port...docs/clean-port` SHALL be executed
   - Let `AHEAD` = local ahead count, `BEHIND` = remote ahead count
   - IF `AHEAD > 0` AND `BEHIND = 0`: `git push origin docs/clean-port` (safe push)
   - IF `BEHIND > 0` AND `AHEAD = 0`: `git merge --ff-only origin/docs/clean-port` (fast-forward local to remote)
   - IF `AHEAD > 0` AND `BEHIND > 0` (diverged): STOP — human must choose merge/rebase/keep-remote strategy; no automatic resolution
   - IF `AHEAD = 0` AND `BEHIND = 0`: already in sync, no action
3. **Negative guard (Req 3):** The branch deletion commands in Requirement 3 SHALL explicitly exclude `docs/clean-port` (no wildcard/delete-all patterns allowed; explicit branch list only)
4. **Negative guard (Req 4):** The worktree removal in Requirement 4 SHALL NOT affect any worktree associated with `docs/clean-port` (verify via `git worktree list` output — any worktree on `docs/clean-port` is excluded from removal)
5. **Post-operations verification:** AFTER all other requirements complete:
   - `git branch --list docs/clean-port` SHALL exist locally
   - `git branch -r --list origin/docs/clean-port` SHALL exist on remote
   - `git log --oneline docs/clean-port` SHALL show the expected documentation commits (count recorded)

**STOP — Human review required: Pre-checks passed, post-verification outputs captured. Review signal: comment on PR #sync-clean-port with "AC 6.1-6.5 verified" or file sign-off at `docs/clean-port-signoff-<timestamp>.txt`.**

---

### Requirement 7: Explicit Lifecycle for `docs/onboarding-readme` (Current Branch)

**User Story:** As a solo developer, I want an explicit decision on the lifecycle of the current working branch `docs/onboarding-readme` to prevent accidental push as main or silent abandonment.

#### Acceptance Criteria

1. **Branch state capture (pre-decision):** BEFORE decision, the following SHALL be captured:
   - `git status` on `docs/onboarding-readme` (clean/dirty)
   - `git rev-list --count origin/docs/onboarding-readme..docs/onboarding-readme` (unpushed commits count)
   - `git rev-list --count docs/onboarding-readme..origin/docs/onboarding-readme` (remote-ahead count)
   - `git log --oneline -5 docs/onboarding-readme` (recent commits)
2. **Decision recorded (human chooses BEFORE execution, 7-day timeout default):** The plan SHALL record ONE of the following explicit decisions:
   - **Option A (Merge to main):** Create PR → merge to main → delete branch locally and remotely
   - **Option B (Push as feature branch):** Push to `origin/docs/onboarding-readme` for review, keep locally
   - **Option C (Local only):** Keep locally only, do not push to origin, revisit later
   - **Option D (Delete):** Abandon work — REQUIRES `git branch --merged main docs/onboarding-readme` exits `0` OR explicit human confirmation that work is truly abandoned
   - **Default (if no decision in 7 days):** Option C (Local only) — branch state captured above preserved for future
3. **No accidental main push — Guard 1 (pre-push hook):** A pre-push hook SHALL be installed (or verified existing) that blocks `git push origin HEAD:main` when current branch is `docs/onboarding-readme` — hook checks `currentBranch != docs/onboarding-readme || ref != main`
4. **No accidental main push — Guard 2 (branch protection):** Remote branch protection on `main` SHALL be verified/enabled (require PR, no direct push) — this prevents `git push origin main` from any branch
5. **No accidental main push — Guard 3 (plan-level):** The plan SHALL explicitly forbid `git push origin HEAD:main` and `git push --all` while on this branch
6. **Execution:** The chosen option SHALL be executed as a step in the plan with its own verification (e.g., Option B: `git push origin docs/onboarding-readme` → `git branch -r --list origin/docs/onboarding-readme` exists)

**STOP — Human review required: Decision recorded, branch state captured, guards verified, execution output captured. Review signal: comment on PR #sync-onboarding-readme with "AC 7.1-7.6 verified, DECISION=<Option X>" or file sign-off at `docs/onboarding-readme-signoff-<timestamp>.txt`.**

---

### Requirement 8: Post-Sync Integrity Report

**User Story:** As a solo developer, I want a single consolidated report after all operations showing the final verified state, so that handoff or future planning starts from ground truth.

#### Acceptance Criteria

1. **Report filename:** `docs/sync-report-<YYYYMMDD-HHMMSS>-<shortSHA>.md` (e.g., `docs/sync-report-20260922-143052-a1b2c3d.md`) — prevents collision if sync runs multiple times per day
2. **Report content (all commands executed, outputs captured):**
   - `git rev-list --count origin/main..main` (must be 0)
   - `git ls-remote origin main HEAD` (ground truth remote state)
   - `git branch -a` (clean list, no task-028/043/046, docs/clean-port present, docs/onboarding-readme per decision)
   - `git worktree list` (exactly EXPECTED_WORKTREES from Req 4 AC #5)
   - `ls -la .sokudo/worktrees/ 2>/dev/null || ls -la .bezos/worktrees/ 2>/dev/null || echo "no worktree dir"` (worktree directory existence)
   - Kanban verification: "Under Review" = 0 of 24 tickets, "Done" = all 24 tickets (JSON outputs)
   - `git branch -r --list origin/docs/clean-port` (exists)
   - Secret scan: `gitleaks detect --source . --log-opts="origin/main..main" --redact --exit-code 1` output (clean)
   - Secret scan (working tree): `git status --porcelain` + `gitleaks detect --source . --no-git --redact --exit-code 1` output (clean)
   - CI gate status: `scripts/baseline-gate.sh` output (passed) + artifact reference if available
   - Backup tags: `git tag -l 'backup/pre-sync-*'` output AND `git ls-remote --tags origin 'backup/pre-sync-*'` output
   - MERGE_STRATEGY value from Requirement 2 AC #6
   - `docs/onboarding-readme` decision and branch state from Requirement 7 AC #1
3. **Format:** Markdown file with timestamp, all command outputs in code blocks, and a "ALL GREEN" or "ISSUES FOUND" summary
4. **Human sign-off:** The report SHALL be reviewed by human before considering the sync complete

**STOP — Human review required: Report file created, all evidence captured, human sign-off recorded. Review signal: comment on PR #sync-report with "AC 8.1-8.4 verified, REPORT=<path>" or file sign-off at `docs/sync-final-signoff-<timestamp>.txt`.**

---

## Execution Order & Dependencies

```
Requirement 0 (Pre-flight) → MUST PASS FIRST
    ↓
Requirement 1 (Push main) → Depends on Req 0
    ↓
Requirement 2 (Merge verification) → LOCAL checks (AC #2-3) can run in parallel with Req 1 after Req 0
                                    REMOTE checks (AC #4) HARD DEPEND on Req 1 complete
                                    Merge strategy detection (AC #6) runs after Req 1
                                    MUST complete (AC #8) before Req 3
    ↓
Requirement 3 (Branch deletion) → HARD DEPENDS on Req 2 "SAFE TO DELETE" (AC #8)
    ↓
Requirement 4 (Worktree removal) → Can run after Req 2 AC #8 passes (independent of Req 3)
    ↓
Requirement 6 (docs/clean-port guard) → Runs throughout; pre-checks before Req 3/4, post-check after all
    ↓
Requirement 7 (docs/onboarding-readme decision) → Can run anytime after Req 0; independent
    ↓
Requirement 5 (Kanban sync) → Can run after Req 1 (main pushed) and Req 2 (merge confirmed)
    ↓
Requirement 8 (Integrity report) → LAST; aggregates all evidence
```

---

## Stop & Review Points

Each requirement ends with a **STOP** requiring human review of the captured command outputs before proceeding to the next requirement. Review is satisfied by **one of**:
- GitHub PR comment with format `AC X.Y-Z.W verified` on the corresponding tracking PR
- Signed file at `docs/<requirement>-signoff-<timestamp>.txt` containing the captured outputs
- CI artifact with the same naming pattern uploaded by `scripts/baseline-gate.sh`

No batch execution across requirements.