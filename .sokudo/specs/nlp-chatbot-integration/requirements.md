# Requirements Document

## Introduction

Fhreiz Fragrance is an e-commerce fragrance store built with Next.js 16, React 19, Prisma 7, and PostgreSQL. The platform currently supports product browsing, user authentication, shopping cart, checkout with Midtrans payment, order management, and admin dashboard.

This document specifies requirements for an **AI Chatbot Assistant** that helps customers discover fragrances, answer product questions, check order status, and provide personalized recommendations through a conversational interface. The chatbot will be integrated into the storefront as a persistent chat widget and will leverage the existing PostgreSQL database for real-time product and order data.

The chatbot will use **IndoBERT** (via Hugging Face Transformers) for Indonesian natural language understanding, with a custom intent classification layer. The backend will be a **FastAPI** service querying the shared PostgreSQL database via Prisma Python client. Chat history will be persisted in the database using new `ChatSession` and `ChatMessage` models. The deployment target is Docker Compose for local development and Railway/Cloud Run for production.

---

### Requirement 1: Chat Widget UI

**User Story:** As a storefront visitor, I want a persistent chat widget accessible from any page, so that I can ask questions about products or my orders without leaving my current browsing context.

#### Acceptance Criteria

1. WHEN the user visits any storefront page THEN the chat widget SHALL be visible as a floating button in the bottom-right corner.
2. WHEN the user clicks the chat button THEN the chat panel SHALL expand upward showing conversation history and an input field.
3. WHEN the user clicks outside the panel or presses Escape THEN the panel SHALL collapse back to the floating button.
4. WHEN the panel is open THEN the input field SHALL be focused and ready for typing.
5. WHEN the user sends a message THEN the message SHALL appear in the conversation with a "user" label and the bot response SHALL appear with a "bot" label.
6. WHEN the conversation exceeds the panel height THEN the panel SHALL scroll independently of the page.
7. WHEN the user is on mobile (viewport < 640px, matching Tailwind v4 `@theme` breakpoint) THEN the chat panel SHALL occupy full viewport width and height when open.
8. The chat button SHALL be focusable with Tab and activatable with Enter/Space.
9. WHEN the panel opens THEN focus SHALL move to the input field with focus trap within panel (Tab/Shift+Tab cycle).
10. WHEN the panel closes THEN focus SHALL return to the chat button.
11. The panel SHALL have `role="complementary"`, `aria-modal="false"`, and `aria-labelledby` referencing the panel title.
12. Messages SHALL be announced to screen readers via `aria-live="polite"` region.
13. The widget SHALL meet WCAG AA contrast ratios in both light and dark modes using semantic CSS variables (`--color-button-*`, `--color-button-danger-*`).
14. Touch targets SHALL be ≥ 44×44 CSS pixels.
15. Animations SHALL respect `prefers-reduced-motion: reduce`.

---

### Requirement 2: Real-time Product Knowledge

**User Story:** As a customer, I want to ask questions about fragrances (notes, price, availability, comparisons) and receive accurate answers based on current catalog data, so that I can make informed purchase decisions.

#### Acceptance Criteria

1. WHEN the user asks about a specific parfum by name or slug THEN the bot SHALL query the `Parfum` table via the service layer (`parfum-service.ts`) and return name, brand, price, concentration, notes (top/middle/base), accords, longevity, sillage, projection, and stock status.
2. WHEN the user asks for recommendations by note, accord, gender, or price range THEN the bot SHALL query the `Parfum` table with appropriate filters via the service layer and return up to 5 matching products with key details. Tie-break: highest `rating` desc, then newest `createdAt` desc for determinism.
3. WHEN the user asks "what's new" or "best sellers" THEN the bot SHALL return products sorted by `createdAt` desc or `rating` desc respectively.
4. WHEN the user asks to compare two fragrances THEN the bot SHALL return a side-by-side comparison of key attributes (notes, price, performance, concentration).
5. WHEN the user asks about note descriptions THEN the bot SHALL query the `Note` table and return label, category, description, and example fragrances containing that note. Note labels/slugs SHALL be canonicalized (e.g., "Vanilla" = "Vanili") via a maintained alias map.
6. IF a product is out of stock (stock = 0) THEN the bot SHALL clearly indicate "Stok habis" and suggest alternatives based on shared accords with price ±20%.
7. All product queries SHALL be wrapped in `catalogCache("parfum:key", fn, ttl?)` with tag `"catalog"` and TTL ≤ 60s.
8. Chat writes (`ChatSession`/`ChatMessage` mutations) SHALL NOT call `revalidateCatalog()` — `revalidateCatalog()` is scoped to `Parfum`/`Artikel` mutasi only (see `src/lib/revalidate.ts`, `CATALOG_TAG = "catalog"`).
9. Domain errors SHALL use custom `ChatError` class (analogous to `StockError`/`CartError`).

