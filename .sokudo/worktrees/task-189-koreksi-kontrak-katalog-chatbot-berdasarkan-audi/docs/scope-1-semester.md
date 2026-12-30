# Peta Scope 1 Semester — Fhreiz Fragrance

> Untuk tim Python (Nazril, Andrew) — kenali batas project sebelum tentukan scope chatbot. Dokumen ringkas, hanya merujuk kode yang ada di repo.

---

## 1. Arsitektur (1 paragraf)

Aplikasi adalah **monolith layered Next.js 16 (App Router) + Prisma 7 + PostgreSQL** dengan alur **routing → service layer → DB**: `src/app` (routing & API routes) memanggil fungsi di `src/lib/*-service.ts` (satu-satunya tempat query Prisma), lalu service mengakses DB lewat `src/lib/prisma.ts` (adapter `PrismaPg`, Prisma 7 tanpa `url` di `schema.prisma` — URL ada di `prisma.config.ts`). Halaman publik `revalidate = 0` tapi query di-cache pendek via `src/lib/cache.ts` + tag `"catalog"` dan di-invalidasi oleh `revalidateCatalog()` setiap mutasi. **Dual data sources (transisi)**: `src/data` statis sedang di-phase-out; sumber kanonis adalah service DB (`parfum-service`, `artikel-service`, dst.) — jangan tambah data statis baru.

---

## 2. Peta Folder (fokus chatbot)

| # | Path | Peran terkait chatbot |
|---|------|----------------------|
| 1 | `src/app/api/parfum/route.ts` + `src/app/api/parfum/[slug]/route.ts` | Endpoint read-only katalog (list + detail) — **boleh via HTTP** |
| 2 | `src/app/api/artikel/route.ts` + `src/app/api/artikel/[slug]/route.ts` | Endpoint read-only artikel (list + detail) — **boleh via HTTP** |
| 3 | `src/app/api/search/suggest/route.ts` | Endpoint read-only search parfum (`?q=`) — **boleh via HTTP** |
| 4 | `src/lib/parfum-service.ts` + `src/lib/artikel-service.ts` | Service layer kanonis (Prisma query katalog/artikel) — chatbot **tidak import langsung** |
| 5 | `src/lib/shipping-service.ts` + `src/lib/midtrans-service.ts` + `src/lib/order-service.ts` | Service transaksi/pembayaran — **area terlarang** (lihat §4) |
| 6 | `prisma/schema.prisma` + `prisma.config.ts` | Model DB (Parfum, Artikel, Brand, Note, Order, dll.) + adapter Prisma 7 |
| 7 | `src/components/parfum/` + `src/components/artikel/` + `src/components/layout/` | UI browser/detail (referensi bentuk data, bukan untuk diubah) |
| 8 | `tests/` + `prisma/migrations/` | Guard integrasi & migrasi DB — **jangan disentuh chatbot** |

> Semua path di atas ada di repo (cek `src/app/api/`, `src/lib/*-service.ts`, `prisma/schema.prisma`).

---

## 3. Modul yang Ada

| Modul | Status (1 baris) |
|-------|------------------|
| **Katalog parfum** (`Parfum`, `Brand`, `Note`, `AccordTag` di `prisma/schema.prisma`; `src/lib/parfum-service.ts`; `src/app/(storefront)/parfum`, `src/app/api/parfum`) | Live via DB — listing dengan filter brand/accord/gender/harga + sort + pagination, detail notes pyramid + review + performance vote. |
| **Artikel** (`Artikel`, `ArtikelContentBlock`; `src/lib/artikel-service.ts`; `src/app/(storefront)/artikel`, `src/app/api/artikel`) | Live via DB — listing tag/sort + detail block (paragraph/heading/callout), related artikel. |
| **Cart / Checkout** (`Cart`, `CartItem`; `src/lib/cart-service.ts`, `src/lib/order-service.ts`; `src/app/(storefront)/cart`, `src/app/(storefront)/checkout`, `src/app/api/cart`, `src/app/api/orders`) | Transaksi aktif — add-to-cart dengan guard stok + idempotency, `createOrder` atomik (FOR UPDATE + decrement bersyarat), cap 3 order PENDING per user. |
| **Payment Midtrans** (`Order.paymentTransactionId`, `PaymentLog`; `src/lib/midtrans-service.ts`; `src/app/api/payment/midtrans/*`, `src/app/api/webhook/midtrans/route.ts`) | Terintegrasi — Snap token + webhook `verifySignature` (SHA512 timingSafeEqual) + `mapMidtransStatusToOrderStatus` + verifikasi `gross_amount` server-side. |
| **Shipping** (`src/lib/shipping-service.ts`; `src/app/api/shipping/search`, `src/app/api/shipping/cost`) | RajaOngkir Komerce — `searchDestination` + `calculateShippingCost` (form-urlencoded, timeout 5s), ongkir diverifikasi fresh server-side saat checkout. |
| **Admin / POS** (`src/app/admin/*` — parfum, brands, accords, notes, artikel, orders, users, kasir ; `src/lib/pos-service.ts`) | CRUD admin + POS kasir (kalkulasi `calculatePosTotals` presisi sen BigInt, guard Decimal 12,2). |
| **Auth** (`User`, `Account`, `Session`; `src/auth.ts`, `src/proxy.ts`) | Auth.js v5 (Google OAuth + Credentials email/password, session JWT, refresh role ~5 menit, proxy cookie-gate `/admin`). |

