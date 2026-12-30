# Design Document

## Overview

This design moves Midtrans and RajaOngkir (Komerce) integration into the online storefront checkout flow so buyers can search destination, compute per-courier cost, pick a service, choose a payment method, and complete payment via Snap.

Scope is strictly the approved requirements:

- Req 1: `Parfum.weightGram` column plus backfill, pure service `updateParfumWeight`, admin route guard, admin form field.
- Req 2: Unified `shippingCostSchema` and `shippingCheckoutSchema`, contract migration on a frozen allowlist, nullable Order shipping columns, shared auth plus rate-limit guard with CSRF only on unsafe methods.
- Req 3: Online checkout search, weight calculation with courier-specific caps, deterministic cheapest-service default, MIDTRANS default with cash-online parity, server-side revalidation with explicit upstream branches, Snap redirect.
- Req 4: Midtrans order-detail view without WhatsApp, idempotent Snap token reuse with UTC expiry parsing, bounded polling with manual refresh and IDOR guard.
- Req 5: Conditional confirmation email that never rolls back the order.
- Req 6: Comment-only SHA512 correction in `src/lib/midtrans/verify.ts`.
- Req 7: Regression, secrecy, and frozen-zone checklist.

Out of scope and frozen unless explicitly allowlisted: `src/app/api/pos/**`, `src/app/api/payment/midtrans/webhook/**`, `src/lib/order-status*`. Baseline backend claims stay `UNVERIFIED` until Task 0 attaches artifact `docs/baseline/task0-baseline.log` plus `docs/baseline/.head` containing frozen `git rev-parse HEAD`. The artifact contains full green `npm run test` plus `npm run build` logs plus `git diff --stat`, is committed to the repo and attached to the gate PR, and CI enforces `if ! test -f docs/baseline/task0-baseline.log -> fail` plus `test -f docs/baseline/.head`. No Task 1+ work starts without those files present and green.

Key cross-cutting constraints honored throughout:

- Prisma 7: explicit adapter in `src/lib/prisma.ts` and seed, singleton with `PrismaPg` inside `??`, `serverExternalPackages` already set. Prisma 7 has no automatic down migration.
- Next.js 16: pages that query DB export `revalidate = 0`, `searchParams` is awaited `Promise`, no `fetch` to RajaOngkir or Midtrans at top-level module scope, no `setInterval` at top-level. Route-level exports are whitelisted per file below.
- Zod v4: `error` param only, never `required_error` or `invalid_type_error`; form and JSON numeric strings use `z.coerce.number()`.
- Catalog cache: public queries use `catalogCache` plus tag `catalog`; every data mutation calls `revalidateCatalog()` which calls `revalidateTag` with two args.
- Auth.js v5 beta.32 JWT strategy; `proxy.ts` does cookie-presence gate only, full role check stays in layouts and routes.
- Rate limiting reuses `src/lib/rate-limit.ts`; no new limiter implementation. Guard order, key format, and IP extraction are fixed below.
- Secrets never reach client bundle, shipping responses, logs, Sentry payloads, or `NEXT_PUBLIC_` vars; `.env.example` keeps empty `KEY=` placeholders.

## Architecture

The system keeps POS offline and online checkout as separate entry points sharing `createOrder` enforcement but different routes. Online shipping validation always recomputes weight server-side and re-fetches upstream cost fresh per request.

```mermaid
flowchart TD
  A["Buyer Checkout Page"] --> B["Shipping Search API"]
  A --> C["Shipping Cost API"]
  B --> D["Komerce Destination"]
  C --> E["Komerce Cost"]
  A --> F["Online Checkout API"]
  F --> E
  F --> G["Order Service"]
  G --> H["Prisma Postgres"]
  F --> I["Midtrans Snap"]
  G --> J["Email Service"]
  K["Order Detail Page"] --> L["Order Status API"]
  M["Midtrans Webhook"] --> G
  F --> N["Sentry Logger"]
  G --> N
```

Notes on the diagram:

- `B` is `GET /api/shipping/search` with guards `auth then rate-limit then Zod` and no CSRF because `GET` is a safe method consistent with `GET /api/parfum` and `GET /api/artikel`.
- `C` is `POST /api/shipping/cost` and `F` is `POST /api/payment/midtrans/checkout` plus online cash route, each with guards `auth then CSRF then rate-limit then Zod`.
- `F` covers MIDTRANS and the equivalent online route for cash-online; POS cash without shipping stays on `src/app/api/pos/**`.
- `M` is frozen; this design never changes its logic.
- `N` receives `captureException` for upstream verify failures and email failures, with scrubbed payloads only.
- Origin city stays server-side via `RAJAONGKIR_ORIGIN_ID`; the client never sends origin.
- Route rendering exports are explicit: `src/app/checkout/page.tsx` exports `revalidate = 0`, `src/app/order/[id]/page.tsx` exports `revalidate = 0`, `src/app/api/shipping/cost/route.ts` and `src/app/api/shipping/search/route.ts` and `src/app/api/payment/midtrans/checkout/route.ts` each export `dynamic = force-dynamic`. No other route may add top-level fetch or interval.

Request and revalidation flow for online submit:

```mermaid
sequenceDiagram
  participant U as Buyer
  participant P as CheckoutPage
  participant S as CheckoutAPI
  participant K as Komerce
  participant O as OrderService
  participant M as Midtrans
  U ->> P: pick destination courier service
  P ->> S: cost request with destination weight courier
  S ->> K: fetchCost fresh per request
  K -->> S: service list
  S -->> P: service plus cost plus etd
  U ->> P: submit with service plus cost
  P ->> S: online checkout with checkout schema
  S ->> K: refetch with computed weight
  K -->> S: authoritative cost
  S ->> O: createOrder with validated total
  O ->> M: createSnapToken if MIDTRANS
  M -->> O: redirect plus expiry
  O -->> S: order plus snap url
  S -->> P: success plus redirect
```

