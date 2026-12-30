# Design Document

## Overview

This design fixes the mobile overflow menu labeled "Lainnya" in `src/components/layout/Navbar.tsx`. Symptom: the toggle (`data-testid="hamburger-mobile"`) switches to X state but the panel (`id="panel-mobile"`) appears empty on small viewports. Impact: mobile users cannot reach overflow navigation, login state is not reflected, and admin link gating cannot be verified.

Scope is P0 only: panel becomes visible and tappable, public items always render, session and admin items gate correctly, toggle state is honest. Rotation handling, safe-area padding, keyboard-height shrink approximation, body scroll-lock, and live-region stay deferred, each labeled deferred with the geometry impact analysis in Components §2. Deferred items never block merge and are never silently skipped.

Binding constraints carried from requirements:

- No ID rename. Reuse `hamburger-mobile`, `panel-mobile`, `navbar-mobile-loading`, `aria-controls="panel-mobile"`, locked `aria-label` strings in Components §1 (`"Buka menu lainnya"` closed, `"Tutup menu lainnya"` open). Only additive change allowed is `data-testid="lainnya-item-*"` per item.
- Keep the existing disclosure pattern (conditional mount/unmount, no `role="menu"`, no `role="dialog"`, no focus trap, Tab native via existing focusout). A dialog or trap pattern requires an explicit ADR that revokes ADR-1 in Components §0 plus a fresh axe run. File-plus-line hints in this document are INFORMATIVE ONLY and never normative; normative behavior is defined by selectors plus contracts in Components §1-§5. Line hints aid navigation but a wrong hint never changes expected behavior and never requires a design revision by itself.
- Breakpoint single source of truth is `getNavbarMinWidthQuery()` and CSS token `--navbar-md`. Hardcoded `768px` in specs is forbidden; that number is fallback only and must be logged when used.
- Routes are locked in Components §3 of this document. Slice A verifies them against code; it does not re-lock them. Any mismatch is a STOP-gate failure requiring a design revision, never a silent test update.
- Session shape is Auth.js v5 `useSession` with `status` of loading, authenticated, or unauthenticated, and `session.user.role` typed as `string` per project types. Unit tests cover `user`, `admin`, and all four non-standard values (`moderator`, empty string, uppercase `ADMIN`, `undefined`), each proving strict gating; expected renders for all role values are defined in Data Models and Testing Strategy.
- Baseline pin procedure (Slice A entry gate): before any fix slice starts, Slice A records in `docs/investigasi-navbar-lainnya.md` a pin block containing `BASELINE_COMMIT` plus `git rev-parse HEAD`, `git status --short`, `git log --oneline -5` (navbar path scoped), and baseline `npx tsc --noEmit` tail plus full error and warning counts. No fix slice (B1 onward) may start until the pin block is committed. A dirty tree or red baseline follows the triage in Error Handling; it never silently passes. STOP gate definition: halt the slice, record the blocking fact with command output, file a design-revision PR against this document stating the expanded scope or corrected contract, obtain reviewer plus Design Systems Lead approval where copy or tokens are affected, then resume. Silent test updates to accommodate a mismatch are forbidden.

Work proceeds in slices with STOP gates. Slice meanings are discrete and non-overlapping. Each slice has an isolated exit criterion; combined verification of two hypotheses in one slice is forbidden:

- Slice A: investigation only, no product change.
- Slice B1: additive per-item test identifiers only, red-green test-driven, DOM-attribute change acknowledged, no visual and no behavior change, snapshot diffs restricted to attribute-only per Error Handling.
- Slice B2: conditional-render fix only (Temuan A branch). No CSS property change, no fallback text, no element-type or variant migration.
- Slice B2M: auth element-type and variant migration only (Masuk to plain anchor, Keluar to shared `Button` variant `secondary`). No conditional change, no CSS change beyond what the variant migration entails, no fallback text.
- Slice B3: CSS visibility fix only (Temuan B branch). No conditional change, no fallback text, no element-type migration.
- Slice B4: fallback text node only plus skeleton-attribute repairs if Slice A proves a violation (owns `disabled`-on-`div`, `role`/`aria-label` on skeleton). No conditional and no CSS change beyond the single node.
- Slice B5: toggle behavior only (press toggles, X closes, route change closes).
- Slice B5E: conditional Escape-addition slice, executed ONLY if Slice A records an explicit absent finding with a STOP-gate revision authorizing it; otherwise skipped with a skip record. No other change.
- Slice B6: dismissal via outside pointer on mouse and touch only, plus scroll-no-close negative case.
- Slice B7: P0 accessibility assertions only (focus, Escape reuse, axe-core scoped run with zero exclusions).
- Slice C: minimized verification matrix.

## Architecture

The mobile navbar stays a client disclosure, not a dialog. The toggle conditionally renders the panel into the DOM. Closed means absent from the DOM, not hidden with CSS. Open means the panel satisfies the rect contract and each public item passes visibility after scroll into view where the panel scrolls internally.