---

### Requirement 3: Order Status Lookup

**User Story:** As a logged-in customer, I want to ask about my order status and receive real-time information, so that I don't need to navigate to the profile/orders page.

#### Acceptance Criteria

1. WHEN an authenticated user asks "where is my order" or "status pesanan saya" THEN the bot SHALL query the `Order` table for the user's recent orders (last 30 days, paginated with cursor, `pageSize = 5`, cursor = `base64(JSON.stringify({createdAt, id}))`) and return order ID, status, total, createdAt, and shipping info if available. User says "halaman selanjutnya" or "next" to advance cursor. Cursor SHALL be validated with Zod v4 `z.string().base64({ error: "Cursor tidak valid" })`.
2. WHEN the user provides an order ID THEN the bot SHALL verify ownership server-side via `session.user.id` (never trust `userId` from body). If not owned, return generic "Maaf, saya tidak menemukan informasi tersebut." (same wording/timing as not-found — no enumeration). SHALL NOT expose `paymentTransactionId` or `snapToken` in chat response.
3. WHEN the user asks about a specific order that doesn't belong to them THEN the bot SHALL respond with the same generic message as criterion 2 (no timing difference).
4. WHEN the user is not authenticated THEN the bot SHALL respond "Silakan login terlebih dahulu untuk mengecek status pesanan."
5. Order status `SHIPPED` is final — bot SHALL reject any follow-up that attempts to mutate or probe (analogous to webhook status guard in `tests/e2e/webhook-status-guard.spec.ts`).
6. All order lookup responses SHALL include artificial delay of `50ms ± 25ms` (uniform random) applied AFTER DB query completes, to eliminate timing side-channels. No branch-dependent timing difference between found/not-found.

---

### Requirement 4: Natural Language Understanding (Indonesian + English)

**User Story:** As a customer, I want to chat in natural Indonesian or English and have the bot understand my intent, so that I don't need to learn specific commands.

#### Acceptance Criteria

1. A spike task SHALL produce benchmark artifacts (confusion matrix, per-intent F1, latency p50/p95, code-switching test results) BEFORE threshold lock-in. Dataset: stratified 80/10/10 split, minimum 200 utterances per intent Indonesian, 100 per intent English.
2. Based on spike results, thresholds SHALL be set in a revised spec (not pre-locked here). The cosine similarity threshold for topic-shift detection and token limit for context window are **TBD after spike**.
3. WHEN the user mixes Indonesian and English (code-switching, defined as ≥1 token from each language in same utterance) THEN the NLU SHALL still classify intent correctly (measured on code-switching test split).
4. WHEN the NLU confidence is below threshold THEN the bot SHALL respond with a clarification prompt: "Maaf, saya kurang mengerti. Apakah Anda mencari rekomendasi parfum, mengecek pesanan, atau informasi produk?"
5. The intent taxonomy SHALL be exhaustive for e-commerce and defined as Zod v4 enum with explicit `error:` param messages and per-intent definition table:

| Intent | Definition | Example ID | Example EN |
|--------|------------|------------|------------|
| `product_inquiry` | Ask about specific product details | "Spesifikasi Black Orchid?" | "Specs for Black Orchid?" |
| `recommendation` | Ask for product suggestions | "Rekomendasi parfum vanilla?" | "Recommend vanilla perfume?" |
| `comparison` | Compare two products | "Bandingkan Aventus vs Sauvage" | "Compare Aventus vs Sauvage" |
| `order_status` | Check order status | "Pesanan #123 kemana?" | "Where is order #123?" |
| `note_info` | Ask about note/accord | "Apa itu Ambroxan?" | "What is Ambroxan?" |
| `checkout` | Handover to checkout flow | "Beli ini sekar" | "Buy this now" |
| `shipping_ongkir` | Ask shipping cost/courier | "Ongkir ke Jakarta via JNE?" | "Shipping to Jakarta via JNE?" |
| `payment_status` | Ask payment state | "Pembayaran lunas belum?" | "Payment completed?" |
| `greeting` | Greeting/small talk | "Halo" | "Hello" |
| `farewell` | End conversation | "Terima kasih, bye" | "Thanks, bye" |
| `out_of_scope` | Outside bot domain → human handover | "Bisa bantu ganti nama toko?" | "Can you rename the store?" |
| `fallback` | Low confidence, not out_of_scope | "Asdfghjkl" | "Asdfghjkl" |

6. `checkout` handover: bot returns `metadata.handover = { type: "checkout", productId?, cartId? }`; frontend opens `/checkout?productId=...` or `/checkout`.
7. `shipping_ongkir`: requires `courier` (exhaustive Zod enum: `z.enum(["JNE", "J&T", "SiCepat", "AnterAja", "POS", "Wahana"], { error: "Kurir tidak valid" })`) + `destination` (complete label: `city_label`, `province`, `postal_code` from RajaOngkir response) in metadata.
8. `payment_status`: only valid after `checkout` handover or explicit order ID provided. Returns `{ status: Order.status, grossAmount: Order.total, currency: "IDR" }` where `Order.total` includes server-side shipping cost (consistent with webhook `gross_amount` validation).

---

### Requirement 5: Chat History Persistence

**User Story:** As a returning customer, I want my chat history preserved across sessions, so that I can continue previous conversations.

#### Acceptance Criteria

1. WHEN a user (authenticated or guest) starts a chat THEN a `ChatSession` record SHALL be created with `userId` (nullable for guests), `sessionId` (UUID), `startedAt`, `lastActiveAt`, `fingerprintHash` (String, nullable), `archivedAt` (DateTime, nullable), `expiresAt` (DateTime, nullable), and `seenIds` (String[], `@db.JsonB`, default `[]`). Index: `@@index([fingerprintHash])`.
2. WHEN a message is sent or received THEN a `ChatMessage` record SHALL be created with `sessionId`, `role` (user/assistant), `content`, `intent` (for user messages), `metadata` (JSONB for structured data like product IDs), and `createdAt`. Prisma schema SHALL use `@@index([sessionId, createdAt])` and `@db.JsonB` for metadata.
3. WHEN an authenticated user returns THEN the bot SHALL load the last 20 messages from their most recent session.
4. WHEN a guest returns with the same browser fingerprint THEN the bot SHALL load their last session via `fingerprintHash` stored in localStorage. `fingerprintHash = sha256(randomUUID())` generated client-side on first visit (NOT browser fingerprinting via canvas/UA/IP). Guest sessions SHALL have TTL of 30 days (`expiresAt = now() + 30 days`).
5. Guest sessions SHALL only enable product NLU (requirements 2, 4, 6) — order lookup (requirement 3) SHALL require authentication.
6. WHEN a guest authenticates (`signIn` event) THEN their guest `ChatSession` SHALL be merged into the authenticated user's session **within a Prisma transaction with `SELECT FOR UPDATE` on `sessionId`**: update `userId` to authenticated user, keep original `sessionId` (dedupe by `sessionId`), and if multiple guest sessions exist for the same `fingerprintHash`, merge all messages chronologically into the most recent session, then soft-delete the others (`archivedAt = now()`).
7. WHEN a session is inactive for 30 days (`lastActiveAt < now() - 30 days`) THEN it SHALL be archived (soft delete via `archivedAt` timestamp) by a cron job. `expiresAt` is a hard TTL (30 days from creation) for guest sessions only. `ChatMessage` cascade on archive is manual (cron sets `archivedAt` on session; messages retained for GDPR). Deployment target is Railway/Cloud Run — cron SHALL be implemented via Cloud Scheduler (GCP) or Railway Cron, NOT `vercel.json`. `CRON_SECRET` protects the endpoint.
8. GDPR: `fingerprintHash` SHALL not be linked to PII. Consent banner SHALL disclose chat history retention. User can request deletion via profile page.

