# Design Document

## Overview

Fix untuk bug `GET /api/auth/error?error=Configuration` pada `POST /api/auth/callback/credentials` yang seharusnya `CredentialsSignin`. Snapshot 2026-09-24 menunjukkan uncaught `throw` di `src/auth.ts` `authorize()`/`jwt()` atau `PrismaAdapter` init dipetakan Auth.js v5 (`next-auth@5.0.0-beta.32`, `@auth/core@0.41.3`) menjadi `Configuration` 500. Root cause kandidat: `rateLimitByEmail` `RateLimitStoreError`, `validateEnv()`/`AUTH_SECRET` timing, `PrismaClient` adapter singleton, `AUTH_GOOGLE_ID`/`SECRET` mismatch, atau `src/proxy.ts` CSP/nonce intercept.

Scope dibagi normatif Fase 1 (blocking, <100 baris: Req 1,2,3,4.1,5.1,6,7,9,10.1,10.2,11,12,13) dan Fase 2 (observability hardening: Req 8 penuh, 10.3, 14). Desain ini grounding Fase 1 minimal `try/catch` + conditional provider + reproduksi test, dan menyiapkan Fase 2 (`AuthErrorCode` exhaustive, Sentry tagging, `docs/OBSERVABILITY.md`).

Stack: Next.js 16 App Router (`src/proxy.ts` matcher `/(.*)`), React 19, Prisma 7 (`prisma.config.ts` di root, `adapter: new PrismaPg`), Auth.js v5 `strategy: "jwt"` (`src/auth.ts:62-63`), Zod v4 (`error` param, bukan `errorMap`), `src/lib/logger.ts` -> Sentry, `src/instrumentation.ts:register()`.

## Architecture

### Request flow dan separation of concerns

```mermaid
flowchart TD
  A["Client POST /api/auth/callback/credentials"] --> B["src/proxy.ts matcher /(.*)"]
  B -- "path startsWith /api/auth" --> C["NextResponse.next() bypass no strip"]
  B -- "path startsWith /admin or /api/admin" --> D["Cookie gate existence check"]
  B -- "other public path" --> E["CSP nonce + headers"]
  C --> F["NextAuth handler src/auth.ts"]
  D --> G["admin/layout.tsx role guard 403"]
  F --> H["authorize() try/catch outer"]
  H --> I["rateLimitByEmail fail-open"]
  H --> J["prisma.user.findUnique"]
  H --> K["bcrypt.compare"]
  H --> L["isSessionVersionValid"]
  F --> M["jwt() try/catch outer"]
  M --> N["prisma.user.findUnique refresh role every 5 min"]
  F --> O["PrismaAdapter prisma init top-level"]
  O -- "throw before handler" --> P["Configuration authentic"]
  H -- "return null or throw CredentialsSignin" --> Q["Redirect ?error=CredentialsSignin"]
  H -- "uncaught throw (bug)" --> R["Redirect ?error=Configuration"]
```

`proxy.ts` guard defensif `if (pathname.startsWith("/api/auth")) return NextResponse.next()` dieksekusi sebelum gate admin untuk mencegah regresi. `instrumentation.ts:register()` menjalankan `validateEnv()` + `dns.setDefaultResultOrder("ipv4first")` sebelum request pertama. `prisma.ts` singleton `globalThis.__prisma ?? new PrismaClient({ adapter: new PrismaPg(...) })` mencegah leak hot-reload.

### Lifecycle correction

`NextAuth({ providers, adapter, session })` dievaluasi di top-level `src/auth.ts:20-21`, bukan di `register()`. `register()` hanya fail-fast `validateEnv()` dengan log `code: env_validation_failed`. Top-level side-effect `PrismaAdapter(prisma)` adalah known limitation Fase 1 (didokumentasi di decision tree Req 14), Fase 2 opsional lazy factory.

### Sequence: Credentials login

```mermaid
sequenceDiagram
  participant C as "Client"
  participant P as "proxy.ts"
  participant A as "auth.ts authorize"
  participant R as "rateLimitByEmail"
  participant U as "prisma.user"
  participant B as "bcrypt"
  participant L as "logger"

  C->>P: "POST /api/auth/callback/credentials + csrfToken cookie"
  P->>A: "forward preserve Cookie Content-Type"
  A->>R: "rateLimitByEmail email"
  R-->>A: "ok or throw RateLimitStoreError or P1001"
  A->>U: "findUnique email"
  U-->>A: "user or null or throw P1001 P1017"
  A->>B: "compare password hash"
  B-->>A: "true false or throw malformed hash"
  A->>L: "on catch logger.error [auth][error] code rate_limit_store_failed masked"
  A-->>C: "return null -> CredentialsSignin or success 302 callbackUrl"
```

