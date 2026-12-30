# Requirements Document

## Introduction

Dokumen ini mendefinisikan persyaratan perbaikan bug alur transaksi Fhreiz Fragrance (Next.js 16 App Router monolith, Prisma 7 + PostgreSQL, Auth.js v5, Zod v4, Midtrans, RajaOngkir, Cloudinary). Ruang lingkup mencakup bug KRITIS, TINGGI, dan batch SEDANG/RENDAH yang dieksekusi berurutan dari prioritas tertinggi ke terendah melalui worker per tiket kanban. Setiap tiket bersifat diskrit satu domain agar dapat dikerjakan test-driven per tiket kanban, **kecuali Klaster Webhook (Req 4, 3, 5, 14, 15 + bagian webhook Req 2) yang menyentuh endpoint tunggal `POST /api/midtrans/webhook` (`src/lib/order-service.ts`, `src/app/api/midtrans/webhook/route.ts`) dan WAJIB dikerjakan sekuensial sesuai dependency graph di bawah (atau digabung jadi satu tiket webhook) — klaim isolasi penuh untuk kelima requirement tersebut tidak berlaku.**

Setiap fix wajib mengikuti konvensi project: service layer di `src/lib/` dengan custom error class per domain + exported async function, `parseBody()` + Zod dengan param `error` (Zod v4, bukan `errorMap`/`required_error`/`invalid_type_error`) di API routes, pola query-string project sendiri untuk GET, response error konsisten `{error}`, status code sesuai jenis error (400 validasi, 401/403 auth/otorisasi, 409 konflik, 422 expired/unprocessable, 429 rate-limit, 500 unexpected), guard `auth()`/`sameOriginGuard`/rate-limit sesuai level sensitivitas endpoint, tanpa efek samping top-level module, komentar Bahasa Indonesia berisi ALASAN bisnis/teknis, kalkulasi server-side (JANGAN percaya harga/ongkir/stok dari client), dan klaim "sudah jalan/aman" wajib disertai command+output asli. **Klaim tanpa output + tanpa artifact CI = unverified (lihat Req 21 AC1: bukti sah = log PR DAN artifact CI hijau, keduanya wajib).**

### Klaster Webhook — Dependency Graph (mengikat Req 2, 3, 4, 5, 14, 15)

Kelima requirement webhook menyentuh file dan endpoint yang sama sehingga tidak dapat dikerjakan/dites isolasi berurutan tanpa konflik merge. Urutan sekuensial wajib (atau satu tiket gabungan):

`15 (signature timing-safe) → 4 (verifikasi gross_amount) → 3 (guard transisi status) → 5 (pemetaan paymentTransactionId) → 14 (atomicitas transaksi)`

Tiket 15 HARUS hijau dulu sebelum 4 dapat dites (4 mensyaratkan signature valid), 4 sebelum 3 (jangan transisikan notifikasi nominal palsu), 3 sebelum 5/14 (jangan tulis referensi/stok untuk transisi ilegal). Req 2 bagian webhook (idempotensi notifikasi duplikat) dikerjakan bersama Req 14, bukan sebagai tiket checkout terpisah — dengan pembagian sumber kebenaran yang terkunci: **idempotensi checkout = tabel `idempotencyKeys` (Req 2); idempotensi webhook = constraint rangkap-tiga Req 14. Tabel `idempotencyKeys` DILARANG dipakai untuk webhook.**

### Threshold Rate-Limit Konkret (mengikat Req 9, 10, 19, 21 — auditable di test)

Angka berikut mengikat implementasi dan test regresi; menyebut `rateLimitStrict`/`rate-limit publik` tanpa angka tidak sah:

1. `POST /api/shipping/cost` (publik, Req 1/19): `10 req/menit/IP` → lewat batas `429 {error}`.
2. `POST /api/orders/checkout` (authed, Req 2): `30 req/menit/IP` (key per IP + user bila sesi ada) → `429 {error}`.
3. `POST /api/pos/snap-token` (Req 10, strict): `10 req/menit per IP+user` (`rateLimitStrict`) → `429 {error}`.
4. Review (Req 9): `5 review/jam per user` → `429 {error}` (dipertahankan).
5. `POST /api/midtrans/webhook`: TIDAK di-rate-limit per IP (IP Midtrans dinamis; proteksi via signature Req 15). Rate-limit IP yang salah sasaran DILARANG memblokir retry Midtrans.
6. `GET/POST /api/cron/expire-orders` (Req 17): `CRON_SECRET` hilang/salah → `401 {error}` (bukan 400/403). Test regresi WAJIB mengassert kasus secret hilang vs salah vs benar.

### Matriks Retry Terpusat (mengikat Req 1, 3, 4, 14)

Matriks ini adalah satu-satunya acuan retry dan mengalahkan interpretasi lokal tiap requirement:

1. Konteks webhook Midtrans → server: `200` = no-retry (termasuk penolakan validasi/transisi ilegal: tetap `200 {error}` + log, tanpa mutasi), `5xx` = retry (hanya untuk kegagalan transient/DB). Webhook TIDAK PERNAH mengembalikan `4xx` ke Midtrans karena Midtrans me-retry respons non-`200`.
2. Konteks client → server (checkout, POS, cart, review, cancel user): `4xx` (`400/401/403/409/422/429`) = no-retry dengan body `{error}`, `5xx` = retry oleh client.
3. Kegagalan integrasi outbound sinkron sebelum commit dibedakan kategorinya: (a) error validasi destinasi/parameter — upstream `4xx` / `invalid destination` dari RajaOngkir, ATAU respons `200 OK` dengan `status.code != 200` / `costs` kosong/hilang ala RajaOngkir (Req 1 AC3(c)) → `400 {error}` tanpa buat order, no-retry otomatis (client harus perbaiki destinasi dulu); (b) kegagalan transient — timeout/jaringan/upstream `5xx` → `500 {error}` tanpa buat order agar client retry. Kegagalan tulis DB di webhook = `500 {error}` + rollback agar Midtrans retry (Req 14). Penolakan bisnis deterministik di webhook (signature palsu, nominal mismatch, transisi ilegal, duplikat idempoten) = `200 {error}` no-mutate agar TIDAK retry (Req 3, 4, 14).