---

### Requirement 6: Context-Aware Conversation

**User Story:** As a customer, I want the bot to remember what we discussed earlier in the conversation, so that I can ask follow-up questions naturally.

#### Acceptance Criteria

1. WHEN the user asks a follow-up question referencing a previous product (e.g., "berapa harganya?" after discussing a parfum) THEN the bot SHALL use the conversation context to resolve the reference.
2. WHEN the user asks "yang lain" or "rekomendasi lain" after a recommendation THEN the bot SHALL return different products from the same category/filters, deduplicated by querying `ChatMessage` where `id NOT IN (SELECT unnest(seenIds) FROM ChatSession WHERE id = ?)` and appending returned product IDs to `ChatSession.seenIds` (JSONB array) via atomic update. TTL for `seenIds` resets on topic shift.
3. WHEN the conversation context exceeds token limit THEN the bot SHALL summarize earlier context using a lightweight extractive summarizer (not generative LLM) — **token limit TBD after spike**, summary in Indonesian. Topic-shift detection via cosine similarity threshold **TBD after spike** between adjacent message embeddings; on shift, reset product context and clear `seenIds`.
4. WHEN the user switches topics abruptly THEN the bot SHALL detect topic shift and reset relevant context.
5. Chat interactions SHALL NOT be cached via `catalogCache` — each request hits the service layer with `revalidate = 0`. Product reads via `parfum-service.ts` / `artikel-service.ts` remain wrapped in `catalogCache(..., ttl ≤ 60s)`; chat thread/metadata queries bypass cache.

---

### Requirement 7: FastAPI Backend Service

**User Story:** As a developer, I want a separate FastAPI service for the chatbot logic, so that the ML/NLP components are isolated from the Next.js frontend and can scale independently.

#### Acceptance Criteria

1. The FastAPI service SHALL expose a `POST /chat` endpoint accepting `{ sessionId, message, userId?, fingerprintHash? }` and returning `{ response, intent, metadata, sessionId }`. Request/response validated via Pydantic models mirroring the Zod schemas.
2. The service SHALL connect to the shared PostgreSQL using **Prisma Python Client**. A spike SHALL verify: (a) Prisma Python can query via service-layer pattern, (b) `catalogCache`/`revalidateTag` equivalent is **not reusable in Python** — replaced with **TTL ≤ 60s in FastAPI layer** (e.g., `aiocache` or in-memory with TTL), (c) `ChatError` parity implemented as separate Python exception class. Results documented before Req 7 lock-in.
3. The service SHALL load the IndoBERT model and intent classifier inside `lifespan` context manager (`@asynccontextmanager`) or `@app.on_event("startup")` — **NOT at module top-level** — to avoid import-time side effects and connection leaks. Python singleton pattern: `functools.lru_cache` or module-level `global` initialized in `lifespan`, NOT JS `??` pattern.
4. The service SHALL have a `GET /health` endpoint returning 200 with `{ status: "ok", db: "connected", model: "loaded" }` or 503 if DB ping fails or model not loaded (mirrors `GET /api/health` pattern).
5. The service SHALL be containerized with Docker. Model artifacts SHALL be stored in a persistent location: **baked into the Docker image layer at build time** (for Cloud Run) OR in GCS/Railway persistent volume (not ephemeral Docker named volume). No re-download on cold start.
6. The Next.js frontend SHALL call the FastAPI service via a server-side API route (`/api/chat`) to avoid exposing the FastAPI URL to the browser. This route SHALL:
   - Call `auth()` from Auth.js v5 to get `session`
   - Validate `session.user.id` server-side (never trust `userId` from body)
   - Apply rate-limit: **30 req/min per IP+fingerprint (guest) AND 30 req/min per `userId` (authenticated)**, using existing `RateLimitBucket` pattern from `src/proxy.ts`. **Note: `RateLimitBucket` is in-memory — documented single-instance limitation. For horizontal scale (Railway/Cloud Run >1 instance), Redis-backed bucket required (future work).** Return 429 with `{ error: "Terlalu banyak permintaan, coba lagi sebentar." }`.
   - CSRF guard: `SameSite=Strict` cookie + `Origin` check (mirror `/api/reviews`).
   - Validate body via shared `parseBody(request, zodSchema)` (Req 8.4).
   - Forward to FastAPI with `Authorization: Bearer <service-to-service-token>`