The current intentional panel geometry is bottom-anchored fixed with horizontal margins, a viewport-derived max-height, and internal vertical scroll. The fix preserves that intent. Full-viewport containment without scroll is an invalid criterion. Correct evidence is panel visible plus each public item reachable via scroll into view then visible, with one discrete open-click-assert-reopen cycle per item.

```mermaid
flowchart TD
  A["Open panel at small viewport"] --> B{"Public links in DOM"}
  B -- "zero links and settled" --> C["Temuan A conditional render"]
  B -- "links present" --> D{"Rect and style check"}
  D -- "zero size or clipped or covered" --> E["Temuan B CSS visibility"]
  D -- "visible and clickable" --> F["No defect or other cause"]
  C --> G["Point to session status role line"]
  E --> H["Point to position overflow z-index ancestor"]
```

The diagram above uses "settled" to mean not loading. The loading skeleton state is a valid non-empty open state and never routes to Temuan A. Temuan A is verified in Slice B2 alone; Temuan B is verified in Slice B3 alone. A run that shows both failure modes is fixed in B2 first, re-measured, then fixed in B3. B2 exit never asserts rect; B3 entry requires B2 exit green. Element-type migration is verified in Slice B2M alone and never inside B2 or B3.

Toggle and dismissal flow uses confirmed-existing handlers. Press toggles, X press closes, Escape closes via the existing document handler (or via Slice B5E only under its revision), route change closes via the existing close handler, outside pointer tap closes on both mouse and touch. Focus returns to the toggle on close-without-navigate paths only; close-with-navigate has a separate assertion defined in Components §5. No new global side effects at module top level. No data fetching triggered by the toggle beyond the pre-existing session polling that the e2e network allowlist explicitly ignores.

```mermaid
sequenceDiagram
  participant U as User
  participant T as Toggle
  participant P as Panel
  participant R as Router
  U ->> T: Press when closed
  T ->> P: Mount panel conditional
  P ->> U: Show public plus session items
  U ->> T: Press X or Escape or outside tap
  T ->> P: Unmount panel conditional
  T ->> U: Restore hamburger and focus
  U ->> P: Click one item per open cycle
  P ->> R: Navigate via link href
  P ->> T: Invoke existing close handler
```

Close-from-loading is always available: X, Escape, and outside-tap all unmount the skeleton panel. This is the P0 recovery for a hung session fetch; there is no speculative timeout that swaps the skeleton.

Panel lifecycle as states clarifies the loading exception. Loading with the neutral skeleton is a valid non-empty open state and must never be classified as empty-panel failure, never flicker back to hamburger, and never emit a diagnostic error.

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> OpenLoading: open while loading
  Closed --> OpenGuest: open as guest
  Closed --> OpenUser: open as signed in
  Closed --> OpenAdmin: open as admin
  OpenLoading --> OpenGuest: settles guest
  OpenLoading --> OpenUser: settles user
  OpenLoading --> OpenAdmin: settles admin
  OpenGuest --> Closed: close or navigate
  OpenUser --> Closed: close or navigate
  OpenAdmin --> Closed: close or navigate
  OpenLoading --> Closed: close while loading
