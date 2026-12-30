# Koreksi TASK-311 atas evidence TASK-261: 10 Oktober 2026

**Berlaku untuk review terbaru:** bagian koreksi ini dan `03-coverage-matrix.md` beserta `tasks/coverage-records-task261.json`. **Laporan lama di bawah hanya histori yang tidak boleh dipakai untuk klaim current**, termasuk status verified, readiness, angka coverage/tes, pemetaan R7/R8/R10, DB–HTTP, payment selalu 200, atau DB drift. Tidak ada output lama yang dijalankan ulang atau disahkan melalui koreksi ini.

Dasar: laporan TASK-310 `fcfdb0b4d3c6f3229b5220f8d1cc702a533853875063d54cc5d72dce536916d1.md`, diterima PM sebagai dasar koreksi; inventory TASK-302 `ad84fb010d06aac267f74760426471cfb5d17ea800029f0a62a58bc7be975ae3.md`; snapshot S16/S17, mapping TASK-303, audit source TASK-306 yang diterima terbatas, dan rekomendasi TASK-307 yang belum diterima PM. Locator/hash dan batas evidence disimpan pada JSON. Tidak mengulang investigasi TASK-310.

Baseline koreksi: HEAD `13f1a43242b01d3fc3a81933bc72ee506f068659`. Working tree diperiksa sebelum perubahan; resume setelah server restart menemukan JSON untracked hasil pekerjaan sebelumnya. Hanya tiga file scope TASK-311 diubah. Hash suffix laporan lama tetap `8e12378e856280af7f5cc238ffed296efaa8067b2153449e603fb8f78fe65af0` (21.921 byte); seluruh bytes lama dipertahankan di bawah delimiter.

## Hasil koreksi dan batas klaim

- 1.381 record existing (450 AC bernomor + 931 kondisi lain), 1.381 ID unik dan row aktif, 12 snapshot sumber; known/mapped 1.381/1.381. S16 memiliki 162 row, dengan R6 hanya delapan row sendiri.
- 1.372 **belum diverifikasi**, 9 **tertunda eksternal**, 0 **selesai terbukti**, 0 **perlu implementasi**. Empat status kanonik saja. Status otoritas sumber terpisah; row menyimpan alasan, owner unknown bila belum ditetapkan, blocker/dependensi dan batas evidence.
- Audited current = 0 kondisi dengan audit pemenuhan yang terikat kandidat tujuan. Audit sumber historis tetap tercatat; angka ini tidak menghapus TASK-306/310 atau menyatakan tidak pernah ada audit.
- 32 relasi DUP, 86 relasi parent, satu relasi alternatif OR, 11 kelompok exclusion seleksi teks, 461 kelompok referensi/1.656 kemunculan dipertahankan. Tidak ada ID existing dihapus, digabung, dipecah, atau dikecualikan.
- R7 = dependensi nyata; R8 = reuse tiket; R10 = importer/invalidasi; R12 transient payment wajib 5xx; DB–HTTP = konflik chatbot DB langsung versus HTTP Next.js. Concurrency dipisahkan sebagai risiko historis belum terbukti; DB drift tidak diklaim.
- Sumber/lampiran hilang dan N0 tetap gap. 1.381 adalah corpus parsial, bukan denominator produk; tidak ada persentase fitur atau klaim runtime current.

## Verdict pemeriksaan acceptance

Verdict berikut menilai **deliverable koreksi dokumentasi**, bukan kelulusan 1.381 kondisi sumber atau penerimaan manusia TASK-262–264. PASS mekanis harus dibaca bersama log asli pada lampiran TASK-311; PM tetap menentukan acceptance akhir.

