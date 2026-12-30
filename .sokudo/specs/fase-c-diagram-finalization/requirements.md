# Requirements Document

## Introduction

Fase C documentation for `fragrance-sandbox` shall be completed as one self-contained execution package that reuses the merged TASK-552 and TASK-565 artifacts. The package shall deliver an editable Draw.io master, source-aligned Indonesian pseudocode, reproducible verification documentation, and an after-completion antislop audit.

The inspected working tree, including recorded tracked modifications and relevant untracked source files, is authoritative for descriptions of implemented behavior. `HEAD` alone is not the behavioral baseline. Source evidence shall identify repository-relative paths, retained exact bytes, and SHA-256 hashes. Implementation evidence may establish behavior and implementation status; it shall not redefine canonical product scope without explicit product-owner approval.

Work shall correct documentation and diagram layout without changing application behavior. One specialist implementation worker shall execute sequential subtasks under one parent, followed by independent review. Immutable candidate inputs shall be frozen before candidate identity is issued. Independent-review and delivery records shall belong to a separate provenance envelope and shall not alter the candidate reviewed.

Artifact delivery, verification completion, reviewer approval, execution completion, envelope sealing, and user Merge are distinct milestones. The user retains Merge authority.

## Assumptions

- User delegates preparation of one complete execution package to finish the agreed Fase C deliverables; retain existing architecture and documentation format.
- Fase C scope is editable activity/class Draw.io, source-based pseudocode, and supporting execution and validation documentation. User performs application UI screenshots; DOCX revision, use-case/DFD redesign, and application changes remain deferred.
- Use one implementation worker sequentially for shared artifact ownership, followed by an independent reviewer. The delivery parent owns delivery validation and sealing.
- Preserve the existing 36 algorithm identities and 44 canonical use-case identities and meanings. Inventory changes require explicit product-owner approval.
- Retain one multipage master with index, A01–A09, and C01–C05 unless a page split receives the approval defined below.
- Antislop is an after-completion audit as already decided. No repeated timing question is required.
- Verification statuses are `PASS`, `FAIL`, `UNCHECKED`, and `NOT_APPLICABLE`. Planning and task lifecycle states are separate from verification statuses.
- `FAIL` means a performed check disproved a requirement or claim. `UNCHECKED` means the check could not be completed. `NOT_APPLICABLE` requires a demonstrably false conditional antecedent and recorded justification.
- If approved diagrams.net rendering facilities are unavailable, visual criteria remain `UNCHECKED`. A recorded dependency release permits audit, candidate issuance, independent review, and blocked delivery without approving the visual task or satisfying its checks.
- No installs, database operations, application changes, or alternate browser automation frameworks are required.
- “Self-contained” means all dependency locations, identities, access requirements, decisions, retained permitted evidence, and reproduction instructions are enumerated. It does not authorize copying unavailable, confidential, or out-of-scope inputs.
- Immutable records are never edited in place. Fixed delivery paths are convenience copies of explicitly identified immutable versions; a fixed path alone is not a historical identity.
- Terminal sealing checks are external to the records they seal. No acceptance record, report, envelope, or receipt shall require its own hash or its own validation result as an input.

### Requirement 1

**User Story:** As a product owner, I want an evidence-based baseline, so that documentation corrections reflect the actual repository and preserve existing work.

#### Acceptance Criteria

1. WHEN execution begins, THEN the implementation worker SHALL inspect applicable `AGENTS.md` instructions, repository status, current source, existing Fase C artifacts, original analysis materials, and merged TASK-552 and TASK-565 deliverables. The parent SHALL enumerate each required input by exact repository path or immutable external resource identifier, owner, revision or hash, required availability, retention method, and purpose. Missing required inputs SHALL block dependent work; assumptions SHALL NOT substitute for missing canonical inventories or approvals.
2. WHEN establishing the baseline, THEN the worker SHALL record `git rev-parse HEAD`, branch or detached state, `git status --porcelain=v1 --untracked-files=all`, and SHA-256 hashes of every declared evidence and preservation target, subject to criterion 1.9. The original baseline SHALL receive an immutable snapshot ID and SHALL never be replaced.
3. WHEN selecting behavioral evidence, THEN the worker SHALL inspect actual working-tree bytes, including relevant untracked source, and SHALL distinguish them from `HEAD` using recorded Git status and hashes. The baseline SHALL record the evidence-closure policy and each included file’s role.
4. WHEN preparing edits, THEN the worker SHALL establish the acceptance matrix at the exact path in Requirement 3 before artifact correction. Each criterion SHALL have one planning row defining applicability, review stage, target artifact or element, verification method, evidence expected, and dependencies. Observed results SHALL be additional rows with attempt and run identities; planning rows and earlier failures SHALL NOT be overwritten.
5. WHEN assessing existing artifacts, THEN the worker SHALL identify reused TASK-552 and TASK-565 outputs and remaining gaps, and SHALL preserve unrelated working-tree changes.
6. IF an intended target already contains staged, unstaged, or untracked work, THEN edits to that target SHALL stop until ownership is reconciled explicitly. The parent SHALL record the target, original baseline hash, existing owner where known, agreed ownership, and authorized reconciliation. User-authored or unknown-owner changes SHALL require the user’s explicit authorization before reconciliation.
7. IF a target has unresolved ownership, THEN the worker MAY continue independent read-only inspection and validator preparation but SHALL NOT overwrite, reset, stage, or replace that target.
8. IF relevant source or an inspected artifact changes after baseline capture, THEN the worker SHALL preserve the original baseline and create a separately identified supplemental snapshot with parent snapshot ID, changed paths, old and new hashes, attribution, authorization, retained-byte locations, and affected criteria. A source-evidence change SHALL invalidate any candidate relying on its previous bytes and block continued reliance until ownership reconciliation and affected verification are complete. Updating citation line numbers alone SHALL NOT resolve that invalidation.
9. WHEN recording repository state, THEN content hashing and retention SHALL be limited to explicitly enumerated evidence and preservation targets. Secret-bearing files, `.env` variants other than approved examples, credentials, private keys, token stores, repository internals, dependency directories, and unrelated files SHALL be excluded from published content evidence. Exclusions and their rationale SHALL be recorded. Symlinks SHALL be recorded by link target without traversal; evidence requiring their contents SHALL separately declare the resolved in-repository regular file. Submodules SHALL be recorded by commit and dirty state without recursive hashing unless separately authorized. Sensitive preservation hashes, if needed, SHALL remain local and SHALL NOT be published; an identified custodian’s comparison attestation SHALL state the result and comparison method without disclosing values.
10. WHEN defining source evidence, THEN the worker SHALL construct a finite closure using these inclusion and stopping rules:

    - Start with each cited route, symbol, schema definition, configuration value, or entry point.
    - For each included symbol, follow repository-local calls, imported values, types, and configuration references used in its documented branch, response, validation, state mutation, transaction, or side-effect ordering.
    - Include each reachable helper that contributes such a value or operation. Record unrelated imports as excluded with the exact unused symbol or branch reason.
    - Process each normalized file/symbol pair once. Cycles SHALL terminate through a visited-pair set. Every processed pair SHALL have explicit included edges or a terminal boundary.
    - Include repository-owned schema and generated definitions needed to establish fields, constraints, enums, or call contracts. If generated output is excluded from copying, retain its generator identity, input hashes, and authoritative contract; an unavailable generated definition needed to prove a claim SHALL make that claim `UNCHECKED`.
    - Stop at third-party package, framework, runtime, database-engine, network-provider, or operating-system boundaries. Record the installed version or immutable build identity and authoritative contract relevant to the assertion. Do not recursively inspect dependency directories. A claim about package internals beyond that contract SHALL require separately approved evidence or remain `UNCHECKED`.
    - For environment-dependent branches, enumerate each referenced variable name, possible branch, and declared condition without retaining secret values. A branch that cannot be determined from permitted evidence SHALL be documented conditionally; no active-environment claim SHALL be inferred.
    - Closure is complete only when every included pair has all relevant outgoing edges classified as included, already visited, unrelated with reason, or a declared terminal boundary. There SHALL be no arbitrary depth limit or unresolved edge hidden by the word “material.”

    `claims.json` SHALL retain the traversal, boundary records, and termination result. Source inspection SHALL NOT be described as runtime proof.
11. IF concurrent changes occur outside the allowlist, THEN `scope` SHALL initially report an unresolved difference. The parent SHALL distinguish task-owned changes from independently attributable changes using ownership records, timestamps or external change references, and old/new hashes. A supplemental snapshot MAY acknowledge authorized external changes but SHALL NOT change the original comparison origin or excuse task-induced changes. Unknown attribution SHALL remain blocked; task-induced out-of-scope changes SHALL fail.
12. WHEN capturing any baseline or supplemental evidence, THEN the worker SHALL retain the exact permitted regular-file bytes before edits, including modified tracked files and relevant untracked files. Records SHALL map logical path, snapshot ID, byte length, SHA-256, and retained object path. Objects SHALL use `docs/fase-c-diagram/execution/objects/sha256/<sha256>.bin` and SHALL never be replaced. Missing original artifacts SHALL be represented explicitly as absent, not as empty files. Every issued citation SHALL resolve to a retained object accessible to the reviewer. A hash, Git commit, or later working-tree copy alone SHALL NOT substitute for retained modified or untracked bytes. Restricted inputs SHALL use an authorized immutable retrieval identifier and access procedure; if exact bytes cannot be reopened, dependent checks SHALL remain `UNCHECKED`.

### Requirement 2

**User Story:** As a specialist worker, I want one complete execution package, so that I can finish the work without repeated missing-context dispatches.

#### Acceptance Criteria