```

Bullets for the state diagram:

- Settling means framework retry with an explicit bounded budget: Testing Library `findBy` or `waitFor` with timeout 2000 ms in unit, Playwright auto-wait with timeout 5000 ms in e2e. Arbitrary sleeps are forbidden. The timeout value is a retry budget, not a product timing threshold.
- Flicker freedom is asserted as continuous polling, not sleep-then-assert-once: `waitFor` observes the open panel for the full budget and fails on any intermediate return to hamburger or skeleton after settle. Absence of a forbidden intermediate over a stated window is testable; absence over no window is not, so every stability assertion names its window.
- Double-click asserts only a stable end state consistent with click parity (two rapid presses equal close) inside the same retry budget, never with manual timing.
- `OpenLoading` renders exactly one skeleton node; zero public links there is expected.
- `OpenLoading` to `Closed` is user-initiated close, always permitted, and is the hung-session recovery path.
- There is no timed transition out of `OpenLoading` in product code.

Resize behavior: only the token-derived desktop threshold auto-closes the panel and restores the hamburger. Scroll of background content must not close the panel; Slice B6 carries the scroll-no-close negative case. Rotation, safe-area, and keyboard-height shrink are deferred with the impact analysis in Components §2.

## Components and Interfaces

### 0. Design-system binding (concrete tokens, no new tokens)

Token names below were read from `src/app/globals.css` `@theme` plus the `.dark` override block before writing this document. Slice A re-measures computed values; it does not discover names. If a name below mismatches the pinned baseline, Slice A files a design revision instead of silently editing the table. The Ratio column is the merge gate; Slice C fails deterministically when a recorded pair falls below it. Any new token, any copy change (including the Slice B4 fallback sentence), and any radius or spacing change requires explicit Design Systems Lead review recorded in the PR; the fallback node in Data Models is therefore flagged for Design Systems Lead approval as part of Slice B4.

| Element | Token name and class | Light value and dark value | Minimum ratio |
|---|---|---|---|
| Panel background | `--color-background`, class `bg-background` | Light `#F7F6F3` and dark `#161513` | Text on it at least 4.5 to 1 |
| Panel link text | `--color-text-muted`, class `text-text-muted` | Light `#5E5A55` and dark `#B5B0A9` | At least 4.5 to 1 against panel background |
| Admin link and heading ink | `--color-primary` and `--color-heading`, classes `text-primary` and `text-heading` | Light `#161513` and dark `#F7F6F3` | At least 4.5 to 1 against panel background |
| Panel border and divider | `--color-border`, classes `border-border` and `bg-border` | Light `#D8D5D0` and dark `#3A3733` | Decorative only, no ratio required |
| Skeleton fill | `--color-surface`, class `bg-surface` with `animate-pulse` | Light `#FFFFFF` and dark `#211F1C` | At least 3 to 1 against panel background |
| Skeleton placeholder text | `--color-text-placeholder` | Both modes `#8B8783` | Large text and labels only, never body copy |
| Keluar and trigger button | `--color-button-bg-alt` with `--color-button-text-alt`, `border-border`, hover `--color-primary`, via `src/components/ui/Button.tsx` variant `secondary` | Light bg `#FFFFFF` text `#161513`, dark bg `#211F1C` text `#F7F6F3` | At least 4.5 to 1 |
| Forbidden primary mapping | `--color-button-bg` with `--color-button-text` | Light bg `#161513` text `#FFFFFF`, dark bg `#F7F6F3` text `#161513` | Reserved, not used for auth nav |
| Forbidden danger mapping | `--color-button-danger-bg` with `--color-button-danger-text` | Light bg `#6E3B35` text `#FFFFFF`, dark bg `#D3A49D` text `#161513` | Reserved, not used for logout |
| Radius and spacing | Tailwind scale only: panel `rounded-lg`, items `rounded-lg`, panel `px-4 pt-2 pb-4`, items `py-3 px-4`, divider `my-2 h-px`, shadow `var(--shadow-soft)` | Same scale both modes | Not applicable |

File comments record `--color-text-muted` near 6.33 to 1 on Paper in light and near 8.5 to 1 on Ink in dark, and `--color-text-placeholder` near 3.30 to 1. Slice A records actual computed pairs per mode; Slice C enforces the Ratio column.

Visual family, one family per screen. Body and navigation text use DM Sans (`--font-dm`, loaded in `layout.tsx`); headings use Cormorant Garamond (`--font-cormorant`) and never appear inside the panel. Panel items use `text-sm font-medium uppercase tracking-widest`, which is the same family as the desktop `.nav-link` utility (DM Sans, uppercase, tracking `0.14em`, `0.85rem`) with size stepped to `0.875rem` for touch legibility. Monochrome palette only: Ink, Paper, Mist, plus Moss accent for the admin link inherited from desktop. Radius `rounded-lg` on panel and items; spacing `py-3 px-4` per item guarantees the 44 px tap target. Comparison with desktop: the desktop catalog dropdown uses `bg-background border-border rounded-2xl shadow-[var(--shadow-soft)] p-2 w-52`; the mobile panel uses the same background, border, and shadow tokens with radius reduced from `rounded-2xl` to `rounded-lg` only to fit narrow viewports. No new font, color, radius, or spacing token may be introduced in Slices B1 to B7.

Backdrop decision: NO. No backdrop node is added in any slice. The pointer-routing contract is satisfied by the existing panel (`z-50`, DOM order after page content, no covering ancestor). If Slice A rect data proves pointer interception, the fix is a className edit on the existing panel inside `Navbar.tsx`, never a new element. Any backdrop proposal requires a new design revision and cannot be approved as a PR flag.

Button rule. Import path is `src/components/ui/Button.tsx`, already imported at the top of `Navbar.tsx` for the desktop trigger; no new import line is needed. Masuk is a plain anchor for navigation on both desktop and mobile: desktop Masuk is a plain `Link` to `/login` (no `Button` wrapper), so mobile Masuk stays a plain anchor to preserve parity and to avoid giving navigation the semantics of an action button. Keluar is a sign-out action and renders through the shared `Button` with variant `secondary` and `size="md"`. Variant `primary` (mapping `--color-button-bg` and `--color-button-text`) is forbidden for both auth items because primary is reserved for commerce calls to action; variant `danger` (mapping `--color-button-danger-bg` and `--color-button-danger-text`) is forbidden for logout because logout is routine, not destructive. This migration is owned exclusively by Slice B2M. Slice B2 must not change element types, variants, or class strings; Slice B2M must not change conditionals, geometry, or fallback text.