`jwt()` dipanggil setiap request terautentikasi, hanya enrich `token` dari DB, `session()` callback hanya enrich `session.user` dari `token` tanpa DB lookup tambahan (Req 13.2).

## Components and Interfaces

### 1. `src/auth.ts` — Auth config dan hardening

**Interface:**
```ts
// Fase 1: providers dibangun kondisional di top-level
const providers = [
  Credentials({
    authorize: async (credentials) => {
      try { /* rateLimitByEmail + findUnique + bcrypt.compare + sessionVersion */ }
      catch (e: unknown) { logger.error("[auth][error]", { code: "rate_limit_store_failed" | "credentials_invalid", provider: "credentials", route: "/api/auth/callback/credentials", errorName, messageMasked }); return null; /* atau throw new CredentialsSignin() */ }
    }
  }),
  ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? [Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET })] : []),
];
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  providers,
  callbacks: {
    jwt: async ({ token, trigger }) => {
      if (!token.sub) return token;
      try { /* findUnique + isSessionVersionValid */ return enrichedToken; }
      catch { logger.error("[auth][error]", { code: "jwt_refresh_failed", provider: "credentials" }); return token; }
    },
    session: async ({ session, token }) => { /* enrich dari token only */ return session; },
    signIn: async ({ account }) => { /* Google error -> log google_callback_failed */ return true; },
  },
});

// Fase 2 ekstrak untuk testability
export function buildProviders(env: { googleId?: string; googleSecret?: string }): Provider[];
export type AuthErrorCode = "rate_limit_store_failed" | "prisma_adapter_failed" | "env_validation_failed" | "jwt_refresh_failed" | "google_config_mismatch" | "google_callback_failed" | "csrf_failed" | "credentials_invalid";
```

**Design decisions:**
- `try/catch` terluar membungkus seluruh body `authorize` dan `jwt` (Req 1.2, 2.1). `catch (e: unknown)` broad menangani `RateLimitStoreError` (`name === "RateLimitStoreError"` dari `src/lib/rate-limit.ts:98-103`) dan raw `PrismaClientKnownRequestError` `P1001`/`P1017`/`P1002`/`P2002` — draft yang hanya catch `RateLimitStoreError` tidak lengkap.
- `Configuration` hanya untuk throw saat konstruksi module sebelum handler dipanggil (`!DATABASE_URL`/`!AUTH_SECRET` di `validateEnv()`, `PrismaPg`/`PrismaAdapter` throw `P1012`, Google xor config). Semua throw di dalam `authorize` SHALL `return null` atau `throw new CredentialsSignin()` dari `next-auth`/`@auth/core/errors@0.41.3` (bukan plain object).
- `token.sub!` diganti `if (!token.sub) return token` (Req 2.1).
- Google conditional provider log `[auth][warn] code: google_config_mismatch` bila xor (Req 4.1).

### 2. `src/lib/rate-limit.ts` — Rate limit fail-open

**Interface:**
```ts
export class RateLimitStoreError extends Error { name = "RateLimitStoreError" } // sudah ada 98-103
export async function rateLimitByEmail(email: string): Promise<{ allowed: boolean }>
// internal: getPrisma() -> prisma.rateLimitEntry.findUnique() 431-438
// getRedis() 116-125 hanya throw jika env hilang, bukan top-level side-effect
```

Fail-open: jika store throw, `authorize` catch log `code: rate_limit_store_failed` dan izinkan login lanjut. JSDoc header + `README.md §Rate-limit` Fase 1, `docs/SECURITY.md §Rate-limit` Fase 2. Tidak ada `fetch`/DB write di top-level; `const metrics`/`circuit` 210-221 adalah deklarasi state, bukan side-effect (Req 10.4 false-positive clarification).

### 3. `src/lib/prisma.ts` dan `prisma.config.ts`

**Interface:**
```ts
// src/lib/prisma.ts
const prisma = globalThis.__prisma ?? new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
export { prisma };
export function getPrisma(): PrismaClient; // untuk rate-limit

// prisma.config.ts di project root
export default defineConfig({ datasource: { connectionString: process.env.DATABASE_URL } });
// schema.prisma TANPA field url
```

