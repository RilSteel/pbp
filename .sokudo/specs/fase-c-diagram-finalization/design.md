# Design Document

## Overview

Fase C completes the documentation package for `fragrance-sandbox` by reusing merged TASK-552 and TASK-565 artifacts, correcting the editable Draw.io master and Indonesian pseudocode, and delivering reproducible verification and provenance records. Application behavior remains unchanged.

The inspected working tree is authoritative for implemented behavior. Evidence includes relevant modified tracked files and untracked source, retained as exact bytes before editing. Implementation evidence may correct behavioral descriptions and implementation-status labels; it cannot redefine canonical product scope.

The package preserves:

- The existing 36 algorithm identities and meanings.
- The existing 44 canonical use-case identities and meanings.
- One native, uncompressed Draw.io master containing the existing index identity, A01–A09, and C01–C05, unless an explicitly approved split revises that contract.
- Existing architecture and documentation conventions.
- Unrelated and pre-existing working-tree changes.

One specialist implementation worker performs sequential subtasks under one parent. A separate person or agent session independently reviews each issued candidate. The delivery parent validates delivery records and seals the provenance envelope. The product owner retains Merge authority.

Antislop runs after artifact corrections and available verification, before candidate issuance. Its timing is already approved and is not asked again.

This design does not assume canonical inventory values, existing artifact ownership, audit sequence numbers, rendering availability, or source behavior beyond the approved requirements. Those facts must be established from enumerated inputs during FC-01. Missing canonical inputs block dependent work.

Application changes, installs, database operations, provider transactions, application UI screenshots, DOCX revisions, use-case or DFD redesign, and unrelated cleanup are outside scope.

## Architecture

**Decision record**

| Context | Options considered | Decision | Trade-offs accepted |
|---|---|---|---|
| Behavioral evidence must include working-tree changes | HEAD-only evidence; live-file citations; retained working-tree snapshots | Retain explicitly enumerated exact working-tree bytes in a content-addressed store | Additional storage and snapshot management; modified and untracked evidence remains reproducible |
| Shared documentation artifacts require consistent ownership | Parallel implementation workers; one sequential implementation worker | One worker owns sequential implementation tasks, followed by independent review | Less implementation parallelism; fewer conflicting edits |
| Verification must require no installation | Application build; third-party validation packages; Python standard library | Use a standard-library Python 3 validator and documented manual checks | Some visual properties require approved diagrams.net inspection |
| Reviewed inputs must remain immutable | Mutable final folder; candidate containing later reports; frozen candidate with separate delivery envelope | Freeze candidate inputs first; retain review and delivery records outside the candidate | More record types; avoids changing the reviewed candidate |
| Historical identities must survive convenience-copy updates | Fixed paths only; timestamped folders; deterministic immutable versions and hashes | Use the required immutable history paths and explicitly selected convenience copies | Counter allocation and selection validation are required |
| Visual approval requires the actual editor | Custom XML rendering; alternative automation; approved official diagrams.net facility | Use only an approved official editor or Desktop facility and permitted connector | Unavailable facilities leave visual checks UNCHECKED and delivery blocked |

**System boundaries**

```mermaid
flowchart TD
    Inputs["Enumerated dependency inputs"] --> Baseline["Original retained baseline"]
    Tree["Inspected working tree"] --> Baseline
    Baseline --> Worker["Sequential implementation worker"]
    Worker --> Artifacts["Documentation artifacts"]
    Worker --> Evidence["Static semantic visual and audit evidence"]
    Artifacts --> Freeze["Immutable input index"]
    Evidence --> Freeze
    Freeze --> Candidate["Immutable candidate"]
    Candidate --> Issuance["Trusted issuance acknowledgment"]
    Issuance --> Review["Independent pinned review"]
    Review --> Delivery["Delivery parent records"]
    Candidate --> Delivery
    Delivery --> Envelope["Immutable provenance envelope"]
    Envelope --> Seal["External terminal check and receipt"]
    Seal --> Milestones["Effective delivery milestones"]
    Milestones --> Merge["Explicit user Merge"]
```

The architecture has four evidence boundaries:

1. **Baseline boundary:** original permitted bytes, Git state, inventories, ownership, and exclusions.
2. **Candidate boundary:** finalized implementation artifacts and pre-candidate evidence selected by an immutable input index.
3. **Delivery boundary:** independent review, post-candidate verification, delivery observations, reports, and envelope records.
4. **Terminal boundary:** external sealing results and trusted acknowledgment. These records are not inputs to their own validation.

The original baseline is never replaced. Supplemental snapshots retain their parent and original baseline references. Task-induced changes are always compared with the original baseline; a supplemental snapshot cannot erase their attribution.

**Execution dependencies**

