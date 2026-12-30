# Fhreiz Fragrance — Ensiklopedia Parfum Indonesia

> Full-stack web app database parfum terlengkap dengan ulasan jujur dari komunitas pecinta fragrance Indonesia.
> Next.js 16 + Prisma 7 + PostgreSQL + Auth.js v5.

---

## Tech Stack

| Tech | Versi | Keterangan |
|------|-------|------------|
| Next.js | 16.3.0 | App Router, Turbopack |
| React | 19.2.4 | Server & Client Components |
| Tailwind CSS | 4 | CSS-only config via `@theme` di `globals.css` |
| TypeScript | 5 | Strict mode |
| Prisma | 7.8 | ORM (driver adapter, Rust-free) |
| PostgreSQL | — | Via Prisma Postgres |
| Auth.js (NextAuth) | 5 beta.32 | Google OAuth + Credentials (email/password) |
| bcryptjs | 3 | Hash password |
| Cloudinary | 2 | Upload & serve gambar parfum/artikel |
| Resend | 6 | Kirim email reset password |
| Lucide React | 1 | Icon library |
| Sonner | 2 | Toast notifications |

---

## Fitur

### Halaman Publik
- **Beranda** — Hero section, grid parfum rekomendasi, artikel terbaru, notes explorer interaktif
- **Parfum** — Listing dengan filter brand, accord, sort, pagination
- **Detail Parfum** — Notes pyramid breakdown, review & rating, performance vote (longevity/sillage/projection), price & volume
- **Brand** — Halaman brand dengan grid parfum per brand
- **Notes** — Eksplorasi notes dengan filter kategori, detail note
- **Artikel** — Listing + detail artikel editorial
- **User Profile** — Profil publik dengan daftar review user
- **Koleksi** — Simpan parfum favorit
- **Search** — Pencarian parfum

### Auth & Akun
- Login via Google OAuth
- Register & Login via email/password
- Forgot & Reset password (via email link)
- Session JWT dengan refresh role tiap 5 menit
- Rate limiting: 5 percobaan/15 menit per IP (register, forgot-password) dan per email (login)

### Interaksi
- Review: tulis, edit, hapus (author/admin only)
- Helpful vote pada review
- Performance vote (longevity, sillage, projection)
- Add to cart & checkout flow

### Admin Panel (`/admin`)
- Dashboard statistik (count parfum, brand, artikel, notes, review, user)
- CRUD Parfum, Brand, Notes, Artikel, Accords
- Upload gambar via Cloudinary
- Manage reviews, users

### Security
- Security headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy
- Rate limiting persisten di Postgres (IP & email basis)
- Input validation: email regex + lowercase normalize, password min 8
- JWT role freshness (periodic DB re-fetch)

#### Rate-limit (Fase 1)
- Jalur IP (`checkRateLimit` / Redis primer + Postgres fallback): Redis down → fallback Postgres; keduanya down → **fail-closed 500** (`RateLimitStoreError`) — limit yang diam-diam mati = brute-force tanpa jejak.
- Jalur email login (`rateLimitByEmail` → `prisma.rateLimitEntry.findUnique()`): store mati → **fail-open** (bypass limit, izinkan login) + log `code:"rate_limit_store_failed"`. Dua sumber yang dikenali `isRateLimitStoreFailure()` di `src/lib/auth-callbacks.ts`: (1) `RateLimitStoreError` (`name === "RateLimitStoreError"`, dilempar hanya jika Redis+Postgres gagal) dan (2) raw Prisma `P1001`/`P1017`/`P1002`/`P2002` (error mentah `isEmailLimited` yang tidak dibungkus sendiri). Alasan: blokir login saat DB sakit = lockout massal; jendela brute-force sempit masih dilindungi bcrypt + pencatatan gagal-login.
- Top-level `src/lib/rate-limit.ts` bebas side-effect: tanpa `fetch`/DB write saat import (hanya deklarasi `const` + definisi function/class); `const metrics`/`circuit` hanya state in-memory observabilitas, `getRedis()` konstruksi lazy. Semua I/O hidup di `export async function` per-request.

---

## Folder Structure