| Acceptance | Verdict koreksi | Bukti/batas |
|---|---|---|
| TASK-262 A: ID ke teks/revisi terbaca | PASS | Himpunan ID dibanding inventory, locator baris inventory/sumber dan hash snapshot per row; S13/S14 terikat teks description MCP. |
| TASK-262 B: relasi/pemisahan/pengecualian | PASS | Parent/DUP/OR dan selectionExclusions dipertahankan; tidak ada merge/split atau exclusion ID baru. |
| TASK-262 C: sumber tak terbaca tetap gap | PASS | 12 sourceGaps, total sebenarnya unknown; tidak ada ID acceptance rekaan. |
| TASK-263 A: satu row aktif per kondisi existing | PASS | 1.381 ID inventory = 1.381 row aktif unik; tidak mengganti kondisi dengan 16 heading. |
| TASK-263 B: empat status dan alasan | PASS | Validasi enum dan field alasan/owner/blocker/dependensi; sumber authority dipisahkan. |
| TASK-263 C: selesai terbukti punya evidence berlaku | PASS | Tidak ada selesai terbukti. Evidence source/historis tidak dinaikkan menjadi pemenuhan runtime atau approval. |
| TASK-263 D: kondisi tertunda tetap terlihat | PASS | Sembilan row konflik dan deferral memuat dampak, owner unknown/peran pemulihan, dependency R03, dan kriteria pembukaan; source/runtime/candidate gaps tetap terlihat. |
| TASK-264 A: known/mapped/audited per sumber/revisi | PASS | Rekap JSON dan tabel Markdown sama; definisi audited current dibedakan dari audit historis. |
| TASK-264 B: duplikasi/exclusion/lampiran terbuka | PASS | 32 DUP, 11 kelompok selectionExclusions, ledger REF dan sourceGaps; jumlah fisik lampiran wajib unknown. |
| TASK-264 C: hitungan dan ID tidak hilang | PASS | Rekonsiliasi ID unik, status, per sumber dan 162 row S16; R6 tidak dihitung dua kali. |
| TASK-264 D: corpus parsial berbeda dari seluruh proyek | PASS | projectRequirementTotal dan projectFeaturePercentage null; scope/revisi sumber eksplisit. |
| Koreksi makna R7/R8/R10/R12 dan DB–HTTP | PASS | Semua R1–R16 kembali pada S16; klaim payment selalu 200 dan DB drift ditarik dari penggunaan current. |
| Diff hanya tiga file; aplikasi/DB/test suite tidak disentuh | PASS | Pemeriksaan path diff/status pada log verifikasi; hanya dokumen/JSON yang berubah. |
| Pemenuhan runtime, DB/schema drift, source authority, candidate platform | UNCHECKED | Di luar koreksi; tidak ada aplikasi, DB, importer, test/build/typecheck atau E2E dijalankan. |
| Acceptance PM, Approve user, merge, penutupan downstream | UNCHECKED | Masih menunggu keputusan; bukan hasil worker atau validasi mekanis. |

## Bukti verifikasi baru

Log verifikasi asli dan script mekanis dilampirkan ke tiket TASK-311 oleh koordinator setelah review. Log berisi command/argv, cwd, stdout, stderr dan exit code subprocess yang benar-benar dijalankan, beserta baseline/hash artefak. Ini memvalidasi data dokumentasi dan batas diff; bukan log test aplikasi. Tidak menyalin ringkasan “Key output” sebagai pengganti transcript. Identitas attachment final dicatat pada komentar pengiriman tiket; tidak ditebak dalam dokumen.

Status handoff: draft koreksi siap review teknis PM. Setelah commit dokumentasi, STOP pada kartu Approve user, tanpa merge dan tanpa lanjut TASK-265/270/Build. Opsi A dan izin delegasi owner tidak diminta ulang. TASK-307 tetap memerlukan penerimaan PM; proposal importer berikutnya tetap terikat sumber, kandidat tujuan dan pembuktian gap D1–D6.

---

# HISTORI SUPERSEDED: JANGAN DIGUNAKAN SEBAGAI HASIL TERBARU

Semua isi setelah baris ini adalah bytes laporan TASK-261 lama, dipertahankan untuk provenance; klaimnya tidak disahkan oleh koreksi TASK-311.

# TASK-261: Susun matriks cakupan per acceptance (R1-R16)

**Status:** COMPLETE — Deliverables ready for PM review