Notes on the sequence:

- Weight used for validation is `computedWeightGrams` from server cart, never client `weightGrams`. The checkout schema carries no `weightGrams` field; any client-sent weight is stripped and ignored.
- Cost comparison is strict `Int === Int` on the selected service only, never cheapest-service comparison.
- Upstream mapping is explicit: 5xx or timeout yields `502` with generic client message; 4xx or 200-with-code-400 such as unknown destination yields `400`; 429 yields `502` with `Retry-After` pass-through; `200` with missing or empty `costs` yields `400 Layanan kurir tidak tersedia`; no fallback to client cost.
- Cash-online follows the same validation and `createOrder` path but skips `createSnapToken`.

Polling lifecycle on the Midtrans order-detail page:

```mermaid
stateDiagram-v2
  [*] --> Polling
  Polling --> Polling: pending
  Polling --> Polling: authorize
  Polling --> Polling: network error
  Polling --> Paid: settlement
  Polling --> Paid: capture
  Polling --> Failed: deny
  Polling --> Failed: cancel
  Polling --> Failed: failure
  Polling --> Expired: expire
  Polling --> Stopped: max attempts
  Stopped --> Polling: manual refresh
  Polling --> [*]: unmount
  Paid --> [*]: clear timer
  Failed --> [*]: clear timer
  Expired --> [*]: clear timer
  Stopped --> [*]: clear timer
```

Notes on the state machine:

- Interval `5000ms`, max `24` attempts (`120s`); `clearInterval` on terminal, unmount, attempt cap, or `Stopped` teardown.
- `pending` and `authorize` self-loops both evaluate through `mapToOrderStatus` to `PENDING` and keep polling; detail of fraud handling is in Req 4 prose.
- Network errors do not consume attempts; banner shows `"Gagal memuat status. Mencoba lagi…"`, sticky after 3 consecutive failures, counter resets on success.
- Attempt cap shows last server status plus `Refresh status` button; remount restarts from attempt 1.
- `useEffect` depends on `orderId` only, creates one timer, cleanup clears it on unmount or `orderId` change; `Stopped` clears on unmount to avoid leak.
- Snap query params trigger at most one server `GET` refetch then `router.replace` cleanup; `order_id` mismatch is ignored for IDOR safety.

## Components and Interfaces

### Req 1 — Parfum weight migration, service, route, form

Migration is a single migration directory `prisma/migrations/<timestamp>_add_parfum_weight_gram/migration.sql` executed transactionally in two logical steps:

- Step 1: `ALTER TABLE Parfum ADD COLUMN weightGram INTEGER NULL` with `IF NOT EXISTS` for idempotent re-run, plus matching `schema.prisma` change `weightGram Int @default(1000)`.
- Step 1b in same file: `UPDATE Parfum SET weightGram = 1000 WHERE weightGram IS NULL`, idempotent because second run updates 0 rows.
- Step 2 in same file: `ALTER TABLE Parfum ALTER COLUMN weightGram SET NOT NULL, ALTER COLUMN weightGram SET DEFAULT 1000`, final state `NOT NULL DEFAULT 1000`.
- There is no automatic Prisma down migration. Rollback is manual only via `scripts/rollback_remove_parfum_weight_gram.sql` containing `ALTER TABLE Parfum DROP COLUMN weightGram`, never auto-run by migrate.

Service layer stays pure:

```ts
export class ParfumError extends Error {
  error: string;
  constructor(message: string) {
    super(message);
    this.error = message;
    this.name = "ParfumError";
  }
}
export async function updateParfumWeight(parfumId: string, weightGram: number): Promise<Parfum>
```

- Validates only `weightGram` with `z.coerce.number().int({error:"Berat harus bilangan bulat"}).min(1,{error:"Berat minimal 1 gram"}).max(50000,{error:"Berat maksimal 50000 gram"})`.
- Never calls `parseBody`, never reads session or CSRF, never checks role.
- Boundary contract: `50000` passes, `50001` throws `ParfumError`, `0` and `-1` and non-integers throw.
- Constructor assignment is required so route `catch (e instanceof ParfumError) { e.error }` returns the message and API format `{error:"pesan"}` is preserved. `new ParfumError("msg")` without the constructor would leave `error` undefined.

Route or action layer owns all transport concerns:

- Parses body via `parseBody()`, enforces `session.role === "ADMIN"` plus CSRF token, maps `ParfumError` to `400 {error}` and non-ADMIN to `403 {error}`, unauthenticated to `401`.
- Admin create and edit Parfum forms show a gram number input; string `"1000"` from the input must coerce, so `z.number()` alone is forbidden.
- Unit tests live in `tests/unit/parfum-weight.test.ts` with no HTTP or session; route tests live in `tests/integration/parfum-weight-route.test.ts` covering `401`, `403` without CSRF, `403` non-ADMIN, `400` on `ParfumError`, `200` on valid ADMIN.

### Req 2 — Shipping schemas, contract migration, guards

Schema source of truth is `src/lib/shipping-schema.ts`, re-exported by `src/lib/validators.ts` if needed. No other file may define a competing shipping schema.

Base cost schema for cost lookup only:

```ts
shippingCostSchema = z.object({
  destinationId: z.string().regex(/^\d+$/, {error:"ID destinasi tidak valid"}),
  weightGrams: z.coerce.number().int({error:"Berat harus bilangan bulat"}).min(1,{error:"Berat minimal 1 gram"}).max(50000,{error:"Berat maksimal 50000 gram"}),
  courier: z.enum(["jne","tiki","pos"], {error:"Kurir tidak didukung"})
}).strict()
```

Checkout schema carries no weight field. Weight is always computed server-side as `sum((weightGram ?? 1000) * qty)`:

```ts
shippingCheckoutSchema = z.object({
  destinationId: z.string().regex(/^\d+$/, {error:"ID destinasi tidak valid"}),
  courier: z.enum(["jne","tiki","pos"], {error:"Kurir tidak didukung"}),
  service: z.string().min(1, {error:"Layanan kurir wajib dipilih"}),
  shippingCost: z.coerce.number().int({error:"Ongkir harus bilangan bulat"}).min(0, {error:"Ongkir tidak valid"})
})
```

- `shippingCheckoutSchema` uses default strip mode, so a client-sent `weightGrams` is stripped and ignored, never validated or trusted. Tampering via weight is impossible because the server never reads it.
- `service` validation uses fresh `fetchCost({destinationId, computedWeightGrams, courier})` with `timeout 5000ms, retry 0`, no cross-request cache, in-request memo only. Match is exact case-sensitive; `REG` and `reg` differ; unknown service yields `400 {error:"Layanan kurir tidak tersedia"}`. Empty upstream list `!Array.isArray(costs) || costs.length === 0` also yields that same `400`, not `502`.
- Domain layer in `src/lib/shipping-service.ts:10` mirrors the Parfum and Stock and Cart pattern:

```ts
export class ShippingError extends Error {
  error: string;
  constructor(message: string) {
    super(message);
    this.error = message;
    this.name = "ShippingError";
  }
}
export async function fetchCost(args: { destinationId: string, weightGrams: number, courier: Courier }): Promise<ServiceQuote[]>
export async function searchDestination(q: string): Promise<Destination[]>
```

- Constructor assignment is required for the same reason as `ParfumError`; without it `e.error` is undefined and the `{error}` envelope breaks.
- `fetchCost` and `searchDestination` are pure domain functions: they take plain args, call Komerce with server origin, never call `parseBody`, never read session or CSRF, never check role. All transport concerns stay in `src/app/api/shipping/**/route.ts`.
- `fetchCost` branches: upstream 5xx or timeout throws `ShippingError("Gagal verifikasi ongkir", 502)`; upstream 4xx or 200-with-`code:400` such as unknown city throws `ShippingError("Destinasi tidak ditemukan", 400)`; upstream 429 throws `ShippingError("Gagal verifikasi ongkir", 502)` and the route passes through upstream `Retry-After` when present; `200` with `costs` missing or empty throws `ShippingError("Layanan kurir tidak tersedia", 400)`.
- `POST /api/shipping/cost` accepts exactly `{destinationId, weightGrams, courier}`; `destinationId` is the sole API contract name, a numeric-string Komerce ID mapped 1:1 to `Order.rajaOngkirCityId` in the service layer. Bodies containing `rajaOngkirCityId`, `cityId`, `city_id`, `destination`, `weight`, or `courierCode` fail via `.strict()` plus `parseBody()`.
- Guards are split by method. `POST /api/shipping/cost` and `POST /api/payment/midtrans/checkout` run `auth -> CSRF -> rate-limit -> Zod`. `GET /api/shipping/search` runs `auth -> rate-limit -> Zod` with no CSRF because CSRF on safe-method `GET` diverges from sibling `GET /api/parfum` and `GET /api/artikel` and would break browser prefetch and caching.
- Client IP is extracted by `getClientIp(req)` in `src/lib/rate-limit.ts` as first entry of `x-forwarded-for` split on comma and trimmed, falling back to `req.ip`, falling back to `"unknown"`. If there is no session, return `401` immediately without incrementing the rate-limit counter, so failed-auth users never mask root cause as `429`. Only authenticated requests increment the `src/lib/rate-limit.ts` sliding `60s` window keyed by `key = ip + ":" + userId-or-anon` where `userId-or-anon` is `session.user.id ?? "anon"`, limit `30 req per min`. Delimiter `:` prevents collision between `1.2.3.4` plus `12` and `1.2.3.41` plus `2`. Bypass when `NODE_ENV === "test"` or `RATE_LIMIT_DISABLED=1`. Over-limit returns `429 {error}` plus `Retry-After` integer seconds computed as `Math.ceil((resetAt - Date.now()) / 1000)`, never HTTP-date and never raw reset timestamp.
- Contract migration allowlist is locked; `git diff --stat` for Req 2 must touch only:

| # | File | Old fields removed | New contract |
|---|---|---|---|
| 1 | `src/app/api/shipping/cost/route.ts` | `cityId, city_id, courierCode, weight, destination` | `{destinationId, weightGrams, courier}`, guard `auth -> CSRF -> rate-limit -> Zod` |
| 2 | `src/app/api/shipping/search/route.ts` | `city_id, cityId` query | `{q}` input, `{id, label, city, province}` output, guard `auth -> rate-limit -> Zod` no CSRF |
| 3 | `src/lib/shipping-service.ts` | `shippingCost, cityId, rajaOngkirCityId` as API input | `{destinationId, weightGrams, courier}` plus 1:1 map `destinationId -> Order.rajaOngkirCityId`, plus `ShippingError` with constructor, `fetchCost`, `searchDestination`, courier cap map, explicit upstream branches |
| 4 | `src/app/checkout/page.tsx` | raw `cityId, courierCode, shippingCost` | `{destinationId, courier, service, shippingCost}` via checkout schema, no `weightGrams` sent |
| 5 | `src/lib/order-service.ts:createOrder()` | accept client `shippingCost` without revalidation | recompute `gross_amount = sum(price * qty) + validatedShippingCost`, specific-service strict revalidation, atomic stock check in transaction, idempotent `snapToken` reuse guarded by recomputed amount |
| 6 | `src/lib/shipping-schema.ts` and `src/lib/validators.ts` | legacy schema names | canonical `shippingCostSchema` plus weightless `shippingCheckoutSchema`, global `50000` cap only; courier caps live in service |
| 7 | `tests/unit/shipping-schema.test.ts`, `tests/integration/shipping-cost.test.ts`, `tests/integration/shipping-guard.test.ts`, `tests/integration/shipping-search.test.ts`, `tests/integration/checkout-revalidate.test.ts` | legacy assertions | updated contract assertions only |
| 8 | `src/lib/rate-limit.ts` | ad-hoc limiter or missing helper | reuse only plus `getClientIp(req)` export and `key = ip:userId` format; no new limiter |