```
src/
├── app/
│   ├── api/            # API routes (parfum, auth, reviews, admin, cart, orders, ...)
│   ├── admin/          # Admin panel pages
│   ├── artikel/        # Artikel listing & detail
│   ├── brand/          # Brand detail page
│   ├── cart/           # Cart page
│   ├── checkout/       # Checkout flow
│   ├── koleksi/        # User collection
│   ├── komunitias/     # Community page
│   ├── login/          # Login page
│   ├── lupa-password/  # Forgot password
│   ├── notes/          # Notes explorer & detail
│   ├── orders/         # Order history
│   ├── parfum/         # Parfum listing & detail
│   ├── profile/        # Edit profile
│   ├── register/       # Register page
│   ├── reset-password/ # Reset password
│   ├── search/         # Search results
│   ├── user/           # Public user profile
│   ├── layout.tsx      # Root layout + fonts
│   ├── providers.tsx   # SessionProvider + Toaster
│   ├── sitemap.ts      # SEO sitemap
│   ├── robots.ts       # SEO robots.txt
│   └── globals.css     # Tailwind v4 @theme + utilities
│
├── auth.ts             # Auth.js v5 config (Google + Credentials)
├── components/
│   ├── admin/          # Admin components (forms, tables)
│   ├── artikel/        # Artikel browser/filter
│   ├── auth/           # LoginForm, LoginButton
│   ├── home/           # HeroSection, ArtikelSection, NotesExplorer
│   ├── layout/         # Navbar, Footer
│   ├── notes/          # NotesGrid
│   ├── parfum/         # ParfumBrowser, ParfumFilter, detail components
│   ├── profile/        # ProfileForm
│   └── ui/             # Reusable: ParfumCard, ArtikelCard, NoteChip, Toaster
│
├── data/               # Static dummy data (being phased out)
├── lib/                # Service layer, Prisma singleton, utilities
├── types/              # TypeScript type augmentation (next-auth)
└── instrumentation.ts  # Next.js instrumentation (DNS ipv4first, env fail-fast, Sentry)
```

---

## Setup

### 1. Clone & install

```bash
git clone <repo-url>
cd fhreiz-fragrance
cp .env.example .env
npm install
```

### 2. Isi `.env`

```
DATABASE_URL="postgres://..."
DIRECT_URL="postgres://..."
AUTH_SECRET="..."          # openssl rand -hex 32
AUTH_GOOGLE_ID="..."
AUTH_GOOGLE_SECRET="..."
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."
RESEND_API_KEY="..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Semua field wajib diisi. Lihat `.env.example` untuk detail.

### 3. Database

```bash
npm run db:migrate   # Apply migrations
npm run db:seed      # Seed data dummy
```

### 4. Dev server

```bash
npm run dev
```

Buka `http://localhost:3000`

---

## Commands

| Command | Fungsi |
|---------|--------|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint check |
| `npm run db:generate` | `prisma generate` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:seed` | Seed database |
| `npm run db:studio` | Prisma Studio GUI |

---

## Color Palette (Winter Luxury)

| Token | Hex | Penggunaan |
|-------|-----|------------|
| `--color-background` | `#F6F5F5` | Background halaman |
| `--color-surface` | `#FFFFFF` | Card, section bg |
| `--color-surface-soft` | `#E3F2FD` | Soft accent bg |
| `--color-primary` | `#4A90E2` | Tombol, link, accent utama |
| `--color-accent` | `#90CAF9` | Accent sekunder |
| `--color-heading` | `#276678` | Judul, heading |
| `--color-text-main` | `#4B5D67` | Teks utama |
| `--color-text-muted` | `#5C6E78` | Teks sekunder |
| `--color-border` | `#D3E0EA` | Border, divider |
| `--color-success` | `#73A580` | Status sukses |
| `--color-warning` | `#8A6A00` | Warning, rating stars |
| `--color-danger` | `#D46A6A` | Error, danger |

---

## Testing (Vitest)

Unit test (logika murni) + integration test (order/checkout flow melawan database TEST).

```bash
# 1x saja: jalanin database test via Docker (Postgres lokal port 5433)
docker run -d --name fhreiz-test-db \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=fhreiz_test \
  -p 127.0.0.1:5433:5432 postgres:16-alpine

npm run test            # unit + integration (migrasi di-apply otomatis ke DB test)
npm run test:watch      # watch mode — mencakup integration, jadi butuh DB test
npm run test:unit       # hanya unit (100% tanpa database — DB setup dilewati otomatis)
npm run test:integration
```

