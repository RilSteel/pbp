# TASK-422 Evidence — Paket A T7

## Baseline, branch, and final SHA

- Required original baseline: `fab6fdd3057bc21e6cd2d2d3f70471adfe7a4c58`.
- Initial verification before implementation: main and this worktree were both at that baseline.
- Amendment baseline: main advanced to `145ec79` (`fix(kasir): pindahkan tombol cetak struk ke komponen klien`) before final synchronization.
- Branch: `task-422-implement-paket-a-t7-sisa-dialog-struk-koleksi-d`.
- Final rebased SHA: `3fb4f8738e664d020369035260c06488746c7631`.
- Rebase: `git rebase main` conflicted only in the two receipt files because the old worker commit duplicated the user’s `145ec79` change. The conflicts were resolved by retaining main’s exact receipt files; no receipt file is in the final branch diff.

## Final diff against amended main

Command: `env -i PATH=/usr/local/bin:/usr/bin:/bin GIT_OPTIONAL_LOCKS=0 git diff --stat main..HEAD`

Output (exit `0`):

```text
 src/app/(storefront)/orders/[id]/page.tsx          |  29 +++-
 src/app/api/cart/[itemId]/route.ts                 |  11 +-
 src/components/admin/ReviewDeleteButton.tsx        |   9 +-
 src/components/parfum/detail/CollectionButton.tsx  |  10 +-
 src/lib/validation.ts                              |   7 +-
 tests/unit/task422-collection-interactions.test.ts |  98 +++++++++++
 .../task422-order-receipt-interactions.test.ts     | 190 +++++++++++++++++++++
 tests/unit/task422-paket-a.test.ts                 | 137 +++++++++++++++
 8 files changed, 474 insertions(+), 17 deletions(-)
```

`git diff --name-status main..HEAD` (exit `0`) listed exactly these files:

```text
M src/app/(storefront)/orders/[id]/page.tsx
M src/app/api/cart/[itemId]/route.ts
M src/components/admin/ReviewDeleteButton.tsx
M src/components/parfum/detail/CollectionButton.tsx
M src/lib/validation.ts
A tests/unit/task422-collection-interactions.test.ts
A tests/unit/task422-order-receipt-interactions.test.ts
A tests/unit/task422-paket-a.test.ts
```

## Files and acceptance status

- ✅ `src/app/(storefront)/orders/[id]/page.tsx`: ConfirmDialog gates receipt confirmation; cancel does not POST; SHIPPED/loading guards remain; POST, refresh HTTP failure, and network failure show Indonesian feedback.
- ✅ `src/app/api/cart/[itemId]/route.ts` + `src/lib/validation.ts`: PATCH uses `parseBody` and the existing quantity schema directly below `addToCartSchema`; malformed JSON, `null`, and invalid quantities return Indonesian 400 responses without service mutation; valid quantity and auth/CSRF guards remain.
- ✅ `src/components/parfum/detail/CollectionButton.tsx`: guests redirect to `/login` with encoded current pathname/query callback URL; authenticated POST/toggle/loading/error behavior remains.
- ✅ `src/components/admin/ReviewDeleteButton.tsx`: raw button migrated to project `Button`; confirmation, toast success/error, refresh, and failure handling remain.
- ✅ Receipt boundary: user-owned `145ec79` receipt files are preserved exactly and are absent from this branch’s diff; no further receipt edits were made in the correction pass.
- ✅ Dedicated interaction coverage: `task422-paket-a.test.ts`, `task422-order-receipt-interactions.test.ts`, and `task422-collection-interactions.test.ts` cover route validation, print callback, cancel/no-POST, confirm/refresh, HTTP/network errors, guest redirect, and authenticated collection toggle.

## Verification commands and actual results