1. WHEN organizing execution, THEN the package SHALL define one executable parent in `docs/fase-c-diagram/execution/parent.md`, assigned to one specialist implementation worker, with a separate independent reviewer and an identified delivery parent.
2. WHEN defining a task brief, THEN the parent SHALL include its task ID, title, goal, necessary context, exact artifact paths, scope, exclusions, verifiable acceptance criteria, assignee, explicit dependency IDs, and required evidence. Each brief SHALL be usable without conversation history. Aggregate tasks SHALL enumerate their independently attributable child instances before delegation.
3. WHEN defining the sequence, THEN the parent SHALL use these dependency identifiers:

   | Task ID | Deliverable or action | Depends on | Owner |
   |---|---|---|---|
   | FC-01 | Baseline, retained inputs, ownership reconciliation, inventory, and acceptance planning | None | Implementation worker |
   | FC-02 | Validator, committed expectations, isolated fixtures, correction-check protocol, and baseline gate run | FC-01 | Implementation worker |
   | FC-03 | Activity-page work, aggregated from FC-03-A01 through FC-03-A09 and FC-03-INDEX | FC-02; child instances execute sequentially | Implementation worker |
   | FC-04 | Class-page work, aggregated from FC-04-C01 through FC-04-C05, followed by FC-04-REF for cross-page citation completeness | FC-03; child instances execute sequentially | Implementation worker |
   | FC-05 | Algorithm instances FC-05-P001 through FC-05-P036, mapping instances for all 44 canonical IDs, FC-05-GLOSSARY, and FC-05-README | FC-04; glossary precedes final language checks; README follows synchronized content | Implementation worker |
   | FC-06 | Complete static gate run against synchronized inputs | Every FC-05 child approved | Implementation worker |
   | FC-07 | Page-specific diagrams.net inspection and layout repair, with one child per manifest page | FC-06 | Implementation worker and named inspector |
   | FC-08A | After-completion antislop audit and defect classification | FC-07 approved, or explicit blocked-path release under criterion 2.10 | Implementation worker |
   | FC-08B | Audit remediation and affected reverification; repeated audit until issuance-ready | FC-08A | Implementation worker |
   | FC-08C | Frozen candidate, retained inputs, and trusted issuance receipt | FC-08B approved | Implementation worker; delivery parent acknowledges receipt |
   | FC-09 | Independent review of one issued candidate | FC-08C approved | Independent reviewer |
   | FC-10 | New rework attempt when corrections are requested | Specific FC-09 review with “Changes requested” | Delivery parent and implementation worker |
   | FC-11A | Versioned delivery observations, final report, worker card, and proposed milestones | FC-09 completed, including “Changes requested” for blocked handoff | Delivery parent |
   | FC-11B | Provisional envelope construction and ordinary delivery validation | FC-11A | Delivery parent |
   | FC-11C | Immutable record finalization, envelope sealing, external seal receipt, and milestone publication | FC-11B; terminal checks in Requirements 14 and 16 | Delivery parent |
   | FC-12 | User-authorized Merge recording and subsequent envelope version | FC-11C and explicit user Merge authorization | Delivery parent |

   `FC-08` and `FC-11` SHALL be aggregate task IDs only. A parent task SHALL not substitute for child acceptance. Activity pages requiring no correction SHALL still receive page-specific inspection evidence. Algorithm task numbers SHALL map to preserved algorithm identities in the manifest; mapping child IDs SHALL incorporate the exact canonical ID. Each child SHALL have its own scope, acceptance evidence, correction records where applicable, and task state.
4. WHEN completing FC-02, THEN the worker SHALL freeze `expectations.json` before the first baseline gate run. It SHALL identify each expected baseline failure by criterion and gate, expected passing subchecks, rationale, supporting pre-run inspection, and fixture expectations. The parent SHALL record its digest and a trusted pre-run receipt, such as a parent-issued message or immutable tool event. A self-written timestamp alone SHALL be insufficient. Observed results SHALL be recorded separately.
5. WHEN a baseline result differs from the frozen expectation, THEN the worker SHALL investigate and record the explanation. Expectations SHALL NOT be rewritten retroactively. A validator correction SHALL preserve the previous validator hash and results, explain the defect, demonstrate the isolated red-green transition in criterion 2.11, and rerun the baseline under a new run ID.
6. WHEN an artifact changes, THEN the worker SHALL use the gate-impact matrix in `manifest.json` to rerun affected gates before advancing. The matrix SHALL cover every allowlisted artifact class and every static, semantic, visual, audit, review, and delivery check. Unclassified changes or uncertain impact SHALL require the complete applicable suite. FC-06 SHALL run the full static suite against synchronized inputs.
7. WHEN a required capability is unavailable, THEN the corresponding task SHALL enter `blocked`, name its unmet dependency IDs and evidence, and remain unapproved. Independent audit and reporting MAY continue only through a recorded release permitted by criterion 2.10; the unmet gate SHALL remain visible.
8. WHEN tracking execution, THEN task states SHALL be `pending`, `delegated`, `in_progress`, `in_review`, `changes_requested`, `blocked`, `approved`, `failed`, or `superseded`. State transitions SHALL be append-only events with task ID, attempt ID, actor, timestamp, reason, and evidence. `blocked` SHALL name the intended resume state; `failed` SHALL identify an abandoned unsuccessful attempt; `superseded` SHALL identify its replacement. Approval SHALL require the task’s applicable acceptance evidence.
9. IF rework is required, THEN FC-10 SHALL create a new monotonically numbered attempt, such as `ATT-002`, linked to the requesting review and previous candidate. Repeated tasks SHALL use instances such as `FC-07@ATT-002`. Each attempt SHALL issue a new candidate and receive its own FC-09 review. Earlier candidates, results, and reviews SHALL remain immutable and identifiable as superseded. The loop SHALL end only in approved delivery, an explicitly recorded blocked handoff, or product-owner cancellation; evidence from different attempts SHALL not be combined without an explicit hash-based reuse record.
10. IF FC-07 is blocked solely because an approved rendering facility is unavailable, THEN the delivery parent MAY issue a `blocked_path_release` dependency event allowing FC-08A to start. The event SHALL identify FC-07 and affected page children, retained `UNCHECKED` criteria, unavailable capability evidence, handoff rows, receiving task, actor, timestamp, and release scope. The dependency evaluator SHALL accept this event only for FC-08A’s continuation; it SHALL NOT treat FC-07 as approved or its checks as passed. Later tasks SHALL carry the same blocker. FC-08C MAY issue a candidate containing explicit visual handoffs; FC-09 SHALL return “Changes requested,” and FC-11 SHALL seal a blocked delivery. Other dependency failures SHALL not use this release.
11. BEFORE correcting each validator defect or artifact defect, THEN the worker SHALL create a uniquely identified correction record containing the criterion, exact failing input hashes, independently fixed expected result, and an isolated fixture or reproducible check. The check SHALL be executed against the retained pre-correction bytes and produce `FAIL`; unavailable execution SHALL be `UNCHECKED` and SHALL not establish a red result. After correction, the same expectation and method SHALL be rerun against the corrected bytes and produce `PASS`, followed by impacted regression checks. Semantic or visual corrections MAY use a repeatable human check with element-specific observations and an independent expectation acknowledgment. Validator defects SHALL use synthetic fixtures. The record SHALL retain red and green run IDs, checker hashes, artifact hashes, expectation digest, trusted pre-change receipt, and reviewer. A changed expectation SHALL require a separately reviewed version and a new red run; implementation and expectation SHALL not be changed together and presented as a demonstrated correction.
12. WHEN FC-08A finds defects, THEN FC-08B SHALL classify each as correctable within scope, dependent on unavailable approved capability, or dependent on an external decision. Correctable defects SHALL be repaired through criterion 2.11, impacted checks SHALL rerun, and affected audit findings SHALL be rechecked before FC-08B approval. Candidate issuance SHALL be blocked by unresolved correctable failures or unresolved ownership. A documented rendering blocker released under criterion 2.10 MAY remain `UNCHECKED`; it SHALL not be relabeled as resolved by the audit.

### Requirement 3

**User Story:** As a documentation maintainer, I want clear scope boundaries, so that source truth corrections do not become application changes.

#### Acceptance Criteria

1. WHEN selecting deliverables, THEN the package SHALL use these exact repository-relative paths and formats:

   | Path | Format and purpose |
   |---|---|
   | `docs/fase-c-diagram/diagram-sistem.drawio` | Native editable Draw.io XML master |
   | `docs/fase-c-diagram/pseudocode.md` | Markdown algorithms and canonical mappings |
   | `docs/fase-c-diagram/README.md` | Markdown reproduction instructions and candidate-input verification summary |
   | `docs/fase-c-diagram/execution/parent.md` | Execution parent, dependency inventory, and standalone briefs |
   | `docs/fase-c-diagram/execution/acceptance-matrix.csv` | Criterion plans and append-only pre-candidate observations |
   | `docs/fase-c-diagram/execution/manifest.json` | Allowlist, schemas, page and inventory contracts, approvals, and gate-impact matrix |
   | `docs/fase-c-diagram/execution/baseline.json` | Immutable original baseline |
   | `docs/fase-c-diagram/execution/snapshots.json` | Supplemental snapshot and reconciliation records |
   | `docs/fase-c-diagram/execution/active-attempt.json` | Explicit current-attempt and immutable input-index selection |
   | `docs/fase-c-diagram/execution/candidate.json` | Convenience copy of the selected immutable candidate |
   | `docs/fase-c-diagram/execution/candidate-receipt.json` | Convenience copy of its trusted issuance receipt |
   | `docs/fase-c-diagram/execution/provenance-envelope.json` | Convenience copy of the latest sealed provenance envelope |
   | `docs/fase-c-diagram/execution/validate.py` | Standard-library Python 3 documentation validator |
   | `docs/fase-c-diagram/execution/expectations.json` | Frozen pre-run baseline and fixture expectations |
   | `docs/fase-c-diagram/execution/fixtures.json` | Synthetic fixtures, isolated faults, and expected subcheck results |
   | `docs/fase-c-diagram/execution/corrections.json` | Append-only correction expectations and red-green evidence |
   | `docs/fase-c-diagram/execution/verification-results.json` | Append-only pre-candidate gate records |
   | `docs/fase-c-diagram/execution/claims.json` | Canonical claims, citations, closure records, and diagram element contracts |
   | `docs/fase-c-diagram/execution/semantic-review.csv` | Discrete claim-to-source manual reviews |
   | `docs/fase-c-diagram/execution/visual-review.csv` | Structured visual, measurement, editability, and handoff evidence |
   | `docs/fase-c-diagram/execution/delivery-acceptance.csv` | Convenience copy of selected immutable ordinary delivery observations |
   | `docs/fase-c-diagram/execution/antislop-audit.md` | Audit with unique sequence number and audited hashes |
   | `docs/fase-c-diagram/execution/review-report.md` | Convenience copy of the selected immutable independent review |
   | `docs/fase-c-diagram/execution/final-report.md` | Convenience copy of the selected immutable delivery report |
   | `docs/fase-c-diagram/execution/worker-card.md` | Convenience copy of the selected immutable delivery card |