- `src/lib/shipping-service.ts` mapping is `destinationId -> rajaOngkirCityId` only; `src/lib/order-status*` stays frozen except the Req 6 comment allowlist in `verify.ts`.
- Forbidden-zone check script enforced in CI and Task gates: `test -z "$(git diff --name-only HEAD | grep -E 'src/app/api/pos/|src/app/api/payment/midtrans/webhook/|src/lib/order-status')"`.

Discovery uses `grep -rE` for `shippingCost`, `cityId`, `city_id`, `courierCode`, `rajaOngkirCityId`; legacy-field tampering must return `400` and is covered in `tests/integration/shipping-cost.test.ts`.

### Req 3 — Online checkout UI and submit

Search interface:

- `GET /api/shipping/search?q=` whitelists only `q`; `limit` and `page` from client are ignored or rejected; response is always at most `10` results shaped `{id, label, city, province}` where `id` is numeric-string Komerce `city_id` at city or kabupaten level only, never `subdistrict_id`, equal to `destinationId`, for example label `"Kab. Bandung, Jawa Barat"`.
- Server rule: if `q` is missing or `q.trim().length < 3`, return `200 []` with no upstream Komerce call. Direct `GET /api/shipping/search?q=a` therefore gets `200 []`, never upstream data and never `500`. Short-query handling is server-enforced; client debounce is UX only.
- Client normalizes with `trim()`, searches case-insensitively, fetches only when `q.trim().length >= 3` with `debounce 300ms`; empty or whitespace-only `q` never fetches. UI renders `label`, never bare `city`, to avoid `Kota Bandung` versus `Kabupaten Bandung` ambiguity. Test asserts `?limit=1000&page=1` still returns at most 10.

Weight interface:

- `weightGrams = sum((item.parfum.weightGram ?? 1000) * item.qty)` computed server-side from cart rows; `?? 1000` is a defensive in-transit guard even though DB final state is `NOT NULL`.
- Global schema cap is `50000g`, but courier-specific caps are enforced in `src/lib/shipping-service.ts` via `courierMaxWeightGrams = { jne: 30000, tiki: 50000, pos: 30000 }`. If `computedWeightGrams` exceeds the selected courier cap, throw `400 ShippingError` with courier-specific message even when under the global cap. Boundary tests cover `jne` at `30000` pass and `30001` fail while `tiki` at `50000` passes.
- Cart schema `qty: z.coerce.number().int().min(1)` rejects `0`, negatives, non-integers. Stock is enforced atomically inside `src/lib/order-service.ts:createOrder()` via `prisma.$transaction`: re-read current `Parfum.stock`, if `qty > stock` throw `400 ShippingError` for over-stock, so concurrent checkouts cannot oversell. Empty cart (`0`) rejects `400 ShippingError "Keranjang kosong"`; weight above applicable cap rejects `400 "Berat maksimal 50000 gram"` or courier-specific message; `50000` passes globally, `50001` fails, for example `60` items at `1000g` equals `60000` and fails. No fallback to `1000` and no auto-split this sprint.

Service picker and payment methods:

- Cost success renders radio options `service plus cost plus etd` covering multi-service results such as `REG`, `OKE`, `YES`. Default is cheapest with deterministic tie-break `cost asc, then etd asc using first number in etd string, then service code lexicographically asc`, implemented by `parseEtd(etd: string): number` extracting leading digits with `/(^\d+)/` and returning `Infinity` when no digits exist such as `"EST"`. For example `REG 9000` versus `OKE 9000` tie goes to smaller parsed etd, then smaller code. Radio-default test is deterministic, never flaky.
- Checkout shows Midtrans selected by default with legacy cash still available. Both online `MIDTRANS` and online `CASH` must send identical validated fields `destinationId, courier, service, shippingCost` through `shippingCheckoutSchema` and identical refetch revalidation; the only difference is MIDTRANS calls `createSnapToken` while CASH does not. Offline POS cash without shipping uses the POS route, never the online checkout route. Enforced invariant: `total DB = sum(price times qty) plus validated shippingCost` for all online orders including cash.

Submit and revalidation:

- Submit posts `shippingCost`, `destinationId` persisted as `rajaOngkirCityId`, `courier`, `service` to `POST /api/payment/midtrans/checkout` for MIDTRANS and the parallel online route for cash-online. `src/app/checkout/page.tsx` exports `revalidate = 0`; `src/app/api/payment/midtrans/checkout/route.ts` exports `dynamic = force-dynamic`.
- Server refetches Komerce cost with `{destinationId, computedWeightGrams, courier}`, `timeout 5000ms, retry 0`, compares the selected service cost with strict `Int === Int`, never `==` or coercion, and rejects with `400` when delta is not zero, blocking `shippingCost: 0` tampering. Empty or missing upstream `costs` rejects with `400 {error:"Layanan kurir tidak tersedia"}`. Upstream 200-with-`code:400` or 4xx such as unknown `destinationId` rejects with `400`. Upstream timeout or 5xx rejects with `502 {error:"Gagal verifikasi ongkir"}`. Upstream 429 rejects with `502` and passes through upstream `Retry-After` when present. Never falls back to client cost, logs via `captureException` without leaking raw upstream body to the client.
- Snap success redirects browser to Snap and returns via `finishUrl` without touching POS routes.
- No module top-level `fetch` to RajaOngkir or Midtrans; all fetches live inside functions or `useEffect` triggered by explicit user action or submit, safe under Next 16 single prerender with empty `searchParams` when `revalidate = 0`.