```mermaid
flowchart TD
    F01["FC-01 Baseline and planning"] --> F02["FC-02 Validator and baseline gates"]
    F02 --> F03["FC-03 Activity children"]
    F03 --> F04["FC-04 Class children and references"]
    F04 --> F05["FC-05 Algorithms mappings glossary README"]
    F05 --> F06["FC-06 Complete static gates"]
    F06 --> F07["FC-07 Page inspections"]
    F07 -- "Approved" --> F08A["FC-08A Antislop audit"]
    F07 -- "Rendering unavailable" --> Release["Scoped blocked path release"]
    Release --> F08A
    F08A --> F08B["FC-08B Remediation and recheck"]
    F08B --> F08C["FC-08C Freeze and issue"]
    F08C --> F09["FC-09 Independent review"]
    F09 -- "Corrections required" --> F10["FC-10 New attempt"]
    F10 --> Resume["Resume affected tasks"]
    Resume --> F08C
    F09 -- "Delivery outcome recorded" --> F11A["FC-11A Delivery records"]
    F11A --> F11B["FC-11B Provisional validation"]
    F11B --> F11C["FC-11C Finalize and seal"]
    F11C -- "User authorization" --> F12["FC-12 Merge record"]
```

FC-03 contains FC-03-A01 through FC-03-A09 and FC-03-INDEX. FC-04 contains FC-04-C01 through FC-04-C05, followed by FC-04-REF. These children execute sequentially and require individual acceptance evidence even when no correction is needed.

FC-05 contains FC-05-P001 through FC-05-P036, one mapping child incorporating each exact canonical ID, FC-05-GLOSSARY, and FC-05-README. Algorithm task numbers map to preserved identities through the manifest. The glossary precedes final language checks; README synchronization follows content synchronization.

FC-07 has one declared child for every manifest page, including any approved replacement pages. FC-08 and FC-11 are aggregate identifiers, not independently sufficient acceptance units.

FC-10 allocates a monotonically increasing attempt and identifies the requesting review, previous candidate, repeated task instances, and permitted evidence reuse. Every new candidate receives its own FC-09 review.

**Blocked rendering path**

Only an unavailable approved rendering facility permits a dependency release from FC-07 to FC-08A. The release:

- Names blocked page children and retained UNCHECKED criteria.
- References capability evidence and page handoffs.
- Identifies the receiving task, actor, timestamp, and release scope.
- Leaves FC-07 blocked and unapproved.
- Propagates the blocker through candidate issuance, review, and delivery.

The dependency evaluator accepts this release only for FC-08A continuation. It cannot release ownership, inventory, semantic, or other failures. An issued candidate using this path receives “Changes requested” and may reach sealed blocked delivery.

**Task lifecycle**

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> delegated: Assign
    delegated --> in_progress: Start
    in_progress --> in_review: Submit
    in_review --> approved: Evidence accepted
    in_review --> changes_requested: Correction required
    changes_requested --> in_progress: Revise
    in_progress --> blocked: Dependency unavailable
    in_review --> blocked: Dependency unavailable
    blocked --> in_progress: Resume work
    blocked --> in_review: Resume review
    in_progress --> failed: Abandon attempt
    changes_requested --> failed: Abandon attempt
    approved --> superseded: Replacement accepted
    failed --> superseded: Replacement recorded
```

Each transition is an append-only event with task, attempt, actor, timestamp, reason, and evidence. A blocked event specifies its intended resume state. A failed attempt remains historical; supersession identifies its replacement. Approval requires applicable child acceptance evidence.

**Candidate and delivery custody**

```mermaid
sequenceDiagram
    participant W as Worker
    participant P as DeliveryParent
    participant T as TrustedEvent
    participant R as Reviewer
    participant V as Validator

    W->>W: Finalize retained inputs and immutable index
    W->>W: Finalize candidate bytes
    W->>P: Submit candidate identity path length and digest
    P->>T: Acknowledge exact issuance values
    W->>W: Retain issuance receipt
    R->>T: Retrieve issuance acknowledgment
    R->>V: Verify pinned candidate and retained inputs
    R->>R: Reopen source and inspect evidence
    R->>P: Publish immutable review
    P->>P: Allocate delivery version
    P->>V: Validate provisional records
    P->>P: Finalize records and envelope
    P->>V: Run external terminal checks
    V->>P: Return external seal receipt
    P->>T: Publish receipt and envelope digests