2. WHEN preserving snapshots, candidates, renders, reviews, or envelope versions, THEN the package SHALL use the following deterministic paths under `docs/fase-c-diagram/execution/`:

   | Record | Relative path beneath the execution directory |
   |---|---|
   | Content-addressed retained bytes | `objects/sha256/<sha256>.bin` |
   | Baseline immutable index | `history/baseline/input-index.json` |
   | Attempt input snapshot | `history/<attempt-id>/inputs/<input-snapshot-id>/input-index.json` |
   | Versioned active selection | `history/<attempt-id>/selections/S<four-digit-number>.json` |
   | Candidate | `history/<attempt-id>/candidates/C<two-digit-number>/candidate.json` |
   | Candidate issuance receipt | `history/<attempt-id>/candidates/C<two-digit-number>/candidate-receipt.json` |
   | Independent review | `history/<attempt-id>/reviews/R<four-digit-number>/review-report.md` |
   | Delivery observations | `history/<attempt-id>/delivery/E<four-digit-number>/delivery-acceptance.csv` |
   | Final report | `history/<attempt-id>/delivery/E<four-digit-number>/final-report.md` |
   | Worker card | `history/<attempt-id>/delivery/E<four-digit-number>/worker-card.md` |
   | Provisional envelope | `history/<attempt-id>/delivery/E<four-digit-number>/provisional-envelope.json` |
   | Sealed envelope | `history/<attempt-id>/delivery/E<four-digit-number>/provenance-envelope.json` |
   | External seal receipt | `history/<attempt-id>/delivery/E<four-digit-number>/seal-receipt.json` |
   | Run output | `history/<attempt-id>/runs/<run-id>.json` |
   | Task or dependency event | `history/<attempt-id>/events/T<four-digit-number>.json` |
   | Diagram render | `renders/<attempt-id>/<input-snapshot-id>/<page-id>.png` or `.pdf` |

   Attempt IDs SHALL use `ATT-<three-digit-number>`; input snapshot IDs SHALL use `INP-<four-digit-number>`. Baseline metadata and earlier versions of fixed-path candidate inputs SHALL be recoverable through the immutable indexes and retained objects. Counters SHALL increase without reuse. A revised review SHALL use the next review number; every revised delivery record SHALL use a new envelope number. Rejected preparation versions SHALL remain identifiable and SHALL not be overwritten. Every exact instantiated path SHALL be declared before creation; these naming rules SHALL NOT authorize directory-wide writes.
3. WHEN assigning the audit number, THEN the worker SHALL inspect the enumerated existing audit sequence and record the next unused number in the audit title, manifest, and parent. The fixed audit path SHALL remain unchanged; existing content SHALL trigger the ownership policy.
4. WHEN initializing the package, THEN the worker SHALL establish the exact allowlist before creating delivery files. Only paths in criterion 3.1 and individually declared paths instantiated under criterion 3.2 SHALL be authorized.
5. WHILE executing the package, THEN the worker SHALL exclude application, source, schema, migration, dependency, and lockfile changes; database operations; installs; real or test payment/provider transactions; application UI screenshots; DOCX editing; original analysis/use-case/DFD changes; and unrelated cleanup.
6. WHEN documentation conflicts with implementation, THEN the worker SHALL correct behavioral descriptions and record evidence, subject to the canonical-scope approval rule in Requirement 11.
7. WHEN selecting verification, THEN the package SHALL use documentation-appropriate gates without requiring an application build or integration suite.
8. IF a discrepancy cannot be resolved within the allowlist, THEN the worker SHALL record its criterion, evidence, impact, responsible role, and concrete blocker without expanding scope silently.
9. WHEN writing machine-readable artifacts, THEN the package SHALL enforce these common serialization rules:

   - JSON SHALL be UTF-8 without BOM, use LF newlines and a final newline, reject duplicate object keys, and contain no non-finite numbers. Top-level objects SHALL contain `schema_version: "1.0"` and `record_type`. Unknown fields SHALL fail unless declared in that record’s versioned schema.
   - Hashes SHALL be lowercase 64-character SHA-256 hexadecimal strings over exact file bytes, except the explicitly defined Draw.io page representation in criterion 4.8.
   - Paths SHALL be normalized repository-relative POSIX paths without absolute prefixes, `..`, or ambiguous case substitutions.
   - Timestamps SHALL use RFC 3339 UTC. IDs SHALL be nonempty strings unique within their declared namespace. References SHALL resolve to exactly one existing record.
   - CSV SHALL use UTF-8 without BOM, comma separators, RFC 4180 quoting, LF record terminators, a header, and a final newline. JSON-valued cells SHALL contain compact valid JSON. Empty cells SHALL represent only explicitly nullable fields.
   - Verification status fields SHALL use only `PASS`, `FAIL`, `UNCHECKED`, or `NOT_APPLICABLE`. A `PLAN` row SHALL have an empty status.
   - `manifest.json` SHALL contain complete versioned schemas for all JSON record types, embedded report records, and exact CSV column declarations. `validate.py` SHALL validate required fields, types, enums, uniqueness, and foreign keys using the standard library.
   - The validator’s bootstrap manifest parser SHALL independently enforce common rules and required manifest sections before trusting embedded schemas.

10. WHEN defining record schemas, THEN the following content SHALL be mandatory:

    | Artifact or record type | Required content beyond common fields |
    |---|---|
    | `manifest.json` | Package ID, exact allowlist, dependency inputs, exclusions, preservation targets, page contracts, inventories, approvals, schemas, gate-impact rows, review partitions, facility approvals, task instances |
    | `baseline.json` | Snapshot ID, capture time, base SHA, branch state, exact Git status, file records, retained-object references, local comparison attestations, closure policy |
    | `snapshots.json` | Ordered supplemental records with parent and original baseline IDs, file deltas, ownership, authorization, reconciliation, retention locations, invalidated evidence IDs |
    | Input index | Snapshot and attempt identities, parent index where applicable, logical file records with presence/type/length/hash/object path, input-role classifications, source snapshot references |
    | Active selection | Selection ID, exactly one active attempt, input index path/hash, phase, candidate path/receipt when issued, previous selection reference |
    | Candidate | Fields in Requirement 14 |
    | Candidate receipt | Exact candidate path/length/digest, identities, issuer, acknowledgment actor, trusted external event identifier and retrieval method |
    | Provisional envelope | Intended envelope identity, previous sealed digest, candidate/receipt references, exact record paths, existing hashes, reserved slots, proposed milestones |
    | Sealed envelope | Final envelope fields in Requirement 14, with no reserved slots |
    | Seal receipt | External sealing results and fields in criterion 16.11 |
    | `expectations.json` | Expectation-set ID, baseline ID, validator hash, trusted pre-run receipt, criterion/gate expectations, rationale, fixture expectations |
    | `fixtures.json` | Fixture IDs, synthetic inputs, isolated target, complete expected subcheck vector, aggregate status and exit code |
    | `corrections.json` | Correction IDs, task/criterion/element, retained failing inputs, frozen expectation and receipt, red/green runs, checker identities, regression evidence |
    | Verification run | Fields in criterion 12.10; baseline and failed runs retained |
    | `claims.json` | Evidence snapshots/files, closure nodes/edges/boundaries, claims, citations, occurrences, semantic-review requirements, element contracts |
    | Task/dependency event | Event ID, task/attempt, old/new state or release type, actor, timestamp, reason, dependencies, evidence, intended resume state where blocked |

11. WHEN defining CSV schemas, THEN their exact columns SHALL be:

    | CSV | Required columns |
    |---|---|
    | `acceptance-matrix.csv` | `schema_version,row_id,row_type,criterion_id,attempt_id,plan_row_id,applicability,review_stage,artifact,element_id,snapshot_id,run_id,method,evidence_refs,status,rationale,actor,timestamp` |
    | `semantic-review.csv` | `schema_version,row_id,attempt_id,input_snapshot_id,claim_id,citation_ids,cited_spans,reviewer,reviewer_role,verdict,rationale,evidence_refs,timestamp` |
    | `visual-review.csv` | `schema_version,row_id,attempt_id,input_snapshot_id,page_id,page_name,page_hash,master_sha256,record_kind,element_id,renderer,facility_approval_id,export_settings,pdf_measurements,viewer_calibration,text_measurement,category_minima,editability_action,saved_file_check,defect_counts,flow_results,handoff,criterion_ids,evidence_refs,inspector,timestamp,status,remaining_action` |
    | `delivery-acceptance.csv` | `schema_version,row_id,criterion_id,attempt_id,candidate_id,candidate_digest,review_id,envelope_version,method,evidence_refs,status,rationale,actor,timestamp` |

    `evidence_refs`, citation lists, criterion lists, and cited spans SHALL be JSON arrays. Structured visual cells SHALL contain JSON objects or literal `null`, subject to the discriminated contracts in criterion 13.6. Row IDs SHALL be unique. Planning rows SHALL be unique per criterion and attempt. Pre-candidate observation rows SHALL reference their plan row. Duplicate observations with the same criterion, attempt, run, and element SHALL fail. A selected immutable delivery CSV SHALL contain exactly one observation for each ordinary delivery criterion; previous selections SHALL remain in earlier envelope versions.