ADR-1, disclosure without menu roles. The panel is a navigation disclosure, not an application menu or dialog, so `role="menu"`, `role="dialog"`, `aria-haspopup`, and focus-trap semantics are intentionally absent. Axe-core runs with the full default ruleset and zero exclusions. Zero violations are required on the full ruleset per mode per role. No rule-ID exclusion is authorized by this document; any proposal to exclude a rule requires a STOP-gate revision stating the exact axe-core rule ID, the quoted violation output, why the disclosure pattern legitimately triggers it, and a fresh axe log recording the exclusion with this ADR reference. Axe logs are stored as JSON plus the human-readable summary, per mode per role, under `docs/evidence/`.

### 1. Mobile toggle button

- Location: informative hint only; normative identity is the selector `data-testid="hamburger-mobile"` with `aria-controls="panel-mobile"`.
- Identity: `data-testid="hamburger-mobile"`, `aria-controls="panel-mobile"`, `aria-expanded` true or false matching state, locked accessible labels below.
- Locked labels: when closed the toggle exposes exactly `"Buka menu lainnya"` as its accessible name; when open it exposes exactly `"Tutup menu lainnya"`. Any other phrasing, including open-or-close synonyms, fails the assertion. Unit asserts via accessible-name query; e2e asserts the same strings; axe accessible-name checks run against these exact strings.
- Closed contract: hamburger icon, `aria-expanded="false"`, `getElementById("panel-mobile")` is null.
- Open contract: X icon, `aria-expanded="true"`, panel mounted with at least the three public items visible per the discrete re-open procedure, except the loading case which shows the skeleton instead.
- Element is the design-system `Button` variant `secondary` size `sm` with `w-11 h-11 p-0` preserving the 44 px target. No behavior change to desktop nav. No portal. Position or stacking fixes land as className edits on the existing panel inside `Navbar.tsx`; a separate parent style file change is forbidden without a design revision.

### 2. Mobile panel container

- Location: informative hint only; normative identity is `id="panel-mobile"`. All references to any other assumed name are void.
- Geometry contract at the primary viewport 375 by 812, verified additionally at 320 by 568 and 360 by 640: width greater than zero, height greater than zero, left at or inside zero, right inside viewport width, top at or inside zero. Vertical overflow is satisfied by internal scroll, not by full containment. Evidence is `toBeVisible` on the panel plus scroll into view then `toBeVisible` per public item.
- Viewport impact analysis for the bottom-anchored geometry (`fixed` with left and right margins, bottom offset, viewport-derived max-height): horizontal margins total 32 px, so panel width equals viewport minus 32 (288 px at 320, 328 px at 360, 343 px at 375). Bottom offset of 5 rem (80 px) clears the bottom nav. Maximum height derived from `100dvh` minus header offset keeps the panel inside the dynamic viewport with internal `overflow-y-auto`. At 320 px width, uppercase tracked labels may wrap to two lines; the contract allows wrapping and forbids horizontal overflow. Rotation changes `dvh` and safe-area insets (`env()`) are not consumed by the panel; the on-screen keyboard shrinks `dvh` and the panel absorbs the shrink through internal scroll. These three behaviors are deferred to P2 with this analysis attached, labeled deferred in the PR.
- Clipping contract: neither the panel nor an ancestor clips it in a way that blocks item clicks. The panel scrolls internally with computed overflow-y auto or scroll and a computed max-height bounded by the viewport. The panel sits above page content so item clicks succeed and no content layer intercepts pointer events meant for items. There is no backdrop node; implicit backdrop assumptions without a node are forbidden.
- Tap target contract: every interactive item measures at least 44 by 44 pixels via rect. Zero-height collapse is failure.
- Theme forcing for geometry plus contrast parity: e2e defines a locked `setMode(page, mode)` helper. Slice A first records the ThemeProvider `storageKey` prop value and theme values from code (default expectation: key `"theme"`, values `"light"` and `"dark"`, with `"system"` never used in tests). The helper contract: (a) use `addInitScript` to set the recorded key to the requested value before page load so first paint already matches; (b) `goto` the page, then `reload`; (c) assert `document.documentElement` class list contains `dark` when mode is dark and does not contain `dark` when mode is light; (d) assert computed panel background matches the §0 token for that mode before proceeding. Theme state is never left to the operating-system preference and never toggled by clicking `ThemeToggle` inside a test (that toggle is product UI, not a test fixture). If Slice A records a non-default key or value format, it updates the helper constant in the spec and logs the recorded source lines; the four-step sequence stays unchanged.

### 3. Item list and test identifiers

Slice B1 adds only the missing per-item test identifiers, red-green. No styling change, no conditional change, no rename, no fallback text, no element-type or variant change in B1.