7. FastAPI SHALL use a separate `DATABASE_URL` (direct, not pooled) with `pgbouncer` connection limit **≤ 20** (configured in `pgbouncer.ini`) to avoid hot-reload leaks (analogous to `src/lib/prisma.ts:23-26`).
8. FastAPI SHALL have its own `SENTRY_DSN` (or shared project with distinct environment).

---

### Requirement 8: Type-Safe Client Integration

**User Story:** As a frontend developer, I want type-safe TypeScript types for the chat API, so that I catch integration errors at compile time.

#### Acceptance Criteria

1. An OpenAPI 3.1 specification SHALL be generated from the FastAPI service (via `fastapi.openapi()`).
2. A TypeScript client SHALL be generated from the OpenAPI spec using `openapi-typescript` (or `openapi-typescript-codegen` for runtime validation).
3. The generated types SHALL be placed in `src/lib/api-types.ts` (extending existing pattern).
4. The Next.js `/api/chat` route SHALL use a shared validation utility `parseBody<T>(request, schema)` that:
   - Parses JSON body
   - Validates against Zod v4 schema (using `error:` param for custom messages, e.g., `z.enum([...], { error: "Intent tidak valid" })`)
   - Returns `{ success: true, data }` or `{ success: false, error: "pesan" }` (matching existing `{error:"pesan"}` format in repo)
5. Zod schemas SHALL use exhaustive enums for `...Zod schemas SHALL use exhaustive enums for `intent`, `courier` (JNE/J&T/SiCepat/AnterAja/POS/Wahana), `channel` (Midtrans channels) — no fallback strings.

---

### Requirement 9: Accessibility & UX Audit

**User Story:** As a user with accessibility needs, I want the chat widget to be fully keyboard navigable and screen-reader friendly, so that I can use it equivalently to mouse users.

#### Acceptance Criteria

1. Automated audit via `axe-core` in CI (unit test) SHALL verify: focus management (Req 1.8-1.10), `role="complementary"` + `aria-modal="false"` + `aria-labelledby` (Req 1.11), `aria-live="polite"` (Req 1.12), WCAG AA contrast (Req 1.13), touch targets ≥ 44×44px (Req 1.14), `prefers-reduced-motion` (Req 1.15), visible focus outlines (2px solid `--color-focus-ring`). No duplicate manual criteria — Req 1 covers behavior, Req 9 covers audit automation.

---

### Requirement 10: Deployment & Operations

**User Story:** As a solo developer, I want simple local development and production deployment, so that I can iterate quickly and run reliably in production.

#### Acceptance Criteria

1. A `docker-compose.yml` SHALL spin up Postgres, Next.js app, and FastAPI chatbot service locally with one command. SHALL be packaged via `scripts/package-for-share.sh` (never manual `zip`).
2. The FastAPI service SHALL have model artifacts baked into the Docker image layer at build time (for Cloud Run) or stored in GCS/Railway persistent volume. No ephemeral Docker named volume for model weights.
3. Production deployment SHALL target Railway or Cloud Run with separate services for Next.js and FastAPI. `serverExternalPackages: ["@prisma/client", "pg"]` in `next.config.ts` (Node packages only; no `"prisma"` CLI, no Python packages).
4. Environment variables SHALL be documented in `.env.example` for both services with **explicit list, values empty** (only names allowed):
   - `DATABASE_URL` (pooled, `postgres://` scheme, required all env)
   - `DIRECT_URL` (direct, `postgres://` scheme, required all env)
   - `AUTH_SECRET` (required all env, `npx auth secret`)
   - `RESEND_API_KEY` (hard-fail in production, no console.log fallback)
   - `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`
   - `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` (empty = no-op)
   - `CRON_SECRET` (required for cron jobs)
   - `FASTAPI_URL` (server-only, NOT `NEXT_PUBLIC_*`)
   - `FASTAPI_DATABASE_URL` (direct, separate from Next.js, with pgbouncer limit ≤ 20)
   - `FASTAPI_SENTRY_DSN` (separate or same project)
   - `CHAT_SERVICE_TOKEN` (service-to-service token for Next.js → FastAPI auth, required production, empty in .env.example)
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `WHATSAPP_*` (if used)
   - Guard: CI fails if any `FASTAPI_*` var has `NEXT_PUBLIC_*` prefix.