### Requirement 1: Kalkulasi Ongkir Server-Side

**User Story:** As a pembeli, I want ongkir dihitung ulang di server dari RajaOngkir, so that total bayar tidak bisa dimanipulasi dari client.

#### Acceptance Criteria

1. WHEN checkout/shipping-cost diminta THEN sistem SHALL memanggil `service/calculateShipping({ originId, destinationProvinceId, destinationCityId, destinationDistrictId, weightGrams, courier })` via `POST /api/shipping/cost`, dengan `courier: z.enum(["jne", "pos", "tiki"], { error: "..." })` (exhaustive untuk fase ini, lowercase, case-sensitive) dan seluruh field divalidasi `parseBody()` + Zod v4 param `error`. `weightGrams` SHALL dihitung server dengan formula terkunci `weightGrams = Σ(item.weightGrams_DB * item.qty)` — perkalian qty per item WAJIB (berat satuan saja DILARANG karena menyebabkan under-charge ongkir) — bukan dari nilai client. **Fallback berat terkunci (anti-`NaN`/under-charge): IF ada item dengan `weightGrams_DB IS NULL OR weightGrams_DB <= 0` (produk lama belum backfill) THEN sistem SHALL menolak `400 { error: "berat produk belum terisi" }` tanpa memanggil RajaOngkir; fallback diam-diam ke `0`/default DILARANG.** Klausa extensibility kurir: enum di atas mengunci fase ini; kurir tambahan (jnt, sicepat, wahana, dsb.) HANYA via perubahan enum + audit exhaustive Req 22 AC3; nilai kurir di luar enum → `400 {error}`.
2. WHEN order/checkout request diterima dengan field `shippingCost`/`total` dari client THEN sistem SHALL mengabaikan nilai tersebut dan menghitung `total = subtotal + shippingServer` di `src/lib/order-service.ts` sebelum commit ke DB. IF nilai client berbeda THEN sistem SHALL memakai nilai server dan mengembalikan total final server.
3. WHEN integrasi RajaOngkir dipanggil saat checkout THEN sistem SHALL membedakan tiga kategori gagal: (a) IF upstream mengembalikan `4xx` / `invalid destination` / parameter destinasi tidak valid THEN `400 {error}` tanpa membuat order, no-retry otomatis; (b) IF timeout/jaringan/upstream `5xx` THEN `500 {error}` tanpa membuat order agar client retry sesuai matriks retry terpusat; **(c) IF upstream mengembalikan `200 OK` tetapi `status.code != 200` ala RajaOngkir ATAU field `costs` kosong/hilang (`costs: []`/`null`/absent) THEN perlakukan SAMA dengan (a): `400 {error}` `invalid destination` tanpa membuat order, no-retry otomatis. Memperlakukan `200`-empty sebagai sukses dan membuat order dengan `shipping=0` DILARANG.** Menyamakan kategori validasi dan transient menjadi satu status DILARANG.
4. WHEN destinasi RajaOngkir dipilih THEN sistem SHALL menyimpan dan menampilkan `labelLengkap` RajaOngkir karena nama `city` saja ambigu Kota/Kabupaten dan antar-provinsi (mis. `Kota Surabaya` vs `Kab. Surabaya`, `Kota Surabaya, Jawa Timur` vs homonim lintas provinsi) dan berisiko salah ongkir. Definisi terkunci: `labelLengkap = provinceName + cityName + districtName` beserta ID-nya (`destinationProvinceId`, `destinationCityId`/`districtId`). Penyimpanan DB terkunci: tabel `Order` SHALL memiliki kolom `destinationLabel TEXT` (label lengkap siap tampil) + `destinationProvinceId STRING` + `destinationCityId STRING` + `destinationDistrictId STRING NULLABLE`; menyimpan hanya `cityId`/`districtId` tanpa `provinceId`, atau hanya ID tanpa `destinationLabel`, DILARANG.

### Requirement 2: Idempotensi Checkout Aman

**User Story:** As a pembeli dengan koneksi tidak stabil, I want retry checkout yang aman, so that klik ganda tidak membuat order duplikat dan retry yang valid tidak ditolak permanen.

#### Acceptance Criteria

1. WHEN checkout diproses THEN sistem SHALL memakai tabel `idempotencyKeys(key UNIQUE, userId STRING NULLABLE, status: PENDING/COMPLETED, orderId NULLABLE, expiresAt)` dengan compare-and-swap dalam `prisma.$transaction(async (tx) => {...})` (interactive, bukan batch array). Aturan terkunci: `TTL = 24 jam` (`expiresAt = createdAt + 24 jam`); kunci terikat ke pemilik: kolom `userId` diisi dari sesi (`NULL` untuk guest + kolom IP-hash opsional bila desain guest dipakai) dan retry dengan `key` sama tetapi pemilik berbeda SHALL ditolak `409 { error: "idempotency key owned by another user" }` (anti-enumerasi/collision antar-user; `UUID v4` global unik saja tidak cukup). **Validasi format terkunci: `Idempotency-Key` WAJIB `UUID v4` (validasi Zod/regex server); `key="abc"` atau format non-UUID → `400 {error}` tanpa menyentuh DB.** Penguncian baris: Prisma Client tidak mengekspos `FOR UPDATE` via API typed — klaim `SELECT ... FOR UPDATE` via API typed TIDAK SAH; implementasi WAJIB memakai `tx.$queryRaw\`SELECT ... FOR UPDATE\`` bila row-lock dibutuhkan, selebihnya mengandalkan atomicitas constraint `UNIQUE(key)` + compare-and-swap. Klasifikasi retry terkunci: `retryable` = `500/502/timeout`/jaringan ATAU kunci `PENDING` dengan `orderId IS NULL` (belum COMMITTED — crash sebelum commit dan retry valid KEDUANYA retryable dengan semantik sama: caller boleh melanjutkan klaim via `UPDATE ... WHERE status=PENDING AND orderId IS NULL` dalam transaksi yang sama; tidak ada status keempat yang membedakan keduanya); `non-retryable` = `400` validasi, `409` completed/milik-orang-lain, `422` expired. Server SHALL NOT meregenerate/memperbarui kunci milik client tanpa sepengetahuan client. **Header WAJIB untuk semua checkout: setiap `POST /api/orders/checkout` WAJIB mengirim `Idempotency-Key: UUID v4`; request TANPA header atau format invalid → `400 { error: "Idempotency-Key UUID v4 required" }` tanpa membuat order. Mode "tanpa header proses biasa tanpa proteksi klik-ganda" DILARANG karena checkout tanpa proteksi justru paling berisiko (guest/double-click/unstable) dan `auth()` + rate-limit saja tidak mencegah duplikat.** Kunci kedaluwarsa SHALL dibersihkan job periodik (`DELETE WHERE expiresAt < NOW()`, minimal harian) sehingga `PENDING` yatim mengunci maksimal 24 jam, tidak selamanya.
2. WHEN request duplikat dengan kunci yang masih valid tiba bersamaan THEN sistem SHALL mengembalikan hasil order yang sama tanpa insert kedua (satu transaksi bermutasi, sisanya no-op aman: `PENDING` + `orderId NOT NULL` → kembalikan order existing; `PENDING` + `orderId IS NULL` + pemilik sama → lanjutkan klaim dalam transaksi yang sama di bawah row-lock).
3. WHEN kunci sudah dipakai order final THEN sistem SHALL menolak dengan `409 { error: "idempotency key already used for completed order" }`. WHEN kunci kedaluwarsa THEN sistem SHALL menolak dengan `422 { error: "key expired, generate new key" }` agar client tahu harus generate ulang, bukan `400/409/410` generik.