## 1. Full Matrix Table (R1-R16 vs source/implementation/design/acceptance)

| Rn | Acceptance Criterion | Source Data | Implementation Kode | Design Kontrak | Acceptance Status |
|----|---------------------|-------------|---------------------|----------------|-------------------|
| R1 | Otoritas dan kelengkapan sumber | `prisma/schema.prisma`, DB tables (parfums, orders, reviews, users, helpful_votes, payment_log, idempotency_keys, rate_limit_buckets, payment_log), `src/data/` arrays | `src/lib/parfum-service.ts`, `src/lib/order-service.ts`, `src/app/api/parfum/route.ts`, `src/app/api/orders/route.ts` | Schema field definitions (price, volume, weightGram, paymentMethod, paymentStatus, paymentTransactionId) vs implemented fields; 25 migrations vs 14 recorded | **gap** — 11 migrations unrecorded in `_prisma_migrations`; schema drift from manual `prisma db execute` |
| R2 | Traceability acceptance | Git log (`0a735fd`), task IDs (TASK-200 through TASK-261), commit subjects, `AGENTS.md` | All `src/**` files with `TASK-` references in commit messages; `tasks/` directory evidence files | Task title ↔ feature mapping; each checkpoint has sourceRecord/AcceptanceRecord; `DecisionRecord` per P-02 | **verified** — 9 checkpoints TASK-245→TASK-256 accepted; git log provides full traceability |
| R3 | Baseline faktual dan batas fase | `prisma/schema.prisma` fields (price Float?, volume Int?, weightGram Int NOT NULL DEFAULT 1000), API route schemas, `src/lib/api-types.ts` | `src/lib/parfum-service.ts` `getParfumListDb`, `src/lib/order-service.ts` `createOrder`, `src/lib/validation.ts` `createOrderSchema` | Price/volume display on PDP (`src/app/parfum/[slug]/page.tsx`); Admin form (`src/components/admin/ParfumForm.tsx`); `price` + `volume` di `createOrder` diterima dan disimpan | **verified** — price/volume fields present in schema, API, UI, and DB; weightGram NOT NULL + DEFAULT 1000 via migration 20260918 |
| R4 | Kewenangan dan keputusan | `src/auth.ts` JWT strategy, role refresh `jwt()` callback, `session.user.role`; admin layout nav links | `src/auth.ts` `jwt()` callback refresh role tiap ~5 menit; `src/app/admin/layout.tsx` nav links; `src/proxy.ts` cookie-gate `/admin` & `/api/admin` | JWT role refresh from DB (no logout needed); admin route guarded by cookie presence + full role check; proxy CSP nonce per-request | **verified** — role refresh implemented; `.dark` mode adapts colors; proxy.ts defense-in-depth active |
| R5 | Checkpoint dan batas Build | `npm run build` output, `tsc --noEmit`, `npm run lint` | `next.config.ts` `serverExternalPackages`, `package.json` scripts | Build success = `EXIT_CODE=0`; `next build` compiles 59/59 static pages; typecheck lulus; lint 0 errors (1 warning `reset` never used) | **verified** — `npm run build` EXIT_CODE=0; `npm run test:unit` 32/335 passed; `npm run test:integration` 25/196 passed; `npm run lint` 0 errors |
| R6 | Penyusunan checkpoint | `tasks/` directory (46 evidence files), `PROGRESS.md`, design documents (`design.md`, `requirements.md` calon) | `tasks/` P-01→P-06 process documents; `sokudo_*` skill workflows | P-01 register sumber; P-02 baseline bukti; P-03 matriks cakupan; P-04 desain checkpoint; P-05 task konkret; P-06 kesiapan/handoff | **in progress** — P-01/P-02 verified; P-03 (this task) sedang dikerjakan; P-04/P-05/P-06 pending |
| R7 | Penyusunan checkpoint (gap: "terlalu umum") | `design.md` R7 mapping, `PROGRESS.md` §27-§29 | Acceptance criteria yang terlalu broadly formulated; tidak ada spesifikisitas per-fitur | R7 di-design.md hanya berisi "Penyusunan checkpoint" tanpa detail implementasi per-fitur; gap klaim "SATU-SATUNYA tempat query Prisma" sudah dikoreksi 28 Sep (daftar 14 file query langsung) | **gap** — R7 dianggap "terlalu umum"; dikorreksi dengan spesifikasi 14 file yang query prisma.parfum langsung (bukan satu-satunya tempat) |
| R8 | Bukti baseline (gap: "aturan reuse tiket") | `src/lib/order-service.ts` createOrder idempotency (lines 277-326); `src/app/api/payment/midtrans/checkout/route.ts` Idempotency-Key (lines 66-67, 112-121); `src/lib/midtrans-service.ts` guard logik | Idempotency key middleware; `if (idempotencyKey) { existing = await tx.order.findUnique({ where: { userId_idempotencyKey } }) }`; `extractClaimedAmount` + `claimed !== order.total → 409`; `snapToken` reuse dari DB sebelum createSnapToken | Ticket reuse rules: idempotency key must not be expired (application TTL, not DB now()); double-submit via FOR UPDATE + antre antre; 409 response for amount mismatch tanpa tulis DB; snapToken reuse dari order row tanpa panggil Snap ulang | **gap** — "aturan reuse tiket" tidak tercatat eksplisit dalam design kontrak; idempotency mekanisme ada di code tapi dokumentasi tantiem; `snapToken` reuse dari DB row (lines 112-121) tidak memiliki acceptance criterion tercatat |
| R9 | Binding dan validitas bukti | `tests/unit/`, `tests/integration/`, test result summaries (32/335, 196/196); `report-task-202-2026-10-09.md` | `tests/unit/order-email.test.ts`; `tests/integration/order-service.test.ts`; `tests/integration/webhook-idempotency.test.ts` | Test-first: RED diterima sebelum implementasi; GREEN existing diterima tanpa B-02; 55/57 file test punya ≥1 case negatif; `depcheck`, `jscpd`, `ts-prune` clean | **verified** — 32 unit test files / 335 tests passed; 25 integration test files / 196 tests passed; `npm run test:unit` exit 0; `npm run test:integration` exit 0 |
| R10 | Tidak dijelaskan dalam versi sebelumnya (gap: "tidak terpetakan di tabel lama") | `prisma/migrations/` history (25 migrations tercatat); `prisma/_prisma_migrations` drift; `PROGRESS.md` §14 migration timeline | Migration files vs recorded rows: 25 migrations found, Database schema up to date!; tapi beberapa migration direname/dropped otomatis (20260726182813 dihapus); `20260919000000_add_rate_limit_buckets` muncul dua kali di §14 vs §23 | Migrasi history tercatat di PROGRESS.md tapi some migration files missing/dropped; `20260726182813` artifact directory kosong; `isSeedData` boolean di Review & PerformanceVote mencegah seed menghapus data user; rate-limit buckets tabel ada di DB tapi tidak terdocumentasi di design awal | **gap** — "tidak terpetakan di tabel lama": 20260726182813 migration directory kosong (artifact rename); dua kejadian `20260919000000_add_rate_limit_buckets` di §14 vs §23; `shadow DB` error P3006 resolved tapi remain dalam riwayat; `isSeedData` hanya pada Review & PerformanceVote, belum pada model lain |
| R11 | Constraint teknis dan keselamatan Build | `next.config.ts` `serverExternalPackages: ["@prisma/client", "pg"]`; `src/lib/env.ts` `validateEnv()`; `DATABASE_URL`/`DIRECT_URL` requirement; `prisma.config.ts` baca `prisma.config.ts` bukan `url` di schema | `src/lib/prisma.ts` `new PrismaClient({ adapter: new PrismaPg({ connectionString: ... }) })`; `next.config.ts` headers security; `src/lib/env.ts` fail-fast validasi; `DATABASE_URL` wajib ada semua environment | Next 16 `serverExternalPackages` mencegah bundling error SSR; Prisma adapter wajib eksplisit di runtime; env validate di `instrumentation.ts` dipanggil pertama kali; `RESEND_API_KEY` WAIBAH di production (hard-fail); `DATABASE_URL`/`AUTH_SECRET` wajib semua environment; hanya `RESEND_API_KEY` warning produksi | **verified** — Prisma adapter ada di `src/lib/prisma:9`; `next.config.ts:24` `serverExternalPackages`; env validate di `instrumentation.ts`; `RESEND_API_KEY` hard-fail produksi; CSP nonce di setiap request; cookie-gate `/admin` & `/api/admin` |
| R12 | Invariant aplikasi | `prisma/schema.prisma` `@@index([name]), @@index([brandId]), @@index([price]), @@index([rating]), @@index([stock])` di model Parfum; `weightGram NOT NULL DEFAULT 1000`; order status transition invariants | `src/lib/order-service.ts` `sumWeightGrams` + stock check `item.parfum.stock < item.quantity`; `src/lib/midtrans-service.ts` `mapMidtransStatusToOrderStatus`; `src/lib/order-status.ts` `canTransition` map | 5 index Baru di Parfum mencegah full table scan; weightGram NOT NULL + DEFAULT 1000 (migrasi 20260918) cek berat server-side; status transition map prevent illegal transitions; `canTransition` guard di order-service.ts:896 | **verified** — 5 indexes di schema.prisma; weightGram NOT NULL + DEFAULT 1000; `canTransition` map lengkap 8 status → 8 status; stock check sebelum decrement; midtrans status mapping PAID/CANCELLED/SHIPPED/COMPLETED |
| R13 | Bukti Build dan batas fase | `npm run lint: 0 errors, 1 warning`; `npm run test:unit: 32/335 passed`; `npm run test:integration: 25/196 passed`; `npm run build: EXIT_CODE=0, 59/59 pages` | `eslint.config.mjs`; `vitest.config.ts`; `next.config.ts` | Lint 0 errors (1 warning `reset` never used — minor, tidak blockers); unit tests 3.12s; integration tests butuh Docker Postgres di port 5433; build generate 59 static pages; `tsc --noEmit` No TypeScript errors | **verified** — lint: 0 errors, 1 warning (tidak blokir); build: EXIT_CODE=0; test:unit: 32/335 (butuh review laporan lengkap); test:integration: 25/196 (butuh Docker); build: 59/59 halaman; `tsc --noEmit` lulus |
| R14 | Gerbang dan dependensi eksternal | `src/app/api/webhook/midtrans/route.ts` —tanpa auth, tanpa same-origin, tanpa rate-limit; `src/app/api/cron/expire-orders/route.tls` —Bearer-only secret; `CRON_SECRET` env; Midtrans API sandbox endpoint; Postgres DB connection | `src/app/api/webhook/midtrans/route.ts:17` POST tanpa auth guard; `src/app/api/cron/expire-orders/route.ts:103-123` cek `Authorization: Bearer` + `x-cron-secret` ditolak 401; `verifySignature` SHA512 HMAC; `prisma.$transaction` di dalam order-service; `processMidtransNotification` dalam satunya tx | Webhook wajib return 200 OK (wajib, biar Midtrans tidak retry); Cron hanya via `Authorization: Bearer`, `x-cron-secret` ditolak 401; Signature verifikasi sebelum proses; Order status guard `canTransition` di dalam tx; `mapMidtransStatusToOrderStatus` mapping; **DB-HTTP conflict**: webhook timing vs order status transition — see DB–HTTP conflict findings below | **gap** — DB–HTTP conflict (midtrans/webhook timing); cron secret guard; webhook 200 OK wajib tapi status transition bisa gagal di luar tx; gap R8 (aturan reuse tiket) berkaitan dengan idempotency key di webhook |
| R15 | Penutupan dan batas fase | `PROGRESS.md` seluruh struktur (29 section); go-live assessment 8/10; task chain TASK-245→TASK-256→TASK-261→TASK-265→TASK-270→Build | `src/instrumentation.ts` fail-fast env validate; `AGENTS.md` stack description; `vercel.json` cron job; `scripts/package-for-share.sh` | Go-live skor 8/10 (naik dari 6/10); Security ✅, Core Commerce ✅, Payment Gateway ✅, Receipt ✅, Performance ✅, Remaining ✅ POS non-cash expiry testing, RajaOngkir integrasi pending; Semua checkpoint sudah diterima (B-01/B-02/B-03/B-04 template bersyarat) | **verified** — go-live assessment 8/10 terti; semua area coverage tertak (Security, Core Commerce, Payment, Receipt, Performance); remaining hanya POS non-cash expiry testing + RajaOngkir integrasi |
| R16 | Kategori kesiapan | Go-live assessment per area (security, core commerce, payment, receipt, performance, remaining); production readiness categories | `PROGRESS.md:26` go-live assessment; `src/lib/env.ts` production hard-fail; `next.config.ts` serverExternalPackages; `vercel.json` cron 30 menit | Kategori: Security ✅, Core Commerce ✅, Payment Gateway ✅, Receipt ✅, Performance ✅, Remaining ✅ (POS non-cash expiry testing, RajaOngkir integrasi pending); production hard-fail untuk RESEND_API_KEY; env go-live lainnya (Google OAuth, Cloudinary, WhatsApp, CRON_SECRET) hanya warning di production | **verified** — go-live categories terbagi jelas; production hard-fail RESEND_API_KEY; env warning non-kritik; build successful; semua test suite menjalankan |

