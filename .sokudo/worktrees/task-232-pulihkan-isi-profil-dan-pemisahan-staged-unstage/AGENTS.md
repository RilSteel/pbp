<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Fhreiz Fragrance — Agent Guide

## Stack (exact versions in package.json)
Next.js 16 App Router · React 19 · Tailwind v4 (CSS-only config, no tailwind.config.js) · TypeScript 5 · Prisma 7 + PostgreSQL · Auth.js v5 (next-auth beta.32) Google OAuth + Credentials (email/password) · Lucide React · Cloudinary

## Commands
- `npm run dev` — dev server (Turbopack on by default in Next 16)
- `npm run lint` — ESLint (flat config: `eslint.config.mjs`)
- `npm run build` — production build
- `npm run db:generate` — `prisma generate` (runs automatically on `postinstall`)
- `npm run db:migrate` — `prisma migrate dev`
- `npm run db:seed` — `tsx prisma/seed.ts` (requires DATABASE_URL + running DB)
- `npm run db:studio` — `prisma studio`
- `npm run test` — Vitest: unit + integration. Integration butuh DB test Docker (lihat README §Testing); `tests/setup-env.ts` guard mencegah test jalan ke DB non-test.
- `npm run test:unit` / `npm run test:integration` / `npm run test:watch` — varian terpisah.
- `npm run test:e2e` — Playwright: alur kritikal buyer (register → login → cart → checkout → review) di `tests/e2e/` melawan server dev + DB test (global-setup: migrate + seed + set harga + bersihkan rate-limit). Browser: `npx playwright install chromium`.
- Integration test menghapus SEMUA data di DB test (truncate per test) — jangan pernah arahkan test ke DB non-test. Di CI, `TEST_DATABASE_URL` menggantikan `.env.test`.

## Observability & Ops
- `GET /api/health` — health check (DB ping, 200/503) untuk uptime monitor.
- Sentry: `SENTRY_DSN` + `NEXT_PUBLIC_SENTRY_DSN` per environment (kosong = no-op). Error-level di `src/lib/logger.ts` otomatis diteruskan ke Sentry.
- Cron Vercel (`vercel.json`): `/api/cron/expire-orders` tiap 30 menit — `CRON_SECRET` wajib di-set di Vercel.
- CI di `.github/workflows/ci.yml`: lint + `tsc --noEmit` + unit + integration (Postgres service container) + production build.

## Prisma 7 Breaking Changes
- `url` in `schema.prisma` **removed** — CLI reads `prisma.config.ts` instead.
- Runtime app must pass explicit `adapter` to `PrismaClient` (see `src/lib/prisma.ts`). `new PrismaClient()` alone is invalid.
- Both `src/lib/prisma.ts` (app runtime) and `prisma/seed.ts` (CLI/script) do `new PrismaClient({ adapter: new PrismaPg({ connectionString: ... }) })`.
- Singleton in `src/lib/prisma.ts`: the `PrismaPg` constructor **must** be inside the `??` expression, not before it — otherwise dev hot-reload leaks connections.
- `next.config.ts` has `serverExternalPackages: ["@prisma/client", "pg"]` to prevent bundling errors during SSR.

## Data Architecture
- **Dual data sources during transition**: static TypeScript arrays in `src/data/*.ts` AND live DB queries in `src/lib/*-service.ts`. The DB services are the canonical source going forward.
- **Service layer pattern** (`parfum-service.ts`, `artikel-service.ts`): single source of truth for Prisma queries, called by both API routes (for client components) and Server Components directly (no HTTP round-trip).
- API routes at `src/app/api/parfum/`, `src/app/api/artikel/`, etc.
- **Data-layer cache** (`src/lib/cache.ts`): halaman publik render dynamic (CSP nonce, `revalidate = 0`) tapi query-nya di-cache pendek via `unstable_cache` + tag `"catalog"`. SEMUA mutasi data (admin CRUD, review, dsb) WAJIB panggil `revalidateCatalog()` (`src/lib/revalidate.ts`) — sekarang dia juga `revalidateTag(CATALOG_TAG, "max")` (Next 16: `revalidateTag` butuh 2 argumen). Kalau query publik baru ditambah dan datanya jarang berubah, bungkus dengan `catalogCache("nama:key", fn, ttl?)`.
- **Env fail-fast** (`src/lib/env.ts`): `validateEnv()` dipanggil di `src/instrumentation.ts` — `DATABASE_URL`/`AUTH_SECRET` wajib ada di semua environment, server menolak start kalau kosong; `RESEND_API_KEY` WAJIB (hard-fail) di production (cegah fallback console.log membocorkan token reset password ke log); env go-live lainnya (Google OAuth, Cloudinary, WhatsApp, CRON_SECRET) hanya warning di production.

## Auth.js v5 (next-auth beta.32)
- Google OAuth + Credentials (email/password). Session strategy **"jwt"** (eksplisit di `src/auth.ts`). Role user di-refresh dari database tiap ~5 menit lewat `jwt()` callback — jadi perubahan role manual di DB kebawa tanpa perlu logout.
- Session user augmented with `id` and `role` fields in `src/types/next-auth.d.ts`.
- `Providers` client component separated into `src/app/providers.tsx` so `layout.tsx` stays a Server Component.
- Auth config in `src/auth.ts` (Node.js runtime only — no edge-safe split yet). Lapisan keamanan network-level ada di `src/proxy.ts` (konvensi proxy Next 16, matcher `/(.*)`): set CSP nonce per-request + cookie-gate `/admin` & `/api/admin` (cek KEBERADAAN cookie sesi saja; cek role penuh tetap di `admin/layout.tsx` dan tiap route `api/admin/**`).
- Versi: `next-auth@5.0.0-beta.32` — **ini beta terbaru v5, belum ada stable** (jangan di-toggle ke v4; `@auth/core` dipin `0.41.3` via `overrides` sesuai requirement beta ini). Jangan upgrade sembarangan — verifikasi breaking change Auth.js v5 dulu.