### Requirement 3: Guard Transisi Status Webhook (SHIPPED Final)

**User Story:** As a admin/ops, I want order SHIPPED tidak bisa dibatalkan webhook, so that barang yang sudah dikirim tidak berstatus CANCELLED yang menyesatkan.

#### Acceptance Criteria

1. WHEN webhook memvalidasi transisi THEN sistem SHALL memakai enum exhaustive sesuai Prisma `OrderStatus` (`PENDING, PAID, SHIPPED, COMPLETED, CANCELLED, EXPIRED, FAILED`) dan matriks `7×7` lengkap berikut (`L` = legal bermutasi, `S` = self-transition = idempoten no-op `200` tanpa mutasi, `X` = ilegal = tolak tanpa mutasi). Semua sel `X` SHALL ditolak; implementer DILARANG menebak — guard test WAJIB mengassert tiap pasangan ilegal (34 kasus) plus contoh eksplisit `PAID→EXPIRED`, `PENDING→SHIPPED`, `PAID→PENDING`, `SHIPPED→CANCELLED`, `SHIPPED→PENDING`, `COMPLETED→CANCELLED`, `EXPIRED→PAID`.

   | Dari \ Ke | PENDING | PAID | SHIPPED | COMPLETED | CANCELLED | EXPIRED | FAILED |
   |---|---|---|---|---|---|---|---|
   | PENDING | S | L | X | X | L | L | L |
   | PAID | X | S | L | X | L | X | L |
   | SHIPPED | X | X | S | L | X | X | X |
   | COMPLETED | X | X | X | S | X | X | X |
   | CANCELLED | X | X | X | X | S | X | X |
   | EXPIRED | X | X | X | X | X | S | X |
   | FAILED | X | X | X | X | X | X | S |

   Khususnya `SHIPPED→CANCELLED`, `SHIPPED→PENDING`, `PAID→EXPIRED`, `PENDING→SHIPPED`, `PAID→PENDING`, `COMPLETED→CANCELLED`, `EXPIRED→PAID` SHALL ditolak. Status terminal (`EXPIRED`, `FAILED`, `COMPLETED`, `CANCELLED`) SHALL NOT keluar ke status apa pun selain self no-op. **Concurrency guard terkunci: guard matriks saja tidak cukup untuk dua webhook konkuren (`PAID→SHIPPED` ganda); tulis status WAJIB kondisional dalam transaksi Req 14 — `UPDATE ... WHERE id AND status = <expectedFrom>` (optimistic locking via status/current `updatedAt`, atau `SELECT ... FOR UPDATE` via `tx.$queryRaw`) — sehingga hanya satu writer yang bermutasi, yang lain menjadi no-op tanpa mutasi ganda.**
2. WHEN transisi diminta THEN sistem SHALL memvalidasi via custom class terpisah di `src/lib/order-service.ts` (pola service-layer project) dengan pemisahan eksplisit: `OrderStatusWebhookError` (dipetakan route webhook → `200 {error}` no-mutate, no-retry) vs `OrderStatusUserError` (dipetakan route user/admin Req 20 → `400/409 {error}`). **Overload satu class `OrderStatusError` untuk dua mapping status berbeda DILARANG; route SHALL memetakan berdasarkan subclass, bukan menebak.** Setiap penolakan SHALL mencatat log peringatan untuk transisi ilegal.
3. WHEN transisi ilegal/palsu ditolak di webhook THEN sistem SHALL mengembalikan `200 {error}` tanpa mutasi agar TIDAK retry sesuai matriks retry terpusat. Webhook Midtrans SHALL NOT memakai `auth()`/`sameOriginGuard` (tidak ada sesi user); verifikasi identitas pengirim hanya via signature Midtrans (Req 15). Guard `400/409` untuk pembatalan user diatur terpisah di Req 20 dan SHALL NOT dipakai di webhook.

### Requirement 4: Verifikasi gross_amount Webhook

**User Story:** As a pemilik toko, I want webhook memverifikasi nominal Midtrans terhadap order DB, so that notifikasi palsu/engkak nominal tidak menandai order lunas.

#### Acceptance Criteria