```

Frozen inputs never require candidate digests, future verdicts, or delivery outcomes. Candidate bytes exclude the candidate itself, receipts, selection pointers, and post-candidate records. Reports exclude their own hashes and their containing envelope’s digest. The sealed envelope excludes its own bytes and its current seal receipt.

## Components and Interfaces

**Execution parent and manifest**

`docs/fase-c-diagram/execution/parent.md` is the executable coordination document. Every standalone brief contains:

- Task ID, title, goal, assignee, and necessary context.
- Exact artifact paths and independently attributable child instances.
- Scope, exclusions, shared contracts, and dependency IDs.
- Verifiable acceptance criteria and required evidence.
- Blocker handling, review responsibility, and resume conditions.

`manifest.json` is the package contract. It declares exact paths before creation, dependency inputs, exclusions, preservation targets, inventories, page contracts, approvals, schemas, gate impacts, review partitions, facilities, and task instances.

Canonical inventory values are imported from approved materials rather than inferred from source. Their absence or mismatch blocks inventory-dependent corrections until product-owner resolution.

The allowed fixed paths are exactly those in R03-AC01. History, object, event, run, and render paths follow R03-AC02, but every instantiated path must also be individually declared. A naming pattern does not authorize directory-wide writes.

**Baseline and ownership manager**

FC-01 records:

- `git rev-parse HEAD`.
- Branch name or detached state.
- Exact `git status --porcelain=v1 --untracked-files=all` output.
- Enumerated dependency identities, owners, revisions or hashes, availability, retention, access, and purpose.
- Exact permitted bytes and hashes for declared evidence and preservation targets.
- Reused TASK-552 and TASK-565 outputs and remaining gaps.
- Original inventory, audit sequence, and criterion planning.

An already staged, modified, or untracked target cannot be edited until ownership reconciliation is explicit. User-authored and unknown-owner changes require the user’s authorization. Read-only inspection and independent validator preparation may continue.

Published content evidence excludes secrets, prohibited `.env` variants, credentials, private keys, token stores, repository internals, dependency directories, and unrelated content. Sensitive preservation comparisons use local custodian attestations without publishing hashes or values.

Symlinks retain their target string without traversal. Required resolved content is separately declared as an in-repository regular file. Submodules retain commit and dirty state without recursive hashing unless authorized.

Supplemental snapshots record changed paths, old and new hashes, attribution, authorization, retained-byte locations, reconciliation, and affected criteria. Source changes invalidate candidates relying on previous bytes. Updating line numbers does not restore validity.

**Source closure and claim registry**

`claims.json` contains a finite file/symbol traversal:

```mermaid
flowchart TD
    Start["Cited entry point or definition"] --> Pair["Normalize file and symbol"]
    Pair --> Seen{"Already visited"}
    Seen -- "Yes" --> Existing["Record existing node edge"]
    Seen -- "No" --> Inspect["Inspect documented behavior"]
    Inspect --> Edges["Classify relevant outgoing edges"]
    Edges --> Local["Include repository dependencies"]
    Local --> Pair
    Edges --> Unrelated["Exclude unrelated symbol with reason"]
    Edges --> Boundary["Record terminal contract"]
    Edges --> Environment["Record conditional environment branches"]
    Existing --> Complete["Evaluate closure completeness"]
    Unrelated --> Complete
    Boundary --> Complete
    Environment --> Complete