- Integration test WAJIB memakai database test (`fhreiz_test`, lihat `.env.test`) — `tests/setup-env.ts` menolak jalan kalau `DATABASE_URL` tidak menunjuk ke database test (truncate per test = data terhapus, jangan pernah diarahkan ke DB produksi). Di CI (GitHub Actions), URL test dikirim lewat env `TEST_DATABASE_URL`.
- Semua test jalan serial (satu worker) karena saling berbagi satu database test.
- E2E Playwright punya dua project: `chromium` (skenario buyer register→login→cart→checkout→review di `buyer-journey.spec.ts` + auth error paths register→login→logout→login invalid→login rate-limited di `auth-error-paths.spec.ts`) dan `webhook` (guard signature/payload webhook Midtrans, API-level tanpa browser). `npx playwright test` menjalankan keduanya; `npx playwright test --project=webhook` hanya webhook (wajib untuk tiket yang menyentuh webhook/signature/gross/status).

## Gerbang Verifikasi Tiap Fix

`npm run verify` (script `scripts/verify.sh`) menjalankan lima gerbang berurutan dan menyimpan tiap output sebagai **file log** di `logs/verify-<timestamp>/`:

1. `npm run lint`
2. `npx tsc --noEmit`
3. `TEST_DATABASE_URL=<db-test> npx vitest run` (guard + truncate DB test; target DB non-test ditolak)
4. `npx playwright test` (project `webhook` + `chromium`)
5. Audit Zod v4: `grep -rn "errorMap" src/` dan `grep -rn "required_error\|invalid_type_error" src/` harus **nol** (v4 memakai param `error`), plus review `message:` di `src/lib/validation.ts`

Aturan fail-closed: gerbang mana pun gagal → tiket **belum selesai** (`unverified`, jangan approve). Klaim "sudah jalan/aman" tanpa file log ditolak — lampirkan file log (atau artifact CI) ke tiket, bukan deskripsi.

---

## CI

`.github/workflows/ci.yml` — otomatis jalan di setiap push/pull request:

- **Lint · Typecheck · Unit** — `npm run lint` + `tsc --noEmit` + audit Zod v4 (tolak pola v3) + unit test (100% tanpa database).
- **Integration** — Postgres asli (service container, database `fhreiz_test`) + `prisma migrate deploy` otomatis + seluruh integration test (termasuk guard auth cron 401/500 dan kunci `isSeedData` seed).
- **Production build** — Postgres asli (service container) + `prisma migrate deploy` sebelum build: `next build` mengeksekusi query prisma di level-top page component (termasuk admin), jadi butuh DB sungguhan saat prerender — bukan dummy URL.
- **E2E** — Playwright project `chromium` (buyer journey) + `webhook` (signature/payload); artifact report + test-results di-upload **selalu** (bukan cuma saat gagal) sebagai bukti sah tiap tiket.

---

## Production & Observability

- **Health check**: `GET /api/health` — ping DB (`SELECT 1`), respons `200 {"status":"ok",...}` atau `503` saat DB down. Pasang di uptime monitor (UptimeRobot/Better Stack) dengan interval pendek.
- **Sentry**: `SENTRY_DSN` (server/edge) + `NEXT_PUBLIC_SENTRY_DSN` (browser) — isi per environment (development/staging/production) di Vercel. Kosong = SDK no-op.
- **Cron Vercel** (`/api/cron/expire-orders`, tiap 30 menit): set `CRON_SECRET` di Vercel, Vercel mengirimnya otomatis sebagai `Authorization: Bearer`. Jalankan sekali secara manual setelah deploy pertama untuk verifikasi.
- **Logging**: JSON terstruktur via `createLogger(scope)` — error-level otomatis diteruskan ke Sentry.
- **Auth decision tree (Fase 2)**: `docs/OBSERVABILITY.md §Auth Configuration Decision Tree` — tabel 8 cabang (`env_validation_failed` → `Configuration` tanpa log) dengan `code` exhaustive (`src/lib/auth-error.ts` `AuthErrorCode`), root cause + fix + perintah verifikasi `curl -i /api/auth/providers` / `rg "\[auth\]\[error\]"` / `SELECT * FROM "_prisma_migrations"`. Error path di-cover E2E `tests/e2e/auth-error-paths.spec.ts` (register → login → logout → login invalid → login rate-limited; invalid me-redirect `error=CredentialsSignin`, bukan `error=Configuration`). NFR: rotasi `AUTH_SECRET` → JWT lama invalid → session null (bukan `Configuration`).