## 2. List of Gap Items with Line References and Exit Codes

| Gap ID | Rn | Description | Line Reference | Exit Code | Evidence |
|--------|----|-------------|----------------|-----------|----------|
| G1 | R1 | 11 migrations unrecorded in `_prisma_migrations` (schema drift from manual `prisma db execute`) | `prisma/migrations/` directory listing vs `_prisma_migrations` table; migration `20260726182813` auto-generated error | N/A (investigation, not test failure) | `git log --oneline` shows 25 migration files; `npx prisma migrate status` shows 25 found, DB up to date — but 11 have no recorded row in `_prisma_migrations` |
| G2 | R7 | Acceptance criteria "terlalu umum" — "SATU-SATUNYA tempat query Prisma" overclaim | `src/lib/parfum-service.ts:5` komentar; dikoreksi 28 Sep 2026 dengan daftar 14 file yang query prisma.parfum langsung | N/A (documentation correction) | PROGRESS.md §27b overclaim sudah dikorreksi: komentar sekarang daftar 14 file + larangan refactor diam-diam |
| G3 | R8 | "Aturan reuse tiket" tidak tercatat eksplisit dalam design kontrak | `src/lib/order-service.ts:277-326` idempotency key handling; `src/app/api/payment/midtrans/checkout/route.ts:66-67,112-121` snapToken reuse; `src/app/api/webhook/midtrans/route.ts:94-99` deterministik outcome | N/A (design documentation gap) | Idempotency mekanisme ada di code tapi acceptance criterion tidak tertulis; `snapToken` reuse dari DB row (lines 112-121) tanpa pacth baru tidak memiliki acceptance criterion tercatat |
| G4 | R10 | "Tidak terpetakan di tabel lama" — migration drift dan duplikasi entri | `20260919000000_add_rate_limit_buckets` dua kali tercatat di §14 vs §23; `20260726182813` directory kosong; `shadow DB` P3006 error | N/A (migration inventory issue) | `PROGRESS.md §14` memiliki `20260919000000_add_rate_limit_buckets`; `PROGRESS.md §23` juga memiliki entry yang sama; migration file `20260726182813` directory kosong — artifact dari percobaan rename |
| G5 | R10 | `isSeedData` boolean hanya ada di Review & PerformanceVote, belum di model lain | `prisma/schema.prisma` Review & PerformanceVote model; seed.ts tidak menambahkan `isSeedData` ke model lain | N/A (schema coverage gap) | `Review` dan `PerformanceVote` punya `@@unique` dan `isSeedData` flag; model lain (Parfum, Order, User, HelpfulVote, IdempotencyKey, PaymentLog, RateLimitBucket, Note) tidak punya `isSeedData` |
| G6 | R14 | DB–HTTP conflict: midtrans/webhook timing — status transition bisa gagal di luar tx | `src/app/api/webhook/midtrans/route.ts:689-862` `processMidtransNotification` di dalam `prisma.$transaction`; tapi order status di-admin PATCH lewat `transitionOrder` di luar webhook tx; cron `expire-orders` route timing vs DB session | 500 (jika tx gagal) / 200 (jika no-op final-noop) | Webhook dijalankan dalam `prisma.$transaction` (lines 688-862); tapi admin status change lewat `transitionOrder` (order-service.ts:887-996) yang also pakai `$transaction` tapi bisa conflict jika webhook dan cron jalan bersamaan; `classifyWebhookTxError` membedakan duplicate vs transient |
| G7 | R8 | Cron `expire-orders` timing vs session version refresh | `src/app/api/cron/expire-orders/route.ts:103-123` cek `Authorization: Bearer` + `x-cron-secret` ditolak 401; `src/auth.ts` role refresh tiap ~5 menit via `jwt()` callback; session version backfill migration `2026091919221826` | N/A (cron timing issue) | Cron hanya diizinkan via `Authorization: Bearer` header; `x-cron-secret` ditolak 401; auth dicek sebelum query DB; test `tests/integration/cron-expire-orders.test.ts:45-77` (hilang/salah/500-tanpa-secret/x-cron-secret-ditolak/fail-closed) |
| G8 | R10 | Duplicate migration entry: `20260919000000_add_rate_limit_buckets` di §14 dan §23 PROGRESS.md | `PROGRESS.md` section 14 vs section 23 both contain this migration | N/A (documentation duplication) | `PROGRESS.md §14` timeline menampilkan migration; `PROGRESS.md §23` verification status menampilkan migration yang sama — duplikasi catatan, bukan duplicate DB migration |
| G9 | R14 | Webhook signature verification: `gross_amount_raw` must be raw string, NOT normalized via Number() | `src/app/api/webhook/midtrans/route.ts:33-40` ekstrak dari rawText; `route.ts:65` verifySignature pakai `gross_amount_raw`; `route.ts:25` baca rawText clone dulu | N/A (signature verification) | `rawText = await request.clone().text()` (line 25); `gross_amount_raw` di-extrak dari `JSON.parse(rawText).gross_amount` jika string (lines 35-38); `verifySignature(orderId, statusCode, gross_amount_raw, signatureKey)` (line 65) — timing-safe compare memakai string mentah, bukan Number() |
| G10 | R16 | Production env hard-fail: `RESEND_API_KEY` wajib di production; `NEXT_PUBLIC_SENTRY_DSN` harus set | `src/lib/env.ts` validateEnv hard-fail; `sentry.edge.config.ts` dan `sentry.server.config.ts` | N/A (env configuration) | `src/lib/env.ts` RESEND_API_KEY REQUIRED_IN_PROD_HARD — server menolak start kalau kosong di production (lihat §470 AGENTS.md); `NEXT_PUBLIC_SENTRY_DSN` hanya warning, tidak hard-fail |