12. WHEN identifying criteria, THEN identifiers SHALL use `R<two-digit-requirement>-AC<two-digit-item>`, such as `R07-AC03`. Each numbered acceptance criterion SHALL have exactly one stable ID. Tables and bullets inside an item SHALL be subchecks with stable declared suffixes, such as `R02-AC03/FC-07`; they SHALL NOT replace criterion IDs. Conditional criteria SHALL retain their IDs and applicability evidence. Approved splits SHALL add page-instance references without renumbering criteria. Attempts SHALL be separate fields.
13. WHEN producing `review-report.md`, `final-report.md`, or `worker-card.md`, THEN each file SHALL consist solely of its exact title line, one blank line, and one fenced `json` block with a final newline. Titles SHALL respectively be `# Independent Review Report`, `# Final Delivery Report`, and `# Worker Card`. The block SHALL contain one JSON object satisfying criterion 3.9; prose outside that structure SHALL fail. Each record SHALL contain package, attempt, candidate ID/digest, record ID, revision, actor, timestamp, and evidence references. Additional mandatory fields SHALL be:

    | Report | Required fields |
    |---|---|
    | Independent review | `review_id`, `reviewer_identity`, `independence_attestation`, `candidate_receipt_ref`, `criterion_results`, `run_refs`, `findings`, `verdict` |
    | Final report | `delivery_id`, `review_ref`, `delivery_acceptance_ref`, `criterion_summary`, `gate_summary`, `discrepancies`, `blockers`, `manual_handoffs`, `milestones`, `seal_dependency` |
    | Worker card | `parent_id`, `delivery_id`, `task_states`, candidate/receipt/envelope paths, `artifact_paths`, `task_owned_changes`, `gate_summary`, `discrepancies`, `manual_handoffs`, `review_ref`, `review_verdict`, `milestones`, `seal_dependency` |

    Each `criterion_results` entry SHALL contain `criterion_id`, `status`, `rationale`, `evidence_refs`, and `subcheck_results`. Findings SHALL identify criterion, artifact/element, requested action, and closure check. Summaries SHALL enumerate their source record references and status counts. Milestones SHALL be structured entries containing name, state, evidence references, and any sealing condition. Reports SHALL not contain their own hashes or their containing envelope’s digest. Automated comparison SHALL parse these objects rather than infer meaning from narrative text.

### Requirement 4

**User Story:** As a diagram editor, I want a native editable Draw.io master, so that future maintainers can modify activities and classes directly.

#### Acceptance Criteria

1. WHEN delivering the master, THEN activity nodes, decisions, text, lanes, classes, compartments, and connectors SHALL be native editable Draw.io elements. Text SHALL remain editable text; connectors SHALL be edge cells with editable endpoints and waypoints; lanes SHALL be editable container vertices; class compartments SHALL be separately editable child cells or native compartment/table rows with editable text. A single image, outlined text, flattened SVG, or indivisible imported group SHALL fail.
2. UNLESS a split is approved under criterion 4.3, THEN the master SHALL contain exactly 15 uniquely identified pages: the existing index identity, A01–A09, and C01–C05. The manifest SHALL record exact IDs, names, and order.
3. IF diagrams.net inspection demonstrates failure of any complete visual criterion in Requirement 13, including legibility, semantic complexity, routing, or bounds, THEN the worker MAY propose a split. The proposal SHALL identify failing measurements or element-specific evidence, alternatives considered, replacement identities, original-to-replacement mappings, and affected references. Explicit product-owner approval SHALL precede the split.
4. WHEN an approved split is applied, THEN the manifest SHALL record the approval reference and revised exact page count, IDs, names, and order. Indexes, anchors, mappings, citations, and validators SHALL preserve original-page traceability.
5. WHEN configuring pages, THEN every page SHALL use A4 landscape dimensions of 1169 × 827 diagram units, `pageScale=1`, and the boundary measurement rules in Requirement 13. Visible geometry SHALL fit inside the inclusive page rectangle.
6. WHEN delivering the master, THEN raster content SHALL be prohibited entirely, including embedded or linked logos, decorative images, thumbnails, image fills, and image-backed shapes. External SVG/image dependencies and flattened SVG replacements SHALL also be prohibited. Native vector shape primitives SHALL be permitted. The validator SHALL reject image cells, image-bearing styles, data-image payloads, and external image references.
7. WHEN verifying editability, THEN structural checks SHALL identify native element types and valid relationships. In diagrams.net, an inspector SHALL select and edit at least one instance of every element type used on each page, including each compartment, connector, and lane mechanism. The inspector SHALL change text, move a node, adjust a connector waypoint, and resize a container where those types exist, then undo or discard all changes. Element IDs, actions, outcomes, and unchanged saved-file hash SHALL be recorded. Missing types SHALL be `NOT_APPLICABLE` with page-specific evidence.
8. WHEN recording a page hash, THEN the package SHALL use `drawio-page-c14n2-sha256-v1`:

   - Require an uncompressed master with each `<diagram>` containing exactly one direct `<mxGraphModel>` child. Encoded diagram-text payloads SHALL be normalized through approved diagrams.net tooling before the applicable snapshot; remaining encoded payloads SHALL fail the candidate structure check.
   - Parse the retained UTF-8 master, rejecting DTDs and external entities, and select exactly one `<diagram>` by its exact ID.
   - Serialize that complete `<diagram>` subtree with Python 3 standard-library `xml.etree.ElementTree`, then apply `ElementTree.canonicalize` with `with_comments=False`, `strip_text=False`, and `rewrite_prefixes=False`.
   - Encode the canonical output as UTF-8 without BOM or an added newline and calculate SHA-256 over those bytes. Do not hash encoded diagram text, only the graph child, or a rendered image.
   - Record the algorithm identifier, Python version, page ID, page hash, and exact master-file hash. Canonicalization SHALL include page attributes, graph content, and preserved text whitespace; it SHALL exclude the selected element’s sibling tail.
   - The validator SHALL contain fixtures covering attribute order, page-name changes, graph changes, text whitespace, and multiple pages. Exact file identity SHALL always remain the master-file SHA-256, independently of page identity.

### Requirement 5

**User Story:** As an authentication documentation reader, I want A01 to describe the actual forgot-password flow, so that asynchronous email handling is represented accurately.

#### Acceptance Criteria

1. WHEN correcting A01, THEN the worker SHALL inspect `src/app/api/auth/forgot-password/route.ts` at the recorded working-tree snapshot.
2. WHEN source confirms token persistence followed by an asynchronous email attempt and a generic success response, THEN A01 and its pseudocode SHALL represent that ordering and response.
3. IF local email rejection is swallowed, THEN the documentation SHALL describe that handling without claiming guaranteed delivery or a route-level logged delivery error.
4. WHEN citing the flow, THEN affected notes and pseudocode SHALL use canonical claim and citation records in Requirement 12, including paths, symbols, exact line spans, and retained evidence-file hashes.
5. IF token persistence, email awaiting or scheduling, rejection handling, or generic-success ordering differs from the anticipated flow, THEN the worker SHALL document the actual branches and ordering, register the discrepancy and supporting closure evidence, and correct A01 and its pseudocode accordingly. An absent anticipated operation SHALL not be invented. If required inspection cannot be completed, the affected claim SHALL remain `UNCHECKED`.

### Requirement 6

**User Story:** As an access-control reviewer, I want A02 to distinguish owner authorization outcomes, so that account management permissions are documented precisely.

#### Acceptance Criteria

1. WHEN correcting A02, THEN the worker SHALL inspect `src/app/api/admin/users/route.ts`, `src/app/api/admin/users/[id]/route.ts`, and `src/lib/roles.ts`.
2. WHEN source confirms owner-only account listing and role updates, THEN A02 SHALL identify the owner actor and align preconditions, decisions, labels, and edges with that restriction.
3. WHEN these endpoints receive a request without a session, THEN the documentation SHALL show HTTP 401 where confirmed by the actual handlers.
4. WHEN these endpoints receive an authenticated non-owner request, THEN the documentation SHALL show HTTP 403 where confirmed by the actual handlers.
5. WHEN documenting outcomes, THEN the worker SHALL use endpoint-specific evidence instead of substituting a blanket admin authorization convention.
6. IF a stated outcome is unsupported by inspected handlers, THEN the worker SHALL document the actual branch and discrepancy with canonical claim and citation evidence.

### Requirement 7

**User Story:** As a payment-flow reviewer, I want A05 to represent the actual Midtrans webhook, so that ordering, idempotency, and HTTP outcomes are trustworthy.

#### Acceptance Criteria

1. WHEN correcting A05, THEN the worker SHALL inspect `src/app/api/webhook/midtrans/route.ts`, `src/lib/order-service.ts`, and relevant `PaymentLog` and order definitions in `prisma/schema.prisma`.
2. WHEN naming the webhook boundary, THEN documentation SHALL use `POST /api/webhook/midtrans` and `order-service.ts::processMidtransNotification` and SHALL remove references to a nonexistent `webhook-service`.
3. WHEN representing duplicate-delivery handling, THEN A05 and its pseudocode SHALL document the `PaymentLog` triple-unique constraint and transaction locking separately from gateway-ID mapping. Documentation SHALL identify the actual three fields, relevant lock, transaction boundary, and duplicate outcome.
4. WHEN representing `paymentTransactionId`, THEN documentation SHALL identify it as the first-write-wins gateway transaction ID mapping and describe its guarded write. That field alone SHALL NOT be presented as the duplicate-delivery mechanism.
5. WHEN representing webhook processing, THEN the flow SHALL preserve source-confirmed payload and signature checks and the ordering of guards, locks, logging, and mutations.
6. WHEN an order has a status other than `PENDING_PAYMENT`, THEN the flow SHALL place the applicable source-confirmed guard before gross amount verification.
7. WHEN documenting gross amount verification, THEN the flow SHALL use the source-confirmed total including server-side shipping.
8. WHEN documenting stock ownership, THEN the flow SHALL show checkout-owned stock decrement and no webhook stock decrement.
9. WHEN documenting responses, THEN the worker SHALL trace actual handler branches and distinguish deterministic rejection or duplicate outcomes returning 200, missing-order outcomes returning 404, and invariant, configuration, or transient failures returning 500 where source proves those outcomes.
10. IF an expected outcome differs from source, THEN the worker SHALL record the discrepancy and evidence rather than inventing an expected branch.