---

## Catatan Penting

- **Prisma 7**: `url` di `schema.prisma` dihapus — pindah ke `prisma.config.ts`. Runtime app must pass `adapter` ke `PrismaClient`.
- **Tailwind v4**: Tidak ada `tailwind.config.js`. Semua custom theme di `globals.css` via `@theme`.
- **Next.js 16**: `searchParams` di page components adalah `Promise<{}>` — harus `await`. `revalidateTag` butuh 2 argumen (`revalidateTag(tag, "max")`).
- **Session JWT**: Role user di-refresh dari DB tiap ~5 menit via `jwt()` callback.
- **Rate limiter**: Persisten di Postgres (model `RateLimitEntry`) — konsisten lintas instance serverless. Env fail-fast (`DATABASE_URL`, `AUTH_SECRET`) dicek di `src/instrumentation.ts`.
- **Bundle size**: `@next/bundle-analyzer` tidak kompatibel dengan Turbopack (default build Next 16). Kalau perlu analisis bundle, jalankan `next build --webpack` + analyzer on-demand, atau `next experimental-analyze` (Turbopack native, eksperimental). Jangan dipasang permanen sampai build pindah ke webpack.
- **npm audit**: temuan kerentanan hanya di ranting dev-tooling (eslint, shadcn CLI, prisma CLI `@prisma/dev`, Sentry bundler plugin — build-time saja, tidak sampai runtime server). Jangan jalankan `npm audit fix` — bisa menggeser versi prisma/eslint toolchain tanpa manfaat produksi.

---

## Getting Started untuk Kontributor Baru (Python background)

> Untuk Nazril, Andrew, dan kontributor berlatar Python yang baru clone repo Next.js/Prisma ini.
> Modul Python (rekomendasi/NLP) **tidak** konek langsung ke Postgres project ini — integrasi lewat HTTP API Next.js (mis. `GET /api/parfum`). Jangan membuat koneksi DB langsung dari kode Python ke database project ini.

### 1. Padanan Konsep (Python ↔ Project Ini)

| Konsep Python / Django / FastAPI | Konsep di Project Ini | Catatan |
|---|---|---|
| `pip` / `poetry` + `requirements.txt` / `pyproject.toml` | `npm` + `package.json` + `package-lock.json` | Lockfile yang ada: `package-lock.json` (`lockfileVersion: 3`) → pakai `npm`, bukan `pnpm`/`yarn` |
| `settings.py` / `.env` + `django-environ` | `.env` (dibaca Next.js + `dotenv/config` di `prisma.config.ts`/`prisma/seed.ts`) | Template: `.env.example`; salin ke `.env` (lihat langkah instalasi) |
| SQLAlchemy / Django ORM + `alembic` / `migrations/` | Prisma 7 + `prisma/schema.prisma` + `prisma.config.ts` | `url` tidak ada di `schema.prisma` — CLI baca `prisma.config.ts` (`datasource.url = env("DIRECT_URL")`); runtime app pass `adapter` di `src/lib/prisma.ts` |
| `uvicorn --reload` / `python manage.py runserver` | `npm run dev` → `next dev` (Turbopack) | Port default `3000` |
| `urls.py` + `views.py` / `@router.get` | `src/app/**/route.ts` (API route) dan `src/app/**/page.tsx` (halaman) | Contoh: `GET /api/parfum` → `src/app/api/parfum/route.ts`; `GET /api/artikel` → `src/app/api/artikel/route.ts` |
| Service / repository class | `src/lib/*-service.ts` | Contoh: `src/lib/parfum-service.ts`, `src/lib/artikel-service.ts`, `src/lib/order-service.ts` — single source of truth untuk query Prisma |

### 2. Prasyarat

- **Node.js**: tidak ada `.nvmrc`/`.node-version` dan tidak ada field `engines` di `package.json` yang mem-pin versi. Gunakan **Node 20 LTS** (Next.js 16 minimal Node 18.17; Node 20 direkomendasikan).
- **Package manager**: `npm` — terdeteksi dari `package-lock.json` (`lockfileVersion: 3`). Jangan pakai `pnpm`/`yarn`/`bun` di repo ini.
- **PostgreSQL**: **tidak ada** `docker-compose.yml`/`compose.yml` di repo. Instal Postgres lokal (mis. `apt`/`brew` atau Postgres.app) dan buat database sendiri, atau pakai Postgres ter-host. Format URL: `postgresql://user:password@localhost:5432/nama_db` (lihat `DATABASE_URL`/`DIRECT_URL` di `.env.example`).