```

Relevant calls, imported values, types, schemas, configuration, and side-effect ordering are included. Each normalized pair is processed once. Every outgoing edge is included, already visited, unrelated with a precise reason, or a declared terminal boundary.

Third-party boundaries record installed versions or immutable build identities and authoritative contracts. Dependency directories are not recursively inspected. Claims about internals beyond those contracts require separately approved evidence or remain UNCHECKED.

Repository-owned generated contracts are included where required. If generated output cannot be copied, its generator identity, input hashes, and authoritative contract are recorded. An unavailable necessary definition prevents proof.

Environment evidence records variable names, possible branches, and conditions without values. Undetermined active branches remain conditional.

Canonical claims use the R12-AC13 structure. Citations bind snapshot, path, retained object, hash, exact symbol, and inclusive one-based line span. Occurrences identify Markdown anchors or Draw.io page and cell IDs. Artifacts carry exact `[claim:CLM-0001]` and `[cite:CIT-0001]` markers.

Lexical citation resolution and semantic support are separate checks. Every source-backed note and behavioral assertion must be registered.

**Artifact correction worker**

The worker corrects documentation against inspected source without implementing desired behavior.

| Area | Required inspection and correction contract |
|---|---|
| A01 | Inspect the forgot-password route and closure. Represent actual token persistence, email scheduling or awaiting, rejection handling, and generic-response ordering. Do not claim guaranteed delivery or unsupported logging. |
| A02 | Inspect both admin-user routes and `roles.ts`. Derive owner restrictions and endpoint-specific 401 or 403 branches from handlers rather than the general admin convention. |
| A05 | Inspect the Midtrans route, `processMidtransNotification`, order helpers, and schema. Separate the actual `PaymentLog` triple-unique constraint and locking from first-write-wins `paymentTransactionId` mapping. Preserve source-confirmed guards, shipping-inclusive amount checks, transaction boundaries, logging, mutations, and HTTP outcomes. |
| A07 | Inspect orders route and `createOrder`. Remove obsolete call-path claims. Derive validation, `CheckoutError`, database prices, POS shipping, cash transaction boundaries, and pending flows from retained source. |
| C01–C05 | Check every model, field, optionality, cardinality, enum, and operation. Label actual modules and free functions accurately. Correct the `PasswordResetToken` citation using its actual span. Register every source note. |
| Cross-artifact | Preserve actual statuses, checkout idempotency and recovery, supported review eligibility, print versus PDF behavior, and “Nomor Resi” terminology. Inspect chatbot entry points and dependencies, including relevant untracked files. |

A completed inspection that disproves a claim yields FAIL until documentation is corrected. An unavailable necessary input yields UNCHECKED. Unsupported chatbot implementation does not permit deletion or redefinition of canonical product scope.

Pseudocode retains all existing identities and unique anchors. Narrative instructions use Indonesian declarative or imperative sentences. Source identifiers, paths, enum values, and quoted source retain exact spelling and code formatting. README supplies the shared glossary.

**Draw.io structural interface**

The master is native editable XML with exactly one direct `mxGraphModel` child per `diagram`. Encoded diagram payloads require approved diagrams.net normalization before the applicable snapshot.

Each page has:

- Exact manifest ID, name, and order.
- A4 landscape dimensions of 1169 × 827 units and `pageScale=1`.
- Page-local unique cell IDs, including roots.
- Page-local parent, source, and target references.
- Explicit manifest-backed cross-page navigation.
- Native text, shapes, lanes, compartments, connectors, endpoints, and waypoints.
- No raster, linked images, data-image payloads, image-backed styles, external SVG dependencies, or flattened SVG replacements.

Element contracts specify lane content rectangles, membership, permitted containment, connector endpoints and direction, decision exits, explicit junctions, and outside-lane elements.

A split requires diagrams.net evidence of a complete visual-criterion failure, considered alternatives, replacement identities, reference migration, and explicit product-owner approval before editing.

**Page hash service**

The page identity algorithm is `drawio-page-c14n2-sha256-v1`:

1. Read the retained UTF-8 master and reject DTDs and external entities.
2. Select exactly one complete `diagram` subtree by exact ID.
3. Serialize it using Python standard-library `xml.etree.ElementTree`, excluding its sibling tail.
4. Apply `ElementTree.canonicalize` with `with_comments=False`, `strip_text=False`, and `rewrite_prefixes=False`.
5. Encode the output as UTF-8 without BOM or an added newline.
6. Compute SHA-256 and record algorithm, Python version, page ID, page hash, and master-file hash.

The master-file SHA-256 remains the exact file identity. Page hashes do not replace it.

**Validator interface**

The mandatory repository-root commands are:

```bash
python3 docs/fase-c-diagram/execution/validate.py fixtures
python3 docs/fase-c-diagram/execution/validate.py check --snapshot baseline --gate all
python3 docs/fase-c-diagram/execution/validate.py check --snapshot current --gate structure
python3 docs/fase-c-diagram/execution/validate.py check --snapshot current --gate coverage
python3 docs/fase-c-diagram/execution/validate.py check --snapshot current --gate references
python3 docs/fase-c-diagram/execution/validate.py check --snapshot current --gate scope
python3 docs/fase-c-diagram/execution/validate.py check --snapshot current --gate provenance
python3 docs/fase-c-diagram/execution/validate.py check --snapshot current --gate all
```

The implementation may expose additional documented pinning and terminal-sealing options. Those interfaces must be schema-declared, fixture-tested, and recorded as exact commands. They cannot weaken the mandatory command behavior.

| Gate | Responsibility |
|---|---|
| `structure` | XML, page contracts, native editability structures, references, imagery prohibition, page hashes, conservative bounds |
| `coverage` | Exact algorithm definitions, mapping and index inventories, canonical set equality, approved revisions |
| `references` | Anchors, citation registrations, retained bytes, spans, symbols, hashes, completeness |
| `scope` | Original-baseline comparison, ownership attribution, exact allowlist, Git index changes, preservation |
| `provenance` | Schemas, object integrity, selections, snapshot relationships, custody, candidate receipts, envelope mode |
| `all` | Complete applicable static suite with every subcheck retained |

`baseline` reads only the immutable baseline index and original retained bytes. Missing original files remain absent. Checker identity and frozen expectations are recorded separately.

`current` reads exactly one active selection, validates its matching immutable selection record, and reads tested bytes only from indexed retained objects. It never substitutes working-tree content. Working-tree comparison is separate and detects drift.

Independent review pins both the candidate receipt and its input index. A later active selection cannot redirect the review.

**Visual inspection interface**

The delivery parent approves a concrete official diagrams.net web or draw.io Desktop facility before use. The register records exact build, access location, connector identity where exposed, approver, and evidence. Unknown versions do not qualify.

For every page, the inspector:

1. Imports and navigates the exact master.
2. Exports one A4 landscape PDF page per declared diagram page with no crop, selection-only export, padding, fit, shrink, or extra scaling.
3. Measures PDF dimensions as 297 × 210 mm.
4. Records every text run’s inherited style, overrides, scale, category, size, and threshold result.
5. Inspects at actual physical size or calibrated size using a measured 100 mm reference.
6. Inspects the off-page canvas and boundaries as well as the PDF.
7. Performs native editability actions and undoes or discards changes.
8. Confirms unchanged saved-master length and hash.

Printed size is computed using:

```text
x_pt = x_units × (297 × 72 / 25.4) / 1169
y_pt = y_units × (210 × 72 / 25.4) / 827