1. WHEN notifikasi pembayaran tiba THEN sistem SHALL memverifikasi `timingSafeEqual` signature terlebih dahulu (Req 15), baru membandingkan nominal dengan normalisasi tunggal yang sama di kedua sisi: bulatkan kedua sisi `round_half_up` skala 2 (`new Decimal(notification.gross_amount)` vs `order.total`), currency IDR. `gross_amount` Midtrans adalah string (mis. `"100000.00"` vs `"100000"`) sedangkan DB `Decimal(12,2)`; perbandingan `===` number / `parseFloat` / `Decimal(...) === order.total` DILARANG karena menghasilkan mismatch palsu (`100000` vs `100000.00`). IF string tidak parseable sebagai Decimal finite THEN perlakukan sebagai nominal mismatch (AC2). **Toleransi tunggal mengikat (menggantikan "tidak ada toleransi selain Req 18" yang ambigu): setelah normalisasi skala 2, selisih absolut `|gross_normalized − total_normalized| ≤ 1.00` (satu rupiah) = cocok — toleransi ini satu-satunya yang menutup drift `Σ round(line)` ±`0.01×n` dari Req 7/18; selisih > `1.00` = mismatch. Toleransi per-baris ganda, pembulatan ulang di luar aturan ini, atau klaim "nol toleransi" DILARANG.**
2. IF nominal tidak cocok (palsu) THEN sistem SHALL mencatat log `warn`, menolak mutasi, dan mengembalikan `200 {error}` no-retry (kategori validasi) sesuai matriks retry terpusat, bukan `401/400` ke Midtrans.
3. WHEN terjadi error DB/transient saat verifikasi THEN sistem SHALL mengembalikan `500 {error}` + rollback agar Midtrans retry. WHEN nominal cocok dan signature valid THEN sistem SHALL melanjutkan transisi status sesuai tipe notifikasi dalam transaksi Req 14.

### Requirement 5: Pemetaan paymentTransactionId yang Benar

**User Story:** As a admin keuangan, I want ID transaksi pembayaran tersimpan dengan benar, so that rekonsiliasi Midtrans akurat.

#### Acceptance Criteria

1. WHEN webhook/order-sync menyimpan referensi pembayaran THEN sistem SHALL memetakan `notification.transaction_id` → `Order.paymentTransactionId`, bukan `order_id` lokal, `transaction_status`, atau field lain.
2. WHEN field referensi dibaca untuk refund/rekonsiliasi THEN sistem SHALL mengembalikan ID yang cocok dengan dashboard Midtrans.
3. IF referensi tidak tersedia (`null`/absent) dari payload THEN sistem SHALL mempertahankannya tanpa menimpa nilai benar via **guard atomik tunggal yang terkunci** di dalam transaksi Req 14: `UPDATE ... WHERE paymentTransactionId IS NULL AND newValue IS NOT NULL` (konjungsi `AND`, bukan `OR`). **Alternatif `CASE WHEN paymentTransactionId IS NULL THEN newValue ELSE paymentTransactionId END`, `COALESCE(...)`, dan varian `OR newValue IS NOT NULL` DILARANG — baik di kode aplikasi di luar transaksi maupun di dalam transaksi — karena `OR` selalu benar saat `newValue` ada (melegalkan overwrite yang AC2 larang) dan `CASE WHEN`/`COALESCE` adalah overwrite terselubung yang sama.** Guard `OR newValue IS NOT NULL` DILARANG.

### Requirement 6: Perbaikan sessionVersion=0 Logout Sendiri

**User Story:** As a pengguna yang sedang login, I want sesi tidak terputus sendiri, so that nilai awal sessionVersion tidak dianggap sesi basi.

#### Acceptance Criteria

1. WHEN perbandingan versi sesi dilakukan THEN sistem SHALL menormalisasi KEDUA sisi: `dbV = db.sessionVersion ?? 0` (user lama pra-migrasi bisa `null`, bukan `0`) DAN `tokenV = token.sessionVersion ?? 0` (token lama tanpa field = `undefined`/`null` WAJIB dinormalisasi ke `0`, bukan dibandingkan langsung karena `undefined < 0` → `false` menyesatkan), didukung **migrasi bernomor baru (migrasi ke-15 setelah 14 migrasi existing: `..._backfill_session_version`) berisi `UPDATE "User" SET "sessionVersion" = COALESCE("sessionVersion", 0)` + default `0` untuk kolom baru**. Perbandingan mentah dengan `null`/`undefined` DILARANG.
2. WHEN user dengan `sessionVersion=0` memakai sesi dan DB juga `0` (belum revoke) THEN sistem SHALL memperlakukannya sebagai sesi valid. Invalidasi SHALL hanya terjadi jika `tokenV < dbV` setelah normalisasi (versi token tertinggal dari versi DB yang secara eksplisit di-increment/revoke), dengan refresh role/versi dari DB via callback `jwt()` tiap ~5 menit. **Kasus `0→null` (token `0`, DB `null`) setelah normalisasi = `0 vs 0` = valid. Granularitas increment terkunci: `sessionVersion` di-increment `+1` HANYA pada revoke-all/global-logout; logout per-device di luar cakupan fase ini dan DILARANG meng-increment.**
3. WHEN user logout/revoke global (increment DB) THEN sistem SHALL tetap menginvalidasi semua sesi lama, dan tiket SHALL menyertakan test matriks `0→0` valid, `0→1` invalid, `1→1` valid, `null→0` valid (setelah normalisasi), PLUS `undefined→0` valid (token lama tanpa field vs DB 0), `null→1` invalid (token null vs DB 1), **PLUS `0→null` valid (token 0 vs DB null → `0 vs 0`)**, dan test backfill `COALESCE` (baris `null` → `0` setelah migrasi).

### Requirement 7: Koreksi Total POS

**User Story:** As a kasir POS, I want total POS dihitung benar, so that struk dan pembayaran sesuai jumlah item × harga + pajak/ongkir/diskon yang berlaku.

#### Acceptance Criteria