5. The chatbot SHALL have structured logging (JSON) correlated with `sessionId`, with PII redaction: **no email, name, address, or raw `content` in logs**. `content` field SHALL be hashed or truncated to first 50 chars in logs.
6. Sentry error tracking SHALL be enabled for the FastAPI service (separate DSN or same project with distinct environment).
7. SLO: `p95 < 800ms` end-to-end (Next.js proxy + FastAPI) excluding model inference; model inference p95 < 2s. **Timing scope: timer starts at `/api/chat` route entry in Next.js, ends at FastAPI response receipt. Excludes client-side network, browser rendering, and model inference (measured separately in FastAPI).**
8. Circuit breaker: FastAPI calls from Next.js proxy SHALL use `timeout: 3000ms` (3s) with fallback response "Layanan chat sedang gangguan, coba lagi nanti." (503 from FastAPI health also triggers same fallback).
9. Cron job for 30-day session archive SHALL be implemented via Cloud Scheduler (GCP) or Railway Cron with `CRON_SECRET` auth, alongside existing 30-min expire-orders.

---

### Requirement 11: Testing & Observability

**User Story:** As a developer, I want comprehensive test coverage and observability for the chatbot, so that regressions are caught early and production issues are diagnosable.

#### Acceptance Criteria

1. Unit tests (`npm run test:unit`) for NLU intent classification, context resolution, recommendation tie-break, guest merge logic, fingerprintHash generation, rate-limit bucket behavior.
2. Integration tests (`npm run test:integration`) with test DB (guarded by `tests/setup-env.ts`, truncate per test) for:
   - ChatSession/ChatMessage CRUD
   - Product query via service layer with cache tag
   - Order lookup with ownership enforcement
   - Rate-limit bucket behavior
   - Guest merge flow (concurrent sessions: parallel `signIn` with same `fingerprintHash` asserts exactly 1 final `ChatSession` with all messages merged chronologically)
3. E2E tests (`npm run test:e2e`) via Playwright against dev server + test DB (global-setup: migrate + seed + set prices + clean rate-limit + **truncate ChatSession/ChatMessage**) covering critical buyer flows as **discrete tests**:
   - (a) Guest chat product → cache-hit verification
   - (b) Auth chat order ownership enforcement
   - (c) Guest → login → session merge → chat order
4. All tests SHALL use `TEST_DATABASE_URL` in CI (Postgres service container).
5. Structured logs SHALL include `sessionId`, `userId`, `intent`, `latency_ms`, `error` (if any) — JSON format, no PII (including no raw `content`).
6. `GET /api/health` (Next.js) and `GET /health` (FastAPI) SHALL both return 200/503 with DB ping + model loaded status.
7. Security tests: max message length **1000 chars** enforced at `/api/chat` (400 if exceeded), flood control (rate-limit above), prompt injection/XSS via `content` → `metadata JSONB` sanitized (strip HTML tags, escape control chars), FastAPI `GET /health` 503 fallback: bot responds "Layanan chat sedang gangguan, coba lagi nanti."

---

## Assumptions

The following technical decisions were made to unblock specification. **These must be confirmed by the user before implementation begins.**