### Requirement 8

**User Story:** As a checkout documentation reader, I want A07 to describe the actual orders route, so that POS and cash-order behavior match implementation.

#### Acceptance Criteria

1. WHEN correcting A07, THEN the worker SHALL inspect `src/app/api/orders/route.ts` and `src/lib/order-service.ts`.
2. WHEN representing the route call path, THEN documentation SHALL show the direct `createOrder` call and remove `calculatePosTotals` and `PosError` from that path.
3. WHEN representing rejection paths, THEN documentation SHALL reflect actual validation and `CheckoutError` outcomes and source-confirmed responses.
4. WHEN representing totals, THEN documentation SHALL show database-derived prices and POS zero shipping as implemented.
5. IF source confirms cash order creation with `PAID` status and both history entries inside the `createOrder` transaction, THEN documentation SHALL show that transaction. Otherwise, it SHALL describe inspected ordering and record the discrepancy.
6. WHEN representing non-cash order creation, THEN documentation SHALL show the implemented pending flow.
7. WHEN reconciling older material, THEN the worker SHALL replace obsolete claims with current source evidence and explicit provenance rather than assuming an older or expected transaction boundary.

### Requirement 9

**User Story:** As a domain-model reviewer, I want all five class pages grounded in real models and boundaries, so that diagrams do not invent application structure.

#### Acceptance Criteria

1. WHEN auditing C01–C05, THEN the worker SHALL compare every represented model, field, optionality, cardinality, enum, and operation against `prisma/schema.prisma`, `src/auth.ts`, and actual service boundaries cited on those pages.
2. WHEN depicting free functions or service operations, THEN diagrams SHALL label actual module or function boundaries without inventing implemented object-oriented classes.
3. WHEN checking C01’s `PasswordResetToken` citation, THEN the worker SHALL locate the model in the inspected snapshot and replace the incorrect `RateLimitEntry` citation with the actual model span.
4. WHEN auditing references, THEN the worker SHALL inspect every diagram source note, including all class-page notes, and register every source-backed assertion in `claims.json`.
5. IF an existing class element lacks source support after completed inspection, THEN the worker SHALL correct or remove it and record the reason and affected references. An inspection that disproves support SHALL be `FAIL` until corrected.

### Requirement 10

**User Story:** As a reader of the complete package, I want consistent behavioral descriptions, so that related diagrams and algorithms do not contradict each other.

#### Acceptance Criteria

1. WHEN auditing behavior, THEN the worker SHALL preserve actual order statuses and exclude an invented `PACKED` status.
2. WHEN documenting checkout idempotency, THEN the package SHALL distinguish source-confirmed operation ordering, replay behavior, and recovery paths.
3. IF source allows reviews without a purchase, THEN documentation SHALL preserve that behavior without adding a purchase prerequisite.
4. WHEN documenting document output, THEN the package SHALL distinguish print functionality from PDF generation according to source.
5. WHEN referring to shipment tracking identifiers, THEN the package SHALL use “Nomor Resi” consistently in narrative text and diagram labels; exact source identifiers MAY remain unchanged in code-formatted citations.
6. WHEN correcting adjacent inconsistencies, THEN the worker SHALL limit them to declared pages, preserved algorithms, canonical mapping rows, or citations and references reachable from those elements. Each correction SHALL identify its criterion and artifact element in the matrix.
7. WHEN assessing chatbot coverage, THEN the worker SHALL inspect relevant working-tree files, including untracked files. Verification SHALL require a traceable entry point, capability implementation, and dependencies under the finite evidence-closure rule, with canonical path/symbol/span/hash records and retained bytes.
8. IF completed source inspection disproves a claimed chatbot capability or finds no supporting implementation, THEN that claim SHALL receive `FAIL` and SHALL be removed or corrected before approval. Canonical scope SHALL remain preserved, with implementation coverage marked unsupported or not implemented as appropriate. `UNCHECKED` SHALL be used only when inspection could not be completed, with the unavailable input or capability identified. A commit or application implementation SHALL NOT be required to repair documentation.

### Requirement 11

**User Story:** As a pseudocode reader, I want existing algorithms and canonical mappings preserved and synchronized, so that established coverage remains traceable.

#### Acceptance Criteria

1. WHEN establishing the inventory, THEN the worker SHALL record existing 36 algorithm identities and 44 canonical use-case identities and meanings in the manifest. A baseline mismatch SHALL require recorded product-owner resolution before inventory changes.
2. WHEN revising pseudocode, THEN the worker SHALL preserve exact identities, meanings, and counts. Source evidence MAY update behavioral descriptions and implementation status but SHALL NOT authorize adding, removing, merging, renaming, or redefining canonical use cases or algorithms.
3. IF an inventory change is necessary, THEN the worker SHALL record the previous inventory, proposed replacement, source evidence, reason, affected references, and explicit product-owner approval before editing. The approved revision SHALL become the validator’s expectation; an unapproved deviation SHALL fail.
4. WHEN writing pseudocode, THEN narrative instructions SHALL use Indonesian declarative or imperative sentences. Programming identifiers, API paths, enum values, and quoted source text SHALL retain exact spelling and code formatting.
5. WHEN applying terminology, THEN the README SHALL declare a glossary for shared terms. Each concept SHALL use one glossary term. Unexplained abbreviations, conversational fillers, and informal pronouns such as “kamu,” “nggak,” and “gak” SHALL be absent from pseudocode narrative.
6. WHEN checking canonical coverage, THEN the index and mapping table SHALL each contain exactly one row per canonical ID and equal ID sets matching the manifest inventory, unless criterion 11.3 authorizes a revision.
7. WHEN checking algorithms, THEN each manifest algorithm identity SHALL occur exactly once as a definition with a unique resolvable anchor.
8. WHEN checking cross-references, THEN every algorithm and page reference SHALL resolve to its intended anchor or manifest page.
9. WHEN resolving obsolete mismatch notes, THEN the worker SHALL replace them with current findings and provenance without presenting historical findings as current evidence.
10. WHEN assigning coverage totals, THEN the package SHALL derive them from per-use-case evidence. “43 source-verified plus one unchecked” SHALL appear only if fresh inspection confirms those counts and status meanings.
11. WHEN describing verification, THEN the package SHALL distinguish source inspection from runtime proof.

### Requirement 12

**User Story:** As a verifier, I want reproducible static gates, so that artifact integrity can be checked against the final candidate.

#### Acceptance Criteria

1. WHEN preparing verification, THEN `validate.py` SHALL use available Python 3 standard-library facilities and provide these exact commands from the repository root:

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

   `baseline` SHALL resolve only through `history/baseline/input-index.json` to original retained target bytes and the frozen baseline expectation set. Artifacts absent at baseline SHALL remain absent for that run. The checker and contracts used to evaluate the baseline SHALL be separately identified; later artifact bytes SHALL not fill baseline gaps.

   `current` SHALL resolve only through `active-attempt.json` as specified in criterion 12.17. After issuance, it SHALL verify the selected issued candidate and, when present, the selected sealed delivery envelope. Live preservation comparison SHALL be reported separately from retained-input content checking.