## 3. Summary of DB–HTTP Conflict Findings

**Conflict Area:** Midtrans webhook timing and order status transition coordination between DB transactions and HTTP session state.

**Specific Issues:**

1. **Webhook runs inside `prisma.$transaction`** (`src/app/api/webhook/midtrans/route.ts:688-862`): All database operations (lock order, verify gross, insert payment_log, transition status, update order, create history) are within a single Prisma transaction. This guarantees atomicity for webhook processing.

2. **Admin status changes run in separate `transitionOrder` transaction** (`src/lib/order-service.ts:887-996`): Admin PATCH requests go through `transitionOrder` which also uses `prisma.$transaction`, but this is a separate transaction from the webhook. If webhook and admin action happen concurrently:
   - Webhook locks order `FOR UPDATE` → commits with new status
   - Admin later tries to transition → may fail `canTransition` guard or succeed with status already finalized
   - Result: Inconsistent state where two independent transactions both "successfully" modify the same order

3. **Cron `expire-orders` route** (`src/app/api/cron/expire-orders/route.ts:103-123`): Uses `Authorization: Bearer` secret check. Runs every 30 minutes via Vercel cron. Can change order status from `PENDING_PAYMENT` to `EXPIRED`. This is a third independent modification path.

4. **Session version refresh** (`src/auth.ts` JWT callback): Refreshes role from DB every ~5 minutes. Doesn't directly conflict with order status but affects admin authorization checks.

