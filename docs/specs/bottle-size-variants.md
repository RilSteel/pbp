# Kontrak fondasi varian ukuran botol

Tanggal koreksi: 23 Oktober 2026
Baseline koreksi: `3b9452157f6101e6530319ffb335eb6d8d7a8ed5`
Kandidat implementasi: TASK-413, setelah TASK-404 merged

Dokumen ini adalah mini-ADR dan handoff fondasi. Ia tidak membuka endpoint
pembuatan varian, tidak menjalankan migration, dan tidak menggantikan kontrak
tiket transaksi berikutnya.

## Sumber keputusan dan sejarah revisi

Sumber wajib yang dipakai:

- komentar penerimaan TASK-404: `f3cdc616-8b70-4433-b4c9-96967740a4cb`;
- laporan TASK-403 part 1: `6bdf2bbe-b8b1-4204-af1d-b5c1d2a99784`;
- laporan TASK-403 part 2: `a33d1e8d-969f-402a-8f4b-c27e263412c6`.

Riwayat revisi mini-ADR:

1. TASK-403 menetapkan ruang lingkup botol utuh untuk produk baru, kompatibilitas
   legacy, kebutuhan snapshot transaksi, dan guard concurrency.
2. TASK-404 menambahkan model `ParfumVariant`, tetapi merge menghapus selector
   compound cart/PO dan menutup identitas pada FK hidup + volume saja.
3. TASK-413 mengoreksi kontrak sebelum TASK-405: identitas eksplisit memakai
   `inventoryKind`, snapshot ID/volume/label immutable, kombinasi field dijaga
   SQL + validator, dan selector lama tetap menjadi staging contract.

## Keputusan final

Scope produk hanya botol utuh pada produk baru. Parfum legacy tidak di-backfill,
tidak diberi saldo varian buatan, dan tidak digabungkan. Harga, stok, dan berat
berada per ukuran pada `ParfumVariant`; parent legacy tetap menjadi sumber data
untuk baris legacy. `hasVariants` dan jalur creation tetap tertutup sampai
writer transaksi siap.

Setiap row cart, order item, stock ledger, dan purchase-order item memiliki:

- `inventoryKind`: `LEGACY` atau `VARIANT`;
- `variantId`: FK hidup nullable dengan `ON DELETE SET NULL`;
- `variantIdSnapshot`: ID immutable yang tetap ada setelah FK null;
- `variantVolumeMl`: volume immutable, bilangan bulat positif;
- `variantLabel`: label immutable dan non-blank.

Kombinasi valid:

- `LEGACY`: `variantId`, `variantIdSnapshot`, `variantVolumeMl`, dan
  `variantLabel` semuanya `NULL`;
- `VARIANT`: snapshot ID, volume, dan label wajib ada; `variantId` boleh null
  hanya untuk former variant setelah penghapusan katalog;
- bila `variantId` hidup, `variantIdSnapshot` wajib sama dengan FK hidup.

Parent ownership dan kecocokan volume terhadap parent/variant diverifikasi dalam
transaksi pada TASK-405/408. Constraint SQL tidak berpura-pura dapat melakukan
validasi lintas tabel tanpa writer transaction.

Stok awal wajib eksplisit. `0` sah; missing, `null`, blank, negatif,
fractional, dan overflow ditolak. Tidak ada default stok varian dan tidak ada
opening-balance backfill pada migration.

Ringkasan parent yang sudah diputuskan dan harus dipakai oleh tiket pemiliknya:

- `active` + `price IS NOT NULL` adalah himpunan summary;
- `price = MIN(price)` pada himpunan tersebut;
- `stock = SUM(stock)` pada himpunan tersebut;
- tersedia bila ada `stock > 0`;
- `stockAfter` adalah saldo unit identity yang baru dimutasi, bukan saldo parent.

Tidak ada fallback berat atau stok parent ketika variant identity sudah dipilih.

## Pemetaan 20 finding TASK-403

Status `IMPLEMENTED` berarti kontrak source/SQL/unit test sudah ditulis.
`DEFERRED` berarti pemilik tiket lanjutan wajib mengimplementasikan writer atau
runtime guard. `UNCHECKED` berarti runtime DB belum dijalankan oleh TASK-413.