printed_font_pt =
    native_font_size × cumulative_uniform_text_scale
    × min((297 × 72 / 25.4) / 1169,
          (210 × 72 / 25.4) / 827)
```

Body and decision text require at least 10 pt. Title, label, annotation, and citation text require at least 9 pt. Every rich-text run is measured; reclassification cannot lower a threshold. Unresolved overrides or nonuniform scaling fail until removed or measured with an approved PDF text inspector. A discrepancy exceeding 0.1 pt blocks measurement reconciliation.

No custom XML renderer qualifies as editor proof. No installation or scripting of Playwright, Puppeteer, Cypress, or Selenium is permitted.

**Independent review and delivery interfaces**

The reviewer receives the frozen candidate, trusted issuance receipt, requirements, contracts, and retained evidence without private worker reasoning. The reviewer independently verifies custody, reruns fixtures and static gates, reopens every claim’s necessary source spans, and inspects every page’s visual and editability evidence.

Criterion partitions are computed from stable requirement IDs:

- **Implementation set:** Requirements 1–15, excluding R02-AC09, R14-AC06, R14-AC10, R14-AC11, and R14-AC12.
- **Delivery-parent set:** those five exceptions plus every Requirement 16 criterion.
- **Terminal set M:** R14-AC11, R14-AC12, R16-AC09, and R16-AC11.
- **Ordinary delivery set D:** delivery-parent set excluding M.

The independent report contains exactly one result per implementation criterion. The selected delivery CSV contains exactly one observation per D criterion. Only the external seal receipt contains terminal results for M.

## Data Models

**Common serialization**

All JSON records use UTF-8 without BOM, LF newlines, a final newline, `schema_version: "1.0"`, and `record_type`. Duplicate keys, non-finite numbers, unsupported versions, and undeclared fields fail.

Paths are normalized repository-relative POSIX paths without absolute prefixes or `..`. Hashes are lowercase 64-character SHA-256 values over exact bytes, except the explicitly named page representation. Timestamps use RFC 3339 UTC. IDs are unique within declared namespaces, and references resolve exactly once.

CSV uses UTF-8 without BOM, RFC 4180 quoting, comma separators, LF record terminators, a header, and a final newline. Structured cells contain compact JSON. Empty cells are permitted only for declared nullable fields.

The manifest embeds complete versioned schemas, including report-block schemas and exact CSV declarations. The validator independently bootstraps common manifest rules and required sections before trusting embedded schemas.

**Record relationships**

```mermaid
erDiagram
    BASELINE ||--|| INPUT_INDEX : establishes
    BASELINE ||--o{ SNAPSHOT : preserves_origin
    SNAPSHOT ||--o{ CITATION : supplies
    INPUT_INDEX ||--o{ FILE_RECORD : enumerates
    FILE_RECORD }o--|| OBJECT : retains_bytes
    CLAIM ||--|{ OCCURRENCE : appears_at
    CLAIM }|--|{ CITATION : cites
    CLAIM ||--o{ SEMANTIC_REVIEW : assessed_by
    INPUT_INDEX ||--o{ RUN : tested_by
    INPUT_INDEX ||--o{ CANDIDATE : frozen_as
    CANDIDATE ||--|| ISSUANCE_RECEIPT : acknowledged_by
    CANDIDATE ||--o{ REVIEW : independently_assessed
    CANDIDATE ||--o{ ENVELOPE : delivered_by
    REVIEW }|--o{ ENVELOPE : referenced_by
    ENVELOPE ||--|| SEAL_RECEIPT : externally_observed
```

**Identity and storage**

| Identity | Contract |
|---|---|
| Attempt | `ATT-<three-digit-number>`, increasing without reuse |
| Input snapshot | `INP-<four-digit-number>` |
| Selection | `S<four-digit-number>` within an attempt |
| Candidate version | `C<two-digit-number>` within an attempt |
| Review | `R<four-digit-number>` within an attempt |
| Delivery version | `E<four-digit-number>` within an attempt |
| Task event | `T<four-digit-number>` within an attempt |
| Criterion | `R<two-digit-requirement>-AC<two-digit-item>` |
| Criterion subcheck | Stable declared suffix appended to its criterion |
| Candidate ID | Unique package, attempt, and candidate-version identity |

Content objects use:

```text
docs/fase-c-diagram/execution/objects/sha256/<sha256>.bin
```

Each regular-file record maps logical path, snapshot, presence, type, byte length, SHA-256, and retained object path. An existing object is verified before reuse and never replaced. Absence is explicit and distinct from an empty file.

Immutable records use the exact history layouts in R03-AC02. Fixed candidate, receipt, envelope, review, delivery CSV, final report, and worker-card paths are convenience copies of named immutable versions.

**Principal record contracts**

| Record | Core content |
|---|---|
| Baseline | Original snapshot, capture time, commit, branch state, exact Git status, file records, retained objects, exclusions, local attestations, closure policy |
| Supplemental snapshot | Parent and original baseline, deltas, attribution, authorization, reconciliation, retained objects, invalidated evidence |
| Input index | Attempt and snapshot, parent index, logical files and roles, source snapshot references, presence/type/length/hash/object |
| Active selection | Selection ID, one attempt, phase, immutable index path/digest, previous selection, candidate/receipt when issued |
| Expectations | Frozen expectation-set identity, baseline, validator hash, trusted pre-run receipt reference, criterion/gate expectations, passing subchecks, rationale, fixture expectations |
| Correction | Criterion/task/element, retained failing inputs, fixed expectation and digest, trusted pre-change receipt, checker, red/green runs, reviewer, regressions |
| Run | Exact command and working directory, time, checker hash, tested input hashes, gate/subchecks, criteria, output, exit code, status, prerequisites |
| Candidate | Required R14-AC03 identity and repository metadata, immutable index reference, frozen and source file records, preservation attestations, digest algorithm |
| Issuance receipt | Exact candidate path/length/digest, identities, index digest, issuer, acknowledging actor, trusted event and retrieval |
| Provisional envelope | Intended version, prior sealed link, candidate custody, record paths, existing hashes, reserved slots, proposed milestones |
| Sealed envelope | Final links and record hashes, candidate and receipt, review, post-candidate runs, delivery records, milestones, timestamp; no slots |
| Seal receipt | Exact envelope identity/length/digest, candidate and previous-envelope digests, checker and command, four terminal results, integrity/completion status, blockers, effective milestones |

Trusted receipt references may be reserved before finalizing an input. The external acknowledgment subsequently binds the finalized bytes. A record does not embed its own digest, and no baseline gate starts before the trusted pre-run acknowledgment exists.

Run output records are excluded from their own tested input lists. Pre-candidate results remain frozen; post-issuance results are separate delivery evidence.

**CSV contracts**

The exact headers are:

```csv
schema_version,row_id,row_type,criterion_id,attempt_id,plan_row_id,applicability,review_stage,artifact,element_id,snapshot_id,run_id,method,evidence_refs,status,rationale,actor,timestamp
```

```csv
schema_version,row_id,attempt_id,input_snapshot_id,claim_id,citation_ids,cited_spans,reviewer,reviewer_role,verdict,rationale,evidence_refs,timestamp
```

```csv
schema_version,row_id,attempt_id,input_snapshot_id,page_id,page_name,page_hash,master_sha256,record_kind,element_id,renderer,facility_approval_id,export_settings,pdf_measurements,viewer_calibration,text_measurement,category_minima,editability_action,saved_file_check,defect_counts,flow_results,handoff,criterion_ids,evidence_refs,inspector,timestamp,status,remaining_action
```

```csv
schema_version,row_id,criterion_id,attempt_id,candidate_id,candidate_digest,review_id,envelope_version,method,evidence_refs,status,rationale,actor,timestamp
```

Planning rows are unique per criterion and attempt, have `row_type=PLAN`, and an empty status. Observations reference their plan row and cannot duplicate criterion, attempt, run, and element. Earlier failures remain intact.

Evidence references, citation lists, criterion lists, and cited spans are JSON arrays.

Visual records use the discriminators `PAGE_SUMMARY`, `EXPORT`, `TEXT_RUN`, `EDIT_ACTION`, `SAVED_FILE_CHECK`, and `HANDOFF`. Their structured payloads follow R13-AC06 exactly. Required measurements cannot be replaced with prose or evidence references. Literal `null` is allowed only where the discriminator schema permits it.

Page summaries reference their component rows. The validator recomputes action coverage, six-category minima, defect counts, and aggregate status. Rows bind pre-candidate snapshot and master/page hashes rather than requiring a later candidate digest.

**Reports**

Each report contains only its exact title, one blank line, and one fenced JSON object with a final newline:

- `# Independent Review Report`
- `# Final Delivery Report`
- `# Worker Card`

All required R03-AC13 fields are enforced. Findings identify criterion, artifact or element, evidence, requested action, and closure check. Summaries reference their source records and carry recomputed status counts.

Seal-dependent milestones contain the exact expected receipt path and remain conditional in immutable reports. Effective states are determined externally after sealing.

**Milestone model**

| Milestone | Required evidence |
|---|---|
| `candidate_delivered` | Frozen accessible candidate and trusted issuance receipt |
| `verification_complete` | Required static, semantic, visual, editability, audit, and post-candidate provenance checks pass |
| `reviewer_approved` | Independent approval of the exact candidate digest |
| `envelope_sealed` | Terminal integrity validation and trusted external seal acknowledgment |
| `execution_complete` | Candidate delivery, verification, approval, ordinary delivery acceptance, and terminal completion validation |
| `awaiting_merge` | Execution complete without recorded user Merge |
| `merged` | Explicit user authorization and resulting immutable Merge reference |

Parent `Done` means `merged`. A blocked package can be delivered and integrity-sealed while verification, approval, and execution completion remain withheld.

## Error Handling

**Verification outcomes**

| Status | Meaning |
|---|---|
| `PASS` | An executed check established its requirement |
| `FAIL` | An executed check disproved a requirement or claim |
| `UNCHECKED` | A necessary check could not be completed |
| `NOT_APPLICABLE` | Evidence proves a conditional antecedent false, with justification |

Task states and verification statuses are separate.

Commands return `0` for PASS, `1` for FAIL, and `2` for UNCHECKED. Aggregation gives FAIL precedence, then UNCHECKED, then PASS. An all-NOT_APPLICABLE set aggregates to PASS with exclusions visible.

Malformed syntax, schemas, identities, contradictory records, stale hashes, and invalid links fail. Unavailable prerequisites remain UNCHECKED. Gate execution preserves all obtainable subcheck results rather than hiding failures behind an aggregate.

**Failure handling**

| Condition | Required response |
|---|---|
| Missing canonical inventory, approval, or required input | Block dependent tasks; identify owner, missing identity, and retrieval requirement |
| Existing target ownership unresolved | Stop edits to that target; continue independent read-only work |
| Unexpected baseline outcome | Preserve frozen expectations and actual result; investigate under a new run ID |
| Validator defect | Retain previous checker and results; use an isolated synthetic red-green correction |
| Documentation defect | Freeze correction expectation before editing; demonstrate red and green against retained bytes |
| Necessary source unavailable | Mark affected claims UNCHECKED; do not infer behavior |
| Completed source inspection contradicts claim | Mark FAIL and correct documentation within scope |
| Source or frozen bytes change | Reconcile ownership, retain supplemental evidence, invalidate affected candidate reliance, repeat affected checks and review |
| Unknown external change attribution | Keep scope unresolved and blocked |
| Task-induced change outside allowlist | FAIL scope; do not excuse through a supplemental snapshot |
| Unavailable approved renderer | Create every page handoff, block FC-07, and use only the narrowly permitted release |
| Visual defect | Preserve observations, correct through the correction protocol, and inspect new hashes |
| Candidate digest or trusted receipt mismatch | Fail custody; do not start or approve review |
| Review requests changes | Create a new attempt when corrective work resumes; preserve previous candidate and review |
| Frozen records need delivery correction | Allocate a new delivery version; never edit sealed or abandoned versions |
| Terminal seal failure | Preserve failed attempt, withhold affected milestones, and use the next delivery version for correction |

**Correction protocol**

Every correction is identified before mutation. Its record freezes the failing input hashes, criterion and element, independently fixed expected result, reproducible method, and trusted pre-change acknowledgment.

The retained pre-correction input must produce FAIL. An unavailable check is UNCHECKED and does not establish red. The corrected input must then produce PASS under the same expectation and method, followed by impacted regressions.

Semantic and visual checks may use repeatable human observations with element-specific evidence and independent expectation acknowledgment. Validator defects use synthetic fixtures.

A changed expectation requires a separately reviewed version and a new red run. Changing implementation and expectation together does not demonstrate correction.

**Non-circular sealing**

Delivery finalization proceeds in this order:

1. Select the receipted candidate, immutable review, previous sealed envelope, and unused delivery version.
2. Construct a provisional envelope with declared reserved slots.
3. Validate existing links, custody, paths, report contracts, ordinary criterion coverage, and slot rules.
4. Finalize ordinary observations and reports with conditional seal-dependent milestones.
5. Make records immutable and resolve all slots into the final envelope.
6. Run terminal validation externally against final bytes.
7. Write the separate seal receipt and publish a trusted digest-bearing acknowledgment.

The finite completion input set excludes M’s result records. The terminal checker does not validate or hash its own receipt in the same operation. A blocked outcome may receive an integrity seal without completion.

## Testing Strategy

Verification is documentation-specific. No application build, integration suite, installation, database operation, or payment transaction is required.

**Acceptance planning**

Before correction, the worker creates one planning row for every numbered acceptance criterion using stable IDs. Each row declares applicability, review stage, artifact or element, method, expected evidence, and dependencies. Nested tables and bullets become stable subchecks without replacing criterion IDs.

Observed results are append-only and identify attempt, snapshot, run, and element. Child task acceptance remains independently attributable.

**Validator fixtures**

Fixtures run in isolated synthetic inputs without touching real artifacts or contacting providers. Each negative fixture names one target subcheck and specifies the complete expected status vector and exit code. Unrelated applicable subchecks must pass. Deliberate multiple-fault fixtures declare their complete aggregate expectations.

Coverage includes:

- Malformed XML, duplicate page/cell IDs, dangling and cross-page graph references.
- Bounds violations, native-element defects, forbidden imagery, and invalid page contracts.
- Missing or duplicate algorithm, mapping, and index identities.
- Broken anchors, malformed citations, missing symbols, stale hashes, and missing retained bytes.
- Unauthorized changes, file-type changes, index changes, and invalid external-change reconciliation.
- Malformed JSON/CSV, duplicate keys, unsupported versions, missing fields, invalid statuses, and duplicate plans or observations.
- Invalid report structure, contradictory summaries, and incomplete criterion partitions.
- Bad candidate digests, missing or untrusted receipts, self-inclusion, mixed snapshots, mutable-byte substitution, and ambiguous selections.
- Invalid envelope links, unresolved sealed slots, self-hash dependencies, and incorrect terminal sets.
- Invalid visual payloads, incomplete text-run coverage, incorrect minima, missing edit actions, and inconsistent summaries.
- Baseline expectation mismatches and provenance failures.

Page-hash fixtures establish attribute-order invariance and sensitivity to page-name changes, graph changes, and text whitespace. Multipage fixtures establish exact page selection and sibling-tail exclusion.

**Baseline verification**

FC-02 freezes expectations before the first baseline run. The delivery parent records their digest and trusted pre-run acknowledgment. Expectations identify anticipated failures, passing subchecks, rationale, supporting inspection, and fixture results.

Baseline checks use original retained bytes, including explicit absence. Unexpected outcomes are investigated without rewriting expectations. Corrected validators receive new hashes and run IDs while earlier outputs remain retained.

**Static and semantic verification**

FC-06 runs the full static suite against synchronized inputs.

Source reviewers inspect every claim against all necessary cited spans and closure dependencies. Passing rationale explains the actual branch or definition. The independent reviewer reopens retained spans rather than accepting the worker’s conclusions.

Coverage tests confirm exact inventories, unique algorithm anchors, one canonical row per ID in both index and mappings, and equal canonical ID sets. Coverage totals are derived from individual evidence rather than historical claims.

Language review checks Indonesian narrative, glossary consistency, exact source identifiers, “Nomor Resi,” informal terms, unexplained abbreviations, and unsupported verification claims.

**Geometry and visual verification**

Conservative structural checks account for parent-chain transforms, offsets, rotations, strokes, arrowheads, waypoints, curve extrema, labels, and text extents. Unsupported conservative extent calculations remain UNCHECKED. Unresolved text scaling follows the stricter visual-measurement failure rule.

Approved editor and PDF inspection verifies:

- Every visible extent lies inside the inclusive page rectangle.
- Zero clipped glyphs or text intersections.
- Zero prohibited connector/text intersections.
- Zero positive-area overlap between unrelated shapes.
- Correct lane containment, arrow direction, labeled decision exits, routing, bridges, and explicit junctions.
- Required physical text sizes and calibrated actual-size readability.
- Native selection and editing of every used element type and mechanism.
- Unchanged saved-master bytes after undo or discard.

Every page receives evidence, including unchanged pages and the index. Missing element types receive page-specific NOT_APPLICABLE justification. Missing facilities receive complete UNCHECKED handoffs.

**Impact-driven reruns**

| Changed input | Required verification |
|---|---|
| Draw.io content or geometry | Structure, coverage, references, scope, provenance, affected semantics and visuals, audit |
| Pseudocode, mappings, index, glossary | Coverage, references, scope, provenance, affected semantics and language, audit; visuals when diagram text changes |
| Source evidence or closure dependency | Ownership reconciliation, affected source review and claims, references, scope, provenance, dependent content checks, audit, new candidate |
| Manifest, inventories, schemas, validator, fixtures | Fixtures and complete static suite, affected manual checks, audit |
| Pre-candidate evidence, matrix, audit | Schema/status consistency, affected evidence checks, scope, provenance, content checks where affected |
| Selection or input index | Uniqueness, object integrity, phase/candidate consistency, provenance |
| Review or delivery records | Envelope and report consistency, scope, delivery-parent checks, new seal receipt |

Unclassified changes or uncertain impact require the complete applicable suite. Reuse requires unchanged input hashes, checker and method identities, and an explicit reuse record.

**Audit, independent review, and completion**

FC-08A audits completed artifacts using the next unused audit sequence. FC-08B classifies findings, repairs in-scope defects through red-green checks, reruns affected verification, and re-audits changed hashes. Unresolved correctable failures or ownership issues block issuance.

FC-09 independently verifies the exact receipted candidate. “Approved” requires every implementation criterion to be PASS or validly NOT_APPLICABLE. Any required FAIL, UNCHECKED, or unjustified exclusion produces “Changes requested.”

The delivery parent then validates D and performs terminal checks for M against final immutable bytes. Automated checks recompute criterion-set equality, verdicts, summaries, custody, construction order, and milestone consistency.

Successful sealing establishes integrity of the recorded outcome. Execution completion additionally requires all required verification, independent approval, and delivery acceptance. Merge remains a separate, explicitly user-authorized milestone.