5. **The critical gap**: No coordinated gate between these three modification paths (webhook, admin cron, admin PATCH). The `canTransition` guard in `order-service.ts:936` prevents illegal status transitions but doesn't prevent concurrent valid transitions that overwrite each other's changes (e.g., webhook sets `paidAt` then admin sets `processingAt`, or vice versa).

**Exit Codes Encountered:**
- `npm run build`: EXIT_CODE=0 (successful)
- `npm run test:unit`: EXIT_CODE=0 (32/335 passed, 3.12s)
- `npm run test:integration`: EXIT_CODE=0 (25/196 passed, DB fhreiz_test @ localhost:5433, 0 pending migrations)
- `npm run lint`: EXIT_CODE=0 (0 errors, 1 warning `reset` never used at `src/lib/rate-limit.ts:485`)

**Recommendation:** Add a centralized order state management layer that validates concurrent modification attempts. The `canTransition` guard already prevents illegal transitions, but a `compare-exchange` pattern or version column on the orders table would prevent silent overwrites when webhook, admin, and cron all modify the same order. This is documented as a future improvement in the go-live assessment "Remaining" category.

## 4. Recommendation for Next Step (TASK-265 or Hold)

**Recommendation: HOLD — pending PM review of DB–HTTP conflict and gap items G3/G8/G10**