| Label | Test identifier | Element and destination | Visibility rule |
|---|---|---|---|
| Notes | `lainnya-item-notes` | Anchor, href `/notes` | Always when open and settled |
| Artikel | `lainnya-item-artikel` | Anchor, href `/artikel` | Always when open and settled |
| Brand | `lainnya-item-brand` | Anchor, label `Brand`, href `/brand` | Always when open and settled |
| Kelola Situs | `lainnya-item-admin` | Anchor, href `/admin/parfum` | Only when gating predicate is true |
| Masuk | `lainnya-item-login` | Plain anchor, href `/login` | Only when unauthenticated |
| Keluar | `lainnya-item-logout` | `Button` variant `secondary` invoking sign-out action | Only when authenticated |
| Skeleton | `navbar-mobile-loading` | Status node, no navigation | Only when status is loading |
| Empty fallback | `lainnya-item-empty` | Paragraph node defined in Slice B4, no navigation | Only when open plus settled plus zero public links (added in B4, absent in B1) |

Routes locked: Notes to `/notes`, Artikel to `/artikel`, Brand to `/brand`, Kelola Situs to `/admin/parfum`, Masuk to `/login`, Keluar to `signOut({ callbackUrl: "/" })`. Desktop Masuk and mobile Masuk share `/login`; desktop Kelola Situs and mobile Kelola Situs share `/admin/parfum`. The old `/admin` reference is expired. The mobile Brand label `Brand` differs intentionally from the desktop catalog label `Directory Brand`; both share href `/brand` via the brand directory constant. Slice A verifies each href and the Keluar action against code and records element types with line references; a mismatch stops the line and forces a design revision.

Gating predicate is strict case-sensitive equality against the exact string `admin`. Every other role value renders as non-admin.

Selectors during Slice A must use what exists: `#panel-mobile`, `hamburger-mobile`, `navbar-mobile-loading`, plus text or role queries for links. Prefix substring selectors for the not-yet-added identifiers are forbidden in Slice A because they always return zero. The prefix caret selector for `lainnya-item-` becomes valid only after Slice B1 lands. Slice B1 exit is `tsc` plus `lint` plus the new red-green identifier-presence test passing; B1 exit explicitly does not prove visibility. Visibility proof belongs to Slices B2, B2M, and B3.

### 4. Session and breakpoint interfaces

Session input interface consumed by the panel:

- `status`: loading, authenticated, or unauthenticated.
- `session`: null when guest, otherwise an object with `user.role` typed as `string`.
- Admin gating predicate: role strictly equals `admin`. Non-standard values (`moderator`, empty string, uppercase `ADMIN`, `undefined`) all render as non-admin: three public links plus the session-appropriate auth item, never Kelola Situs. Testing Strategy covers each of the four non-standard values as a separate case; equivalence without a case is unverified.
- Loading render: exactly one neutral skeleton element reusing `data-testid="navbar-mobile-loading"` with `role="status"` and `aria-label="Memuat status masuk"`. No Masuk and no Keluar in the DOM until status settles. No `disabled` attribute on a `div`. No speculative timeout that swaps the skeleton. No `aria-busy` requirement and no rename to an assumed skeleton name. If Slice A proves the baseline violates the `disabled`-on-`div` ban or the skeleton role and label contract, ownership for the repair is Slice B4, recorded as skeleton-attribute repair hunks inside the `Navbar.tsx` budget.
- Hung loading recovery (P0): the skeleton panel stays mounted as long as status stays loading, but X, Escape, and outside-tap all close it. Reopening reuses the pre-existing session polling; no new fetch, no timer, no auto-swap. Unit test asserts close-from-loading on at least one path (X press) with focus returned to the toggle.
- Breakpoint interface: `getNavbarMinWidthQuery()` returns the effective media query derived from `--navbar-md`. Every resize test reads the threshold from that helper or token and logs the effective value. Any hardcoded pixel literal in a spec is a spec bug.

### 5. Close and focus interface

Two close categories with different focus assertions. The navbar is persistent across App Router navigations, so the toggle is never unmounted by a client-side route change; the route-close consumer subscribes to pathname plus query string and calls the existing close handler without moving focus.

- Close without navigate (X press, Escape, outside tap): panel unmounts, icon returns to hamburger, `aria-expanded` returns to false, focus returns to the toggle synchronously. Test asserts the active element is the toggle against the locked labels in §1. If the toggle is detached from the document at assertion time, the test FAILS and logs the detachment with DOM snapshot; detachment is a product failure under the persistent-navbar premise, never a skip-and-log pass.
- Close with navigate (item anchor click): item navigates to its href and invokes the existing close handler under the discrete one-item-per-open procedure. The test asserts panel unmounted plus hamburger state restored plus no focus throw. It must not assert the active element is the toggle after navigation because focus legitimately follows the navigated content.

Trigger details:

- X press, Escape, and outside tap share the unmount outcome. Outside tap is P0 on both mouse click and touch tap and belongs to Slice B6 alone; toggle behavior belongs to Slice B5 alone.
- Production dismissal listens on document `pointerdown` plus `touchstart` in the capture phase with an idempotent guard, and never on `click`. Slice A confirms the exact registration lines; those lines are informative hints, while the contract above is normative. Touch and mouse outside-tap procedure (P0, Slice B6): (a) read the panel rect at runtime; (b) build an ordered candidate list outside the panel: header-left point, header-right point, and content-center point, each computed from the live viewport and panel rect, never hardcoded; (c) for each candidate in order, verify it lies outside the panel rect with at least 8 px clearance and that `elementFromPoint` at the point resolves to an element not contained in the panel; discard candidates that hit the panel and log the hit-test tag; (d) if every candidate hits the panel, abort as infrastructure-blocked with rect plus hit-test log attached, do not assert product failure; (e) perform the tap with touch input for the touch case (`touchscreen.tap`, which fires `touchstart` plus `pointerdown`) and with mouse input for the mouse case; (f) assert unmount plus hamburger state inside the Slice B6 retry budget. Retry rule with discriminator: one retry with a fresh rect is permitted ONLY on infrastructure flake (Playwright timeout, detached handle, or aborted candidate set); a completed tap that leaves the panel mounted is product failure and gets no retry. Logs attach rect math plus hit-test tag plus input type.
- Background scroll never closes the panel. Slice B6 carries the negative case: dispatch a scroll gesture on background content while open and assert the panel stays mounted. Tap means touchdown plus release without move; a touch move is scroll and must not close.
- Item click navigates to its href and invokes the close handler under the discrete one-item-per-open procedure. Clicking a second item without re-opening is a procedure violation and any resulting flake is not a product bug.
- Auth items: Masuk anchor asserts href navigation plus close handler invoked. Keluar button asserts the sign-out action invoked plus panel unmounted; no router href assertion applies to Keluar. Unit tests use a mocked close handler and assert the `next/navigation` subscription indirectly through handler invocation, never by mocking the router push result as navigation truth.
- Escape provenance: Slice A confirms with line references whether a document-level `keydown` Escape handler already exists, registered only while a panel is open and removed on close with symmetric cleanup, sharing the idempotent close handler with outside-tap and cooperating with the existing `focusout` handler. If Slice A proves the handler present, Slices B5 and B7 reuse it with no new registration. If Slice A proves the handler absent, adding exactly one document-scoped `keydown` Escape handler with open-lifecycle registration, close cleanup, and the same idempotent guard is owned exclusively by Slice B5E under a STOP-gate revision with before-and-after behavior evidence; it is never automatic and never lands inside B5, B6, or B7. Scope is document `keydown` for the Escape key only, ignored when `defaultPrevented`, never at module top level, never a panel-level duplicate.

## Data Models

No database migration. No Prisma schema change. No new server model. The only data shapes are the session object, the route table in §3, and the investigation evidence files.

Session shape relevant to rendering:

- Guest: status unauthenticated, session null. Panel shows three public links plus Masuk anchor. No admin link. No logout.
- Signed-in non-admin: status authenticated, role `user`. Panel shows three public links plus Keluar button. No admin link. No login.
- Signed-in non-standard: status authenticated with role exactly one of `moderator`, empty string, uppercase `ADMIN`, or `undefined`. Each of the four renders exactly as signed-in non-admin. These rows prove strict gating; any Kelola Situs render here is failure. Unit coverage includes a separate case per value; e2e covers the canonical `moderator` account plus guest, user, and admin matrices.
- Admin: status authenticated, role `admin` exact match. Panel shows three public links plus Kelola Situs to `/admin/parfum` plus Keluar button. No login.
- Loading: status loading. Panel shows the single neutral skeleton. Zero public links in this state is expected and must not trip the empty-panel diagnostic.
- Settled-but-empty regression: open plus settled plus zero public links renders the Slice B4 fallback node defined below. Toggle stays honest (X while open, locked `"Tutup menu lainnya"` label). No auto-unmount, no console error, no error boundary. Tests assert the fallback appears instead of an empty panel; users never face a silently empty open panel.

Fallback oracle, locked and flagged for Design Systems Lead review. Exact node:

```tsx
<p data-testid="lainnya-item-empty" role="status" className="px-4 py-3 text-sm text-text-muted">Menu lainnya gagal dimuat. Tutup lalu buka lagi.</p>
```

One paragraph node, `role="status"`, no navigation, no button, no error styling, exact Indonesian sentence-case string above. Any other wording fails the test; paraphrases are forbidden. Because this is new user-facing copy plus a new node, Slice B4 requires Design Systems Lead approval recorded in the PR before merge; copy or token alternatives land via revision, never via PR improvisation.

Evidence artifacts are part of the design because unverified claims cannot be approved:

- `docs/investigasi-navbar-lainnya.md` with the baseline pin block (commit hash, `rev-parse HEAD`, `status --short`, `log --oneline -5` for the navbar path, quoted conditional and positioning lines capped at 40 lines and marked informative), DOM counts plus rect plus computed style per item, per-item classification of missing from DOM or in DOM hidden or in DOM visible, effective breakpoint value, relationship to the existing navbar test, the assumed-to-actual identifier mapping table, the §0 token table with computed pairs per mode, the Masuk href and Keluar action confirmation with element types and line references, the Escape-handler existence confirmation with line references or an explicit absent finding, the ThemeProvider `storageKey` recording for `setMode`, and ADR-1 restated with zero exclusions.
- Slice A repro logs under `docs/evidence/repro-*.log` (at most three files) produced by the temporary `scripts/repro-navbar-lainnya.sh` script, the single explicitly allowed repro file, removed before the Slice C merge.
- Slice C screenshots `docs/evidence/navbar-lainnya-guest.png`, `navbar-lainnya-user.png`, `navbar-lainnya-admin.png` in light mode plus the same three names under a dark-mode folder (six files total, no minimization of this set).
- Metric evidence kept separate from image evidence: axe-core JSON plus summary with zero violations on the full ruleset per mode per role, recorded token pairs with computed ratios per mode against the §0 thresholds, plus Playwright rect logs for tap targets. Screenshots alone never prove contrast.

## Error Handling

Empty-open handling has both a test diagnostic and a minimal product fallback. If status is settled and zero public links render while open, the product renders the locked `lainnya-item-empty` paragraph from Data Models (Slice B4 addition) and the test fails as a render diagnostic pointing at the responsible conditional line with the observed status and role values, unless the fallback node itself is the assertion target. Auto-unmount plus console error plus error boundary for this case remains forbidden as over-engineered because the fallback text plus honest toggle covers the user-facing gap with one text node.

Loading is the explicit exception. The skeleton state must not log an error, must not flicker to hamburger inside the stated observation window, and must not navigate to a wrong auth route when an item area is clicked, since auth items are absent from the DOM in that state. A hung loading state recovers via close-from-loading on every dismissal path; no timeout swap is permitted.

Settling is defined concretely as framework retry with the budgets in Architecture: unit `findBy` or `waitFor` at 2000 ms, e2e auto-wait at 5000 ms. Arbitrary time thresholds in either direction are forbidden as pass or fail criteria outside these budgets. Double-click behavior is asserted only as a stable end state consistent with click parity (two rapid presses equal close), using built-in retry, never manual timing.

Type, lint, and baseline-dirty handling follows this triage:

- Slice A records baseline `tsc` output tail, full warning and error counts, and `git status --short`. A non-empty status or a red baseline does not block investigation but must be recorded per file.
- Later slices pass only when all three hold: (a) the new-error diff versus baseline is empty (no error in any file, code, and normalized message that was absent at baseline — a fixed old error never justifies a new one, so total-count comparison alone is insufficient and masking is failure); (b) total error count is less than or equal to baseline; (c) zero errors on the navbar path (`Navbar.tsx`, `tests/unit/navbar-lainnya.test.tsx`, e2e spec). If the baseline navbar path is already red, later slices do not silently fix it in-slice: Slice A raises a STOP-gate revision naming the owner and the explicit hunks, and the fix lands only under that approved revision inside the `Navbar.tsx` budget. Pre-existing errors on the navbar path are never waived as someone else's dirt, and silent in-slice repair outside an approved revision is scope creep.
- Lint passes when no new warnings or errors appear on changed files by before-and-after diff. Pre-existing warnings on unchanged files are recorded but do not block; any warning on a changed file blocks.
- Raw outputs for `tsc`, `lint`, Vitest, Playwright, and axe-core are attached to the PR. Claim-only statements such as tested, safe, or fixed without outputs are unverified.

Scope errors are handled by the closed allowlist. Only these paths may change, each extra hunk carrying a one-line justification. Anything else is scope creep and is rejected:

- `src/components/layout/Navbar.tsx`: the sole product file. No separate parent or global style file change is permitted; geometry fixes land as className edits here. Skeleton-attribute repairs (Slice B4), auth migration (Slice B2M), and the single conditional Escape addition (Slice B5E under its revision) are counted inside this budget with explicit hunk labels.
- `tests/unit/navbar-lainnya.test.tsx`: new unit suite, the only unit file created.
- `tests/unit/Navbar.test.tsx`: non-rename adjustments only, per-hunk justification, no identifier renames.
- `tests/e2e/navbar-lainnya.spec.ts` plus snapshots in the same e2e folder only. Snapshot updates are permitted ONLY when the diff is provably attribute-only: added `data-testid` attributes with zero pixel diff, zero geometry diff, and zero text change. Any color, spacing, size, text, or visibility diff in a snapshot fails Slice B1 and routes to the owning fix slice. Each updated snapshot carries a per-hunk note quoting the attribute-only diff.
- `docs/investigasi-navbar-lainnya.md` and `docs/evidence/` (at most three `repro-*.log` files plus the six locked screenshots plus axe JSON and summary logs).
- `scripts/repro-navbar-lainnya.sh`: the single temporary repro script, removed before the Slice C merge.
- Test-auth helpers are reused as-is; new setup files require a design revision.

## Testing Strategy

Testing follows slice order because the unit suite does not exist during Slice A. Using the future suite name as Slice A evidence is a sequence paradox and is forbidden.