## Next.js 16 Gotchas
- `searchParams` in page components is `Promise<{}>` — must `await` it.
- **Prerender build**: halaman yang baca `searchParams` SAJA tetap di-prerender saat `next build` (dieksekusi sekali, param kosong) — query `prisma.*` di level-top page/layout JALAN saat build (admin termasuk; layout yang baca cookies tidak menahan prerender). Halaman yang query DB wajib `export const revalidate = 0` (atau `force-dynamic`), dan CI build job butuh Postgres service + `prisma migrate deploy` (lihat `.github/workflows/ci.yml`). Gejala kalau lupa: `PrismaClientKnownRequestError` / ECONNREFUSED saat `next build`.
- Turbopack is default in dev. If a module resolution issue appears, check `serverExternalPackages` in next.config.ts.

## Tailwind v4
- No `tailwind.config.js`. Custom theme defined in `src/app/globals.css` via `@theme { ... }`.
- Custom colors used as Tailwind class names directly (e.g., `bg-terracotta`, `text-brown-dark`).
- PostCSS plugin: `@tailwindcss/postcss` (not `tailwindcss`).

## Folder Conventions
- `src/data/` — static dummy data (being phased out).
- `src/lib/` — service layer, DB, utilities.
- `src/components/` — mirrors app route structure (admin, artikel, auth, home, layout, notes, parfum, profile, ui).
- Fonts: Cormorant Garamond (`--font-cormorant`) and DM Sans (`--font-dm`) loaded in `layout.tsx`.
- `src/instrumentation.ts` — file Next.js `instrumentation` (nama PERSIS wajib, jangan di-typo: dulu sempat bernama `instrumen.ts` dan Next.js tidak pernah me-load-nya — fix 5 Agu 2026), set DNS order ke `ipv4first` + validasi env fail-fast + init Sentry.

## Environment & Secrets
- Copy `.env.example` to `.env` and fill all fields. AUTH_SECRET generated via `npx auth secret`.
- Both `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) are required for Prisma Postgres. Must use `postgres://` scheme, not `prisma+postgres://`.
- Cloudinary keys needed for image upload.

## Sharing / Packaging
- **Always** use `scripts/package-for-share.sh` to create zip archives. Never `zip -r` manually — `.gitignore` does not apply to `zip` and `.env` has leaked twice via manual zips.

## Prisma Migrations
- Daftar migration lengkap: `prisma/migrations/` (source of truth — jangan salin daftar manual ke dokumentasi lain, cepat basi). Saat ini 14 migration, terakhir `20260805153746_add_rate_limit_and_session_version` (5 Agu 2026).
- `fix-migration.js` is a utility to delete a failed migration row from `_prisma_migrations` table.
- `isSeedData` boolean on `Review` and `PerformanceVote` prevents `db:seed` from deleting real user data on re-seed.

## Button Component — Fhreiz Fragrance Design System
- **ALL buttons MUST use `<Button />` component** from `src/components/ui/Button.tsx`
- DO NOT hardcode Tailwind color classes (e.g., `bg-red-600 text-white`, `bg-btn btn-text`)
- DO NOT use old utilities `.btn-text` or `.btn-text-inverse` (deprecated, marked for removal in v2.0)

### Usage
```tsx
import Button from "@/components/ui/Button";

// Primary (dark bg, light text) — default action
<Button variant="primary">Simpan</Button>

// Secondary (light bg, dark text + border) — secondary action
<Button variant="secondary">Batal</Button>

// Danger (red bg, white text) — destructive action
<Button variant="danger">Hapus</Button>

// With props
<Button variant="primary" size="lg" disabled={loading} onClick={handler}>
  Kirim
</Button>

// Loading state
<Button isLoading>Memproses...</Button>

// As Link (asChild + Slot pattern from Radix)
<Button asChild>
  <Link href="/next-page">Lanjut</Link>
</Button>
```

### Variants
- **primary**: Dark background, light text. Use for main actions (save, submit, add to cart).
- **secondary**: Light background with border, dark text. Use for secondary actions (cancel, back).
- **danger**: Red background, white text. Use for destructive actions (delete, remove) — use sparingly.

### Props
- `variant`: `'primary'` | `'secondary'` | `'danger'` (default: `'primary'`)
- `size`: `'sm'` | `'md'` | `'lg'` (default: `'md'`)
- `isLoading`: boolean — shows `...` and disables button
- `asChild`: boolean — render as Slot (for Link wrapping)
- `disabled`: boolean
- `className`: string — additional Tailwind classes (use as last resort)
- Standard HTML button props (onClick, type, etc.)

### Color System
- Uses semantic CSS variables: `--color-button-*`, `--color-button-danger-*`
- Automatically adapts to light/dark mode via `@theme` and `.dark` selector
- All colors WCAG AA compliant (4.5:1+ contrast ratio)
- Monochrome minimalist aesthetic for Fhreiz Fragrance

### Migration from Old Patterns
Old (deprecated):
```tsx
className="bg-btn btn-text"
className="bg-heading text-white"
className="bg-red-600 text-white"
className="text-white/50"
```

New:
```tsx
<Button variant="primary" />
<Button variant="secondary" />
<Button variant="danger" />
<Button isLoading />
```

### TypeScript
Button is fully typed with React.ButtonHTMLAttributes support. Ref forwarding works via `forwardRef`.

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, load the antislop skill for the task:
- Core filter, always on: `antislop`
Before starting, ask the user when antislop applies: during the work, or after it is done.
<!-- antislop:end -->