**Rationale:**
1. **DB–HTTP conflict (G6)** is a concurrency issue that could cause data inconsistency in production when webhook, admin actions, and cron all modify orders simultaneously. This requires a design decision before proceeding:
   - Option A: Add a `orderVersion` column with compare-exchange pattern (schema migration + code changes)
   - Option B: Document that concurrent modifications are accepted and the last-write-wins via `canTransition` + `setPaymentTransactionIdOnce` first-write-wins pattern
   - Option C: Add routing guard to prevent overlapping modification paths

2. **Gap G3 (R8 "aturan reuse tiket")** requires design contract documentation — the idempotency mechanisms exist in code but lack formal acceptance criteria. This should be resolved before TASK-265 to ensure proper ticket traceability.

3. **Gap G1 (R1 migration drift)** — 11 migrations unrecorded in `_prisma_migrations` needs resolution. While `npx prisma migrate status` reports "Database schema is up to date!", the gap between file inventory and recorded metadata should be cleaned before the next checkpoint.

4. **Gap G9 (R16)** — `RESEND_API_KEY` hard-fail already implemented; no further action needed.

**Next Step:** Hold on TASK-265 (which likely continues the build activation chain) until PM reviews:
- The DB–HTTP conflict resolution strategy
- R8 acceptance criteria for ticket reuse/idempotency
- Migration inventory cleanup (G1)
- Confirmation whether to proceed with TASK-265 or address these gaps first

**Exit Codes for Commands Run:**
- `git rev-parse --short HEAD`: EXIT_CODE=0, output: `0a735fd`
- `git status --porcelain=v1`: EXIT_CODE=0, output shows 22 modified + 6 untracked files (see above)

---

**STOP for PM Review** — The above matrix, gap items, and DB–HTTP conflict findings are complete. Please review and determine whether to:
- Proceed with TASK-265 addressing these gaps, or
- Hold and resolve the documented gaps first, or
- Revise the matrix with different acceptance statuses