1. **NLP Framework**: Transformers (Hugging Face) dengan IndoBERT untuk NLU + custom intent classification — **SPIKE REQUIRED** with benchmark artifacts (F1, latency, confusion matrix, code-switching) before lock-in. Thresholds set AFTER spike.
2. **Real-time data access**: FastAPI query shared PostgreSQL via **Prisma Python Client**. Spike required to verify service-layer reuse, catalogCache/revalidateTag parity, ChatError parity — results documented before Req 7 lock-in. **catalogCache/revalidateTag confirmed not reusable in Python; FastAPI uses TTL ≤ 60s cache layer.**
3. **Deployment**: Docker Compose local development, target production Railway/Cloud Run. Cron via Cloud Scheduler / Railway Cron (not vercel.json).
4. **Language**: Indonesia primary, English secondary (bilingual) — code-switching defined and tested.
5. **Chat history persisted in shared DB**: ChatSession, ChatMessage models with `@db.JsonB` metadata, `@@index([sessionId, createdAt])`, `@@index([fingerprintHash])`, and `seenIds String[] @db.JsonB`.
6. **Model artifacts stored in**: Docker image layer (build-time) for Cloud Run, or GCS/Railway persistent volume — not in repo, not ephemeral volume.
7. **OpenAPI contract for type-safe TS client generation** — Zod v4 schemas with `error:` param, exhaustive enums.
8. **Guest fingerprint**: `fingerprintHash = sha256(randomUUID())` client-side, stored in localStorage, TTL 30 days (`expiresAt`), no PII linkage, merge on `signIn` event with dedupe strategy for concurrent sessions (Prisma transaction + SELECT FOR UPDATE).
9. **Rate-limit**: 30 req/min per IP+fingerprint (guest) + 30 req/min per userId (auth), using existing `RateLimitBucket` pattern, 429 `{error:"pesan"}` format, CSRF guard. **In-memory bucket documented as single-instance limitation; Redis-backed bucket for horizontal scale is future work.**
10. **Secrets**: explicit list in `.env.example` with `postgres://` scheme, `RESEND_API_KEY` hard-fail prod, `FASTAPI_URL` server-only, `CHAT_SERVICE_TOKEN` added (empty in .env.example), values empty in `.env.example`, guard against `NEXT_PUBLIC_*` prefix on `FASTAPI_*`.
11. **Cron**: 30-day archive cron via Cloud Scheduler / Railway Cron with `CRON_SECRET` alongside existing 30-min expire-orders. `expiresAt` = hard TTL for guests; `archivedAt` = soft-delete for idle timeout.
12. **Testing**: unit/integration/e2e required per repo conventions (`tests/setup-env.ts` guard, truncate per test, global-setup truncates ChatSession/ChatMessage). Guest merge concurrency test required.
13. **Security**: max message length 1000 chars, `content` sanitized before JSONB storage, PII redacted from logs (including `content`), FastAPI health fallback message defined, circuit breaker 3s timeout.

---

## Spike Tasks (Must Complete Before Implementation)

| Spike | Acceptance Artifact | Owner | Due |
|-------|---------------------|-------|-----|
| NLU benchmark (IndoBERT + intent taxonomy) | Confusion matrix, per-intent F1, p50/p95 latency, code-switching test results, **recommended thresholds** (cosine similarity for topic-shift, token limit for context window) | AI/ML | Before Req 4 lock-in |
| Prisma Python + service layer compatibility | Working query via service layer, `catalogCache`/`revalidateTag` parity documented (confirmed not reusable; FastAPI TTL ≤ 60s), `ChatError` Python exception class defined | Backend | Before Req 7 lock-in |
| Guest fingerprint + merge flow | E2E test: guest chat → login → session merged, no dupes, fingerprint hashed, concurrent sessions handled (parallel signIn → 1 session) | Backend | Before Req 5 lock-in |
| Rate-limit parity with orders/reviews | Same `RateLimitBucket` config, 429 response format match, CSRF guard verified, single-instance limit documented | Backend | Before Req 7 lock-in |
| Canonical note/accord alias map | JSON alias file, dedupe verified in recommendation tie-break | Data | Before Req 2 lock-in |