### Req 4 — Order detail payment and polling

View rules:

- `src/app/order/[id]/page.tsx` exports `revalidate = 0`. Midtrans `paymentMethod` hides the WhatsApp button.
- Pay button is an `onClick` handler issuing `POST /api/payment/midtrans/checkout` with CSRF plus JWT session, never a `GET` anchor. It is idempotent by `orderId` plus amount: if stored `Order.snapToken` and `snapTokenExpiry` exist and now is before expiry, return the stored token; if expired, create a new token and overwrite both columns from `createSnapToken` fields `redirect_url` and `expiry_time`. Midtrans `expiry_time` format `YYYY-MM-DD HH:mm:ss` is non-ISO and must be parsed as UTC via `new Date(expiry_time.replace(" ", "T") + "Z")` before persist to `DateTime`, for example `"2026-08-05 12:00:00"` becomes `"2026-08-05T12:00:00Z"`. Plain `new Date(expiry_time)` is forbidden because V8 parses it as UTC while Safari and older Node parse as local, shifting reuse by plus 7 hours. Retry with same `orderId` and amount never duplicates orders or tokens.
- Amount-mismatch guard: on reuse attempt, recompute expected `gross_amount` from persisted order total; if `storedAmount !== newAmount`, do not return the stale token; return `400 {error:"Nominal berubah, buat pesanan baru"}` and require a fresh order or fresh token flow. Tests cover same-amount reuse, expired overwrite with UTC vector, and changed-amount `400`.

Polling component interface:

```ts
POLL_INTERVAL_MS = 5000
MAX_ATTEMPTS = 24
TERMINAL = settlement, capture, deny, expire, cancel, failure
mapToOrderStatus = settlement to PAID, capture with accept to PAID, capture with challenge to PENDING, deny or cancel or failure to FAILED, expire to EXPIRED, pending or authorize to PENDING
```

- Starts only inside `useEffect` on mount with dependency `[orderId]`; no top-level `fetch` or `setInterval`.
- `clearInterval` on terminal reached, unmount, `orderId` change, or 24 attempts reached; `Stopped` and `Expired` transitions both clear the timer.
- Midtrans `capture` maps to `PAID` only when `fraud_status` is `accept`; `capture` with `fraud_status === "challenge"` maps to `PENDING` and keeps polling; `deny` maps to `FAILED`.
- Network failure neither increments attempt nor stops polling; shows non-blocking banner `"Gagal memuat status. Mencoba lagi…"`; `consecutiveNetworkErrors` resets to `0` on success and banner stays sticky after 3 consecutive failures until next success.
- After 24 attempts without terminal, stop polling, show last server status, and show manual `Refresh status` button for one on-demand refetch; remount auto-resumes from attempt 1 with no persisted attempt count.
- Snap query params `transaction_status`, `order_id`, `status_code` are untrusted hints: validate `order_id === page orderId`, ignore mismatch and refetch with page `orderId` to prevent IDOR, trigger at most one server `GET` status refetch as source of truth, then `router.replace` to strip the three params so refetch does not retrigger. IDOR test with another order `order_id` must not reveal the other order status.

### Req 5 — Conditional email

Template branching on persisted `paymentMethod`:

- MIDTRANS: includes Midtrans instructions with `snapPayUrl` from `createSnapToken redirect_url` plus expiry info from `expiry_time`; hides manual cash or transfer instructions.
- CASH online legacy: includes cash legacy instructions; hides Midtrans instructions and contains no Snap link at all.
- Unknown method: safe default template with no payment link, email still sends. Since API validates `paymentMethod: z.enum(["MIDTRANS","CASH"])` and rejects unknown with `400`, this branch is tested via direct service or template call or direct DB insert with corrupt or legacy value, never via API.
- `sendEmail` failure path wraps send in `try` plus `catch`, logs to server and `captureException`, never rolls back `createOrder`; request still returns order success without email link artifact.

### Req 6 — Signature comment fix

Single-file comment-only change in `src/lib/midtrans/verify.ts`:

- Replace MD5 or HMAC-MD5 wording with SHA512 to match actual `crypto.createHmac('sha512', serverKey)` logic and comparison flow.
- Only `//` and `/* */` lines may change; zero logic lines change. Proof is SHA512 vector `SHA512(order_id plus status_code plus gross_amount plus ServerKey)` passing, plus `grep -rn` for `MD5`, `md5`, `HMAC md5` in that single file returning `0` results, plus `git diff -U0` showing only comment lines.

## Data Models

Final Prisma-relevant shapes. Nullability is authoritative in Field contracts prose; diagram comments marked nullable mirror it, and `snapTokenExpiry` is `DateTime` in Prisma:

```mermaid
erDiagram
  Parfum ||--o{ CartItem : "contains"
  Parfum ||--o{ OrderItem : "ordered as"
  Order ||--o{ OrderItem : "has items"
  Parfum {
    string id
    string name
    int price
    int stock
    int weightGram
  }
  Order {
    string id
    string paymentMethod
    string status
    string rajaOngkirCityId "nullable"
    string courier "nullable"
    string service "nullable"
    int shippingCost "nullable"
    string snapToken "nullable"
    datetime snapTokenExpiry "nullable"
  }
  OrderItem {
    string id
    string orderId
    string parfumId
    int qty
    int price
  }
```

Field contracts:

- `Parfum.weightGram Int @default(1000)`, final DB `NOT NULL DEFAULT 1000` after the two-step transactional migration; `prisma.parfum.create` without weight persists `1000`.
- `Order.rajaOngkirCityId String?`, `Order.courier String?`, `Order.service String?`, `Order.shippingCost Int?`, all nullable to accommodate legacy POS and cash rows without shipping.
- `Order.snapToken String?`, `Order.snapTokenExpiry DateTime?`, persisted from `createSnapToken` via `new Date(expiry_time.replace(" ", "T") + "Z")`; reuse when unexpired, overwrite when expired. Plain `new Date(expiry_time)` is forbidden for the Safari versus V8 reason in Req 4.
- `destinationId` exists only on the API wire; storage uses `rajaOngkirCityId` via 1:1 service-layer mapping; no request body ever carries both names.
- Migration tests in `tests/integration/parfum-weight-migration.test.ts` assert final nullability and default, null backfill to `1000` with idempotent rerun, create-without-weight persistence, and nullable Order shipping columns.

## Error Handling

| Layer | Trigger | Response and handling |
|---|---|---|
| Parfum service | `weightGram` non-integer, below `1`, above `50000` | Throw `ParfumError {error}` with constructor assignment; route maps to `400 {error}`; boundary `50000` passes, `50001` fails with `"Berat maksimal 50000 gram"` |
| Parfum route | Missing session | `401 {error}` |
| Parfum route | Non-ADMIN or missing CSRF | `403 {error}` |
| Shipping schema | `destinationId` empty or `"abc"`, `weightGrams` below `1` or above `50000` or non-integer, courier outside `jne`, `tiki`, `pos`, legacy fields present | `400` via `ShippingError` plus `parseBody()`; messages include `"ID destinasi tidak valid"`, `"Berat minimal 1 gram"`, `"Berat maksimal 50000 gram"`, `"Kurir tidak didukung"`, `"Layanan kurir wajib dipilih"` or `"Layanan kurir tidak tersedia"` for unknown or case-mismatched service or empty upstream list |
| Shipping checkout | Client sends `weightGrams` in checkout body | Stripped and ignored; server uses computed weight only; never a validation vector |
| Shipping guards POST | Missing session or CSRF on `POST /cost` or `POST /checkout` | `401` or `403` consistently, returned before rate-limit increment |
| Shipping guards GET | Missing session on `GET /search` | `401` before rate-limit increment; no CSRF required on safe method |
| Shipping guards | 31st request within `60s` with test bypass disabled | `429 {error}` plus `Retry-After` integer seconds as `Math.ceil((resetAt - Date.now()) / 1000)`; store in-memory keyed by `ip:userId` via `getClientIp`; unauthenticated requests never increment |
| Search | `q` missing or `q.trim().length < 3` | `200 []` with no upstream call |
| Search | Upstream Komerce 4xx or 200-with-code-400 such as unknown city | `400 {error:"Destinasi tidak ditemukan"}`; upstream 5xx or timeout maps to `502`; upstream 429 maps to `502` with pass-through `Retry-After` |
| Cart and weight | `qty` zero, negative, non-integer; empty cart; weight above global or courier cap | `400` via `ShippingError`; `"Keranjang kosong"` for empty, `"Berat maksimal 50000 gram"` for global overweight, courier-specific message for `jne 30000` or `pos 30000` exceeded; atomic `qty > stock` inside `createOrder` transaction rejects `400`; no silent fallback or auto-split |
| Checkout revalidate | Client cost or service differs from fresh upstream selected-service cost | `400` on strict `Int === Int` mismatch; blocks `shippingCost: 0` tampering |
| Checkout revalidate | Empty or missing upstream `costs` | `400 {error:"Layanan kurir tidak tersedia"}` |
| Checkout revalidate | Upstream timeout `5000ms` or 5xx | `502 {error:"Gagal verifikasi ongkir"}`, no client-cost fallback, `captureException` with scrubbed generic client message |
| Checkout revalidate | Upstream 429 | `502` with `Retry-After` pass-through, `captureException` scrubbed |
| Checkout revalidate | Upstream 4xx or 200-with-code-400 on refetch such as destination gone | `400 {error:"Destinasi tidak ditemukan"}`, never `502` |
| Pay idempotency | Retry same `orderId` and amount | Return stored unexpired `snapToken` parsed as UTC; overwrite on expiry; never duplicate order |
| Pay idempotency | Retry same `orderId` with different recomputed amount | `400 {error:"Nominal berubah, buat pesanan baru"}`; never return stale token |
| Polling map | `capture` with `fraud_status accept` | `PAID` and clear timer |
| Polling map | `capture` with `fraud_status challenge` | `PENDING` and continue polling |
| Polling map | `settlement` | `PAID`; `deny`, `cancel`, `failure` map to `FAILED`; `expire` maps to `EXPIRED` |
| Polling | Network fetch failure | Do not consume attempt; show `"Gagal memuat status. Mencoba lagi…"`; reset counter on success; sticky banner after 3 consecutive failures |
| Polling | 24 attempts without terminal | Stop timer; show last server status plus `Refresh status` |
| Polling | Snap `order_id` mismatch | Ignore query as truth; refetch with page `orderId`; `router.replace` strips `transaction_status, order_id, status_code` |
| Email | Unknown `paymentMethod` | Send safe default template with no pay link |
| Email | `sendEmail` throw or timeout | Catch, log, `captureException`; order persists and API still returns order success |
| Secrets | Secret in bundle, shipping response, log, or Sentry | Treat as release blocker; verify via greps below |
| Frozen zone | Any diff outside allowlists | Treat as review failure; verified via `git diff --stat` plus forbidden-zone script for `pos`, `webhook`, `order-status` |

Sentry and logging policy: upstream bodies and server keys never enter client responses, logs, or `captureException` payloads; client receives generic messages only. Guard order is `auth -> CSRF -> rate-limit -> Zod` on POST and `auth -> rate-limit -> Zod` on GET search.

## Testing Strategy