### 3. Instalasi dari Nol

Ikuti urutan ini persis (perintah diambil dari `package.json` — jangan menebak nama script):

```bash
# 1. Clone
git clone <repo-url>
cd fragrance-sandbox

# 2. Install dependency (pakai npm — lockfile yang ada hanya package-lock.json)
npm install

# 3. Salin template env (file env yang dipakai: .env — Next.js juga membaca .env.local bila ada)
cp .env.example .env

# 4. Isi variabel wajib dulu di .env (lihat daftar "Wajib vs Opsional" di bawah)
#    Minimal agar npm run dev bisa boot: DATABASE_URL, DIRECT_URL, AUTH_SECRET
#    Generate AUTH_SECRET (secret sesi Auth.js v5 — dipakai untuk sign/encrypt JWT session):
openssl rand -hex 32
#    (copy output hex ke .env sebagai nilai AUTH_SECRET)
#    Alternatif tanpa openssl: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
#    JANGAN pakai `npx auth secret` di repo ini — itu CLI dari paket auth yang salah dan
#    mengeluarkan BETTER_AUTH_SECRET, bukan AUTH_SECRET yang dibaca src/lib/env.ts.

# 5. Siapkan Postgres lokal (pastikan Postgres/container-nya sudah jalan dulu —
#    kalau belum jalan, perintah di bawah hang di password prompt)
PGPASSWORD=postgres createdb -h 127.0.0.1 -U postgres fhreiz_fragrance
#    (sesuaikan -U/password dengan instalasi Postgres masing-masing)
#    Lalu isi di .env:
#    DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/fhreiz_fragrance"
#    DIRECT_URL="postgresql://postgres:postgres@127.0.0.1:5432/fhreiz_fragrance"
#    PENTING: .env.example memakai ?sslmode=verify-full karena contohnya untuk Prisma Postgres
#    ter-host. Untuk Postgres lokal/Docker, HAPUS sslmode atau pakai ?sslmode=disable —
#    verify-full terhadap localhost gagal validasi sertifikat dan koneksi ditolak.

# 5b. Generate Prisma Client dulu (wajib bila `npm install` dijalankan saat .env masih kosong —
#    hook postinstall melewatkan generate tanpa env, dan tanpa ini seed gagal dengan
#    `Cannot find module '.prisma/client/default'`)
npm run db:generate

# 6. Migrasi schema
npm run db:migrate
#    → menjalankan prisma migrate dev (CLI baca prisma.config.ts → env DIRECT_URL)
#    CATATAN: setelah "24 migrations applied / Database schema is up to date", prompt
#    `Enter a name for the new migration` bisa muncul — itu normal (tidak ada migrasi baru).
#    Tekan Ctrl+C untuk keluar; migrasi sudah selesai. Alternatif tanpa prompt untuk DB fresh:
#    npx prisma migrate deploy

# 7. Seed data dummy (opsional tapi direkomendasikan — mengisi parfum/brand/notes/artikel)
npm run db:seed
#    → menjalankan tsx prisma/seed.ts (file ada di repo)

# 8. Jalankan dev server
npm run dev
#    Buka http://localhost:3000
```

Script lain yang tersedia (persis dari `package.json`):

| Script | Perintah | Fungsi |
|---|---|---|
| `npm run dev` | `next dev` | Dev server Turbopack |
| `npm run build` | `next build` | Production build (butuh DB — prerender query Prisma di page) |
| `npm run start` | `next start` | Jalankan hasil build |
| `npm run lint` | `eslint` | ESLint check |
| `npm run db:generate` | `prisma generate` | Generate Prisma Client |
| `npm run db:migrate` | `prisma migrate dev` | Apply migrations |
| `npm run db:seed` | `tsx prisma/seed.ts` | Seed data |
| `npm run db:studio` | `prisma studio` | GUI database |
| `npm run test` | `vitest run` | Unit + integration |
| `npm run test:unit` | `vitest run --project unit` | Hanya unit (tanpa DB) |
| `npm run test:integration` | `vitest run --project integration` | Integration (butuh DB test) |
| `npm run test:watch` | `vitest` | Watch mode |
| `npm run test:e2e` | `playwright test` | E2E (butuh dev server + DB test) |
| `npm run verify` | `bash scripts/verify.sh` | Lint + typecheck + test + E2E + audit Zod v4 |