| ID | Finding / kontrak final | Owner | Status / bukti |
|---|---|---|---|
| F01 | Scope hanya botol utuh produk baru | TASK-404 | IMPLEMENTED — `ParfumVariant`, ADR |
| F02 | Legacy tanpa backfill, merge, atau saldo buatan | TASK-413 / Database Manager | IMPLEMENTED source; runtime UNCHECKED |
| F03 | Parent legacy tidak menjadi summary varian pada fase fondasi | TASK-405 | DOCUMENTED / DEFERRED writer |
| F04 | Volume, harga, stok, berat milik ukuran | TASK-404 | IMPLEMENTED — schema + migration sebelumnya |
| F05 | Stok awal eksplisit; `0` valid; tanpa default | TASK-405 | IMPLEMENTED validator; create runtime DEFERRED |
| F06 | Harga nullable hanya untuk belum siap dijual | TASK-405 | IMPLEMENTED validator/schema |
| F07 | Volume/stock integer PostgreSQL dan berat 1–50000 | TASK-413 | IMPLEMENTED validator + CHECK |
| F08 | Summary active-priced/min/sum/any-stock | TASK-405 / TASK-408 | DOCUMENTED / DEFERRED |
| F09 | Discriminator mencegah former variant jatuh ke legacy | TASK-413 | IMPLEMENTED schema + SQL CHECK |
| F10 | ID variant snapshot immutable | TASK-413 | IMPLEMENTED SQL trigger + DTO |
| F11 | Volume snapshot immutable sejak create | TASK-413 | IMPLEMENTED SQL trigger + validator |
| F12 | Label snapshot immutable dan non-blank | TASK-413 | IMPLEMENTED SQL trigger + validator |
| F13 | Live FK nullable dengan snapshot tetap valid | TASK-408 | IMPLEMENTED contract; runtime UNCHECKED |
| F14 | Legacy/variant combination ditolak | TASK-413 | IMPLEMENTED SQL CHECK + unit test |
| F15 | Parent ownership divalidasi dalam transaksi | TASK-408 | DEFERRED — tidak diimplementasikan di sini |
| F16 | Lock owner row, parent IDs sorted, variant IDs sorted | TASK-405 | DOCUMENTED / DEFERRED |
| F17 | Cart writer ikut lock; fingerprint shipping/idempotency | TASK-405 | Selector staging restored; writer DEFERRED |
| F18 | Cancel transition menang sebelum restore; `stockAfter` per unit | TASK-405 | DOCUMENTED / DEFERRED |
| F19 | Receipt hash replay mismatch = 409; rollback guard-aware | TASK-405 / TASK-408 | DOCUMENTED / DEFERRED |
| F20 | Restore inactive boleh, missing variant tidak fallback; creation gate tertutup | TASK-405 / TASK-412 | DOCUMENTED; gate remains closed |

## Selector staging dan migration

Migration korektif `20261023010000_reconcile_bottle_variant_identity` tidak
menulis, menghapus, menggabungkan, atau membuat row varian. Ia:

1. membuat enum `inventory_kind` dan kolom snapshot pada empat tabel;
2. memasang CHECK untuk legacy/variant identity dan live FK snapshot;
3. memasang trigger database untuk mencegah perubahan snapshot setelah create;
4. menghapus partial index yang masuk terlalu dini;
5. mengembalikan unique compound index lama cart/PO agar selector Prisma
   `cartId_parfumId` dan `purchaseOrderId_parfumId` tetap tersedia pada staging.

### Precondition data dan fail-fast

Sebelum migration ini boleh mengubah struktur, empat tabel identity-bearing
harus memenuhi asumsi berikut: `cart_items`, `order_items`,
`purchase_order_items`, dan `stock_movements` hanya berisi row legacy, yaitu
setiap row memiliki `variantId IS NULL` dan `variantVolumeMl IS NULL`. Karena
kolom `inventoryKind`, `variantIdSnapshot`, dan `variantLabel` belum ada pada
tahap preflight, asumsi ini adalah bukti bahwa koreksi tidak perlu menebak
identitas atau melakukan backfill.