Singleton `PrismaPg` di dalam `??` mencegah leak hot-reload (Req 7.1). `serverExternalPackages: ["@prisma/client", "pg"]` di `next.config.ts` diverifikasi.

### 4. `src/instrumentation.ts` dan `src/lib/env.ts`

```ts
// src/instrumentation.ts
export async function register() {
  dns.setDefaultResultOrder("ipv4first");
  validateEnv(); // hard-fail DATABASE_URL/AUTH_SECRET semua env, RESEND_API_KEY di production
}
// Top-level hanya import + deklarasi pure, tidak ada fetch/DB write/top-level await

// src/lib/env.ts:44
export function validateEnv(): void // throw code env_validation_failed jika postgres:// scheme salah atau missing
```

Jika `AUTH_SECRET` kosong, `validateEnv` throw dengan message mengandung `AUTH_SECRET` untuk dibedakan dari `invalid credentials` (unit test). Tidak ada `assertConfig` placeholder (Req 1.2 correction).

### 5. `src/proxy.ts` — Bypass Auth.js

```ts
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/auth")) return NextResponse.next(); // sebelum gate
  // CSP nonce 21-33,61; exclude /api/auth dari require-trusted-types-for script jika diaktifkan
  // isAdminPath hanya /admin dan /api/admin 39-55
}
export const config = { matcher: "/(.*)" };
```

Memastikan `Authorization`/`Cookie`/`Content-Type` tidak di-strip untuk `/api/auth/*`. `require-trusted-types` non-standar dikoreksi ke `require-trusted-types-for 'script'` + `trusted-types`.

### 6. `src/lib/logger.ts` — Observability

Fase 1 minimal `logger.error("[auth][error]", ...)` string literal. Fase 2 full:

```ts
export type AuthErrorCode = "rate_limit_store_failed" | "prisma_adapter_failed" | "env_validation_failed" | "jwt_refresh_failed" | "google_config_mismatch" | "google_callback_failed" | "csrf_failed" | "credentials_invalid";
export function error(tag: "[auth][error]", payload: { code: AuthErrorCode; provider: "credentials" | "google"; route: string; errorName: string; messageMasked: string; correlationId?: string }): void
// messageMasked: truncate 500 char, redact password/secret/DATABASE_URL/AUTH_SECRET/AUTH_GOOGLE_SECRET -> [REDACTED], stack hanya ke Sentry
// error level forward ke Sentry captureException/captureMessage jika SENTRY_DSN set
```

`messageMasked` Fase 1 cukup `***` atau `sha256(userId).slice(0,8)+"***"` atau `j***@e***.com`; Fase 2 wajib redact penuh dan exhaustive switch.

## Data Models

```mermaid
erDiagram
  User ||--o{ Session : "has via adapter"
  User ||--o{ Review : "writes"
  User ||--o{ Order : "places"
  User ||--o{ RateLimitEntry : "throttled by email"
  Order ||--o{ OrderItem : "contains"

  User {
    string id PK
    string email UK
    string passwordHash
    string role
    int sessionVersion
    datetime createdAt
  }
  RateLimitEntry {
    string id PK
    string email
    int count
    datetime windowStart
  }
  Order {
    string id PK
    string userId FK
    string status
    string paymentTransactionId
  }
```

- `User.sessionVersion` nullable pasca-backfill: `normalizeSessionVersion(null) -> 0`, `isSessionVersionValid(0,0) === true` (Req 2.1).
- `RateLimitEntry` diakses via `prisma.rateLimitEntry.findUnique()` di `rate-limit.ts:431-438` dengan fallback Redis -> Postgres.
- `prisma.config.ts` connectionString `postgres://` (bukan `prisma+postgres://`). `validateEnv()` menolak scheme salah dengan `code: prisma_adapter_failed`.
- Tidak ada perubahan schema untuk PR ini; `isSeedData` flag pada `Review`/`PerformanceVote` tetap untuk `db:seed` idempotency.

## Error Handling

### Klasifikasi Configuration vs CredentialsSignin