Verification is evidence-based; claims without attached logs are rejected.

Task 0 baseline freeze: record `git rev-parse HEAD` into `docs/baseline/.head` plus `git diff --stat` for `src/app/api/pos/**`, `src/app/api/payment/midtrans/webhook/**`, `src/lib/order-status*`; write full `npm run test` and `npm run build` output to artifact `docs/baseline/task0-baseline.log` committed to the repo and attached to the gate PR. CI gates on file presence with `if ! test -f docs/baseline/task0-baseline.log -> fail` plus `test -f docs/baseline/.head`. No Task 1+ branch may claim green without those exact files.

Red then Green mapping, each test file credited to exactly one Task in `## Tasks`:

- Req 1: `tests/integration/parfum-weight-migration.test.ts` for final `NOT NULL DEFAULT 1000`, backfill idempotence, create-without-weight, nullable Order columns; `tests/unit/parfum-weight.test.ts` for pure `ParfumError` boundaries including `50000 OK` and `50001 400` plus constructor `e.error` defined with no session or CSRF; `tests/integration/parfum-weight-route.test.ts` for `401`, `403`, `400`, `200` plus `"1000"` coercion.
- Req 2: `tests/unit/shipping-schema.test.ts` for accept `{destinationId: "123", weightGrams: 1000, courier: "jne"}` on cost schema, checkout schema accept `{destinationId, courier, service, shippingCost}` with no `weightGrams`, strip of client `weightGrams` on checkout, coercion `"1000"` to `1000`, reject `jnt`, empty or `"abc"` destination, under `1` or over `50000` or `50001` or non-integer weight, empty or unknown or lowercase-mismatched service, and legacy fields via `.strict()`; `tests/integration/shipping-cost.test.ts` for legacy-field `400` and allowlist-only `git diff --stat` including `src/lib/shipping-schema.ts` and `src/lib/validators.ts`; `tests/integration/shipping-guard.test.ts` for `401` without increment then `403` on bad CSRF for POST only then `429` plus `Retry-After` seconds as `Math.ceil` delta on 31st authed request with test bypass disabled, GET search requiring no CSRF, asserting reuse of `src/lib/rate-limit.ts` and `getClientIp` first-entry parsing and `ip:userId` key format.
- Req 3: `tests/integration/shipping-search.test.ts` plus `tests/e2e/checkout.spec.ts` for no-fetch on empty or short query, server `200 []` on `q=a` and `q` whitespace without upstream call, `debounce 300ms`, `?limit=1000&page=1` still at most 10 with `{id, label, city, province}` and numeric-string `city_id` never `subdistrict_id`, UI renders `label`, `parseEtd` returning leading number and `Infinity` for `"EST"`; `tests/unit/checkout-weight.test.ts` plus cost integration for `sum((weightGram ?? 1000) times qty)`, `qty` rejections, empty-cart and overweight rejections with exact messages, courier caps `jne 30000` versus `tiki 50000`, atomic over-stock in transaction; e2e service-radio test for `REG`, `OKE`, `YES` display, deterministic cheapest default with cost then parsed etd then code tie-break, Midtrans default with cash-online parity on identical shipping fields; `tests/integration/checkout-revalidate.test.ts` for selected-service mismatch `400`, empty `costs` `400`, upstream 5xx or timeout `502` with Sentry and no leak, upstream 4xx or 200-with-code-400 as `400`, upstream 429 as `502` with `Retry-After`, strict `===`, and `total DB = sum(price times qty) plus validated shipping` enforced in `createOrder`.
- Req 4: `tests/integration/midtrans-pay.test.ts` plus `tests/e2e/order-detail.spec.ts` for hidden WhatsApp on Midtrans, `POST` with CSRF and session rather than `GET`, same-token idempotent retry, expiry overwrite of `snapToken` and `snapTokenExpiry` via `new Date(expiry_time.replace(" ", "T") + "Z")` with vector `"2026-08-05 12:00:00"` to `"2026-08-05T12:00:00Z"`, changed-amount `400` without stale token, `capture` plus `challenge` mapping to `PENDING` versus `capture` plus `accept` to `PAID`; polling e2e for `5000ms` and max `24` attempts, terminal mapping to `PAID`, `FAILED`, `EXPIRED`, `PENDING`, `clearInterval` on terminal plus unmount plus cap plus `Stopped` and `Expired` teardown, `useEffect [orderId]` single timer, attempt-preserving network errors with exact banner text and sticky-after-3 behavior, cap plus `Refresh status`, remount resume, Snap-param single refetch plus IDOR plus `router.replace`, and no top-level `fetch` or `setInterval`.
- Req 5: `tests/unit/order-email.test.ts` plus `tests/integration/order-create.test.ts` for MIDTRANS containing `snapPayUrl` from `redirect_url` plus expiry from `expiry_time` with no cash instructions, CASH with no Snap link, unknown-method default safe template via direct service or DB insert rather than API, and `sendEmail` throw preserving `createOrder` with Sentry logging.
- Req 6: vector test for `SHA512(order_id plus status_code plus gross_amount plus ServerKey)`, single-file `grep -rn 'MD5\|md5\|HMAC.*md5' src/lib/midtrans/verify.ts` returning zero, and `git diff -U0` showing comment-only lines with `crypto.createHmac('sha512', serverKey)` untouched.
- Req 7 closing gate: green `npm run test:integration`, `npx playwright test` covering POS regression, online Midtrans success, online cash success, Midtrans deny and expire, and `npm run build`; secrecy greps `grep -R 'MIDTRANS_SERVER_KEY\|RAJAONGKIR_API_KEY' .next/static` with zero results, `grep -R 'RAJAONGKIR_API_KEY\|MIDTRANS_SERVER_KEY' src/app/api/shipping` with zero results, `NEXT_PUBLIC_` secret-prefix audit, Sentry scrub check, `.env.example` containing only empty `KEY=` entries; final `git diff --stat` plus forbidden-zone script proves no changes to `src/app/api/pos/**`, `src/app/api/payment/midtrans/webhook/**`, or `src/lib/order-status*` outside the Req 6 comment allowlist. These logs close the `UNVERIFIED` baseline status from the introduction.