All shell commands used the clean environment prefix `env -i PATH=/usr/local/bin:/usr/bin:/bin`; because this worktree intentionally has no local `node_modules`, tests/tools used the already-installed sibling dependency tree via explicit `NODE_PATH` and binary path. No install, Prisma generate, migration, database, browser/runtime, external service, or full build was run.

1. Focused unit after final rebase:

   Command: `env -i PATH=/usr/local/bin:/usr/bin:/bin NODE_PATH=../investigate-task-092-tetapkan-batas-audit-dan-rekam-baseline-reposito/node_modules ../investigate-task-092-tetapkan-batas-audit-dan-rekam-baseline-reposito/node_modules/.bin/vitest run --project unit tests/unit/task422-paket-a.test.ts tests/unit/task422-order-receipt-interactions.test.ts tests/unit/task422-collection-interactions.test.ts`

   Output: exit `0`; `3 passed` test files, `18 passed` tests.

2. Full `test:unit` after final rebase:

   Command: `env -i PATH=/usr/local/bin:/usr/bin:/bin NODE_PATH=../investigate-task-092-tetapkan-batas-audit-dan-rekam-baseline-reposito/node_modules ../investigate-task-092-tetapkan-batas-audit-dan-rekam-baseline-reposito/node_modules/.bin/vitest run --project unit`

   Output: exit `0`; `95 passed` test files, `1,386 passed` tests.

3. TypeScript after final rebase:

   Command: `env -i PATH=/usr/local/bin:/usr/bin:/bin NODE_PATH=../investigate-task-092-tetapkan-batas-audit-dan-rekam-baseline-reposito/node_modules ../investigate-task-092-tetapkan-batas-audit-dan-rekam-baseline-reposito/node_modules/.bin/tsc --noEmit --incremental false`

   Output: exit `0`; no output.

4. Targeted ESLint after final rebase:

   Command: explicit sibling `eslint` binary over the five changed source files plus the three dedicated package test files.

   Output: exit `0`; no output.

5. Diff whitespace check:

   Command: `env -i PATH=/usr/local/bin:/usr/bin:/bin GIT_OPTIONAL_LOCKS=0 git diff --check main..HEAD`

   Output: exit `0`; no output.

6. LSP diagnostics on all five changed source files and three dedicated package test files:

   Output: **UNCHECKED**; the diagnostics request timed out for every path on both attempts. Timeout is not treated as PASS. One earlier request also reported a pre-existing unrelated error in `src/app/admin/laporan/page.tsx`; it was not changed here.

## Local-file protection

- Main checkout remained at `145ec79` with its documented unrelated local changes; no main checkout write was made.
- `git diff --quiet main --` for the documented protected deleted/modified files returned `protected_diff_exit=0`.
- Receipt preservation check returned `receipt_diff_exit=0` against main.
- The only worktree item outside the committed branch is the untracked evidence artifact itself: `tasks/evidence-task-422-2026-10-25.md`.
- No merge, cherry-pick, reset, clean, stash, schema change, or database operation was performed.

## Assumptions and decisions

- Existing `updateCartItemSchema` was retained and only its Indonesian error messages were tightened; no duplicate cart schema or shared parser change was introduced.
- The receipt calculation/nominal implementation from `145ec79` is treated as user-owned and preserved exactly.
- **Perlu dikonfirmasi:** LSP remains unavailable because of repeated timeout; TypeScript and ESLint are the independent static gates.
- **Perlu dikonfirmasi:** UI behavior evidence is mock-render unit evidence only; browser/runtime evidence was prohibited by the brief.

## Remaining risks and final STOP state

- PostgreSQL behavior/rollback, integration tests, browser click-through, production build, and real Cloudinary/external service behavior remain **UNCHECKED** by instruction.
- Sora review of the final rebased SHA `3fb4f8738e664d020369035260c06488746c7631` is required before acceptance. The prior review of `381cfa58cda5e772bb8442b09a337d866a53659b` was REWORK and does not apply to this final SHA.
- Package work is stopped pending Sora’s written verdict and user review.
