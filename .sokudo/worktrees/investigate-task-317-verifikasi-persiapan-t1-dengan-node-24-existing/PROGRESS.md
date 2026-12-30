# Progress Summary — Fhreiz Fragrance

> Dibuat: 27 Juli 2026
> Update: 27 September 2026 — sesi verifikasi independen + audit kualitas (lihat §27–§29)
> Scope: 10 fitur utama + perbaikan + registrasi + hero photo

---

## Daftar Isi

1. [Schema Changes](#1-schema-changes)
2. [Price & Volume](#2-price--volume)
3. [Brand Detail Page](#3-brand-detail-page)
4. [Brand Filter on /parfum](#4-brand-filter-on-parfum)
5. [HelpfulVote Persistence](#5-helpfulvote-persistence)
6. [Review Edit / Delete](#6-review-edit--delete)
7. [Public User Profile](#7-public-user-profile)
8. [Admin Dashboard](#8-admin-dashboard)
9. [Admin User Management](#9-admin-user-management)
10. [SEO — Sitemap, Robots, Canonical](#10-seo--sitemap-robots-canonical)
11. [Homepage Grid Fix](#11-homepage-grid-fix)
12. [Registration (Email/Password)](#12-registration-emailpassword)
13. [Hero Section — Pilihan Editor Photo](#13-hero-section--pilihan-editor-photo)
14. [Migration History & Errors](#14-migration-history--errors)
15. [File Inventory](#15-file-inventory)
16. [Security Hardening](#16-security-hardening)
27. [Sesi Verifikasi Independen 27 Sep 2026](#27-sesi-verifikasi-independen-27-september-2026)
28. [Audit Kualitas Kode 27 Sep 2026](#28-audit-kualitas-kode-27-september-2026-hasil-jujur--termasuk-temuan-kurang-bagus)
29. [Sisa Kerja Nyata](#29-sisa-kerja-nyata-per-27-sep-2026--bukan-dugaan)

---

## 1. Schema Changes

### `prisma/schema.prisma`

| Model | Field | Type | Notes |
|-------|-------|------|-------|
| `Parfum` | `price` | `Float?` | Harga dalam Rupiah |
| `Parfum` | `volume` | `Int?` | Volume dalam ml (50, 100, dll) |
| `Review` | `updatedAt` | `DateTime @updatedAt` | Untuk edit tracking |
| `Review` | `votes` | `HelpfulVote[]` | Relasi ke model baru |
| `User` | `bio` | `String?` | Bio singkat |
| `User` | `website` | `String?` | URL website/sosmed |
| `User` | `passwordHash` | `String?` | Hash bcrypt untuk login email/password |
| `User` | `helpfulVotes` | `HelpfulVote[]` | Relasi ke model baru |
| `HelpfulVote` | _(new model)_ | — | Tabel `helpful_votes` |
| `HelpfulVote` | `@@unique([userId, reviewId])` | — | Cegah vote ganda |

**Migration files:**
- `prisma/migrations/20260727000001_add_price_volume_helpful_vote/`
- `prisma/migrations/20260727000002_add_password_hash/`
- `prisma/migrations/20260726185708_drop_updatedat_default/` (auto-generated)

---

## 2. Price & Volume

### Display — Detail Page

`src/app/parfum/[slug]/page.tsx` — meta tags grid sekarang include `Harga (Rp 250.000)` dan `Volume (100 ml)` kalau ada datanya.

### Admin Form

`src/components/admin/ParfumForm.tsx` — dua input baru (`Harga` + `Volume`) di bawah Dupe Info. Tipe `number`, opsional.

### API Routes

`src/app/api/admin/parfum/route.ts` (POST) dan `src/app/api/admin/parfum/[id]/route.ts` (PATCH) — terima field `price` + `volume`, simpan sebagai `Float?` / `Int?`.

### Types

`src/lib/api-types.ts` — `ParfumDetailResponse` dan `ParfumListItem` sekarang punya `price?` + `volume?`.

---

## 3. Brand Detail Page

**File baru:** `src/app/brand/[slug]/page.tsx`

- Server component dengan `generateMetadata` + canonical URL
- Query brand by slug via Prisma, ambil semua parfum brand (order by rating desc)
- Render grid `ParfumCard` dengan `large={false}`
- Revalidate tiap 60 detik
- 404 kalau brand gak ditemukan

### Brand link di detail parfum

Brand name di `src/app/parfum/[slug]/page.tsx` sekarang jadi `<Link href="/brand/{brandSlug}">` (bukan plain text).

---

## 4. Brand Filter on /parfum

### Service Layer

`src/lib/parfum-service.ts` — `ParfumListParams` nambah field `brand?: string | null` dan `brandSlug?: string | null`. `getParfumListDb` nambah filter `where.brandId` / `where.brand.slug`.

### ParfumFilter Component

`src/components/parfum/ParfumFilter.tsx` — nambah dropdown brand (select) di samping dropdown sort. Props baru: `brands`, `activeBrand`, `onBrandChange`.

### ParfumBrowser

`src/components/parfum/ParfumBrowser.tsx` — baca `?brand=` dari URL, kirim ke API, handle brand change via URL push.

### Server Page

`src/app/parfum/page.tsx` — fetch `prisma.brand.findMany()` paralel dengan `getParfumListDb`, kirim ke `ParfumBrowser`.

### API Route

`src/app/api/parfum/route.ts` — forward `?brand=` ke `getParfumListDb`.

---

## 5. HelpfulVote Persistence

### API Route

**File baru:** `src/app/api/reviews/[id]/helpful/route.ts`

- `POST`: toggle helpful vote (upsert + delete pattern)
- Auth: wajib login (`session?.user`)
- Update `Review.helpful` count via `_count` setelah toggle
- Return `{ helpful: number }`

### ReviewSection Wiring

**File:** `src/components/parfum/detail/ReviewSection.tsx`

- Local state `helpfulClicked[]` dihapus, diganti API call
- `handleHelpfulClick`: POST ke `/api/reviews/{id}/helpful`, update count lokal
- Loading state `helpfulLoading: Set<string>` cegah double-click
- Kalau gak login, button disabled (gak ngapa-ngapain, `cursor-default`)

---

## 6. Review Edit / Delete

### API Routes

**File baru:** `src/app/api/reviews/[id]/route.ts`

- `PATCH`: edit review (text + rating opsional). Cuma author atau admin.
- `DELETE`: hapus review. Cuma author atau admin.

**File baru:** `src/app/api/admin/reviews/[id]/route.ts`

- `DELETE`: admin-only delete review.

### ReviewSection UI

**File:** `src/components/parfum/detail/ReviewSection.tsx`

- Edit button (Pencil icon dari lucide-react) — muncul untuk author atau admin
- Inline textarea + save/cancel saat edit mode
- Delete button (Trash icon) — confirm dulu via `window.confirm`, lalu DELETE API
- Validasi min 10 karakter client-side sebelum PATCH
- Optimistic removal dari list setelah delete

### Admin Review List

**File baru:** `src/app/admin/reviews/page.tsx`

- Server component, search by parfum name via `?q=`
- Table: parfum, user, rating, text preview, date, helpful count
- Delete button per row via existing `DeleteButton` component

### Nav

**File:** `src/app/admin/layout.tsx` — nambah link "Reviews" di nav.

---

## 7. Public User Profile

**File baru:** `src/app/user/[id]/page.tsx`

- Server component dengan `generateMetadata`
- Avatar (image fallback ke initial letter), name, bio, website, join date
- List review terbaru dengan link ke parfum, star rating, text preview
- 404 kalau user gak ditemukan

### Navbar Profile Link

**File:** `src/components/layout/Navbar.tsx` — link profile dari `/profile` → `/user/{session.user.id}`.

---

## 8. Admin Dashboard

**File baru:** `src/app/admin/page.tsx`

- 6 stat cards: Parfum, Brand, Artikel, Notes, Review, User
- Angka real-time dari `prisma.xxx.count()`
- 4 quick link: Tambah Parfum, Tambah Brand, Kelola Accords, Tambah Note

### Nav

**File:** `src/app/admin/layout.tsx` — nambah link "Dashboard" di posisi pertama.

---

## 9. Admin User Management

**File baru:** `src/app/admin/users/page.tsx`

- Server component, search by name/email via `?q=`
- Table: name (linked ke public profile), email, role badge, review count, join date
- **Tidak ada delete button** (keamanan)

### Nav

**File:** `src/app/admin/layout.tsx` — nambah link "Users" di nav.

---

## 10. SEO — Sitemap, Robots, Canonical

### Sitemap

**File baru:** `src/app/sitemap.ts`

- Static pages: `/`, `/parfum`, `/artikel`, `/koleksi`, `/komunitas`
- Dynamic: semua parfum, artikel, brand — query dari Prisma
- Priority, changeFrequency, lastModified sesuai tipe konten

### Robots

**File baru:** `src/app/robots.ts`

- Allow semua path kecuali `/admin/`
- Sitemap URL

### Canonical URLs

- `src/app/layout.tsx` — canonical root `https://www.fanaticfragrance.com`
- `src/app/parfum/[slug]/page.tsx` — canonical per parfum
- `src/app/brand/[slug]/page.tsx` — canonical per brand

---

## 11. Homepage Grid Fix

**File:** `src/app/page.tsx`

**Problem:** Parfum "Supremacy Not Only Intense" punya `large: true` di database. Tanpa override, card-nya dapet `col-span-2` dan ngebreak grid 4 kolom.

**Fix:** kasih `large={false}` di map ParfumCard homepage.

---

## 12. Registration (Email/Password)

### Auth.js Credentials Provider

**File:** `src/auth.ts`

- Nambah `Credentials` provider dari `next-auth/providers/credentials`
- `authorize()`: cari user by email, compare password hash via `bcrypt.compare`
- Return user object → Auth.js bikin database session

### API Route

**File baru:** `src/app/api/register/route.ts`

- Validasi: email, password min 6 char, confirm match
- Cek email unik
- Hash password via `bcrypt.hash(password, 12)`
- Create user di Prisma

### Register Page

**File baru:** `src/app/register/page.tsx`

- Client component dengan form: nama, email, password, konfirmasi password
- Validasi client-side
- Submit ke `/api/register`, redirect ke `/login` kalau sukses
- Link ke login

### Login Page Update

**File:** `src/app/login/page.tsx`

- `pages.signIn: "/login"` di auth.ts
- Form email/password via `LoginForm` component baru
- Separator "atau" antara email form dan Google button
- Link "Daftar" → `/register`

### LoginForm Component

**File baru:** `src/components/auth/LoginForm.tsx`

- Client component, `signIn("credentials", { email, password, redirect: false })`
- Error handling: "Email atau password salah"
- Loading state

---

## 13. Hero Section — Pilihan Editor Photo

**File:** `src/components/home/HeroSection.tsx`

SVG botol di floating card "Pilihan Editor" diganti dengan `<img src="/sce.webp">` — foto asli dari `public/sce.webp`.

---

## 14. Migration History & Errors

### Timeline

| Tanggal | Migration | Keterangan |
|---------|-----------|------------|
| 16 Jul | `20260716110953_init` | Schema awal |
| 17 Jul | `20260717111017_add_review_is_seed_data` | isSeedData flag |
| 21 Jul | `20260721054400_add_image_url` | Cloudinary imageUrl |
| 24 Jul | `20260724062911_add_performance_votes` | PerformanceVote model |
| 26 Jul | `20260726000001_add_note_image_url` | Note imageUrl |
| 27 Jul | `20260727000001_add_price_volume_helpful_vote` | **Manual** — price, volume, updatedAt, bio, website, helpful_votes |
| 27 Jul | `20260726185708_drop_updatedat_default` | **Auto-generated** — Prisma drop default updatedAt (gara-gara @updatedAt) |
| 27 Jul | `20260727000002_add_password_hash` | passwordHash untuk register |

### Errors & Resolusi

| Error | Cause | Fix |
|-------|-------|-----|
| `P3006` shadow DB `column "updatedAt" does not exist` | Auto-generated migration `20260726182813` punya timestamp LEBIH AWAL dari manual migration, padahal ngarah ke kolom yang dibuat manual migration. Shadow DB apply migrasi urut timestamp → fail. | Hapus migration auto-generated dari `_prisma_migrations` via `prisma db execute`, gabung SQL-nya ke migration manual, recreate dengan timestamp baru via `prisma migrate dev`. |
| `P3015` `Could not find migration file` | Directory `20260727000002_drop_updatedat_default/` kosong (artifact dari percobaan rename). | Hapus directory kosong. |
| Drift detected `passwordHash` | Kolom ditambah via `prisma db execute` langsung ke DB tanpa migration record. | Buat migration file `20260727000002_add_password_hash`, `prisma migrate resolve --applied`. |
| `invalid cloud_name dmvayzqal` | Cloud name di `.env` gak cocok dengan akun Cloudinary. | User fix manual. |
| Cloudinary upload `ETIMEDOUT` | Server gak bisa nyambung ke API Cloudinary (network/VPN? credential mismatch?). | — (belum resolved, upload via browser widget jalan). |

---

## 15. File Inventory

### New Files Created

| # | File | Kategori |
|---|------|----------|
| 1 | `src/app/brand/[slug]/page.tsx` | Brand detail |
| 2 | `src/app/api/reviews/[id]/helpful/route.ts` | HelpfulVote API |
| 3 | `src/app/api/reviews/[id]/route.ts` | Review edit/delete API |
| 4 | `src/app/api/admin/reviews/[id]/route.ts` | Admin review delete API |
| 5 | `src/app/admin/reviews/page.tsx` | Admin review list |
| 6 | `src/app/admin/page.tsx` | Admin dashboard |
| 7 | `src/app/admin/users/page.tsx` | Admin user management |
| 8 | `src/app/user/[id]/page.tsx` | Public user profile |
| 9 | `src/app/sitemap.ts` | SEO sitemap |
| 10 | `src/app/robots.ts` | SEO robots.txt |
| 11 | `src/app/api/register/route.ts` | Register API |
| 12 | `src/app/register/page.tsx` | Register page |
| 13 | `src/components/auth/LoginForm.tsx` | Login form client component |
| 14 | `src/lib/rate-limit.ts` | Rate limiter persisten di Postgres (IP + email basis) |
| 15 | `src/app/api/auth/forgot-password/route.ts` | Forgot password API + rate limit |
| 16 | `src/app/api/auth/reset-password/route.ts` | Reset password API + pw min 8 |

### Modified Files

| # | File | Perubahan |
|---|------|-----------|
| 1 | `prisma/schema.prisma` | +price, volume, updatedAt, bio, website, passwordHash, HelpfulVote model, helpfulVotes relasi |
| 2 | `src/lib/api-types.ts` | +price, volume, brandSlug ke ParfumListItem & ParfumDetailResponse |
| 3 | `src/lib/parfum-service.ts` | +brand, brandSlug filter; mapping price, volume, brandSlug |
| 4 | `src/app/parfum/[slug]/page.tsx` | +price/volume display, +brand link, +canonical URL |
| 5 | `src/app/parfum/page.tsx` | +brand fetch, +brand filter params |
| 6 | `src/app/page.tsx` | `large={false}` di ParfumCard |
| 7 | `src/app/api/parfum/route.ts` | +brand query param |
| 8 | `src/app/api/admin/parfum/route.ts` | +price, volume fields |
| 9 | `src/app/api/admin/parfum/[id]/route.ts` | +price, volume fields |
| 10 | `src/app/admin/parfum/[id]/page.tsx` | +price, volume initial form data |
| 11 | `src/components/admin/ParfumForm.tsx` | +price, volume inputs |
| 12 | `src/components/parfum/ParfumFilter.tsx` | +brand dropdown, +Link |
| 13 | `src/components/parfum/ParfumBrowser.tsx` | +brand filter state, fetching, URL management |
| 14 | `src/components/parfum/detail/ReviewSection.tsx` | +helpful API call, +edit/delete UI |
| 15 | `src/components/home/HeroSection.tsx` | +sce.webp image in floating card |
| 16 | `src/components/layout/Navbar.tsx` | profile link `/user/{id}` |
| 17 | `src/app/layout.tsx` | +canonical alternates |
| 18 | `src/app/admin/layout.tsx` | +Dashboard, Users, Reviews nav links |
| 19 | `src/auth.ts` | +Credentials provider, `pages.signIn: "/login"` |
| 20 | `src/app/login/page.tsx` | +email/password form, +register link |
| 21 | `next.config.ts` | +async headers() (security headers) |
| 22 | `src/auth.ts` | +rate limit email login, +refresh role tiap 5 menit, +lowercase email, JWT strategy |
| 23 | `src/app/api/register/route.ts` | +rate limit IP, +email regex+lowercase, +password min 8 |
| 24 | `src/app/api/auth/forgot-password/route.ts` | +rate limit IP, +lowercase email |
| 25 | `src/app/api/auth/reset-password/route.ts` | +password min 8 |
| 26 | `AGENTS.md` | Koreksi session strategy description |

### Deleted Files

| File | Keterangan |
|------|------------|
| `prisma/migrations/20260726182813_price_volume_brand_pages_helpful_votes_review_crud_user_profiles_admin_dashboard_seo/` | Migration auto-generated error, di-rollback via `prisma db execute` + merged ke manual migration |

### New Dependencies

| Package | Version | Untuk |
|---------|---------|-------|
| `bcryptjs` | ^2.4.3 | Hash password register |
| `@types/bcryptjs` | ^2.4.6 | Type definitions |

---

## 16. Security Hardening

### Task 1 — Rate Limiting
- **File baru:** `src/lib/rate-limit.ts` — rate limiter persisten di Postgres (model `RateLimitEntry`, IP + email basis)
- **Modified:** `src/app/api/register/route.ts` — rate limit 5 req/15menit per IP
- **Modified:** `src/app/api/auth/forgot-password/route.ts` — rate limit 5 req/15menit per IP
- **Modified:** `src/auth.ts` — rate limit 5 failed attempt/15menit per email di authorize() credentials

### Task 2 — Security Headers
- **Modified:** `next.config.ts` — async headers() dengan CSP, HSTS, XFO, X-Content-Type-Options, Referrer-Policy

### Task 3 — JWT Role Staleness
- **Modified:** `src/auth.ts` — pindah ke strategy JWT, re-fetch role dari DB tiap 5 menit di jwt() callback
- **Modified:** `AGENTS.md` — koreksi deskripsi session strategy

### Task 4 — Input Validation
- **Modified:** `src/app/api/register/route.ts` — email regex, lowercase normalize, password min 8
- **Modified:** `src/app/api/auth/forgot-password/route.ts` — lowercase email normalize
- **Modified:** `src/app/api/auth/reset-password/route.ts` — password min 8

## 17. Frontend Review Fixes

### Task 1 — Quick Fixes
- preload→priority (HeroSection), minLength sync (register), role="alert" (checkout, login, register), toast error (CollectionButton), komentar admin/layout.tsx (session strategy JWT)

### Task 2 — Image Optimization
- `<img>` → `next/image` di semua komponen customer-facing + preview admin (ParfumCard, ParfumGallery, ArtikelCard, NotesGrid, checkout/cart thumbnail, notes/artikel [slug] cover, avatar Navbar/ReviewComposer/ReviewSection/user/[id], form preview & tabel admin)
- `Logo.tsx` sengaja tetap `<img>` (lokal statis)
- Geist **TIDAK dihapus** — `font-sans` di `layout.tsx` memang memakainya (body font), plan sudah diverifikasi ulang saat eksekusi

### Task 3 — Cart Context
- **File baru:** `src/context/CartContext.tsx` (CartProvider + useCart, badge Navbar gak lagi stale)
- **Modified:** `providers.tsx`, `Navbar.tsx`, `AddToCartButton.tsx`, `cart/page.tsx` (refreshCart di updateQuantity/removeItem)

### Task 4 — Storefront Layout
- **File baru:** `src/app/(storefront)/layout.tsx` — Navbar/Footer konsolidasi
- 13 folder route + `page.tsx` dipindah ke route group (URL tidak berubah), Navbar/Footer dihapus dari 19 halaman
- `/login`, `/register`, `/admin`, `/kebijakan` tetap di luar grup

### Task 5 — proxy.ts Defense-in-Depth
- **File baru:** `src/proxy.ts` (di `src/`, konvensi Next 16 untuk src-layout) — matcher `/admin` & `/api/admin`, cek keberadaan cookie sesi (`authjs.session-token`), API → 401, halaman → redirect /login
- Cek role penuh tetap di `admin/layout.tsx` + `api/admin/**`
- `src/lib/require-admin.ts` (opsional) tidak dikerjakan — sengaja skip sesuai plan

### Task 6 — Validasi Checkout
- `recipient-phone`: pattern nomor HP Indonesia (`^(\+62|62|0)8[1-9][0-9]{6,10}$`)
- `postal-code`: pattern 5 digit angka

### Task 7 — A11y ConfirmDialog
- Focus trap (Tab/Shift+Tab loop), fokus dikembalikan ke tombol pemicu saat ditutup, Escape tetap jalan

### Task 8 (opsional) — Skeleton Per-Rute
- Tidak dikerjakan (opsional, kerjakan belakangan satu rute per commit)

---

## 18. Go-Live Fixes (Top 5 Prioritas Production Audit)

Detail lengkap + verifikasi di `.opencode/plans/go-live-fixes.md`.

### Task 1 — Dokumen sinkron dengan kode aktual
- AGENTS.md: stack Auth.js beta.32 + Credentials, file `instrumentation.ts` resmi (bukan `instrumen.ts` typo), proxy.ts CSP nonce + cookie-gate, migrations source-of-truth
- Schema header + README (versi, rate limiter Postgres) + PROGRESS disinkronkan

### Task 2 — RESEND_API_KEY hard-fail di production
- `src/lib/env.ts`: `REQUIRED_IN_PROD_HARD` — server menolak start kalau kosong
- `src/lib/email.ts`: `logFallback()` — production logger.error tanpa link, dev console.log
- `tests/unit/env.test.ts` (baru), dummy CI, `.env.example` wajib prod

### Task 3 — Kontras warna warning AA
- `--color-warning` light-mode `#D9B65C` → `#8A6A00` (4.66:1 terhadap surface, 5.07:1 putih); dark mode `#E3C97F` tetap

### Task 4 — E2E Playwright alur kritikal buyer
- `playwright.config.ts` + `tests/e2e/{global-setup,buyer-journey}.ts` (register → login → cart → checkout → review), script `test:e2e`, job CI `e2e`
- Key lessons: origin WAJIB `localhost` (guard blockCrossSiteDEV Next dev 403 chunk kalau `127.0.0.1`), cookie tidak persist antar test (login eksplisit per test)

### Task 5 — SEO dasar
- noindex 8 halaman (login/profile pakai metadata page; register/lupa-password/reset-password/cart/checkout/orders lewat layout.tsx)
- `notes/[slug]` masuk sitemap.ts; JSON-LD Product di PDP; robots.txt disallow `/api/`

---

## 19. Fase 3 — Midtrans Payment Gateway (Completed)

### Overview
POS non-cash payment gateway integration. Midtrans Snap API digunakan untuk MVP. POS cash tetap auto-PAID (tidak berubah). POS non-cash (Midtrans/QRIS/Transfer) → `PENDING_PAYMENT` + `expiresAt: 2 jam` + webhook verification.

### Schema Changes

**`prisma/schema.prisma`** — Tambah field ke model `Order`:
- `paymentMethod String?` — "cash" | "midtrans" | "qris" | "bank_transfer"
- `paymentTransactionId String?` — Transaction ID dari payment gateway
- `paymentStatus String?` — "pending", "capture", "settlement", "expire", "cancel", "deny"
- Index baru di `Parfum`: `@@index([name])`, `@@index([brandId])`, `@@index([price])`, `@@index([rating])`, `@@index([stock])`

**Migration baru:** `prisma/migrations/20260917000000_add_payment_fields_and_indexes/migration.sql`
- `CREATE INDEX` untuk 5 kolom `parfums`
- `ALTER TABLE "orders" ADD COLUMN` untuk 3 payment fields

### Service Layer

**File baru:** `src/lib/midtrans-service.ts`
- `createSnapToken(orderId, grossAmount, items, customerDetails)` — POST ke `https://api.sandbox.midtrans.com/v2/pay`, return Snap token + redirect URL
- `getTransactionStatus(orderId)` — GET status transaksi
- `verifySignature(orderId, statusCode, grossAmount, signatureKey)` — SHA512 HMAC verification
- `mapMidtransStatusToOrderStatus(midtransStatus)` — Mapping ke OrderStatus enum
- `isSandbox()`, `getBaseUrl()`, `getClientKey()` — Environment helpers

### API Routes

**File baru:** `src/app/api/payment/midtrans/route.ts`
- `POST /api/payment/midtrans` — Admin/kasir POST untuk membuat Snap transaction
- Validasi: order harus channel "POS" + status "PENDING_PAYMENT"
- Return: `{ snapToken, redirectUrl, orderId }`
- Update order dengan `paymentTransactionId` dan `paymentMethod: "midtrans"`

**File baru:** `src/app/api/webhook/midtrans/route.ts`
- `POST /api/webhook/midtrans` — Webhook handler dari Midtrans (no auth, signature verification)
- Verify signature SHA512 sebelum proses
- Idempotent — jangan proses ulang jika status sudah terminal (PAID/COMPLETED/CANCELLED)
- Map Midtrans status → OrderStatus via `transitionOrder()`
- Return 200 OK plain text (wajib, biar Midtrans tidak retry)

### Order Service Updates

**`src/lib/order-service.ts`:**
- `createOrder()` parameter: tambah `paymentMethod?: string` (dihapus dari signature, menggunakan `input.paymentMethod`)
- POS non-cash logic: `status: "PENDING_PAYMENT"`, `expiresAt: 2 jam`, `paymentStatus: "pending"`
- POS cash logic: `status: auto-PAID`, `expiresAt: null` (tidak berubah)
- Online: `PENDING_PAYMENT` + `expiresAt: 24 jam` (tidak berubah)
- `toOrderDetailResponse()` updated — include `paymentMethod`, `paymentTransactionId`, `paymentStatus`

### Validation Schema

**`src/lib/validation.ts`:**
- `createOrderSchema` tambah field: `paymentMethod: z.enum(["cash", "midtrans", "qris", "bank_transfer"]).optional().default("cash")`
- Super-refine: POS non-cash wajib `recipientPhone` (untuk follow-up)

### API Route Updates

**`src/app/api/orders/route.ts`:**
- POST logic: `if (channel === "POS" && paymentMethod === "cash")` → auto-PAID
- `else if (channel === "ONLINE" && email)` → kirim email confirmation
- POS non-cash → tetap `PENDING_PAYMENT`, tunggu webhook Midtrans

### Frontend Updates

**`src/components/cashier/PaymentMethodSelector.tsx`:**
- Semua metode tersedia: Cash, Midtrans, QRIS, Transfer Bank (semua `available: true`)
- Hapus "(soon)" labels dan disabled state

**`src/components/cashier/CheckoutForm.tsx` — Full rewrite:**
- Cash payment (existing) — langsung submit ke `/api/orders`
- Midtrans payment — POST ke `/api/payment/midtrans` → redirect ke Midtrans page → polling setiap 5 detik ke `/api/orders/${id}` → tampilkan confirmation saat PAID
- QRIS payment — display QR code area (placeholder untuk Fase 3 selanjutnya)
- Bank Transfer — display rekening instructions
- Validasi: HP wajib untuk non-cash POS
- State baru: `paymentPending`, `snapRedirectUrl`
- Polling interval cleanup via useEffect return

**`src/components/cashier/OrderConfirmation.tsx`:**
- Enable "Cetak Struk" button (link ke `/admin/kasir/receipt/${order.id}`)
- Tampilkan "Menunggu Pembayaran" badge untuk non-cash POS pending
- Tampilkan payment method info di confirmation
- Order ID + kembalian (cash) tetap ada

### Environment Variables

**`.env.example`** — Tambah:
```env
MIDTRANS_SERVER_KEY=""
MIDTRANS_CLIENT_KEY=""
NEXT_PUBLIC_MIDTRANS_IS_SANDBOX="true"
```

---

## 20. Fase 4 — Digital Receipt (Completed)

### Overview
Digital receipt untuk admin kasir. Format print-ready CSS dengan `@media print`. Tidak perlu library PDF tambahan.

### New File

**`src/app/admin/kasir/receipt/[orderId]/page.tsx`** (Server Component)
- `revalidate = 0` — data selalu fresh
- Fetch order via Prisma directly (server-side)
- Render: toko branding, order ID, date, payment method, transaction ID, items table, subtotal, total, status
- `@media print` CSS di `src/app/globals.css`:
  - `.no-print` → `display: none` (hide buttons during print)
  - `.receipt-container` → `width: 80mm`, centered, border, page-break-inside: avoid
  - `body` → white background, 12px font
- Print button di header (hide saat print)
- "Cetak Struk" enabled di `OrderConfirmation.tsx`

### Updated Files

**`src/app/globals.css`:**
- Tambah `@media print` block untuk receipt styling

---

## 21. Critical Security Fixes (Completed)

### Password Hash Exposure

**`src/app/api/admin/users/route.ts`:**
- `prisma.user.create({ data: { ... } })` → tambah `select: { id: true, name: true, email: true, role: true }`
- Mencegah `passwordHash` diekspos di API response

### Database Indexes

**`prisma/schema.prisma`:**
- 5 index baru di `Parfum` model: `name`, `brandId`, `price`, `rating`, `stock`
- Mencegah full table scan pada filter/sort operations

### addToCart() Race Condition Fix

**`src/lib/cart-service.ts`:**
- `addToCart()`: tambah check `if (existing.quantity >= effectiveMax) throw new Error()` sebelum update — mencegah menambah melebihi kapasitas
- `updateCartItemQuantity()`: tambah `if (capped < quantity) throw new Error()` — memberikan feedback yang jelas jika stok tidak cukup

---

## 22. Performance & Reliability Fixes (Completed)

### Wasteful Query Fix

**`src/lib/parfum-service.ts`:**
- `searchParfumsDb()`: hapus `prisma.parfum.findMany({ where })` pertama yang memuat ALL rows ke memory hanya untuk dibuang — hanya gunakan `count` saja

### CartContext Loading State Fix

**`src/context/CartContext.tsx`:**
- `refreshCart()` langsung memanggil `setLoading(false)` di `finally` meskipun early-return → `loading` never becomes `false` untuk unauthenticated users
- Fix: pindahkan `setLoading(false)` ke setiap branch (authenticated dan non-authenticated)
- Gunakan `cancelled` flag pada useEffect cleanup untuk prevent state update after unmount

### Session Configuration

**`src/auth.ts`:**
- Tambah `session.maxAge: 24 * 60 * 60` — limit JWT session lifetime to 24 hours (default was 30 days, exposing stolen tokens)

### Lint Clean

**`npm run lint`:** 0 errors, 0 warnings

---

## 23. Migration History & Errors

### Timeline (Updated)

| Tanggal | Migration | Keterangan |
|---------|-----------|------------|
| 16 Jul | `20260716110953_init` | Schema awal |
| ... | ... | ... |
| 3 Sep | `20260903120029_add_pos_channel_support` | `OrderChannel` enum (`ONLINE`, `POS`), `channel` + `processedByUserId` di orders |
| **17 Sep** | **`20260917000000_add_payment_fields_and_indexes`** | **Payment fields (`paymentMethod`, `paymentTransactionId`, `paymentStatus`) di `orders`. 5 index baru di `parfums` (`name`, `brandId`, `price`, `rating`, `stock`)** |
| 18 Sep | `20260918000000_add_parfum_weight_gram` | `Parfum.weightGram` Int NOT NULL DEFAULT 1000 + CHECK 1–50000 (3-phase deploy, rollback manual di header SQL) |
| 19 Sep | `20260919000000_add_order_item_weight_snapshot` | `OrderItem.weightGramsSnapshot` (nullable sementara, backfill dari Parfum) |
| 19 Sep | `20260919000000_add_rate_limit_buckets` | Tabel `rate_limit_buckets` (Postgres fallback rate limiter) |
| 19 Sep | `20260919000000_add_review_order_unique` | Unique review per order |
| 19 Sep | `20260919000000_backfill_session_version` | Backfill `User.sessionVersion` |
| 19 Sep | `20260919025804_add_idempotency_keys` | Tabel `idempotency_keys` (key PK, orderId unique, payloadHash) |
| 19 Sep | `20260919221826_add_payment_notification_log` | `PaymentLog` (`@@unique([orderId, midtransTransactionId, transactionStatus])`) |
| 20 Sep | `20260920000000_add_order_online_checkout_fields` | Field checkout online di orders (`courier/service/shippingCost/snapToken/snapTokenExpiry/...`) |
| 26 Sep | `20260926050401_add_idempotency_payload_hash` | Kolom `payloadHash` (key sama + payload beda → 409) |

---

## 24. File Inventory (Updated)

### New Files Created (Total 7 baru)

| # | File | Kategori |
|---|------|----------|
| 1 | `prisma/migrations/20260917000000_add_payment_fields_and_indexes/migration.sql` | Database migration |
| 2 | `src/lib/midtrans-service.ts` | Midtrans API client |
| 3 | `src/app/api/payment/midtrans/route.ts` | Snap token API endpoint |
| 4 | `src/app/api/webhook/midtrans/route.ts` | Payment gateway webhook handler |
| 5 | `src/app/admin/kasir/receipt/[orderId]/page.tsx` | Digital receipt page |

### Modified Files (Updated — sebelumnya sudah ada)

| # | File | Perubahan |
|---|------|-----------|
| 1 | `prisma/schema.prisma` | +`paymentMethod`, `paymentTransactionId`, `paymentStatus` di `Order`; 5 index baru di `Parfum` |
| 2 | `src/lib/order-service.ts` | `createOrder()` tambah payment method logic; `toOrderDetailResponse()` + payment fields; POS non-cash → PENDING_PAYMENT + 2hr expiry |
| 3 | `src/lib/validation.ts` | `createOrderSchema` +`paymentMethod` field; POS non-cash HP wajib |
| 4 | `src/lib/api-types.ts` | `OrderDetailResponse` + `paymentMethod`, `paymentTransactionId`, `paymentStatus` |
| 5 | `src/lib/parfum-service.ts` | Hapus `findMany` wasteful di `searchParfumsDb` |
| 6 | `src/lib/cart-service.ts` | `addToCart()` + quantity cap check; `updateCartItemQuantity()` + stock validation error |
| 7 | `src/app/api/admin/users/route.ts` | `passwordHash` select-only di create response |
| 8 | `src/auth.ts` | +`session.maxAge: 24 * 60 * 60` |
| 9 | `src/context/CartContext.tsx` | Fix loading state; cancelled flag; proper setState in effect |
| 10 | `src/app/api/orders/route.ts` | POS non-cash logic → PENDING_PAYMENT (bukan auto-PAID) |
| 11 | `src/app/globals.css` | +`@media print` untuk receipt styling |
| 12 | `src/components/cashier/PaymentMethodSelector.tsx` | Semua payment methods available (Midtrans, QRIS, Transfer) |
| 13 | `src/components/cashier/CheckoutForm.tsx` | Full rewrite — cash, Midtrans redirect, polling, QRIS/Transfer UI |
| 14 | `src/components/cashier/OrderConfirmation.tsx` | Cetak Struk enabled; pending payment badge; payment method display |
| 15 | `.env.example` | +`MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `NEXT_PUBLIC_MIDTRANS_IS_SANDBOX` |

### Updated Dependencies
- Tidak ada dependencies baru yang di-install — semua menggunakan built-in Node.js `crypto` module dan fetch API.

---

## 25. Verification Status (diperbarui 27 Sep 2026 — hasil run ulang asli, bukan klaim lama)

| Check | Status |
|-------|--------|
| `npm run lint` | ✅ 0 errors, 1 warning (`src/lib/rate-limit.ts:485` `'reset' defined but never used` — belum dibersihkan) |
| `npm run test:unit` | ✅ 32 files / 335 tests passed (3.12s) — angka lama "28 tests" sudah basi |
| `npm run test:integration` | ✅ 25 files / 196 tests passed (50.09s, DB `fhreiz_test` @ `localhost:5433`, 0 pending migrations) |
| `npm run build` | ✅ `EXIT_CODE=0`, `Compiled successfully`, `Generating static pages (59/59)` |
| `npx prisma migrate status` | ✅ `25 migrations found`, `Database schema is up to date!` — tidak ada pending |
| `npx tsc --noEmit` | ✅ No TypeScript errors |

---

## 26. Go-Live Assessment (Updated)

**Skor revisi: 8/10** (naik dari 6/10)

| Area | Status |
|------|--------|
| Security | ✅ Password hash exposure fixed, CSRF comprehensive, SQL injection safe |
| Core Commerce | ✅ Race condition fixes, idempotency working, atomic transactions |
| Payment Gateway | ✅ Midtrans Snap API integrated, webhook with signature verification |
| Receipt | ✅ Digital receipt with print support |
| Performance | ✅ Database indexes added, wasteful query removed, session timeout set |
| Remaining | POS non-cash expiry still requires testing with live Midtrans; RajaOngkir integration for POS delivery still pending |

---

## Notes

- `scripts/upload-sce.mjs` dan `scripts/upload-sce.ts` adalah file percobaan upload ke Cloudinary yang gagal (ETIMEDOUT). Bisa dihapus kalau gak dipakai.
- `public/sce.webp` — foto produk yang dipasang di HeroSection floating card.
- Untuk mengisi `price` dan `volume` parfum, perlu diinput manual via admin panel (`/admin/parfum/{id}`).
- HelpfulVote migration harus di-apply via `npx prisma migrate dev` sebelum fitur vote bekerja.
- **Fase 3 Midtrans:** Sandbox environment aktif. Server key & client key perlu diisi di `.env` sebelum go-live. Webhook URL harus di-set di Midtrans MAP: `https://yourdomain.com/api/webhook/midtrans`.
- **Fase 4 Receipt:** Print-ready CSS menggunakan `@media print` di `globals.css`. Tidak perlu library tambahan.
- **RajaOngkir untuk POS:** Saat ini POS menggunakan `shippingCost: 0`. Jika ke depan butuh ongkir untuk POS delivery, `shipping-service.ts` sudah siap dengan `calculateShippingCost()` dan `searchDestination()` — tinggal integrate ke `createOrder()`.
- **Integration tests** membutuhkan Docker container PostgreSQL di port 5433. Jalankan dengan `docker compose up -d` jika `.env.test` sudah di-set.

---

## 27. Sesi Verifikasi Independen 27 September 2026

Semua klaim "selesai" di bawah dicek ulang ke source + output command asli (bukan dari laporan agent sebelumnya).

### 27a. Checkout Online T1–T11 — semua ✅ terverifikasi selesai

File plan `PLAN-FINAL-online-checkout-integration.md` tidak ada di repo, jadi tiap task dicek ke source langsung:

| Task | Bukti (path:baris) |
|---|---|
| T1 Schema Order | `prisma/schema.prisma:542-627` — `paymentMethod:607`, `paymentTransactionId:608`, `paymentStatus:609`, `snapToken:613`, index `:623-625`; `HelpfulVote:399-409`, `PaymentLog` + `IdempotencyKey:604` |
| T2 `createOrder()` | `src/lib/order-service.ts:277-281` — ongkir server-side `:282-297` ("shippingCost dari client DIABAIKAN"), idempotency dedup `:302-326` |
| T3 `createSnapToken()` | `src/lib/midtrans-service.ts:138` + guard Σ item==gross `:151-158`; dipakai `src/app/api/payment/midtrans/route.ts:45` (POS) dan `src/app/api/payment/midtrans/checkout/route.ts:127` (online) |
| T4 Route checkout/orders | `src/app/api/orders/route.ts:138` `parseBody(createOrderSchema)` + `handleIdempotency:151`; `src/lib/validation.ts:22-78` Zod v4 murni |
| T5–T6 Proxy RajaOngkir | `src/app/api/shipping/search/route.ts:1-76`, `src/app/api/shipping/cost/route.ts:3,40` |
| T7 Checkout page | `src/app/(storefront)/checkout/page.tsx` (719 baris) — state destinasi/kurir/payment `:57-66`, search alamat debounced `:92-100`, `Idempotency-Key:70,80` |
| T8 Order detail (bug `<a href>`) | `src/app/(storefront)/orders/[id]/page.tsx:226-256` — `handlePayMidtrans()` pakai `fetch` POST + `Idempotency-Key:238-245`, **bukan `<a href>`**; polling 24x `:67-89,416-440` |
| T9 Email conditional | `src/app/api/orders/route.ts:215-229` (midtrans → webhook yang kirim); template `src/lib/email.ts:110-133` |
| T10 MD5→SHA512 | `src/lib/midtrans-service.ts:258` `crypto.createHash("sha512")` + `timingSafeEqual:263`; `grep md5 src/` → 0 hasil |
| T11 Testing e2e | `tests/e2e/` 9 file (buyer-journey, checkout, order-detail, webhook-midtrans, webhook-gross-amount, webhook-status-guard, guest-shipping, auth-error-paths, global-setup) |

### 27b. Klaim tambahan yang di-cross-check (belum pernah diverifikasi sebelumnya)

- **Cron `/api/cron/expire-orders` Bearer-only**: ✅ AKURAT. `src/app/api/cron/expire-orders/route.ts:103-123` — secret hanya via `Authorization: Bearer`, `x-cron-secret` ditolak 401, auth dicek sebelum query DB. Test: `tests/integration/cron-expire-orders.test.ts:45-77` (hilang/salah/500-tanpa-secret/x-cron-secret-ditolak/fail-closed).
- **Komentar migrasi weightGram** (`src/lib/order-service.ts:125-126`, "NOT NULL + DEFAULT 1000, migrasi 20260918"): ✅ AKURAT — `migration.sql` langkah 4 `SET NOT NULL` + `SET DEFAULT 1000`.
- **Komentar `parfum-service.ts:2`** ("SATU-SATUNYA tempat query Prisma buat data parfum"): ⚠️ OVERCLAIM RINGAN — 9 file lain query `prisma.parfum` langsung (admin CRUD, `review-service.ts`, `parfum-weight.ts`, `performance-votes/route.ts`). Benar untuk jalur katalog publik, salah secara harfiah.

### 27c. 7 commit sesi 26–27 Sep 2026 (sudah masuk `main`, working tree clean)

```
e6003ac docs: jelaskan asal-usul xlsx di header import-afnan.ts (QC manual di luar repo)
0962fec chore: hapus seed-data/parfum.ts (dummy 7-brand, sudah digantikan import-afnan.ts)
e91dfb8 chore: tambah docker-compose untuk Postgres dev lokal
7c31aef chore: hapus fitur komunitas (di luar scope SRS)
6e58e85 refactor(ui): Button kecil/toggle pakai button biasa + token danger
8ff11f4 feat(seed): Afnan-only — cabut seed parfum dummy, tambah import ke e2e setup
7866e7d fix(auth): role DB sebagai source of truth saat login Credentials
```

Catatan: `seed-data/parfum.ts` (911 baris dummy) dihapus setelah `grep` membuktikan tidak ada import tersisa (2 match komentar saja). File xlsx `AFNAN-batch-terverifikasi.xlsx` yang disebut di header `import-afnan.ts` tidak pernah ada di git (`git log --all --diff-filter=A -- "*.xlsx"` kosong) — dokumen kerja manual di luar repo; source of truth = `afnan-import-data.json` (31 `Terverifikasi` + 9 `Estimasi`).

---

## 28. Audit Kualitas Kode 27 September 2026 (hasil JUJUR — termasuk temuan kurang bagus)

Metode: `jscpd`, `depcheck`, `ts-prune`, `grep`, baca komentar 5 file `src/lib/` terbesar + cek konsistensi 5 API route + klasifikasi judul test. Angka asli, bukan kesan.

### Yang bersih ✅

| Cek | Hasil |
|---|---|
| Duplikasi (`jscpd`, min 30 baris) | **0 exact clones** di 67 file (`src/lib` + `src/app/api`) |
| `: any` di `src/` | **0** — termasuk `as any` juga 0 |
| `TODO`/`FIXME` di `src/` | **0** |
| `catch` kosong menelan error | **1** — `forgot-password/route.ts:53` `.catch(() => {})`, tapi **disengaja + terdokumentasi** (anti user-enumeration; lihat catatan minor di bawah) |
| `eslint-disable` | **2**, dua-duanya beralasan (`Logo.tsx` img lokal, `ThemeToggle.tsx` hydration guard) |
| Konsistensi error response API (5 route: cart, orders, shipping/cost, payment/midtrans, reviews) | **Konsisten** — semua `{ error: "pesan" }` + status code tepat (400/401/404/429/500/502); replay idempotency pakai status mapping; success `DELETE` cart 200 body kosong, `POST` review 201 |
| Test error/edge-case | **55 dari 57 file test** punya ≥1 case negatif; ±270 judul case negatif vs ±254 positif. Yang nol-negatif cuma 2 file kecil yang wajar (`setup-env-guard`, `seed-is-seed-data`) |
| `unknown` (50x di `src/`) | Semua legitimate (catch params, narrowing, `stableStringify`, fingerprint) — bukan `any` terselubung |

### Temuan kurang bagus ⚠️ (dead code & duplikasi kecil — belum diperbaiki, dicatat di §29)

1. **`src/hooks/index.ts` barrel mati** — re-export `useSystemTheme`/`useMediaQuery`, tidak ada satu pun import dari `@/hooks` di seluruh `src/` (ThemeToggle pakai `next-themes` langsung).
2. **4 getter mati di `src/lib/env.ts`** — `getRateLimitIpSalt:164`, `getTrustedProxyCount:168`, `getUpstashRedisUrl:172`, `getUpstashRedisToken:176` tidak dipakai di mana pun (digantikan versi berparameter di `rate-limit-key.ts:54` dan `get-client-ip.ts:34`; `getIdempotencySalt` satu-satunya yang hidup).
3. **Export tak terpakai**: `getCartCount` (`cart-service.ts:268`), `isImageUrl` + `todayIso` (`format.ts`), `POS_MAX_TOTAL` (`pos-service.ts`), `OrderListResponse` (`api-types.ts:173`) — ✅ selesai 28 Sep 2026, lihat commit `c22c6e5` (murni hapus 80 baris, unit 335 + integration 196 tetap hijau). Koreksi: `PosTotals` TIDAK ikut dihapus (dipakai signature `calculatePosTotals`); `AuthErrorCode` full union TIDAK dihapus (kontrak terdokumentasi di `docs/OBSERVABILITY.md §Auth Configuration Decision Tree` — penghapusan akan memutus rujukan docs).
4. **Duplikasi `noteCategories`** — ⚠️ klaim audit "versi seed-data mati" KELIRU: `prisma/seed-data/notes.ts` MASIH di-import `prisma/seed.ts:19` dan `prisma/seed-notes-only.ts:15` (cek ulang 28 Sep) → TIDAK dihapus, bukan dead code.
5. **`shadcn` di `dependencies`** — ⚠️ temuan audit BASI: cek ulang 28 Sep, `shadcn` sudah di `devDependencies` (`package.json:59`), tidak ada `import` dari `shadcn` di `src/` (cuma `$schema` di `components.json`) → tidak ada yang perlu dipindah, tanpa commit.
6. **Minor**: email reset-password yang gagal kirim (`resend.emails.send` throw) tidak tercatat di log mana pun — `.catch(() => {})` menelan transport error (rationale anti-enumeration tetap valid, tapi observabilitasnya nol).

---

## 29. Sisa Kerja Nyata (per 27 Sep 2026 — bukan dugaan; update eksekusi 28 Sep 2026)

1. ~~Bersihkan 3 sisa `fanaticfragrance.com`: `src/app/layout.tsx:28,45` + `src/app/(storefront)/parfum/[slug]/page.tsx:64`.~~ ✅ selesai 28 Sep 2026, lihat commit `13740e6` (ganti ke `NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"` mengikuti `getAppUrl()`; `grep fanaticfragrance src/` tinggal 1 match komentar penjelas).
2. Warning lint: `src/lib/rate-limit.ts:485` `'reset' defined but never used`. (belum dikerjakan — 1 baris, risiko nol)
3. ~~Dead code §28 temuan 1–4 (hooks barrel, getter env mati, export tak terpakai, duplikasi noteCategories) — hapus/konsolidasi.~~ ✅ selesai sebagian 28 Sep 2026, lihat commit `c22c6e5` (barrel `src/hooks/` + 4 getter env + `getCartCount`/`isImageUrl`/`todayIso`/`POS_MAX_TOTAL`/`OrderListResponse` dihapus; `PosTotals`, `AuthErrorCode`, `seed-data/notes.ts` DIPERTAHANKAN dengan alasan tercatat di §28).
4. ~~`shadcn` → pindahkan ke devDependencies;~~ tidak perlu (sudah di devDeps) — ✅ verifikasi 28 Sep, tanpa commit. Sisa: pertimbangkan observabilitas kegagalan kirim email reset (§28 temuan 6). (belum dikerjakan)
5. Overclaim komentar `parfum-service.ts:2` ("SATU-SATUNYA tempat query") — ✅ selesai 28 Sep 2026, lihat commit `bdbe868` (komentar sekarang daftar 14 file query langsung + larangan refactor diam-diam).
6. Baris duplikat `20260919000000_add_rate_limit_buckets` di tabel §14 — ✅ selesai 28 Sep 2026 (perbaikan masuk commit docs ini).