1. WHEN transaksi POS dibuat THEN sistem SHALL menghitung ulang total di server dengan formula terkunci (komponen exhaustive, tidak ada komponen lain yang sah): `lineTotal_i = round_half_up(priceSnapshot_DB_i * qty_i, 2)` per baris → `subtotal = Σ lineTotal_i` (tanpa pembulatan ulang) → `total = round_half_up(subtotal - discount + tax + shippingServer, 2)`, dengan `priceSnapshot` diambil dari DB di dalam transaksi, bukan `price`/`total` dari client. Tipe desimal mengikuti Req 18 (`Decimal(12,2)`; `Float` DILARANG). Pembulatan per-order saja atau per-baris saja DILARANG karena `Σ round(line)` ≠ `round(Σ line)` selisih `±0.01 × n`. **Definisi komponen terkunci: `discount` = potongan flat IDR `≥ 0` dari promo DB (fase ini persen DILARANG); `tax` = pajak flat IDR `≥ 0` dari konfigurasi/DB; `shippingServer` = ongkir server Req 1 (bukan nilai client); ketiganya divalidasi non-negatif via Zod (`≥ 0`). Validasi anti-negatif terkunci: IF `subtotal - discount + tax + shippingServer < 0` (mis. `discount > subtotal`) THEN tolak `400 {error}` sebelum tulis DB; clamp diam-diam ke `0` DILARANG.**
2. WHEN item/diskon/pajak berubah THEN sistem SHALL menghasilkan total yang sama dengan kalkulasi ulang independen; presisi desimal mengikuti Req 18 (DILARANG `Float` untuk harga/total). **Batas overflow normatif tunggal = Req 18 (`Decimal(12,2)` max `9.999.999.999,99` → lewat batas tolak `400 {error}` sebelum tulis DB, anti-overflow grosir/batch); AC ini DILARANG mendefinisikan ulang limit yang bertentangan.**
3. WHEN total client berbeda dari total server THEN sistem SHALL memakai total server dan mencatat selisihnya di log.

### Requirement 8: Penanganan Race addToCart (P2002)

**User Story:** As a pembeli yang menekan cepat, I want tambah keranjang yang balapan tidak error 500, so that item tetap bertambah dengan benar.

#### Acceptance Criteria

1. WHEN `addToCart` diproses THEN logika SHALL berada di `export async function addToCart()` pada service layer dengan custom class domain (pola project), **memakai pola tunggal yang terkunci: Prisma `upsert` atomik berbasis constraint unique cart-item (`@@unique([cartId, parfumId])`) sebagai jalur utama. Pola `catch P2002 → update qty` sebagai strategi utama DILARANG; `catch P2002` hanya boleh sebagai fallback defensif dengan batas retry `max 3x` + backoff, bukan loop tanpa batas.** Isolasi terkunci: Postgres default `Read Committed`; implementasi DILARANG mengasumsikan `Serializable`, dan test race WAJIB deterministik di `Read Committed` (N konkuren → satu baris, tanpa `500`). Pemetaan domain terkunci: kegagalan stok (stok tidak cukup) → `StockError` → `400 {error}`; konflik validasi/unique → `CartError` → `400/409 {error}`; keduanya DILARANG dilempar sebagai `500` mentah.
2. WHEN penggabungan race terjadi THEN sistem SHALL mengembalikan satu baris cart-item dengan qty final yang benar dan response `200`.
3. WHEN validasi stok gagal saat penggabungan THEN sistem SHALL mengembalikan `400 {error}` via `StockError` domain, bukan `500`.

### Requirement 9: Unik dan Anti-Spam Review

**User Story:** As a pembeli jujur, I want satu order/item hanya bisa direview sekali dengan batas spam, so that rating tidak dimanipulasi.

#### Acceptance Criteria

1. WHEN review disimpan THEN sistem SHALL menegakkan `@@unique([userId, orderId, parfumId])` di DB (satu review per pasangan user-order-item selamanya) dan memetakan `P2002` mentah menjadi `409 {error}` yang ramah via `ReviewError` domain, bukan `catch` generik/`500`.
2. WHEN user mengirim review beruntun THEN sistem SHALL menolak via rate-limit `5 review/jam per user` dengan status `429 {error}` (terpisah dari unique selamanya di AC1).
3. WHEN review valid dikirim THEN sistem SHALL menyimpannya sekali dan memicu `revalidateCatalog()`.

### Requirement 10: Otorisasi Snap Token POS (Anti-IDOR)

**User Story:** As a pemilik toko, I want token pembayaran POS hanya bisa dibuat pemilik order/kasir berhak, so that user lain tidak bisa membajak pembayaran.

#### Acceptance Criteria

1. WHEN request Snap token POS tiba THEN sistem SHALL menerapkan `auth()` + `sameOriginGuard` + `rateLimitStrict` (`10 req/menit per IP+user` sesuai threshold terpusat; lewat batas → `429 {error}`) dan otorisasi `role IN [ADMIN, KASIR] OR order.userId == session.user.id`, dengan body via `parseBody()` + Zod (param `error`).
2. IF peminta bukan pemilik order dan bukan peran yang diizinkan THEN sistem SHALL mengembalikan `401/403 {error}` tanpa memanggil Midtrans.
3. WHEN token dibuat THEN sistem SHALL mengikatnya ke order spesifik via `order_id` Midtrans `POS-${order.id}-${randomUUID().slice(0, 8)}` sehingga token tidak dapat dipakai ulang untuk order lain.

### Requirement 11: Ekstraksi IP Client yang Benar

**User Story:** As a sistem rate-limit/audit, I want IP asli client tercatat, so that pembatasan dan log tidak salah sasaran karena proxy.

#### Acceptance Criteria