2. WHEN validating fixtures, THEN the suite SHALL include valid examples and independently isolated negative cases for malformed XML; duplicate page and cell IDs; dangling or cross-page graph references; boundary violations; forbidden images; missing or duplicate algorithm, canonical mapping, or index identities; unresolved or malformed citations; missing symbols; unauthorized file changes; and evidence hash mismatches. Each negative fixture SHALL fail its named target subcheck while unrelated applicable subchecks pass. Multiple-fault aggregation cases SHALL have an explicit expected status vector.
3. WHEN running `structure`, THEN PASS SHALL require valid native Draw.io XML; exact manifest page IDs, count, names, and order; valid native element structures; A4 dimensions and scale; complete conservative geometry bounds; valid page-hash extraction; and no forbidden imagery. Page IDs SHALL be document-unique. Cell IDs SHALL be unique within each page’s `mxGraphModel`, including root cells; conventional root IDs such as `0` and `1` MAY repeat across pages. Source, target, and parent references SHALL resolve within the same graph. Cross-page navigation SHALL use explicit manifest page references. The manifest SHALL record the selected diagrams.net version’s successful import/navigation check or its outstanding `UNCHECKED` status.
4. WHEN running `coverage`, THEN PASS SHALL require exact manifest algorithm, mapping, and index inventories, unique definitions and entries, and equality of canonical ID sets. Only an approved revision under criterion 11.3 MAY alter expectations.
5. WHEN running `references`, THEN PASS SHALL require resolution of every algorithm/page anchor and registered source citation, valid line spans and file hashes, accessible retained source bytes, and the cited symbol’s exact occurrence within its span. Every diagram source note and source-backed Markdown claim SHALL be registered. Semantic support SHALL require criterion 12.15; lexical resolution alone SHALL not prove agreement.
6. WHEN running `scope`, THEN PASS SHALL require classification of all additions, modifications, deletions, renames, file-type changes, and relevant Git index changes since the original baseline. Task-owned changes SHALL be within the exact allowlist. Pre-existing out-of-scope work SHALL remain unchanged except for explicitly reconciled external changes under Requirement 1.
7. WHEN proving application preservation, THEN `scope` SHALL compare declared preservation targets against the original baseline, including pre-existing relevant untracked source, schema, and migration files. Repository status and file inventories SHALL detect new, deleted, renamed, or type-changed out-of-scope paths without reading excluded contents. Excluded or sensitive targets SHALL use declared local comparison or metadata methods. An unresolved comparison SHALL be `UNCHECKED`; an attributed task-induced change SHALL be `FAIL`. PASS SHALL report zero task-induced application/source, schema, and migration changes and separately list pre-existing and reconciled external changes.
8. WHEN running `provenance`, THEN PASS SHALL require valid schemas, exact declared hashes, retained-object availability, valid snapshot relationships, matching externally receipted candidate digest where issued, and results linked to exact tested inputs. A pre-issuance run SHALL validate input provenance only. A provisional-envelope run SHALL identify reserved slots and SHALL not claim sealed-chain validation. Sealed-envelope validation SHALL verify its external receipt. These modes SHALL have distinct subcheck IDs.
9. WHEN running baseline checks, THEN the worker SHALL preserve actual failures and unavailable checks in `verification-results.json`. Corrections SHALL add records rather than replace baseline results.
10. WHEN recording a command, THEN each run SHALL contain `run_id`, `attempt_id`, `input_snapshot_id`, exact command, repository-relative working-directory reference, timestamp, validator hash, tested file hashes, gate and subcheck IDs, affected criterion IDs, exit code, captured output, status, and prerequisite failures. Issued-candidate runs SHALL additionally contain candidate ID, digest, and issuance receipt reference. External output files SHALL be individually allowlisted and hashed. A run SHALL not include its own output record among tested inputs.
11. WHEN returning verification results, THEN commands SHALL use `0=PASS`, `1=FAIL`, and `2=UNCHECKED`. `NOT_APPLICABLE` SHALL be a justified subcheck status without a separate exit code. Aggregation SHALL use `FAIL` if any applicable subcheck fails, otherwise `UNCHECKED` if any applicable subcheck is unchecked, otherwise `PASS`. An all-`NOT_APPLICABLE` set SHALL aggregate to PASS with exclusions visible. `--gate all` SHALL preserve every subcheck. Parsing, schema, identity, or contradictory-record errors SHALL be FAIL; unavailable prerequisites SHALL be UNCHECKED.
12. WHEN historical validator output exists, THEN the README SHALL label it historical and distinguish it from baseline and final-input commands actually executed.
13. WHEN validating citations, THEN `claims.json` SHALL be authoritative and SHALL use this canonical claim structure:

    ```json
    {
      "claim_id": "CLM-0001",
      "text": "Exact documentation assertion.",
      "criterion_ids": ["R05-AC02"],
      "occurrences": [
        {
          "artifact": "docs/fase-c-diagram/pseudocode.md",
          "locator_type": "markdown_anchor",
          "locator": "algorithm-existing-id"
        }
      ],
      "citation_ids": ["CIT-0001"]
    }
    ```

    Each citation SHALL contain `citation_id`, `snapshot_id`, `path`, `sha256`, `retained_object_path`, `symbol`, `start_line`, and `end_line`. Lines SHALL be one-based, inclusive, and counted by LF-delimited source bytes after UTF-8 decoding without rewriting bytes. `symbol` SHALL be an exact substring within the span. Occurrences SHALL identify Markdown anchors or Draw.io page ID plus cell ID. Human-readable artifacts SHALL carry exact markers `[claim:CLM-0001]` and `[cite:CIT-0001]`; citation markers SHALL belong to registered claim occurrences. Free-form path prose SHALL not count as a citation. A source-looking note or behavioral assertion without registration SHALL fail the reference-completeness audit.
14. WHEN exercising the validator, THEN fixtures SHALL also cover malformed JSON and CSV, duplicate JSON keys, unsupported schema versions, missing fields, duplicate criterion plans or observations, invalid statuses, malformed report blocks, inconsistent summaries, bad candidate digests, missing or untrusted issuance receipts, candidate self-inclusion, invalid envelope links, reserved slots in sealed envelopes, invalid meta-validation sets, mixed snapshot identities, missing retained bytes, stale source hashes, ambiguous active attempts, mutable-byte substitution, invalid visual structured cells, and invalid external-change reconciliation. Baseline expectations and provenance failures SHALL have isolated fixtures. Fixtures SHALL not alter real artifacts or contact databases or providers.
15. WHEN assessing semantic agreement, THEN a named source reviewer SHALL inspect each claim against every necessary cited span and closure dependency. `semantic-review.csv` SHALL record claim ID, citation IDs, exact path/span/hash/snapshot tuples, reviewer identity and role, verdict, rationale explaining support or contradiction, and evidence links. The independent reviewer SHALL inspect every claim’s record and independently reopen its retained cited source spans. Incomplete inspection SHALL be UNCHECKED; contradicted or insufficient support after completed inspection SHALL be FAIL. Passing records SHALL explain the relevant branch or definition.
16. WHEN applying the gate-impact matrix, THEN it SHALL include at least these dependencies:

    | Changed input | Required reruns |
    |---|---|
    | Draw.io content or geometry | Structure, coverage, references, scope, provenance, affected semantic and visual/editability checks, audit |
    | Pseudocode, mappings, index, or glossary | Coverage, references, scope, provenance, affected semantic/language review, audit; visuals if diagram text changes |
    | Source evidence or closure dependency | Ownership reconciliation, affected claims/source review, references, scope, provenance, dependent content checks, audit; new candidate |
    | Manifest, inventory, page contract, schemas, validator, or fixtures | Fixtures and complete static suite; affected manual checks and audit |
    | Pre-candidate evidence, matrix, or audit | Schema/status consistency, affected evidence checks, scope, provenance; content checks when claims or tested inputs change |
    | Active selection or input index | Selection uniqueness, index/object integrity, phase/candidate consistency, provenance |
    | Post-candidate review or delivery records | Envelope, schema/status consistency, scope, delivery-parent checks, new sealing receipt; no candidate mutation |

    Frozen-input changes SHALL require a new candidate and independent review. Evidence reuse SHALL require unchanged input hashes, checker and method identities, and an explicit reuse record.
17. WHEN resolving `current`, THEN the validator SHALL read exactly one `active-attempt.json` object identifying one active attempt, phase, immutable input-index path, and index digest. It SHALL validate the matching versioned selection record and reject missing selection, multiple active declarations, conflicting selections, or candidate/attempt mismatches. It SHALL read tested artifact and evidence bytes from the index’s retained objects, verify every length and hash, and record the selected index digest. It SHALL never substitute working-tree bytes. A working-tree comparison MAY detect drift; drift SHALL fail candidate-consistency checking until a new retained snapshot and selection are explicitly created. Advancing the selection SHALL append a versioned selection event before replacing the convenience pointer. Independent review SHALL additionally pin its command to the reviewed receipt’s index and candidate; a later active selection SHALL not redirect that review.

### Requirement 13

**User Story:** As a diagram reader, I want every page inspected in diagrams.net, so that editable structure also produces readable diagrams.

#### Acceptance Criteria

1. WHEN preparing visual verification, THEN the parent SHALL identify approved facilities before use. Accepted classes SHALL be the official diagrams.net web editor or official draw.io Desktop, operated manually or through an existing Sokudo browser/E2E connector supporting the editor. The register SHALL record product, exact version/build or captured About/build identifier, connector identity/version where exposed, access location, approver, and approval evidence. The delivery parent SHALL approve a concrete entry; alternative products or renderers SHALL require product-owner approval. Unknown versions SHALL not qualify.
2. WHEN executing the visual gate, THEN the inspector SHALL inspect every manifest page, including the index and approved splits, using its exact page hash under criterion 4.8, master-file hash, and approved facility.
3. WHEN assessing A4 legibility, THEN inspection SHALL use this procedure:

   - Set A4 landscape, 1169 × 827 units, `pageScale=1`, one declared page per PDF page, no crop-to-content, no selection-only export, no border padding, and no fit or shrink option. Export through diagrams.net to 297 × 210 mm PDF pages. Record all settings and measured PDF dimensions.
   - Use `x_pt = x_units × (297 × 72 / 25.4) / 1169` and `y_pt = y_units × (210 × 72 / 25.4) / 827`. For native font size `f` and cumulative uniform text scale `s`, conservative printed size SHALL be `f × s × min((297 × 72 / 25.4) / 1169, (210 × 72 / 25.4) / 827)` points.
   - Record every text element’s cell ID, category, native size, nested overrides, cumulative scale, computed point size, and method. Inspect rich-text runs separately and use the smallest run. Nonuniform scaling or unresolved overrides SHALL fail until removed or measured through an approved PDF text inspector.
   - Where a PDF text inspector exists, record its version and measured text-matrix size. A discrepancy above 0.1 pt SHALL block the measurement pending reconciliation. Otherwise, declare native-style measurement with verified export dimensions and absence of additional scaling.
   - Classify text as title, label, annotation, body, decision, or citation. Body includes activity descriptions, algorithm prose, class members, and compartment content. Decision includes predicates and exit conditions. Body and decision text SHALL be at least 10 pt; other categories SHALL be at least 9 pt. Reclassification to obtain a lower threshold SHALL fail.
   - Inspect the complete PDF at actual physical size or using viewer calibration against a measured 100 mm reference. Record viewer identity/version, zoom, calibration method, observed reference length, and result. Zooming in SHALL not substitute for actual-size inspection.