## Tasks

Ordered test-driven tasks. Each task lists its RED test file, GREEN implementation files, and gate artifact. No task starts until prior gate is green.

- Task 0: freeze baseline and record HEAD — status: pending. RED: none. GREEN: none. Gate artifact: `docs/baseline/task0-baseline.log` plus `docs/baseline/.head` with `git rev-parse HEAD`, full `npm run test` plus `npm run build` logs, `git diff --stat` for frozen zones. CI gate: `if ! test -f docs/baseline/task0-baseline.log -> fail` plus `test -f docs/baseline/.head`.
- Task 1.1: weight migration RED — status: pending. RED file: `tests/integration/parfum-weight-migration.test.ts` asserting final `NOT NULL DEFAULT 1000`, backfill idempotence, create-without-weight, nullable Order columns. GREEN: `prisma/migrations/<timestamp>_add_parfum_weight_gram/migration.sql` plus `schema.prisma`. Gate: migration test green plus `git diff --stat` limited to prisma files.
- Task 1.2: pure weight service — status: pending. RED file: `tests/unit/parfum-weight.test.ts` for `50000` pass, `50001` plus `0` plus non-integer fail, constructor `e.error` defined. GREEN: weight validation plus `ParfumError` with `constructor(message:string){ super(message); this.error=message; this.name="ParfumError" }`. Gate: unit log green.
- Task 1.3: admin route plus form — status: pending. RED file: `tests/integration/parfum-weight-route.test.ts` for `401`, `403` without CSRF, `403` non-ADMIN, `400`, `200`, `"1000"` coercion. GREEN: admin route guard plus form gram input. Gate: route test green.
- Task 2.1: shipping schemas — status: pending. RED file: `tests/unit/shipping-schema.test.ts` for cost accept, checkout accept without weight, strip of client weight, coercion, rejects for destination, weight, courier, service, legacy strict. GREEN: `src/lib/shipping-schema.ts` plus `src/lib/validators.ts` re-export. Gate: schema unit log green.
- Task 2.2: pure shipping service — status: pending. RED file: `tests/unit/shipping-service.test.ts` for `ShippingError` constructor, `courierMaxWeightGrams` caps, empty `costs` to `400`, 429 to `502`, 200-with-code-400 to `400`, UTC expiry helper vector. GREEN: `src/lib/shipping-service.ts:10` with constructor, caps map, branches, `destinationId -> rajaOngkirCityId` map, UTC `replace(" ", "T") + "Z"` helper. Gate: service unit log green.
- Task 2.3: contract migration plus guards — status: pending. RED files: `tests/integration/shipping-cost.test.ts` plus `tests/integration/shipping-guard.test.ts` for legacy `400`, allowlist diff, `401` no-increment, POST CSRF `403`, GET no-CSRF, `429` plus `Math.ceil` `Retry-After`, `getClientIp` first-entry, `ip:userId` key. GREEN: `src/app/api/shipping/cost/route.ts`, `src/app/api/shipping/search/route.ts`, `src/app/checkout/page.tsx` contract fields, `src/lib/rate-limit.ts` `getClientIp`, `src/lib/order-service.ts:createOrder()` recompute. Gate: guard logs green plus allowlist `git diff --stat` plus forbidden-zone script pass.
- Task 3.1: search API plus UI — status: pending. RED file: `tests/integration/shipping-search.test.ts` for `200 []` on short query, no upstream call, max 10, shape, `city_id` only, label rendering. GREEN: search route plus checkout search UI with `debounce 300ms`. Gate: search test green.
- Task 3.2: weight plus service plus revalidation submit — status: pending. RED files: `tests/unit/checkout-weight.test.ts` plus `tests/integration/checkout-revalidate.test.ts` plus `tests/e2e/checkout.spec.ts` for weight sum, courier caps, atomic over-stock, empty cart, `parseEtd`, cheapest tie-break, parity MIDTRANS versus cash, strict `Int === Int`, empty `502` versus `400` branches. GREEN: weight helper, picker, `POST /api/payment/midtrans/checkout` refetch, `createOrder` transaction. Gate: revalidate plus e2e logs green.
- Task 4: order detail plus polling plus idempotency — status: pending. RED files: `tests/integration/midtrans-pay.test.ts` plus `tests/e2e/order-detail.spec.ts` for hidden WhatsApp, POST idempotency, UTC expiry overwrite, amount-mismatch `400`, fraud mapping, interval and cap, sticky banner, refresh, IDOR, cleanup. GREEN: `src/app/order/[id]/page.tsx` with `revalidate = 0` plus polling component. Gate: pay plus detail logs green.
- Task 5: conditional email — status: pending. RED files: `tests/unit/order-email.test.ts` plus `tests/integration/order-create.test.ts` for MIDTRANS versus CASH versus unknown template, throw preserves order. GREEN: email template branch plus `try catch` with `captureException`. Gate: email logs green.
- Task 6: SHA512 comment fix — status: pending. RED: grep for `MD5` plus SHA512 vector test. GREEN: `src/lib/midtrans/verify.ts` comment-only edit. Gate: `git diff -U0` comment-only plus grep zero.
- Task 7: regression secrecy frozen-zone close — status: pending. RED: none new. GREEN: none new. Gate artifacts: green `npm run test:integration`, `npx playwright test`, `npm run build`, secrecy greps zero, final `git diff --stat` plus forbidden-zone script closing `UNVERIFIED`.