---

## 4. Batas Eksplisit Chatbot

### BOLEH — read-only via HTTP (tanpa ubah transaksi)

| Area BOLEH | Endpoint / sumber | Alasan |
|------------|-------------------|--------|
| Katalog parfum | `GET /api/parfum` + `GET /api/parfum/[slug]` (via `getParfumListDb` / `getParfumDetailDb`) | Data publik tanpa side-effect, aman untuk rekomendasi & edukasi aroma. |
| Artikel | `GET /api/artikel` + `GET /api/artikel/[slug]` (via `getArtikelListDb` / `getArtikelDetailDb`) | Konten editorial publik, tidak mengubah state transaksi. |
| Search | `GET /api/search/suggest?q=` (via `searchParfumsDb`) | Pencarian nama/brand/note OR, read-only dan ter-batas 6–20 item. |

> Chatbot Python **hanya** memanggil endpoint di atas lewat HTTP (fetch), bukan import `src/lib/*-service.ts` langsung — kontrak ada di `docs/api-chatbot-contract.md` (lihat §5).

### DILARANG — jangan disentuh (risiko tinggi)

| Area DILARANG | Lokasi kode | Alasan (1 kalimat) |
|---------------|-------------|---------------------|
| **Payment / webhook signature** | `src/lib/midtrans-service.ts` (`verifySignature`, `mapMidtransStatusToOrderStatus`, `createSnapToken`) + `src/app/api/webhook/midtrans/route.ts` | Salah verifikasi `signature_key` SHA512 atau mapping status bisa bikin order lolos bayar palsu / double-charge. |
| **Order write** | `src/lib/order-service.ts` (`createOrder`, `transitionOrder`, `processMidtransNotification`) + `src/app/api/orders/route.ts` | Menulis order menyentuh stok atomik + idempotency + `OrderStatusHistory`; bug di sini = overselling atau stok hilang. |
| **Prisma schema & migrasi** | `prisma/schema.prisma`, `prisma.config.ts`, `prisma/migrations/` | Ubah model/migrasi tanpa koordinasi merusak migrasi deploy + `prisma generate` dan bisa bikin build `next build` gagal prerender. |
| **Tests & DB test** | `tests/` (Vitest unit/integration, Playwright e2e) + `prisma/seed.ts` | Integration test melakukan truncate DB test bersamaan; ubah test/seed tanpa paham guard `tests/setup-env.ts` bisa hapus data atau bikin CI flaky. |
| **Cart / stock / POS write & secrets** | `src/lib/cart-service.ts` (`addToCart`), `src/lib/stock-service.ts`, `src/lib/pos-service.ts`, `src/lib/env.ts`, `.env.example` | Menulis cart/stok/POS tanpa lock (`FOR UPDATE`) merusak konsistensi stok; menyentuh `env.ts`/secret berisiko bocor kredensial ke client (hanya nama variabel boleh di `.env.example`). |

> Kanban berisi 20+ tiket detail (shipping/checkout/polling) **bukan** acuan scope chatbot — peta ini yang menjadi pagar.

---

## 5. Cara Chatbot Terhubung

1. **Kontrak HTTP**: semua interaksi chatbot ↔ app lewat HTTP sesuai `docs/api-chatbot-contract.md` (base URL, endpoint yang diizinkan, format request/response, error shape `{ error: "pesan" }`). Jangan mengarang endpoint di luar kontrak — kalau butuh field baru, usulkan perubahan kontrak dulu.
2. **Service Python terpisah**: chatbot berjalan sebagai service Python (repo/layer terpisah), bukan edit `src/app` atau `src/lib` — app Next.js tetap menjadi source of truth data katalog.
3. **Read-only dulu**: fase awal hanya `GET` katalog/artikel/search; `POST` (mis. “tambah ke keranjang”) baru dipertimbangkan setelah kontrak disetujui dan guard auth/rate-limit dirancang.

---

## 6. Langkah Berikutnya untuk Tim

1. **Pelajari kontrak** — baca `docs/api-chatbot-contract.md` + coba `GET /api/parfum`, `/api/artikel`, `/api/search/suggest?q=rose` dari Python (`requests`/`httpx`) untuk paham shape `ParfumListItem` / `ArtikelListItem`.
2. **Petakan data yang sudah ada** — eksplor `prisma/schema.prisma` (model `Parfum`, `Note`, `AccordTag`, `Artikel`) dan `src/lib/parfum-service.ts` / `artikel-service.ts` untuk tahu field yang bisa dipakai chatbot (tanpa ubah schema).
3. **Usulkan scope workflow chatbot** — tulis 1–2 halaman proposal: (a) use-case yang didukung (mis. “rekomendasi parfum berdasar preferensi note/accord/budget”), (b) alur percakapan (intent → panggil endpoint mana → format jawaban), (c) batas yang dihormati (§4), lalu review bareng sebelum coding.

---

*Dokumen ini hanya peta scope — tidak mengubah kode, tidak menambah endpoint, tidak memuat secret. Konsistensi path diverifikasi terhadap repo per 2026-09-22.*