1. WHEN IP client dibutuhkan THEN sistem SHALL memakai util bersama `src/lib/get-client-ip.ts` `getClientIp(headers, trustedProxyCount?)` yang trust-proxy-aware (bukan `x-forwarded-for.split(",")[0]` mentah yang spoofable). Aturan terkunci: (a) sumber header saja — `x-forwarded-for` lalu `x-real-ip`; **`req.ip` DILARANG karena tidak ada di `NextRequest` Next.js 16 dan selalu miss di production Vercel**; bila keduanya kosong → fallback `"127.0.0.1"` lokal tanpa error (bukan throw); (b) `split(",").map(trim)` pada `x-forwarded-for`, buang entri yang gagal `isIP()` (spoof non-IP terbuang di sini — alasan keamanan: elemen kiri dapat diisi client); (c) `isIP()` WAJIB handle IPv4 dan IPv6 termasuk strip zona `%` (mis. `fe80::1%eth0` → `fe80::1`) sebelum validasi; (d) pilih dari kanan dengan melewati proxy terpercaya: `index = max(0, len - 1 - trustedProxyCount)`; (e) `trustedProxyCount` default `1` (Vercel/CDN tunggal) dan WAJIB dapat dioverride via env `TRUSTED_PROXY_COUNT` — **deployment di belakang `Cloudflare(1)+Vercel(1)=2` WAJIB set `2`; default `1` saja tidak cukup dan DILARANG diklaim cukup untuk rantai ganda.** Contoh mengikat: `"1.1.1.1, 2.2.2.2, 10.0.0.1"` dengan `trust=1` → `"2.2.2.2"` (BUKAN elemen pertama mentah).
2. WHEN header proxy tidak ada THEN sistem SHALL fallback ke IP koneksi langsung tanpa error.
3. WHEN IP dipakai untuk rate-limit THEN sistem SHALL membatasi per IP hasil `getClientIp` di atas, dan tiket SHALL menyertakan unit test rantai `"1.1.1.1, 2.2.2.2, 10.0.0.1"` → `"2.2.2.2"` (trust=1), kasus spoof `"fake-spoof, 203.0.113.5"` → `"203.0.113.5"` (spoof terbuang), kasus fallback tanpa header, **PLUS kasus `trust=2` (`"1.1.1.1, 2.2.2.2, 10.0.0.1"` → `"1.1.1.1"`) dan kasus `x-forwarded-for` kosong + `x-real-ip` IPv6 (`"2001:db8::1"` → `"2001:db8::1"`, termasuk varian zona `"fe80::1%eth0"` → `"fe80::1"`).**

### Requirement 12: Paritas Validasi Telepon Client/Server

**User Story:** As a pembeli, I want nomor telepon yang lolos di form juga lolos di server (dan sebaliknya), so that tidak ada penolakan misterius saat checkout.

#### Acceptance Criteria

1. WHEN nomor telepon divalidasi THEN client dan server SHALL mengimpor schema tunggal `src/lib/validations/phone.ts` berbentuk `z.string().transform(normalizePhone).pipe(z.string().regex(/^\+62[0-9]{8,13}$/, { error: "..." }))` (Zod v4 param `error`, bukan `message`/`invalid_type_error`). Definisi terkunci: regex berarti 8–13 digit setelah `+62`, yaitu 10–15 digit numerik (tidak termasuk `+`) atau 11–16 karakter (termasuk `+`) — narasi "10–15 digit" merujuk digit numerik, bukan panjang string. `normalizePhone` SHALL murni non-throwing (tidak pernah `throw`; semua penolakan hanya dari pipe regex agar single error-path Zod v4): (a) strip hanya karakter `[\s\-\(\)\.]` (pertahankan `+` awal), (b) `^0` → ganti `+62`, (c) `^62` → prefix `+`, (d) selain itu kembalikan apa adanya untuk divalidasi regex.
2. IF nomor tidak valid THEN sistem SHALL mengembalikan `400 {error}` dengan pesan yang sama dengan hint di client.
3. WHEN nomor valid dalam salah satu format yang diterima (`08xx`, `+62`, `62`) THEN sistem SHALL menerimanya secara konsisten di kedua sisi tanpa drift.

### Requirement 13: Listing Order Jujur dan Terpaginasi

**User Story:** As a pembeli, I want riwayat order yang jelas statusnya dan termuat cepat, so that order PENDING tidak terlihat hilang dan list besar tidak berat.

#### Acceptance Criteria

1. WHEN riwayat order diambil THEN order `PENDING` SHALL ditampilkan dengan label/status eksplisit (menunggu pembayaran + aksi bayar), bukan disembunyikan atau disamakan dengan gagal.
2. WHEN `GET /api/orders?page=1&limit=20&status=PENDING` dipanggil THEN sistem SHALL mengikuti pola query-string project dan mengembalikan `{ data, meta: { page, limit, total, totalPages } }` dengan `default limit 20 max 100`, memakai `skip/take` + `count` dalam satu transaksi, dan scope `auth()` sehingga user hanya melihat miliknya.
3. WHEN halaman di luar rentang diminta THEN sistem SHALL mengembalikan list kosong dengan metadata yang valid, bukan error `500`.

### Requirement 14: Atomicitas Webhook Pembayaran

**User Story:** As a pemilik toko, I want satu notifikasi pembayaran hanya menulis sekali secara atomik, so that tidak ada order ganda atau status setengah-jadi.

#### Acceptance Criteria

1. WHEN webhook diproses THEN semua tulis DB terkait SHALL berada dalam satu interactive transaction `prisma.$transaction(async (tx) => { updateOrder; createPaymentLog; decrementStock; guard paymentTransactionId Req 5 })` — bentuk batch array `prisma.$transaction([...])` DILARANG karena tidak mendukung `SELECT ... FOR UPDATE` / guard baca-tulis Req 5. Semua query di dalam callback SHALL memakai `tx`, bukan `prisma` langsung. **Decrement stok terkunci: `decrement` WAJIB kondisional atomik `UPDATE ... WHERE stock >= qty` (atau ekuivalen `updateMany` dengan filter stok) dalam transaksi yang sama; retry idempoten kedua DILARANG mendecrement ulang (jalur duplikat = no-op sebelum decrement).**
2. WHEN notifikasi duplikat tiba bersamaan THEN sistem SHALL idempoten via **`@@unique([orderId, midtransTransactionId, transactionStatus])` sebagai satu-satunya source of truth webhook** — hanya satu transaksi yang bermutasi, sisanya no-op aman dengan `200 {error}` no-retry. Unique pasangan `[midtransTransactionId, orderId]` saja DILARANG karena notifikasi duplikat dengan `transaction_id` sama tetapi `transaction_status` berbeda (`capture` vs `settlement`) akan konflik palsu. **Alternatif "hash payload notifikasi sebagai kolom idempotensi" DILARANG untuk fase ini (tidak dimigrasi, tidak dites); tabel `idempotencyKeys` Req 2 DILARANG dipakai untuk webhook.** Migrasi Prisma WAJIB mencerminkan constraint rangkap-tiga ini. **Serangan/ retry `settlement` ganda dengan `gross_amount` berbeda tetapi triple sama diblokir dua lapis: (i) verifikasi nominal Req 4 (toleransi `≤ 1.00`) sebelum tulis — payload nominal berbeda di luar toleransi → `200 {error}` no-mutate; (ii) triple unique — payload dalam toleransi tetapi duplikat → no-op `200`. Baris kedua dengan payload berbeda DILARANG lolos sebagai insert baru.**
3. IF salah satu tulis gagal (transient/DB) THEN sistem SHALL rollback seluruh transaksi dan mengembalikan `500 {error}` agar Midtrans retry sesuai matriks retry terpusat; penolakan deterministik (Req 3/4) tetap `200` no-mutate.