Migration menjalankan `DO` preflight sebelum `CREATE TYPE` dan `ALTER TABLE`.
Jika salah satu tabel menemukan row dengan `variantId` atau
`variantVolumeMl` non-null, migration abort dengan pesan yang menyebut nama
tabel dan jumlah row, tanpa perubahan struktural, merge, atau delete. Database
Manager harus mengaudit dan memutuskan row tersebut sebagai pekerjaan
terpisah; TASK-413 tidak memindahkan data. Row pada `parfum_variants` sendiri
tidak dihapus atau diubah oleh koreksi, tetapi keberadaannya tidak membuktikan
bahwa row histori sudah memiliki snapshot yang aman.

Pembuatan unique index lama juga merupakan precondition fail-fast: bila database
target sudah berisi duplicate key yang ditolak oleh index `(cartId, parfumId)`
atau `(purchaseOrderId, parfumId)`, migration berhenti pada pembuatan index dan
tidak melakukan merge atau penghapusan. Database Manager wajib menyelesaikan
audit row tersebut sebelum retry. TASK-406/409 memiliki hak untuk mengganti
uniqueness ini dengan partial index final dan membuka writer varian.

Urutan deployment:

1. review source SHA dan daftar migration tanpa menjalankan DB;
2. Database Manager memastikan migration TASK-404 sudah diterapkan atau
   menolak koreksi bila precondition chain tidak terpenuhi;
3. Database Manager menjalankan migration TASK-413 dalam transaksi deployment;
4. verifikasi read-only enum, CHECK, FK `SET NULL`, trigger, selector lama,
   `hasVariants = false` existing, dan tidak adanya backfill;
5. baru setelah TASK-405–412 diterima, pemilik feature boleh membuka writer.

Pada TASK-413 database runtime, `prisma migrate`/seed/SQL shell/integration DB
tidak dijalankan.

## Lock, lifecycle, idempotency, dan rollback handoff

Kontrak yang harus diikuti tiket lanjutan:

- lock owner row lebih dulu, lalu parent IDs terurut, lalu variant IDs terurut;
- semua cart writer memakai lock yang sama;
- cancel transition dimenangkan sebelum restore stok;
- fingerprint cart mencakup shipping dan idempotency;
- receipt dengan hash berbeda untuk key replay menghasilkan HTTP 409;
- restore inactive diperbolehkan jika identity snapshot lengkap;
- variant yang hilang tidak boleh fallback ke parent legacy;
- rollback setelah activation hanya memakai guard-aware version dan menghentikan
  seluruh writer varian terlebih dahulu;
- snapshot histori dipertahankan sebelum keputusan retensi/penghapusan;
- creation gate tetap tertutup pada TASK-413.

Rollback aplikasi sebelum writer varian aktif aman ke versi legacy karena row
existing tetap `LEGACY` dan tidak ada backfill. Rollback database setelah writer
aktif bukan `migrate down`: hentikan writer, arsipkan row varian dan snapshot,
periksa consumer, lalu lakukan rencana rollback Database Manager yang
mempertahankan histori. Tidak ada langkah rollback yang menghapus data secara
diam-diam.

## Handoff dan bukti verifikasi

File kontrak yang berubah:

- `prisma/schema.prisma` — enum, snapshot, constraint shape, selector staging;
- `prisma/migrations/20261023010000_reconcile_bottle_variant_identity/migration.sql`
  — koreksi aditif dan trigger immutable;
- `src/lib/api-types.ts` — active `CartResponse.items` discriminator union and
  snapshot DTOs;
- `src/lib/validations/variants.ts` — validator numeric dan identity parity;
- `src/lib/cart-service.ts` dan `tests/integration/cart-service.test.ts` —
  selector compound lama dipulihkan;
- `tests/unit/variants.test.ts` dan `tests/unit/variant-migration-contract.test.ts`
  — regression contract, bukan bukti runtime DB.

Bukti harus dicatat dengan exact SHA, diff, command, exit code, dan status:

- focused unit: `PASS` bila exit 0;
- lint terarah: `PASS` bila exit 0;
- typecheck: `PASS` hanya dengan generated client schema terkini;
- LSP diagnostics: `PASS` hanya untuk seluruh path source yang diminta;
- Prisma config/env presence: `PASS` hanya bila config valid dan env name
  tersedia tanpa mencetak secret; jika tool/env hilang, `UNCHECKED`;