4. WHEN assessing layout and bounds, THEN PASS SHALL require:

   - Zero clipped glyphs, including truncation, hidden overflow, cropped accents, or text outside its assigned rectangle.
   - Zero intersections between glyph bounds of distinct text elements.
   - Zero connector-stroke or arrowhead intersections with text, except an explicitly attached label background masking that connector.
   - Zero positive-area overlap between unrelated shape interiors. Permitted containment SHALL be enumerated as lane membership, compartment membership, or a named annotation group. Declared shared separators MAY coincide.
   - Every visible extent inside `[0,1169] × [0,827]`, including nested geometry, rotated corners, half-stroke expansion, arrowheads, waypoints, curved extrema, external labels, text runs, and effects.
   - Full parent-chain transformation of coordinates, offsets, rotations, and strokes.
   - Removal of shadows, filters, and nonuniform transformations unless complete conservative extents can be recorded. Unsupported extents SHALL be UNCHECKED.
   - Both conservative structural checks and diagrams.net/PDF inspection with page boundaries and off-page canvas visible. PDF clipping SHALL not prove containment.

   Counts and offending IDs SHALL be recorded. Any prohibited nonzero count SHALL fail.
5. WHEN assessing flow semantics, THEN element contracts SHALL define lane membership, containment, connector endpoints/direction, and decision exits. Activities SHALL lie entirely inside declared lane content rectangles; external nodes SHALL have `outside_lanes` declarations. Connector interiors SHALL not intersect unrelated node interiors. Directed edges SHALL show contracted arrowheads at correct endpoints. Every decision exit SHALL have a visible nonempty condition associated with its edge. Crossings SHALL use visible jumps/bridges; shared junctions SHALL use explicit junction nodes. Coincident segments without declared junctions SHALL fail.
6. WHEN recording visual evidence, THEN `visual-review.csv` SHALL use the exact header in criterion 3.11 and these typed records:

   - `record_kind` SHALL be `PAGE_SUMMARY`, `EXPORT`, `TEXT_RUN`, `EDIT_ACTION`, `SAVED_FILE_CHECK`, or `HANDOFF`.
   - `export_settings` SHALL record product/build, paper, orientation, diagram width/height, page scale, diagram-to-PDF page mapping, crop, selection-only, border padding, fit, shrink, and additional scale.
   - `pdf_measurements` SHALL record PDF path/hash, page number, measured width/height in points and millimetres, measurement tool/version, and tolerance.
   - `viewer_calibration` SHALL record viewer/version, zoom percentage, actual-size or calibrated mode, nominal and measured reference length, method, and outcome.
   - `text_measurement` SHALL record cell ID, run index, run-text digest, category, native size, inherited style, ordered override chain with source locators, X/Y cumulative scale, computed point size, required threshold, method, optional PDF inspector/version and measured size, discrepancy, and result. Every rich-text run SHALL have a row; plain text SHALL have one run.
   - `category_minima` SHALL contain all six categories, each with presence, observed minimum, required minimum, contributing cell/run IDs, and result. An absent category SHALL use a justified `NOT_APPLICABLE` result.
   - `editability_action` SHALL record native element type and mechanism, cell ID, action enum `SELECT`, `EDIT_TEXT`, `MOVE_NODE`, `ADJUST_WAYPOINT`, or `RESIZE_CONTAINER`, before/after values, observed outcome, undo/discard action, and result. Connector, lane, and compartment mechanisms SHALL be explicitly identified.
   - `saved_file_check` SHALL record logical master path, before and after byte lengths/hashes, restoration method, and equality result. A changed saved file SHALL fail the unchanged-file check and require a new snapshot if retained.
   - `defect_counts` SHALL record clipping, text overlap, shape overlap, connector/text intersection, and off-page counts, each with offending IDs.
   - `flow_results` SHALL record lane, arrow, decision, routing, and boundary results with element-level evidence.
   - `handoff` SHALL record unavailable facility, outstanding check IDs, thresholds, procedure, assigned role, required closure evidence, and blocker reference.

   `PAGE_SUMMARY` rows SHALL reference the complete export, text-run, action, and saved-file rows and expose category minima and counts. Required payloads SHALL not be replaced by prose or `evidence_refs`. Other payloads SHALL be literal `null` only when the record-kind schema permits it. Counts, minima, required action coverage, and summary status SHALL be recomputed automatically. Rows SHALL bind the pre-candidate input snapshot and SHALL not require later candidate-digest insertion.
7. IF defects are found, THEN the worker SHALL preserve failing observations, repair through the correction-level red-green protocol, rerun impacted gates, and repeat affected checks against new page hashes.
8. WHEN retaining renders, THEN they SHALL be individually declared diagram-verification evidence, distinct from deferred application UI screenshots.
9. IF browser verification is needed, THEN the worker SHALL use only the registered approved Sokudo browser/E2E facility supporting the editor and SHALL avoid application data-changing flows.
10. WHILE verifying visuals, THEN the worker SHALL avoid installing or scripting Playwright, Puppeteer, Cypress, or Selenium. Custom XML rendering SHALL not qualify as diagrams.net proof.
11. IF approved facilities are unavailable, THEN every uninspected page SHALL have an UNCHECKED `HANDOFF` row identifying exact master/page identity, required facility, every outstanding check, thresholds, measurement procedure, manual role, and closure evidence. FC-07 SHALL remain blocked; continuation SHALL require criterion 2.10.
12. WHILE a required page remains FAIL or UNCHECKED, THEN independent review SHALL issue “Changes requested,” and verification completion SHALL be withheld.

### Requirement 14

**User Story:** As a future maintainer, I want a reproducible README and evidence report, so that I can assess and repeat verification.

#### Acceptance Criteria

1. WHEN updating the README, THEN the worker SHALL identify the original baseline, working-tree authority, attempt/input snapshot, changed files, artifact structure, preserved inventories, approvals, retained-byte retrieval, and issued-candidate/delivery locations. Pre-candidate files SHALL refer to issuance paths and input snapshots, not a digest dependent on their own bytes.
2. WHEN freezing a candidate, THEN the worker SHALL first finalize immutable inputs: Draw.io, pseudocode, README, parent briefs, planning and pre-candidate observations, manifest, baseline and supplemental records, expectations, validator, fixtures, corrections, claims, semantic and visual records, retained renders, verification results, and audit. Records SHALL identify attempts, source snapshots, and tested hashes. The final input index SHALL map every frozen input to retained exact bytes. No frozen input SHALL require the candidate digest, later review verdict, or future delivery record. Selection pointers and output containers SHALL not introduce self-hash dependencies.
3. WHEN issuing `candidate.json`, THEN it SHALL contain `schema_version`, `record_type`, package/candidate/attempt/input snapshot IDs, original and supplemental baseline IDs, immutable input-index path/hash, base commit SHA, branch state, recorded Git status, issuance timestamp, frozen-input and source-evidence file records, preservation attestation references, and `digest_algorithm`. File records SHALL contain logical path, retained object path, byte length, and SHA-256. Candidate IDs SHALL be unique, such as `<package-id>-ATT-001-C01`. Candidate file lists SHALL exclude its own bytes, issuance receipt, selection pointers, and post-candidate records. The authoritative candidate digest SHALL be SHA-256 over exact finalized candidate bytes and SHALL exist only externally.

   Before FC-09 starts, the delivery parent SHALL receive and acknowledge an immutable issuance event containing candidate ID, exact immutable path, length, digest, attempt, and input-index digest. `candidate-receipt.json` SHALL retain that event’s exact values, issuer, acknowledging actor, external event identifier, and retrieval method. The external acknowledged event SHALL be the authoritative initial digest source; a worker-authored receipt without it SHALL be insufficient. The reviewer SHALL retrieve that event independently and compare the candidate and receipt before reviewing.
4. WHEN binding verification to a candidate, THEN pre-candidate runs SHALL identify exact input hashes. After issuance, provenance checking SHALL compare those hashes to the receipted candidate and record results outside frozen inputs. Any frozen-input change SHALL require a new candidate and invalidate approval of the changed input set.
5. WHEN documenting reproduction, THEN the README SHALL provide prerequisites, exact retained-input and dependency locations, access procedures, approved facilities, repository-root working directory, exact commands, expected checks, actual pre-candidate results, and evidence locations without prohibited installs or database operations.
6. WHEN reporting acceptance after issuance, THEN the final report SHALL derive its consolidated view from the frozen matrix, independent review, ordinary delivery observations, and separately identified terminal seal results. Every result SHALL identify candidate and attempt. Before sealing, seal-dependent milestones SHALL be represented as conditional; after sealing, the external receipt SHALL determine their effective state. Reports SHALL not be rewritten to insert their containing envelope’s outcome. Duplicated summaries SHALL agree with their sources; historical failures SHALL remain historical.
7. WHEN discrepancies remain, THEN candidate-input documentation SHALL identify criterion, artifact/page/algorithm, source evidence, impact, owner, and action. Post-candidate discoveries SHALL be recorded outside the candidate.
8. IF visual verification is unavailable, THEN the README SHALL link every page handoff, and the final report SHALL preserve all outstanding gates.
9. WHEN summarizing proof, THEN documentation SHALL distinguish static checks, source inspection, diagrams.net inspection, and runtime evidence. Unexecuted runtime checks SHALL not be presented as proof.
10. IF relevant source or frozen content changes after review, THEN the previous candidate SHALL remain historical. The parent SHALL reconcile ownership, create a new attempt or candidate version, repeat affected verification and independent review, and explicitly supersede previous approval. Moving citation line numbers SHALL not preserve approval.
11. WHEN maintaining the provenance envelope, THEN the delivery parent SHALL use immutable numbered versions and the non-circular protocol in criterion 14.12. Each sealed version SHALL contain package/envelope/version/attempt identities, previous sealed envelope path/digest where present, exact candidate path/digest and issuance receipt, review IDs/paths/hashes, post-candidate runs or hashed output paths, delivery CSV/final report/worker card paths and hashes, milestone events or conditional milestone definitions, and timestamp. It SHALL exclude its own bytes and its current seal receipt. Its digest SHALL be retained in the external seal receipt and trusted handoff event, and MAY be linked by the next envelope. Updated review or delivery records SHALL use deterministic new versions without changing the candidate.
12. WHEN constructing and sealing delivery evidence, THEN FC-11 SHALL execute this order:

    1. Select the receipted candidate, immutable review, prior sealed envelope if any, and the next unused delivery version.
    2. Create a provisional envelope identifying exact intended record paths, previous sealed digest, candidate identity, existing hashes, proposed milestones, and reserved slots for records not yet finalized. It SHALL identify itself as provisional and SHALL not claim to be sealed.
    3. Validate existing chain links, candidate custody, intended path/version rules, ordinary criterion coverage, report contracts, and the provisional slot contract. Checks involving final envelope bytes SHALL remain terminal checks, not ordinary observations.
    4. Finalize ordinary delivery observations and reports. Their references SHALL use record identities and exact paths; no record SHALL require its own hash, the final envelope digest, or its own terminal observation. Reports SHALL expose seal-dependent milestones conditionally.
    5. Make those records immutable. Resolve every provisional slot with their actual lengths and hashes and construct the final envelope. There SHALL be no unresolved slot.
    6. Execute the external terminal checks in criterion 16.11 against final immutable bytes. Write the separate seal receipt and publish its digest-bearing trusted event. Successful publication activates only those conditional milestones whose other prerequisites pass.
    7. If final records require correction, abandon that preparation version with evidence and start the next delivery version. Do not update acceptance observations or reports after sealing.

    Ordinary validation SHALL never claim that a provisional envelope is a sealed chain. Terminal checks SHALL not be inserted into the CSV or reports they validate.