```mermaid
stateDiagram-v2
  [*] --> ModuleLoad
  ModuleLoad --> ConfigurationAuthentic : "throw before authorize validateEnv PrismaPg PrismaAdapter Google xor"
  ModuleLoad --> AuthorizeReady : "init success"
  AuthorizeReady --> ReturnNull : "invalid credentials email not found password mismatch"
  AuthorizeReady --> ReturnNullTransient : "RateLimitStoreError or P1001 P1017 P1002 P2002 or bcrypt malformed or findUnique throw"
  AuthorizeReady --> CredentialsSigninThrow : "throw new CredentialsSignin() alternative to return null"
  AuthorizeReady --> ConfigurationBug : "uncaught throw without try/catch (bug fixed by try/catch)"
  AuthorizeReady --> Success : "valid credentials 302 callbackUrl"

  state ConfigurationAuthentic {
    [*] --> LogEnvFailed : "code env_validation_failed"
    [*] --> LogPrismaFailed : "code prisma_adapter_failed"
    [*] --> LogGoogleMismatch : "code google_config_mismatch"
  }
  state ReturnNullTransient {
    [*] --> LogRateLimit : "code rate_limit_store_failed fail-open"
    [*] --> LogJwtRefresh : "code jwt_refresh_failed return token"
  }
```

Tabel klasifikasi pasca-catch (Req 1.3 corrected):

| Kategori | Kapan `throw` sebagai `Configuration` asli | Semua throw DI DALAM `authorize` body SHALL `return null` / `throw new CredentialsSignin()` |
|---|---|---|
| Throw saat konstruksi module (sebelum handler) | `!DATABASE_URL`/`!AUTH_SECRET` di `validateEnv()` register; `new PrismaPg`/`PrismaAdapter(prisma)` `P1012`/scheme error top-level `prisma.ts`/`auth.ts:21`; Google xor invalid | — |
| Throw saat runtime di dalam `authorize` | — | `RateLimitStoreError` dan raw `P1001`/`P1017`/`P1002`/`P2002` via `getPrisma()`, `bcrypt.compare` malformed, `findUnique` throw, `isSessionVersionValid` throw |

`jwt()` pada semua error `return token` existing, log `code: jwt_refresh_failed`, tidak ada retry, tidak ada throw, tidak ada mutasi status order/stock.

CSRF: Auth.js double-submit cookie `__Host-authjs.csrf-token` otomatis. Jika `AUTH_SECRET` hilang atau proxy strip cookie, log `code: csrf_failed` (Req 12 `covered-by: Req 5.1 + Req 6`), UI "Sesi login kadaluarsa, silakan refresh halaman" bukan "Configuration error".

### Logging dan redaction

```mermaid
flowchart TD
  A["catch in authorize or jwt"] --> B["logger.error [auth][error]"]
  B --> C["payload code provider route errorName messageMasked"]
  C --> D["truncate 500 char redact password secret DATABASE_URL AUTH_SECRET"]
  C --> E["forward to Sentry if SENTRY_DSN set"]
  E --> F["Sentry tag auth.error code provider"]
  B --> G["console plain without stack secret"]
```

Fase 1: `code` string literal, masking minimal `***`. Fase 2: `AuthErrorCode` union exhaustive di `src/lib/logger.ts` canonical (single source, `auth.ts` re-export), exhaustive switch test, redaction `j***@e***.com` / `sha256`.

### Zod v4 gate

`rg -n "errorMap|zodErrorMap|invalid_type_error|required_error" src/` SHALL 0 hit. Yang benar `z.string({ error: "pesan" })` atau `z.string().pipe(transform)` dengan `error: (issue) => "..."`. Scan `src/**/*.{ts,tsx}` umum, tidak hardcode `src/lib/validation.ts` (file tidak ada, schema inline di route handlers).

## Testing Strategy

```mermaid
flowchart TD
  A["Reproduksi bug Integration"] --> B["POST /api/auth/callback/credentials valid -> before fix Configuration after fix CredentialsSignin or 302"]
  B --> C["Unit authorize"]
  C --> D["return null vs throw classification broad catch"]
  C --> E["mock rateLimitByEmail throw RateLimitStoreError -> return null"]
  C --> F["mock getPrisma throw P1001 P1017 -> return null"]
  C --> G["mock bcrypt.compare throw malformed hash -> return null"]
  C --> H["mock findUnique throw -> return null"]
  H --> I["Unit jwt"]
  I --> J["mock findUnique throw + token.sub undefined guard -> return token"]
  I --> K["sessionVersion null isSessionVersionValid throw -> return token"]
  K --> L["Unit env prisma"]
  L --> M["validateEnv empty AUTH_SECRET throw env_validation_failed"]
  L --> N["singleton in ?? grep gate"]
  L --> O["buildProviders conditional google test pure function"]
  O --> P["Integration proxy"]
  P --> Q["POST /api/auth/callback/credentials not redirected to login not blocked by CSP"]
  Q --> R["CSRF without csrfToken -> log csrf_failed"]
  R --> S["E2E Playwright"]
  S --> T["register -> login -> logout -> login invalid -> rate-limited no Configuration"]
```