### 4. Variabel Environment — Wajib vs Opsional

Nama dan komentar diambil dari `.env.example` (jangan membaca `.env` asli; jangan menulis nilai secret di README).

**Wajib untuk sekadar menjalankan web (`npm run dev`)** — `src/lib/env.ts` fail-fast kalau kosong (server menolak start):

- `DATABASE_URL` — pooled connection string untuk runtime app (`postgres://user:password@host:5432/postgres?sslmode=...`).
- `DIRECT_URL` — direct connection string untuk CLI (`prisma migrate`, `prisma studio`, `db:seed`). Di lokal boleh sama dengan `DATABASE_URL`.
- `AUTH_SECRET` — secret sesi Auth.js v5 (sign/encrypt JWT session); generate dengan `openssl rand -hex 32`.

**Boleh dikosongkan dulu untuk sekadar menyalakan web (fitur terkait non-aktif/graceful):**

- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` — Google OAuth (tanpa ini login Google tidak bisa, tapi login Credentials tetap jalan).
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` — upload gambar admin.
- `NEXT_PUBLIC_WHATSAPP_NUMBER` — nomor WhatsApp toko.
- `RESEND_API_KEY` / `RESEND_FROM` — kirim email reset password (hard-fail hanya di `production`; di dev kosong = fallback `console.log`).
- `NEXT_PUBLIC_APP_URL` — base URL untuk link di email (`http://localhost:3000` di lokal).
- `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` — observability (kosong = no-op).
- `RATE_LIMIT_IP_SALT` / `TRUSTED_PROXY_COUNT` / `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — rate limiting (tanpa ini fallback ke Postgres).
- `CRON_SECRET` — autentikasi `GET /api/cron/expire-orders` (hanya relevan di Vercel Cron).
- `IDEMPOTENCY_SALT` — garam fallback guest idempotency (default `AUTH_SECRET`).
- `RAJAONGKIR_API_KEY` / `RAJAONGKIR_ORIGIN_ID` — cek ongkir (domain Fhreiz; kosong = fitur ongkir non-aktif).
- `MIDTRANS_SERVER_KEY` / `MIDTRANS_CLIENT_KEY` / `NEXT_PUBLIC_MIDTRANS_IS_SANDBOX` — payment gateway (domain Fhreiz; kosong = pembayaran non-aktif; detail ada di seksi lain README bila sudah ada, jangan di-setup di sini).

> Untuk daftar lengkap dengan komentar penjelas tiap var, buka `.env.example` di root repo.

### Google OAuth — checklist redirect URI (TASK-059)

1. **Authorized redirect URI di Google Cloud Console** (APIs & Services → Credentials → OAuth Client ID) harus persis:
   - Dev: `http://localhost:3000/api/auth/callback/google`
   - Prod: `https://<host-prod>/api/auth/callback/google`
   
   Satu karakter beda (trailing slash, http vs https) → Google menolak dengan `redirect_uri_mismatch`. Origin ikut host request — Auth.js membangun `redirect_uri` dari host yang menerima request, bukan dari env.
2. **Verifikasi otomatis**: `npm run test:unit` (pure-function `buildGoogleCallbackUrl` + `buildProviders` di `tests/unit/auth-providers.test.ts`) dan integration `GET /api/auth/providers` di `tests/integration/auth-providers-route.test.ts` (assert `callbackUrl` + Credentials tetap 200 tanpa Google).
3. **Provider kondisional**: Google hanya aktif kalau `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET` dua-duanya terisi (`src/lib/auth-providers.ts`). Kalau cuma satu yang di-set → warn `[auth][warn] code:"google_config_mismatch"`, Google di-exclude, login email/password tetap jalan. Tanpa ini, Auth.js melempar `Configuration` yang mematikan SEMUA login.
4. **Secret guard**: `AUTH_GOOGLE_SECRET` hanya dipakai module server (`src/auth.ts`, `src/lib/auth-providers.ts`) — tanpa prefix `NEXT_PUBLIC_`, tidak pernah ke-inline ke client bundle. Jangan taruh secret di URL, log, atau kode client.
5. **Error mapping**: kegagalan callback Google → `/login?error=OAuthCallback` (bukan `Configuration`); cek log `[auth][error] provider:"google" code:"google_callback_failed"`.