### Requirement 15

**User Story:** As a product owner, I want an after-completion antislop audit, so that final documentation quality is assessed against delivered artifacts.

#### Acceptance Criteria

1. WHEN artifact corrections and available verification are complete, THEN the worker SHALL perform the audit before candidate issuance without repeating the timing question.
2. WHEN creating the audit, THEN the worker SHALL use the fixed path, assign the next unused sequence after inspecting enumerated existing audits, and record exact audited artifact/source hashes, attempt, and input snapshot. The audit SHALL not require its own hash or the candidate digest.
3. WHEN reporting findings, THEN the audit SHALL identify file/page/algorithm, applicable rule, evidence, resolution, and outstanding status.
4. WHEN assessing language quality, THEN the audit SHALL check the glossary, prohibited informal terms, “Nomor Resi” terminology, unsupported behavioral claims, and agreement between verification claims and evidence.
5. IF a required gate is unavailable, THEN the audit SHALL preserve UNCHECKED and SHALL not imply full validation or approval.
6. IF audit remediation or later rework changes audited content, THEN the worker SHALL retain the earlier audit bytes, follow the correction protocol, rerun impacted checks, and re-audit affected findings against new hashes. FC-08B SHALL record the issuance-ready decision before FC-08C starts. Post-issuance changes SHALL require a new candidate and review.

### Requirement 16

**User Story:** As a product owner, I want independent review and reviewable delivery, so that acceptance is based on evidence and Merge remains my decision.

#### Acceptance Criteria

1. WHEN a candidate is issued, THEN independent review SHALL be performed by a different person or agent session from the implementation worker. The reviewer SHALL not have authored or edited reviewed implementation artifacts. The brief SHALL contain the frozen candidate, trusted issuance receipt, requirements, contracts, and evidence without private worker reasoning or an instruction to accept conclusions. The reviewer SHALL independently verify custody and hashes, rerun fixtures and all static gates against pinned retained inputs, reopen cited source spans, and inspect every page’s visual/editability evidence. Missing independent execution capability SHALL be UNCHECKED.
2. WHEN assigning review responsibility, THEN criteria SHALL be partitioned as follows:

   - **Implementation-reviewable:** all criteria in Requirements 1–15 except `R02-AC09`, `R14-AC06`, `R14-AC10`, `R14-AC11`, and `R14-AC12`.
   - **Delivery-parent validated:** those five exceptions and every criterion in Requirement 16.
   - **Terminal meta-validation set M:** `R14-AC11`, `R14-AC12`, `R16-AC09`, and `R16-AC11`.
   - **Ordinary delivery set D:** delivery-parent criteria excluding M.

   The independent review SHALL contain exactly one final result per implementation-reviewable criterion. It SHALL not grade its own completeness or future delivery. The selected delivery CSV SHALL contain exactly one observation per criterion in D. Terminal results for M SHALL appear only in the external seal receipt. These sets SHALL be enumerated and compared automatically; none SHALL validate its own result record.
3. WHEN issuing a reviewer verdict, THEN “Approved” SHALL require every implementation-reviewable criterion to be PASS or validly NOT_APPLICABLE, with no required FAIL or UNCHECKED result. Every unconditional criterion SHALL be required. A conditional criterion MAY be NOT_APPLICABLE only with evidence proving its antecedent false and a named reviewer’s rationale. Any required failure, unavailable visual check, or unjustified exclusion SHALL yield “Changes requested.”
4. WHEN requesting changes, THEN the reviewer SHALL provide actionable feedback tied to criterion ID, artifact/page/element, evidence, required correction or manual action, and closure check.
5. WHEN changes are requested, THEN the worker SHALL follow the attempt model, preserve prior records, rerun impacted gates, refresh affected audit evidence, issue a new candidate, and obtain a new review. A review SHALL identify one exact candidate digest. If no corrective work can proceed because an approved capability remains unavailable, the parent MAY issue a blocked handoff for that same candidate rather than fabricate a new attempt; resumption with changed frozen evidence SHALL use a new attempt.
6. IF progress is blocked, THEN the final report SHALL identify capability or ownership blockers, evidence, affected criteria/tasks, responsible role, and exact remaining handoff. Unavailable rendering SHALL be artifact delivery awaiting a required manual gate, not approval.
7. WHEN delivering the worker card, THEN it SHALL expose parent ID, task states, attempt, candidate ID/digest, candidate/receipt/envelope paths, artifact paths, precise task-owned changed-file list, gate results, discrepancies, handoffs, review ID/verdict, and milestone states. The parent SHALL verify these against immutable source records before sealing. Conditional milestones SHALL identify the exact expected seal-receipt path.
8. WHEN tracking completion, THEN the parent SHALL record these distinct milestones:

   | Milestone | Required condition |
   |---|---|
   | `candidate_delivered` | Frozen candidate, trusted digest receipt, and accessible artifact handoff exist |
   | `verification_complete` | All applicable required static, semantic, visual, editability, audit, and post-candidate provenance checks pass |
   | `reviewer_approved` | Independent review approves that exact candidate digest |
   | `envelope_sealed` | Final immutable envelope passes terminal integrity checks and has a trusted external seal receipt |
   | `execution_complete` | Candidate delivered, verification complete, reviewer approved, ordinary delivery criteria pass or are validly not applicable, and terminal completion checks pass |
   | `awaiting_merge` | Execution complete; user Merge has not been recorded |
   | `merged` | User-authorized Merge is recorded with resulting commit or equivalent immutable reference |

   A blocked package MAY reach `candidate_delivered` and `envelope_sealed` without verification or execution completion. Sealing proves the integrity of the recorded outcome; it does not turn a failed or unchecked gate into a pass. An approved unmerged package MAY be execution complete while awaiting Merge. Parent `Done` SHALL mean `merged`.
9. WHEN claiming execution completion, THEN the delivery parent SHALL perform terminal completion validation against the finite input set comprising the candidate and trusted issuance receipt, implementation-reviewable results, required gate records, ordinary delivery set D, finalized reports, and the final envelope. It SHALL verify accessibility, candidate/envelope links, review-set equality, recomputed reviewer verdict, required outcomes, ordinary delivery coverage, and milestone consistency. It SHALL explicitly exclude M’s result records, including `R16-AC09` itself, from its criterion-result input set. Its output SHALL be a terminal seal-receipt entry, never an observation inserted into the validated CSV or reports. Missing prerequisites SHALL withhold completion; a research-only report, worker label, or static-only review SHALL be insufficient.
10. IF a required gate or delivery-parent check remains FAIL or UNCHECKED, THEN the final report and worker card SHALL identify unmet milestones and required correction or verification and SHALL withhold unconditional execution completion. User Merge SHALL remain separate; absent Merge SHALL not invalidate completed verification or approval.
11. WHEN sealing an envelope, THEN the delivery parent SHALL execute a deterministic external sealing check that:

    - Verifies final candidate custody, retained-input hashes, exact review/delivery/report hashes, version naming, previous sealed links, and absence of reserved slots or self-hash dependencies.
    - Parses reports and CSVs, compares the implementation criterion set and D exactly, recomputes verdicts and summaries, and checks that M is excluded from ordinary acceptance.
    - Evaluates `R14-AC11` against the final envelope’s required fields and immutable chain; evaluates `R14-AC12` against recorded construction-order events; evaluates `R16-AC09` against its finite completion inputs; and evaluates `R16-AC11` against the declared sealing procedure and actual command observations.
    - Writes `seal-receipt.json` outside the envelope with package/attempt/envelope identities, exact envelope path/length/digest, candidate digest, previous envelope digest, validator path/hash, exact command, timestamp, actor, the four terminal result entries, integrity status, completion status, blocker references, and effective milestones.
    - Does not hash or validate that receipt as part of the same check. A trusted external parent/tool event SHALL acknowledge the receipt’s exact path/digest and envelope digest; later envelope versions MAY link the prior receipt.
    - Publishes `execution_complete` only when required implementation results, D, and terminal results all permit it. For blocked delivery, it MAY publish a valid integrity seal while recording `completion_status: "UNCHECKED"` or `"FAIL"` and withholding completion milestones.
    - Preserves a failed seal attempt and uses the next delivery version for corrections. No already sealed record SHALL be modified.

    The receipt SHALL be the terminal observation boundary, not a report that must validate itself. The fixed convenience copies SHALL match their identified immutable versions; replacing a convenience copy SHALL not erase history.