### Requirement 15: Verifikasi Signature Timing-Safe

**User Story:** As a pemilik toko, I want verifikasi signature webhook tahan timing-attack, so that secret tidak bisa ditebak lewat pengukuran waktu.

#### Acceptance Criteria

1. WHEN signature webhook dibandingkan THEN sistem SHALL menghitung ekspektasi Midtrans `expected_hex = SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)` (konkatenasi string persis urutan Midtrans, `gross_amount` apa adanya dari payload), lalu membandingkan via `timingSafeEqual(Buffer.from(expected_hex, "hex"), Buffer.from(received_hex, "hex"))` — kedua sisi di-hash/buffer ke panjang tetap 64 byte DULU. Perbandingan `===` string langsung atau compare hex-string tanpa konversi buffer DILARANG; `timingSafeEqual` pada string/buffer beda panjang akan throw sehingga length-check dini yang return cepat juga DILARANG sebagai oracle timing.
2. IF panjang/format signature invalid (bukan 128 hex / 64 byte) THEN sistem SHALL tetap menempuh jalur hash-then-compare terhadap dummy 64-byte (tanpa early-return timing-berbeda) lalu menolak dengan `200 {error}` no-retry ke Midtrans.
3. WHEN signature valid THEN sistem SHALL melanjutkan pemrosesan; jika tidak, menolak dengan `200 {error}` kategori `401` (no-retry) + log `warn`, bukan `500`.

### Requirement 16: Higiene Inisialisasi Module (BASE_URL, UUID)

**User Story:** As a developer, I want tidak ada efek samping top-level module dan UUID selalu tersedia, so that import tidak memicu API call dan tidak crash di runtime lama.

#### Acceptance Criteria

1. WHEN modul dengan `BASE_URL`/config diimport THEN modul tersebut SHALL NOT melakukan API call/DB write di top-level; semua efek samping SHALL berada di fungsi yang dipanggil eksplisit (ditegakkan via lint rule `no-top-level-side-effect`).
2. WHEN `BASE_URL` dibutuhkan THEN sistem SHALL me-resolve-nya secara lazy via `getBaseUrl(): string { return validateEnv().BASE_URL }` dari env yang tervalidasi, tanpa `fetch` top-level.
3. WHEN `randomUUID` tidak tersedia di runtime THEN sistem SHALL memakai fallback `crypto.randomUUID?.() ?? randomBytes(16).toString("hex")` tanpa throw.

### Requirement 17: Batch Cron Expire-Orders

**User Story:** As a ops, I want cron expire berjalan batch, so that order kedaluwarsa massal tidak timeout.

#### Acceptance Criteria

1. WHEN cron `/api/cron/expire-orders` berjalan THEN sistem SHALL memproses dalam batch berukuran terbatas (**100 per batch dengan cursor/`take`, kriteria seleksi terkunci `WHERE status = PENDING AND expiresAt < NOW()`, `ORDER BY expiresAt ASC`**) dengan guard `CRON_SECRET` (hilang/salah → `401 {error}` sesuai §Threshold), bukan memuat semua order sekaligus. **Kriteria `createdAt + TTL` tanpa kolom `expiresAt` DILARANG; seleksi WAJIB memakai kolom `expiresAt`.** Race terkunci: update expire WAJIB kondisional `UPDATE ... WHERE id AND status = PENDING` — **IF webhook sudah memindahkan order ke `PAID` secara konkuren THEN cron SHALL melewatkan baris tersebut (webhook menang); expire DILARANG menimpa `PAID/SHIPPED`/final.**
2. WHEN batch gagal sebagian THEN sistem SHALL melanjutkan batch berikutnya dan mencatat kegagalan per batch tanpa menggagalkan seluruh run.
3. WHEN cron menyentuh data katalog publik THEN sistem SHALL memicu `revalidateCatalog()` dan tiket SHALL menyertakan test regresi batch + guard secret. **Expire `PENDING` mengembalikan stok ke katalog → pemicu `revalidateCatalog()` WAJIB (eksplisit, bukan opsional) setiap run yang merestorasi stok.**

### Requirement 18: Presisi Harga Desimal

**User Story:** As a pemilik toko, I want harga presisi desimal, so that total tidak meleset sen.

#### Acceptance Criteria

1. WHEN harga disimpan/dihitung THEN sistem SHALL memakai tipe desimal presisi `Decimal(12,2)` (max `9.999.999.999,99`) untuk field harga/total di Prisma dan kalkulasi server; `Decimal(10,2)` (max `99.999.999,99`) DILARANG untuk total order/POS kecuali dengan validasi limit `400` yang mengunci risiko overflow grosir/batch; `Float` untuk uang DILARANG (mengikat formula Req 7). **AC ini adalah sumber normatif tunggal batas overflow; duplikat limit di Req 7 tunduk pada angka ini.**
2. WHEN migrasi presisi diterapkan THEN total historis SHALL tetap konsisten dalam toleransi yang didefinisikan (`±0.01` per baris, `±0.01 * jumlahItem` per order) dan test SHALL mengunci perilaku pembulatan round-half-up skala 2 dengan aturan terkunci: bulatkan per-baris dulu (`lineTotal_i`), jumlahkan tanpa pembulatan ulang, bulatkan final per-order — bukan sebaliknya.
3. WHEN kalkulasi desimal dibandingkan (termasuk `gross_amount` Req 4) THEN sistem SHALL membandingkan sebagai `Decimal` skala 2 via `toFixed(2)`/`equals()` **dengan toleransi tunggal Req 4 (`≤ 1.00` per order)**, bukan float/`===` number.

### Requirement 19: Akses Shipping Guest (Publik)

**User Story:** As a tamu, I want cek ongkir tanpa login, so that alur belanja lancar sebelum memutuskan daftar.