- migration runtime, database constraint, dan integration DB: `UNCHECKED` pada
  TASK-413 karena hanya Database Manager yang boleh menjalankannya.

Penerimaan final tetap menunggu reviewer; dokumen ini bukan klaim acceptance.

### Bukti lokal TASK-413

Catatan evidence sebelumnya tidak membawa raw command output pada commit dan
tidak boleh dipakai sebagai dasar approval. Evidence di bawah hanya boleh
ditandai `PASS` bila command dijalankan ulang pada SHA kandidat ini dan output
aslinya tersedia; selain itu statusnya `UNVERIFIED` atau `UNCHECKED`.

SHA konteks sebelum perbaikan reviewer: `5ed03726bea85eeb6bb782ca8972f08a331e9782`.
Perbaikan reviewer dibandingkan terhadap SHA tersebut. SHA kandidat final
dilaporkan pada handoff agar dokumen tidak membuat referensi diri yang berubah
saat commit dibuat.

| Command | Exit | Status / hasil |
|---|---:|---|
| `npm run test:unit -- tests/unit/variants.test.ts tests/unit/variant-migration-contract.test.ts` | 0 | PASS — 2 files, 47 tests; Vite config warning only |
| `npm run test:unit` | 0 | PASS — 79 files, 1.260 tests; Vite config warning only |
| `npm run lint -- src/lib/api-types.ts src/lib/validations/variants.ts src/lib/cart-service.ts tests/unit/variants.test.ts tests/unit/variant-migration-contract.test.ts tests/integration/cart-service.test.ts` | 0 | PASS — no output |
| `npx --no-install tsc --noEmit` | 0 | PASS — no output; generated Prisma Client was refreshed offline first |
| `git diff --check` | 0 | PASS — no output |
| Prisma config/env presence check | 0 | PASS — `prisma.config.ts` and adapter pattern present; `DATABASE_URL`/`DIRECT_URL` absent in real env, names only reported |
| `npx --no-install prisma validate` without env | 1 | UNCHECKED — expected config error because `DATABASE_URL` is absent |
| synthetic-env `npx --no-install prisma validate` | 0 | PASS offline schema/config parse only; no target env or database proof |
| synthetic-env `npx --no-install prisma generate` | 0 | PASS offline generated client; no database connection |
| `lsp_diagnostics` pada seluruh path source/test yang diubah | — | UNCHECKED bila timeout; timeout bukan PASS |
| migration runtime / integration DB / seed / build | — | UNCHECKED — dilarang pada TASK-413 atau memerlukan Database Manager |

Tidak ada secret yang dicetak. Env sintetis hanya dipakai untuk validasi offline
Prisma dan tidak melakukan koneksi database.

#### Raw output yang ditangkap

```text
$ npm run test:unit -- tests/unit/variants.test.ts tests/unit/variant-migration-contract.test.ts
exit=0
Test Files  2 passed (2)
Tests       47 passed (47)

$ npm run test:unit
exit=0
Test Files  79 passed (79)
Tests       1260 passed (1260)

$ npm run lint -- src/lib/api-types.ts src/lib/validations/variants.ts src/lib/cart-service.ts tests/unit/variants.test.ts tests/unit/variant-migration-contract.test.ts tests/integration/cart-service.test.ts
exit=0

$ npx --no-install tsc --noEmit
exit=0

$ git diff --check
exit=0

$ npx --no-install prisma validate
exit=1
PrismaConfigEnvError: Cannot resolve environment variable: DATABASE_URL.

$ DATABASE_URL=postgres://offline.invalid:5432/fragrance DIRECT_URL=postgres://offline.invalid:5432/fragrance npx --no-install prisma validate
exit=0
Loaded Prisma config from prisma.config.ts.
The schema at prisma/schema.prisma is valid 🚀

$ DATABASE_URL=postgres://offline.invalid:5432/fragrance DIRECT_URL=postgres://offline.invalid:5432/fragrance npx --no-install prisma generate
exit=0
Generated Prisma Client (v7.8.0) offline.

$ lsp_diagnostics(paths=[six edited source/test paths])
diagnostics did not arrive in time for all six paths
```