**Unit (`tests/unit/`):**
- `authorize` return `null` untuk invalid email/password, broad `catch (e: unknown)` menangani `RateLimitStoreError` dan `P1001`/`P1017` (Req 1.4 verifier).
- `jwt` guard `if (!token.sub) return token`, `sessionVersion === null` path.
- `validateEnv()` dengan `process.env.AUTH_SECRET = ""` assert throw `code: env_validation_failed` message mengandung `AUTH_SECRET`.
- `authConfig.session.strategy === "jwt"` assertion (Req 13.1).
- `logger.error` payload tidak mengandung substring secret.
- `buildProviders({ googleId, googleSecret })` mengandung `Google` hanya jika pasangan lengkap (pure function test, tidak `vi.resetModules` brittle).

**Integration (`tests/integration/auth.configuration.spec.ts` atau `auth-error.spec.ts`, `TEST_DATABASE_URL` -> `fhreiz_test`, guard `tests/setup-env.ts` throw jika DB name bukan `fhreiz_test`):**
- `fetch` raw ke `POST /api/auth/callback/credentials` dengan kredensial valid -> tidak redirect `?error=Configuration` (reproduksi before fix `Configuration`, after fix `CredentialsSignin` untuk invalid atau 302 `callbackUrl` untuk valid).
- `GET /api/auth/providers` mengandung `google` entry dengan `callbackUrl` benar `https://<host>/api/auth/callback/google` / `http://localhost:3000/...`.
- `proxy` integration: `POST /api/auth/callback/credentials` mencapai handler tanpa interferensi, header `content-security-policy` tidak block.
- Tanpa mutasi order/stock; truncate `rateLimitEntry` sebelum test untuk isolasi.

**E2E Playwright (`tests/e2e/auth*.spec.ts`, `global-setup` migrate+seed, `workers: 1`, `retries: 1`):**
- `register -> login -> logout -> login invalid -> login rate-limited` di Chromium, assert URL tidak mengandung `error=Configuration` setelah login invalid (expect `error=CredentialsSignin` atau UI message). `buyer-journey.spec.ts` existing tidak cover error path, test baru isolasi rate-limit state.

**Quality gate (`scripts/baseline-gate.sh` — infrastruktur baru, label eksplisit "CI infrastructure"):**
- `baseline_gate` job `fetch-depth: 0`, Postgres service, `RATE_LIMIT_IP_SALT`, artifact `always()`.
- Berurutan: `npm run lint` + `tsc --noEmit` + `vitest` (timeout 60s/suite) + `npx playwright test` (timeout 60s/test `workers: 1`). Fail jika salah satu gagal.
- Grep gates: `rg -n "errorMap|zodErrorMap|invalid_type_error|required_error" src/` 0 hit; `rg -n "^\s*(await fetch|fetch\(|prisma\.\w+\.(find|create|update|delete))" src/proxy.ts src/instrumentation.ts src/lib/rate-limit.ts` hanya di function body (ignore `const metrics`/`circuit` 210-221 dan `function getRedis()` 116-125).
- Secrets gate: `rg -n "AUTH_SECRET=.+[^\"\"]" .env.example` 0 hit non-kosong; `rg -n "AUTH_SECRET|AUTH_GOOGLE_SECRET|DATABASE_URL|RESEND_API_KEY" src/components/ src/app/**/page.tsx` 0 hit.

**Scope hygiene (Req 11.1):** File berubah terbatas `src/auth.ts`, `src/auth.config.ts` (jika ada), `src/lib/env.ts`, `src/lib/prisma.ts`, `src/proxy.ts`, `src/instrumentation.ts`, `src/lib/logger.ts`, `src/lib/rate-limit.ts`, `src/app/api/auth/**`, `tests/integration/auth*.spec.ts`, `tests/e2e/auth*.spec.ts`, `scripts/baseline-gate.sh` (exempt red-flag). Perubahan di luar SHALL justifikasi eksplisit; `city` RajaOngkir out of scope.