### 5. Verifikasi Berhasil

- **Buka web**: `http://localhost:3000` — halaman beranda harus tampil tanpa error. Cek juga `http://localhost:3000/api/health` (harus `200 {"status":"ok"}` jika DB terkoneksi).
- **Jalankan test suite**:

  ```bash
  npm run test:unit
  # Hanya unit — 100% tanpa database, bisa jalan tanpa DB test.

  npm run verify
  # Gerbang penuh: lint + tsc --noEmit + vitest + playwright + audit Zod v4.
  # Butuh DB test di port 5433 (lihat .env.test) — tanpa DB test, integration/E2E akan ditolak oleh tests/setup-env.ts.
  ```

  Untuk integration/E2E lokal, siapkan DB test terpisah (jangan pakai DB dev) — rujuk seksi "Testing (Vitest)" yang sudah ada di README dan file `.env.test`.

### 6. Peta Folder Singkat

```
src/app/              → routing App Router (page.tsx = halaman, route.ts = API endpoint)
src/app/api/parfum/   → GET /api/parfum (listing + filter) — kontrak HTTP untuk modul Python
src/app/api/artikel/  → GET /api/artikel
src/lib/*-service.ts  → lapisan service/logika (parfum-service.ts, artikel-service.ts, order-service.ts, …)
src/components/       → komponen UI per-domain (admin, parfum, artikel, layout, ui)
prisma/schema.prisma  → schema database (source of truth tabel)
prisma/seed.ts        → seed data dummy (dijalankan via npm run db:seed)
tests/                → unit (tests/unit) + integration (tests/integration) + e2e (tests/e2e)
```

### 7. Bagaimana Modul Python Nanti Terhubung

Modul "sistem cerdas" (rekomendasi/NLP) milik Nazril/Iqbal berjalan sebagai **service Python terpisah** dan mengakses data katalog Fhreiz Fragrance **hanya lewat HTTP API Next.js** — contoh `GET /api/parfum`, `GET /api/parfum/[slug]`, `GET /api/artikel` — **bukan** dengan koneksi langsung ke Postgres project ini. Jangan membuat `psycopg`/`asyncpg`/`DATABASE_URL` yang menunjuk ke database Next.js dari kode Python. Tidak ada file `openapi.yaml`/`api-contract` di repo saat ini; kontrak API akan didokumentasikan terpisah (atau lihat implementasi route di `src/app/api/**` sebagai acuan sementara).

### 8. Troubleshooting Umum

1. **Node version mismatch / `EBADENGINE` saat `npm install`** — repo tidak mem-pin versi Node; pastikan Node 20 LTS (`node -v` ≥ 20). Hapus `node_modules` + `npm install` ulang setelah ganti Node.
2. **`DATABASE_URL` / `DIRECT_URL` salah format atau DB tidak terkoneksi** — Prisma 7 error `Can't reach database` / `connection string is empty`. Pastikan format `postgresql://user:password@localhost:5432/dbname` (atau `postgres://...` — keduanya valid untuk driver `pg`), dan Postgres sedang listen di port yang tertulis.
3. **Port 3000 sudah dipakai** — `npm run dev` gagal `EADDRINUSE`. Hentikan proses lain di 3000 (`lsof -i :3000`) atau jalankan `PORT=3001 npm run dev` dan buka `http://localhost:3001`.
4. **`AUTH_SECRET` kosong → error `MissingSecret` saat buka halaman login** — isi `AUTH_SECRET` di `.env` (`openssl rand -hex 32`) lalu restart dev server.
5. **`npm run db:migrate` gagal `DIRECT_URL is not set`** — CLI Prisma 7 membaca `prisma.config.ts` yang menunjuk `env("DIRECT_URL")`, bukan `DATABASE_URL`. Pastikan `DIRECT_URL` terisi di `.env` (di lokal isi sama dengan `DATABASE_URL`).

---

>  Project: Fhreiz Fragrance — Ensiklopedia Parfum Indonesia
> 🔗 https://www.fhreizfragrance.com