Slice A uses ad-hoc reproduction with actual selectors, DOM counts, rect and computed style capture, and classification per item, recorded in the investigation report and repro logs. Hypotheses about containing blocks, stacking, overflow, or height collapse stay labeled as unproven until data supports them. The report also locks the four auth prerequisites before Slice C: how the two test accounts are created, where the test-only password lives as test env rather than a valued example env file, the actual login form selectors Playwright will use, and how the rate-limit salt is set or stubbed so routes do not return identity errors. Slice A additionally verifies the §0 token names with computed values per mode, the Masuk href with anchor confirmation, the Keluar sign-out action with `Button` variant `secondary` confirmation, the six locked routes, the ThemeProvider `storageKey` for `setMode`, and the Escape-handler existence finding with line references or an explicit absent finding that arms Slice B5E.

Slice B1 is red-green: the new identifier-presence tests are written first and must fail on the unmodified baseline, then the attributes are added and the same tests must pass, plus `npx tsc --noEmit` and `npm run lint` on changed files with before-and-after rect values attached for context. Exit asserts identifier presence in the DOM when open (attribute query per item). No visibility assertion at this point by design; any B1 claim of fixed visibility is invalid. Snapshot updates obey the attribute-only rule in Error Handling.

Slice B2 runs the conditional-render cases (guest, user, admin, all four non-standard roles as separate cases, loading skeleton without asserting rect) via `npm run test:unit -- navbar-lainnya` plus `tsc` plus `lint`. Slice B2M runs the auth-migration cases (Masuk renders as plain anchor to `/login`, Keluar renders as shared `Button` variant `secondary` invoking sign-out, desktop parity assertions) with no conditional or geometry assertions. Slice B3 runs the rect and computed-style cases per item plus tap-target measurements. Slice B4 runs the settled-but-empty fallback case asserting the exact locked string and `role="status"`, plus skeleton-attribute repair cases if Slice A proved a violation. Slice B5 runs toggle, X close, and route-close cases with focus-return assertions on non-navigating paths (detachment is failure). Slice B5E executes only under its revision when Slice A proved Escape absent, asserting the single handler's registration, cleanup, and close behavior; otherwise a skip record is filed. Slice B6 runs mouse outside-tap, touch outside-tap per the §5 procedure with candidate verification and hit-test logs, and the scroll-no-close negative case. Slice B7 runs the P0 accessibility set: `aria-expanded`, `aria-controls`, locked accessible labels `"Buka menu lainnya"` and `"Tutup menu lainnya"`, reachable focusable anchors or buttons, Escape close with focus return on non-navigating paths, and the full-ruleset zero-exclusion axe-core run per ADR-1, without demanding dialog semantics, scroll lock, or live region. All unit slices run in light mode plus a dark-class rerun for the text-contrast pair cases, because the historic invisible-text regression hit guest and user roles in dark mode. Existing navbar test stays green.

Slice C runs the minimized e2e matrix via `npm run test:e2e -- navbar-lainnya` with viewports 375 by 812 (primary), 360 by 640, and 320 by 568 set in the spec, token-derived breakpoint threshold, discrete re-open procedure per item, isolated authenticated context per role, and a polling-tolerant network allowlist written in the spec that ignores framework internals, all Auth.js session traffic under the auth API path, telemetry, and static assets, while failing on unrelated business API calls triggered by the toggle. Isolation contract: one browser context plus one login per role (guest uses a clean context with no login); items loop with open-assert-close inside that context; after each item the panel is closed and the next item starts from a closed toggle; contexts are never shared across roles; each context is disposed at the end of its role block; the rate-limit salt env or stub is set identically for every context and logged. Scenario minimization is fixed: full item-by-item open cycles for guest, user, and admin in light mode and the same full cycles in dark mode forced via the locked `setMode` helper (no OS-preference dependence, no `ThemeToggle` clicking); snapshots limited to one open-panel snapshot per role per mode. Screenshots cover the six-file set in Data Models. Contrast is evidenced by axe-core per mode per role plus recorded token ratios against the §0 thresholds. Tap targets are evidenced by rect logs at all three viewports. Any missing mandatory screenshot or any claim without attached command output keeps the fix unverified and unapprovable.

```mermaid
flowchart TD
  A["Slice A ad hoc repro"] --> B["Slice B1 testids red green"]
  B --> C["Slice B2 conditionals only"]
  C --> D["Slice B2M auth elements only"]
  D --> E["Slice B3 CSS only"]
  E --> F["Slice B4 fallback only"]
  F --> G["Slice B5 toggle plus B5E Escape if absent"]
  G --> H["Slice B6 dismiss plus scroll negative"]
  H --> I["Slice B7 P0 a11y full ruleset"]
  I --> J["Slice C e2e plus metrics"]
  J -- "outputs attached" --> K["Mergeable P0"]
  J -- "claims only" --> L["Unverified reject"]
```