#### Acceptance Criteria

1. WHEN endpoint cek ongkir/shipping (`POST /api/shipping/cost`) dipanggil tanpa sesi THEN sistem SHALL mengizinkannya dengan rate-limit publik `10 req/menit/IP` (tanpa `401`), memakai schema dan `calculateShipping` yang sama dengan Req 1 (termasuk formula `Σ(weight*qty)`, fallback berat `400` untuk `null/0`, dan kategori error tiga cabang `400` vs `500` termasuk `200`-empty → `400`).
2. WHEN batas publik terlampaui THEN sistem SHALL mengembalikan `429 {error}`.
3. WHEN guest melanjutkan ke checkout/order THEN guard auth checkout normal tetap berlaku; kelonggaran guest di requirement ini SHALL NOT melemahkan guard checkout/POS. **Kelonggaran guest DILARANG diperluas ke `POST /api/orders/checkout` (checkout tetap WAJIB `Idempotency-Key` + auth sesuai Req 2).**

### Requirement 20: State-Machine Pembatalan Umum (User)

**User Story:** As a pembeli, I want pembatalan hanya saat masih boleh, so that status tidak rusak.

#### Acceptance Criteria

1. WHEN pembatalan user/admin diminta THEN sistem SHALL memakai state-machine yang sama dengan Req 3 namun dengan guard konteks user: `auth()` (+ `sameOriginGuard` untuk mutasi browser) dan response `400/409 {error}` untuk `SHIPPED`/final → `CANCELLED`, berbeda dari `200` no-mutate khusus webhook Req 3. **Pemisahan kelas terkunci: jalur ini SHALL melempar/memeta `OrderStatusUserError` → `400/409`, bukan `OrderStatusWebhookError` → `200`; menyamakan mapping webhook dan user DILARANG. Concurrency guard Req 3 (conditional update / row-lock dalam transaksi) berlaku sama di sini; writer konkuren kedua → `409 {error}` tanpa mutasi ganda.**
2. WHEN pembatalan legal (mis. `PENDING`/`PAID` sebelum kirim sesuai kebijakan) diminta oleh pemilik order atau `ADMIN` THEN sistem SHALL memprosesnya dalam transaksi.
3. WHEN pembatalan memengaruhi data publik THEN sistem SHALL memicu `revalidateCatalog()`.

### Requirement 21: Gerbang Verifikasi Tiap Fix

**User Story:** As a tech lead, I want tiap tiket fix terbukti hijau sebelum merge, so that klaim sudah jalan didukung bukti.

#### Acceptance Criteria

1. WHEN satu tiket fix selesai THEN worker SHALL menjalankan `npm run lint`, `tsc --noEmit`, dan test unit/integrasi yang relevan, serta melampirkan artefak log asli (`lint` log, `tsc --noEmit` log, `vitest --run` log) di PR description sebagai bukti, bukan pernyataan tanpa bukti. **Perintah test terkunci untuk isolasi DB: `TEST_DATABASE_URL=<db-test> npx vitest --run` (atau skrip `npm run test:*` yang menjamin `tests/setup-env.ts` guard + truncate DB test; menarget DB non-test DILARANG). Bukti sah = log PR DAN artifact CI hijau (keduanya wajib); log PR tanpa artifact CI = unverified.**
2. IF salah satu gerbang gagal THEN tiket SHALL NOT dinyatakan selesai sampai hijau atau diblokir eksplisit dengan alasan.
3. WHEN fix menyentuh guard/kalkulasi/transisi status THEN tiket SHALL menyertakan minimal satu test regresi yang mengassert `parseBody()` + Zod `{error}`, guard `auth`/`sameOriginGuard`/rate-limit yang relevan (dengan threshold konkret §Threshold di atas, mis. `10/menit/IP` shipping, `30/menit/IP` checkout, `10/menit` POS strict, `5/jam` review, **`401` untuk `CRON_SECRET` hilang/salah**), matriks transisi `7×7` bila menyentuh status, dan `revalidateCatalog()` dipanggil bila data publik berubah; seed ulang wajib menghormati guard `isSeedData` agar tidak menghapus data user asli.

### Requirement 22: Higiene Global Secrets dan Zod v4

**User Story:** As a tech lead, I want secret tidak bocor dan validasi Zod konsisten v4, so that kunci server aman dan error message tidak regresi.

#### Acceptance Criteria

1. WHEN kode menyentuh `MIDTRANS_SERVER_KEY`/`RAJAONGKIR_API_KEY`/`AUTH_SECRET` THEN secret tersebut SHALL hanya diakses server-side dan SHALL NOT dikirim ke client atau ditulis dengan value nyata di `.env.example` (hanya placeholder kosong).
2. WHEN schema Zod ditulis/diubah THEN sistem SHALL memakai param `error` Zod v4 (`z.string({ error: "..." })`, `z.enum([...], { error: "..." })`) dan audit SHALL memastikan tidak ada sisa `errorMap`/`required_error`/`invalid_type_error`; tiket yang menyentuh validasi SHALL menyertakan hasil audit tersebut.
3. WHEN enum kurir/channel/payment-status didefinisikan THEN sistem SHALL mengaudit exhaustive-ness (kurir `["jne", "pos", "tiki"]` fase ini + klausa extensibility Req 1 AC1, channel Midtrans yang dipakai, `OrderStatus` Prisma) agar tidak ada varian tak terdokumentasi yang lolos validasi.

## Lampiran Non-Normatif — Prasyarat Setup (BUKAN Requirement Transaksi, TIDAK Dieksekusi Sebagai Tiket)

Konteks historis saja; item setup worktree `DIRECT_URL` di bawah ini bukan bug transaksi, bukan acceptance criteria transaksi, dan tidak boleh dikerjakan sebagai tiket transaksi atau dihitung dalam cakupan PR transaksi. Sumber normatif tunggal untuk setup adalah `CONSTRAINTS.md` / `docs/setup.md`:

- Setup worktree menyediakan `DIRECT_URL` (selain `DATABASE_URL`) sebelum menjalankan `prisma generate`/`migrate`.
- Bila `DIRECT_URL` hilang, setup gagal cepat dengan pesan eksplisit yang menyebut variabel yang hilang.
