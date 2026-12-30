# Design Document

## Overview

Perbaikan alur transaksi Fhreiz Fragrance menutup manipulasi kalkulasi client, race condition, otorisasi, dan inkonsistensi status dalam monolit Next.js 16 App Router dengan Prisma 7 + PostgreSQL, Auth.js v5, Zod v4, Midtrans, RajaOngkir, dan Cloudinary.

Ruang lingkup mencakup 22 requirement yang dieksekusi per tiket kanban berurutan dari prioritas tertinggi ke terendah. Urutan eksekusi mengikat didefinisikan pada bagian `Tasks` di dokumen ini. Pengecualian isolasi tunggal adalah Klaster Webhook yang menyentuh endpoint tunggal `POST /api/midtrans/webhook` (`src/app/api/midtrans/webhook/route.ts`, `src/lib/order-service.ts`) dan wajib dikerjakan sekuensial atau digabung: `15 lalu 4 lalu 3 lalu 5 lalu 14`, dengan bagian webhook Req 2 dikerjakan bersama Req 14. Alasan bisnis: kelima requirement berbagi file, transaksi, dan guard yang sama sehingga pengerjaan paralel menjamin konflik merge dan pengujian yang tidak deterministik.

Semua fix mengikuti standar proyek yang mengikat: service layer di `src/lib/` dengan custom error class per domain dan exported async function, `parseBody()` plus Zod v4 param `error` di API route, pola query-string proyek untuk GET, respons error konsisten `{error}`, guard `auth()` dan `sameOriginGuard` dan rate-limit sesuai sensitivitas, tanpa efek samping top-level module, komentar Bahasa Indonesia berisi alasan bisnis atau teknis, kalkulasi server-side ulang untuk harga dan ongkir dan stok, dan klaim hijau wajib disertai log asli plus artifact CI.

## Architecture

Arsitektur adalah monolit layered: Server Component dan Client Component memanggil Route Handler, Route Handler hanya melakukan guard dan parsing dan delegasi, service layer di `src/lib/` memegang logika bisnis dan transaksi Prisma, dan integrasi eksternal dibungkus adapter tipis agar dapat di-mock pada test.

```mermaid
flowchart TD
  A["Client Browser"] --> B["Route Handler"]
  B --> C["Guard Lapisan"]
  C --> D["Validasi Zod"]
  D --> E["Service Layer"]
  E --> F["Prisma Postgres"]
  E --> G["Midtrans Adapter"]
  E --> H["RajaOngkir Adapter"]
  E --> I["Cache Catalog"]
```

Lapisan guard terdiri dari `auth()` untuk sesi, `sameOriginGuard` untuk mutasi browser, `getClientIp` untuk rate-limit, dan verifikasi signature Midtrans khusus webhook. Alasan teknis: webhook Midtrans tidak membawa sesi user sehingga identitas pengirim hanya boleh diverifikasi lewat signature Req 15, bukan lewat guard sesi yang akan selalu gagal.

Alur request checkout mengikuti satu jalur terkunci agar manipulasi client tidak lolos ke database.

```mermaid
flowchart TD
  A["Checkout Request"] --> B["Cek Idempotency Key"]
  B -- "valid" --> C["Validasi Zod Body"]
  C --> D["Hitung Berat Server"]
  D --> E["Hitung Ongkir Server"]
  E --> F["Hitung Total Server"]
  F -- "sukses" --> G["Transaksi Prisma Commit"]
  F -- "destinasi invalid" --> H["Tolak 400 Tanpa Order"]
  F -- "transient" --> I["Tolak 500 Tanpa Order"]
```

Alur webhook mengikuti dependency graph yang mengikat agar notifikasi palsu tidak pernah bermutasi.

```mermaid
sequenceDiagram
  participant M as Midtrans
  participant W as Webhook Route
  participant S as Order Service
  participant D as Postgres
  M->>W: Notifikasi pembayaran
  W->>S: Verifikasi signature timing safe
  S->>S: Verifikasi gross amount
  S->>S: Guard matriks status
  S->>D: Transaksi atomik tunggal
  D-->>S: Commit atau rollback
  S-->>W: Status mapping retry
  W-->>M: Respon 200 atau 500
```

## Components and Interfaces

### Shipping Server-Side dan Akses Guest (Req 1, Req 19)

- Service: `service/calculateShipping({ originId, destinationProvinceId, destinationCityId, destinationDistrictId, weightGrams, courier, service })` di `src/lib/shipping-service.ts` dengan `ShippingError` domain.
- Route: `POST /api/shipping/cost`, publik tanpa `auth()`, rate-limit `10 req per menit per IP`, body via `parseBody()` plus Zod v4 dengan `courier: z.enum(["jne", "pos", "tiki"], { error: "..." })` exhaustive lowercase case-sensitive, plus `service: z.string().trim().min(1).max(16).optional()` untuk nama layanan kurir.
- Envelope upstream terkunci dan exhaustive sebelum akses indeks: respons RajaOngkir wajib divalidasi sebagai `z.object({ rajaongkir: z.object({ status: z.object({ code: z.number() }), results: z.array(z.object({ costs: z.array(z.object({ service: z.string().min(1), description: z.string().optional(), cost: z.array(z.object({ value: z.number().int().nonnegative(), etd: z.string().optional(), note: z.string().optional() })).min(1) })) })).min(1) }) })`. Akses `results[0]` atau `costs[0]` atau `cost[0]` sebelum validasi envelope ini lolos dilarang. Alasan teknis: bila `results` kosong atau null atau `results[0]` hilang, akses indeks langsung melempar `TypeError` unhandled menjadi `500`; dengan envelope `min(1)` kegagalan dipetakan deterministik ke `400 {error}` kategori validasi tanpa buat order.
- Aturan pilih mengikat: jika client mengirim `service`, wajib match case-sensitive persis salah satu `costs[].service`, bila tidak match tolak `400 {error}`; jika client tidak mengirim `service`, pakai deterministik `costs[0].cost[0].value` dan kembalikan `serviceName = costs[0].service` ke client. Varian diam-diam memilih termurah dari seluruh array tanpa aturan dilarang. Alasan bisnis: tanpa aturan pilih, daftar `REG` versus `YES` versus `OKE` ambigu sehingga client dapat di-charge layanan termurah lalu komplain saat paket lambat; default indeks nol membuat ongkir teraudit dan reproduksibel.
- Sumber berat terkunci: `weightGrams = jumlah dari OrderItem dot weightGramsSnapshot dikali qty per item`. `OrderItem.weightGramsSnapshot: Int` ditulis sekali saat add-to-cart atau checkout dari `Parfum.weightGrams` live saat itu, lalu tidak pernah di-update. Alasan bisnis: berat live yang berubah setelah add-to-cart akan mengubah ongkir checkout ulang tanpa audit, sehingga checkout dan retry wajib memakai snapshot yang teraudit, bukan join live ke `Parfum.weightGrams`. Live `Parfum.weightGrams` hanya dipakai untuk mengisi snapshot baru, tidak pernah dibaca langsung oleh `calculateShipping` saat checkout ulang.
- Backfill dan fallback berat terkunci: migrasi backfill wajib `UPDATE OrderItem SET weightGramsSnapshot = Parfum.weightGrams WHERE weightGramsSnapshot IS NULL` via join ke `Parfum` sebelum validasi berat diketatkan. Pada checkout, jika ada item dengan `weightGramsSnapshot null atau lte 0` maka service wajib lazy-fill sekali dari live `Parfum.weightGrams` lalu tulis snapshot tersebut dalam transaksi checkout yang sama; hanya jika live juga `null atau lte 0` maka tolak `400 { error: "berat produk belum terisi" }` tanpa memanggil RajaOngkir. Lazy-fill wajib terkunci: dalam transaksi checkout yang sama, lakukan `SELECT FOR UPDATE` via `tx.$queryRaw` atas baris `OrderItem` yang snapshot-nya null plus baris `Parfum` sumbernya sebelum tulis snapshot. Tulis snapshot tanpa row-lock dilarang. Alasan teknis: dua checkout reclaim konkuren atas key sama dapat membaca snapshot null yang sama lalu mengisi nilai berbeda bila berat master berubah di tengah; tanpa lock baris, writer terakhir menang diam-diam dan ongkir dua retry berbeda tanpa audit. Fallback diam ke nol dilarang. Alasan bisnis: cart yang dibuat sebelum migrasi `weightGrams` semuanya snapshot null sehingga penolakan langsung tanpa backfill akan mass-`400` dan memaksa user mengulang cart.
- Tiga kategori gagal RajaOngkir: validasi destinasi atau upstream `4xx` atau respons `200 OK` dengan `status dot code tidak 200` atau `costs` kosong atau hilang menjadi `400 {error}` tanpa buat order dan tanpa retry otomatis; timeout atau jaringan atau upstream `5xx` menjadi `500 {error}` tanpa buat order agar client retry; `200-empty` diperlakukan sama dengan validasi dan dilarang membuat order dengan ongkir nol.
- Timeout dan retry terkunci: setiap `fetch` ke RajaOngkir wajib memakai `signal AbortSignal dot timeout 5000` dan `retry 0` sebelum commit. Alasan teknis: tanpa batas 5 detik, koneksi gantung menahan worker checkout sampai timeout framework dan memicu double-submit; retry otomatis dilarang karena kegagalan transient harus dipetakan ke `500` agar client yang retry, bukan adapter yang menembak ulang tanpa idempotensi upstream.
- Destinasi menyimpan `labelLengkap = provinceName plus cityName plus districtName` beserta ID karena nama kota saja ambigu Kota versus Kabupaten dan homonim lintas provinsi.
- Interface checkout mengabaikan `shippingCost` dan `total` dari client dan menghitung `total = subtotal tambah shippingServer` di `src/lib/order-service.ts` sebelum commit.

### Idempotensi Checkout (Req 2, bagian checkout)

- Tabel `idempotencyKeys(key UNIQUE, userId NULLABLE, clientIp NULLABLE, fingerprintHash NULLABLE, status PENDING atau COMPLETED, orderId NULLABLE, createdAt, updatedAt, expiresAt)` dengan compare-and-swap dalam `prisma.$transaction(async (tx) => {...})` interaktif. Batch array dilarang karena tidak mendukung guard baca-tulis. Definisi umur mengikat: `umur = now minus createdAt`; `updatedAt` hanya untuk audit, bukan untuk mengukur umur reclaim.
- Header wajib: setiap `POST /api/orders/checkout` wajib mengirim `Idempotency-Key: UUID v4`. Tanpa header atau format invalid menjadi `400 { error: "Idempotency-Key UUID v4 required" }` tanpa menyentuh database. Alasan bisnis: checkout tanpa proteksi justru paling berisiko pada guest dan double-click dan koneksi tidak stabil.
- Kepemilikan terkunci: `userId` diisi dari sesi. Untuk user login, retry dengan key sama tetapi `userId` berbeda ditolak `409 { error: "idempotency key owned by another user" }` via perbandingan langsung.
- Kepemilikan guest terkunci: untuk `userId null`, perbandingan `WHERE userId tidak sama` tidak pernah terpicu karena null tidak sama dengan null, sehingga dua guest berbeda dengan key sama hasil copy-paste cURL bisa saling hijack. Karena itu untuk baris guest, scope kepemilikan wajib memakai `clientIp` dari `getClientIp()` plus `fingerprintHash` turunan User-Agent yang dinormalisasi. Aturan mengikat: insert guest menyimpan `clientIp` dan `fingerprintHash`; retry guest dengan key sama tetapi `clientIp` atau `fingerprintHash` berbeda ditolak `409 { error: "idempotency key owned by another session" }`; tidak ada fallback yang mengabaikan IP. Alasan bisnis: tanpa scoping ini, kunci guest bersifat global dan dapat dipakai orang lain untuk mengambil order orang lain.
- Normalisasi fingerprint terkunci di `src/lib/idempotency-service.ts` sebagai exported pure function `normalizeFingerprint(userAgent, acceptLanguage)`: `normalizeUA = ua.toLowerCase().replace versi angka menjadi kosong lalu trim lalu slice 128`, `normalizeLang = accept-language token pertama lowercase slice 32 sebagai fallback penstabil`, `fingerprintHash = sha256 hex dari normalizeUA tambah pemisah tambah normalizeLang`. UA mentah tanpa normalisasi dilarang karena minor update browser mengubah hash dan memicu false `409`, sedangkan UA tanpa versi yang di-strip membuat dua device berbeda hash sama. Trade-off dinyatakan eksplisit: UA mudah di-spoof sehingga scoping ini hanya anti-tabrakan kasual dan anti-copy-paste cURL, bukan autentikasi; alternatif phase-2 adalah cookie `__Host-idempotency` `Secure HttpOnly SameSite Lax` sebagai identitas sesi guest yang tidak dapat di-spoof lintas browser.
- Reclaim `PENDING` orphan terkunci: retry pada key `PENDING` dengan `orderId null` yang masih digantung transaksi pertama yang crash bukan otomatis `409` permanen dan bukan `202` gantung. State machine mengikat dalam transaksi yang sama: lock baris via `tx.$queryRaw SELECT FOR UPDATE`, hitung `umur = now minus createdAt`, lalu jika `umur kurang dari 5 menit` maka tolak `409 { error: "checkout already in progress" }` plus header `Retry-After` berisi sisa detik menuju 5 menit; jika `umur 5 menit atau lebih` maka reclaim dengan `UPDATE` baris ke `createdAt now dan clientIp dan fingerprintHash peminta kini` lalu lanjutkan eksekusi checkout seolah pemilik. TTL `24 jam` tetap berlaku sebagai batas atas absolut. Alasan bisnis: tanpa reclaim, crash sebelum `COMPLETED` mengunci key sampai 24 jam dan memaksa user generate key manual.

```mermaid
flowchart TD
  A["Retry Key Pending"] --> B["Lock Row Update"]
  B --> C["Cek Umur Baris"]
  C -- "umur lima menit atau lebih" --> D["Reclaim Lanjut Eksekusi"]
  C -- "umur kurang lima menit" --> E["Tolak 409 Retry After"]
```

- TTL `24 jam`, kunci kedaluwarsa ditolak `422 { error: "key expired, generate new key" }`, kunci completed ditolak `409`, dan job periodik menghapus `expiresAt lampau` minimal harian agar `PENDING` yatim mengunci maksimal 24 jam.
- Klasifikasi retry: retryable adalah `500` atau timeout atau jaringan, atau `PENDING` dengan `orderId null` yang memenuhi syarat reclaim di atas; non-retryable adalah `400` validasi, `409` milik orang lain atau milik sesi guest lain atau in-progress di bawah 5 menit, `422` expired.
- Row-lock hanya via `tx.$queryRaw` dengan `SELECT FOR UPDATE` bila dibutuhkan. Klaim `FOR UPDATE` via API typed Prisma tidak sah. Sumber kebenaran ini dilarang dipakai untuk webhook.

### Klaster Webhook (Req 15, 4, 3, 5, 14)

Urutan sekuensial wajib `15 lalu 4 lalu 3 lalu 5 lalu 14` atau satu tiket gabungan. Alasan teknis: Req 4 mensyaratkan signature valid, jangan transisikan notifikasi nominal palsu sebelum Req 4 hijau, dan jangan tulis referensi atau stok untuk transisi ilegal sebelum Req 3 hijau.

```mermaid
flowchart LR
  A["Req 15 Signature"] --> B["Req 4 Nominal"]
  B --> C["Req 3 Guard Status"]
  C --> D["Req 5 Payment Ref"]
  D --> E["Req 14 Atomik"]
```

#### Req 15 Verifikasi Signature Timing-Safe

- Route `src/app/api/midtrans/webhook/route.ts` wajib `parseBody()` plus Zod sebelum verifikasi apa pun dengan `webhookSchema = z.object({ order_id: z.string().min(1).max(50), status_code: z.string().min(1), gross_amount: z.string().min(1), signature_key: z.string().length(128), transaction_id: z.string().min(1), transaction_status: z.string().min(1) }, { error: "payload webhook tidak valid" })`. Payload gagal validasi menjadi `200 {error}` no-mutate no-retry plus log `warn`, bukan `400`, agar Midtrans tidak retry notifikasi malformed. Alasan teknis: tanpa validasi Zod, field `undefined` masuk ke konkatenasi `SHA512` dan menghasilkan hash palsu yang tetap di-compare sehingga error menjadi tidak deterministik.
- Hitung `expected_hex = SHA512(order_id tambah status_code tambah gross_amount tambah MIDTRANS_SERVER_KEY)` dengan konkatenasi string persis urutan Midtrans dan `gross_amount` apa adanya dari payload tervalidasi.
- Bandingkan via `timingSafeEqual` atas buffer 64 byte hasil decode hex kedua sisi. Perbandingan string `===` atau compare hex tanpa konversi buffer dilarang, dan length-check dini yang return cepat dilarang sebagai oracle timing.
- Signature invalid tetap menempuh jalur hash-then-compare terhadap dummy 64-byte lalu tolak `200 {error}` kategori 401 no-retry plus log `warn`.

#### Req 4 Verifikasi gross_amount

- Setelah signature valid, normalisasi tunggal kedua sisi dengan `round_half_up` skala 2 via `Decimal`: `new Decimal(notification dot gross_amount)` versus `order dot total`, currency IDR. Perbandingan `===` number atau `parseFloat` dilarang karena menghasilkan mismatch palsu antara `100000` dan `100000 dot 00`. String tidak parseable diperlakukan sebagai mismatch.
- Sumber tunggal toleransi anti-drift: definisikan dua besaran berbeda dan jangan campur. `lineExact = priceSnapshot dikali qty tanpa pembulatan, presisi penuh Decimal` hanya untuk verifikasi toleransi webhook. `lineRounded = round_half_up(priceSnapshot dikali qty, 2)` hanya untuk commit total POS dan checkout Req 7. Verifikasi webhook wajib memakai `sumExact = jumlah lineExact seluruh baris`, bukan `jumlah lineRounded`. Rumus mengikat adalah `toleransi = min(1 dot 00, 0 dot 5 dikali jumlahBaris)`, lalu cocok jika `nilai absolut dari grossNotify minus sumExact kurang dari sama dengan toleransi`. Ambang flat `1 dot 00` tanpa skala baris dilarang. Alasan bisnis: keranjang 50 baris berisi `Rp 33 dot 335` menghasilkan `sumExact 1666 dot 75` versus `sumRounded 1667 dot 00` dengan drift `0 dot 25`; bila webhook memakai `sumRounded` sebagai pembanding maka drift pembulatan dikira mismatch dan order sah ditolak, sedangkan bila memakai ambang flat tanpa `sumExact` maka drift 50 baris menembus ambang dan order sah tetap ditolak.
- Mismatch menjadi `200 {error}` no-mutate no-retry plus log `warn`. Error DB atau transient menjadi `500 {error}` plus rollback agar Midtrans retry.

#### Req 3 Guard Transisi Status

- Enum exhaustive sesuai Prisma `OrderStatus`: `PENDING, PAID, SHIPPED, COMPLETED, CANCELLED, EXPIRED, FAILED` dengan matriks `7x7` lengkap berisi legal dan self-transition idempoten dan ilegal.
- Self-transition adalah no-op `200` tanpa mutasi. Semua sel ilegal ditolak tanpa mutasi, termasuk `SHIPPED ke CANCELLED`, `SHIPPED ke PENDING`, `PAID ke EXPIRED`, `PENDING ke SHIPPED`, `PAID ke PENDING`, `COMPLETED ke CANCELLED`, `EXPIRED ke PAID`. Status terminal tidak boleh keluar selain self no-op.
- Concurrency guard: tulis status wajib kondisional dalam transaksi Req 14 berupa update dengan filter status asal atau row-lock via `tx.$queryRaw`, sehingga webhook konkuren hanya menghasilkan satu writer.

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> PAID
  PENDING --> CANCELLED
  PENDING --> EXPIRED
  PENDING --> FAILED
  PAID --> SHIPPED
  PAID --> CANCELLED
  PAID --> FAILED
  SHIPPED --> COMPLETED
```

Detail legal versus ilegal penuh mengikuti tabel matriks pada requirements dan diassert 34 kasus ilegal pada test guard.

- Pemisahan kelas terkunci di file tunggal `src/lib/order-errors.ts`: `OrderStatusWebhookError` versus `OrderStatusUserError`, keduanya extends `OrderError` dan tidak boleh di-overload, masing-masing membawa diskriminan string `code = "WEBHOOK_STATUS_GUARD"` versus `code = "USER_STATUS_GUARD"`. Tabel mapping mengikat:
  - `OrderStatusWebhookError` dilempar hanya dari jalur webhook, ditangkap di `src/app/api/midtrans/webhook/route.ts` menjadi `200 {error}` no-mutate no-retry.
  - `OrderStatusUserError` dilempar hanya dari jalur user atau admin (`src/app/api/orders/[id]/cancel/route.ts`, admin ship atau complete), ditangkap menjadi `400 atau 409 {error}`.
  - Route wajib memetakan berdasarkan `code` sebagai penentu utama dengan `instanceof` sebagai fallback defensif, dilarang menangkap induk `OrderError` secara generik dan dilarang hanya mengandalkan `instanceof`. Alasan teknis: di Next.js 16 dengan `serverExternalPackages` dan duplikat instance module, `instanceof` dapat false negative sehingga webhook ilegal jatuh ke `500` dan memicu retry storm Midtrans; satu class ganda juga akan membuat reviewer salah memetakan webhook ilegal menjadi `409` yang memicu retry tak berujung, atau sebaliknya user error menjadi `200`.

#### Req 5 Pemetaan paymentTransactionId

- Petakan `notification dot transaction_id` ke `Order dot paymentTransactionId`, bukan `order_id` lokal atau status transaksi.
- Guard atomik tunggal terkunci di dalam transaksi Req 14: update dengan konjungsi `WHERE paymentTransactionId IS NULL AND newValue IS NOT NULL`. Varian `CASE WHEN`, `COALESCE`, atau `OR newValue IS NOT NULL` dilarang karena melegalkan overwrite nilai benar.

#### Req 14 Atomicitas Webhook

- Semua tulis dalam satu interactive transaction `prisma.$transaction(async (tx) => {...})`: update order, create payment log, decrement stok, guard Req 5. Semua query memakai `tx`, bukan `prisma` langsung. Batch array dilarang.
- Decrement stok kondisional atomik `WHERE stock gte qty` dalam transaksi yang sama; jalur duplikat idempoten adalah no-op sebelum decrement sehingga retry tidak mengurangi stok dua kali.
- Idempotensi webhook memakai `@@unique([orderId, midtransTransactionId, transactionStatus])` sebagai satu-satunya source of truth. Pasangan dua kolom saja dilarang karena `capture` versus `settlement` dengan `transaction_id` sama akan konflik palsu. Hash payload dan tabel `idempotencyKeys` Req 2 dilarang untuk webhook.
- Duplikat sejati terkunci: retry `settlement` duplikat akan melempar `Prisma dot P2002` pada `create PaymentLog` karena triple unique. Route webhook wajib `catch Prisma dot P2002 dengan target PaymentLog menjadi 200 { error: "duplicate notification" }` no-mutate. Tanpa mapping ini, retry sah menjadi `500` dan memicu loop retry Midtrans tak berujung. Alasan teknis: `P2002` di sini bukan error, melainkan sinyal idempotensi.
- Gagal tulis transient menjadi `500 {error}` plus rollback agar Midtrans retry; penolakan deterministik Req 3 dan Req 4 tetap `200` no-mutate.

### Sesi dan Utilitas (Req 6, 11, 12, 16)

- Req 6: normalisasi kedua sisi `dbV = db dot sessionVersion nullish ke 0` dan `tokenV = token dot sessionVersion nullish ke 0`, didukung migrasi ke-15 `backfill_session_version` berisi update `COALESCE` plus default `0`. Invalidasi hanya jika `tokenV kurang dari dbV` setelah normalisasi, dengan refresh via callback `jwt()` tiap sekitar 5 menit. Increment `plus 1` hanya pada revoke-all atau global-logout; logout per-device di luar cakupan.
- Req 11: util bersama `src/lib/get-client-ip.ts` `getClientIp(headers, trustedProxyCount)` yang trust-proxy-aware. Sumber hanya `x-forwarded-for` lalu `x-real-ip`; `req dot ip` dilarang karena tidak ada di `NextRequest` Next.js 16. Strip zona IPv6 sebelum `isIP()`, pilih dari kanan melewati proxy terpercaya dengan default `1` dan override env `TRUSTED_PROXY_COUNT`. Deployment rantai ganda wajib set `2`. Contoh mengikat: rantai tiga IP dengan trust 1 menghasilkan elemen tengah, dengan trust 2 menghasilkan elemen pertama.
- Edge rantai pendek dan anonim terkunci: jika `x-forwarded-for` kosong maka pakai `x-real-ip` bila valid, bila keduanya kosong maka return `unknown` dan dilarang memakai string literal `unknown` sebagai key bucket rate-limit bersama. Aturan mengikat: untuk key `unknown`, turunkan fallback key `anon-sha256 dari normalizeUA tambah accept-language` bila salah satu header ada; bila UA dan accept-language keduanya kosong maka route publik fail-open dengan `skip rate-limit plus log warn plus metric`, sedangkan route sensitif (`checkout`, `POS snap-token`) fail-closed dengan `400 { error: "cannot determine client identity" }`. Format key anonim mengikat dan testable: `rate:anon:{hashHex}:{route}` dengan `hashHex = sha256 hex dari normalizeUA tambah pemisah tambah normalizeLang` memakai fungsi normalisasi yang sama dengan Req 2, terpisah dari kolom `IdempotencyKey.fingerprintHash` yang hanya untuk scope kepemilikan checkout guest. Key lintas-route tanpa suffix route dilarang. Silent fallback ke `127 dot 0 dot 0 dot 1` dilarang. Jika `parts dot length kurang dari sama dengan trustedProxyCount` (mis. header hanya `1 dot 1 dot 1 dot 1` tetapi trust 2), maka abaikan XFF yang tidak tepercaya, pakai `x-real-ip` bila valid, bila tidak ada maka perlakukan sebagai anonim sesuai aturan di atas plus log `warn`. Alasan keamanan dan ketersediaan: XFF adalah input client yang dapat di-spoof sehingga klaim trust berlebih tidak boleh menghasilkan IP spoof, dan satu bucket bersama `unknown` membuat seluruh traffic bot anonim saling memblokir sehingga legitimasi ikut `429` padahal Redis atau Postgres sehat; tanpa suffix route, dua endpoint berbeda berbagi bucket anonim dan limit satu route membocorkan ke route lain.
- Req 12: schema tunggal `src/lib/validations/phone.ts` berbentuk transform `normalizePhone` non-throwing lalu pipe regex `plus 62 diikuti 8 sampai 13 digit`, memakai param `error` Zod v4. Normalisasi hanya strip spasi dan strip dan kurung dan titik, lalu `0` awal ke `plus 62` dan `62` awal ke `plus`.
- Req 16: tanpa efek samping top-level module, `BASE_URL` di-resolve lazy via `getBaseUrl()` dari env tervalidasi, dan fallback `crypto dot randomUUID atau randomBytes 16 hex`, ditegakkan via lint rule `no-top-level-side-effect`.

### Transaksi POS, Cart, Review, Otorisasi (Req 7, 8, 9, 10, 18)

- Req 7 plus Req 18: total POS dihitung server dengan `lineRounded per baris = round_half_up(priceSnapshot_DB dikali qty, 2)` untuk commit total, `subtotal = jumlah lineRounded tanpa pembulatan ulang`, `total = round_half_up(subtotal kurang discount tambah tax tambah shippingServer, 2)`. Verifikasi toleransi webhook Req 4 dilarang memakai `lineRounded`; webhook memakai `lineExact = priceSnapshot dikali qty tanpa round`. Semua uang memakai `Decimal` dengan constraint DB `@db.Decimal(12,2)` max `9 digit 9`; `Float` dilarang. Diskon flat IDR dan pajak flat IDR non-negatif via Zod; persen dilarang fase ini; `shippingServer` dari Req 1 bukan nilai client; jika hasil kurang dari nol maka tolak `400` dan clamp diam ke nol dilarang. Batas overflow normatif tunggal mengikuti Req 18.
- Req 8: `export async function addToCart()` memakai Prisma `upsert` atomik berbasis `@@unique([cartId, parfumId])` sebagai jalur utama pada isolasi Postgres `Read Committed`. Pola `catch P2002 lalu update` sebagai strategi utama dilarang; `catch P2002` hanya fallback defensif max 3x plus backoff. Stok tidak cukup menjadi `StockError` ke `400`, konflik validasi menjadi `CartError` ke `400 atau 409`.
- Req 9: `@@unique([userId, orderId, parfumId])` plus `ReviewError` memetakan `P2002` ke `409 {error}`, rate-limit `5 review per jam per user` ke `429`, dan `revalidateCatalog()` pada review valid.
- Req 10: `POST /api/pos/snap-token` memakai `auth()` plus `sameOriginGuard` plus `rateLimitStrict` `10 req per menit per IP tambah user`, otorisasi `role ADMIN atau KASIR atau pemilik order`, body `parseBody()` plus Zod, dan `order_id` Midtrans terkunci max 50 char sesuai limit Midtrans dengan format `POS dash 8 char prefix orderId dash nanoid 12`, contoh `POS-a1b2c3d4-Xk9mQ2vBn7Rt`, total 25 char, divalidasi `z.string().min(1).max(50, { error: "..." })` di `src/lib/midtrans.ts` sebelum `Snap.createTransaction`. Format lama `POS dash orderId penuh dash randomUUID penuh` sekitar 77 char dilarang karena `Prisma cuid atau UUID` 36 char membuat Midtrans selalu `400` di produksi. Varian potong 8 char saja tanpa suffix unik juga dilarang bila tanpa `nanoid 12`, karena ruang kolisi tidak cukup untuk retry dan volume produksi; suffix `nanoid 12` adalah unique constraint per percobaan bayar. Alasan bisnis: `order_id` duplikat ditolak Midtrans selamanya secara global sehingga format harus pendek sekaligus unik per percobaan.

### Listing, Cron, Pembatalan User, Gerbang Verifikasi, Higiene (Req 13, 17, 20, 21, 22)

- Req 13: `GET /api/orders?page dan limit dan status` mengikuti pola query-string proyek, mengembalikan `{ data, meta: { page, limit, total, totalPages } }` dengan default limit 20 max 100 via `skip dan take` plus `count` dalam satu transaksi dan scope `auth()` milik sendiri. `PENDING` tampil eksplisit dengan aksi bayar; halaman di luar rentang mengembalikan list kosong bukan `500`.
- Req 17: `GET atau POST /api/cron/expire-orders` batch 100 per batch dengan cursor atau `take`, seleksi terkunci `WHERE status PENDING AND expiresAt lampau` urut `expiresAt ASC`, update kondisional `WHERE id AND status PENDING` sehingga webhook konkuren yang sudah memindahkan ke `PAID` menang. Seleksi via `createdAt tambah TTL` tanpa kolom `expiresAt` dilarang. Guard `CRON_SECRET` hilang atau salah menjadi `401 {error}`. Guard transaksi terkunci: `update` kondisional dan `restore stok` wajib dalam transaksi yang sama, dan restorasi hanya berjalan `jika affected sama dengan 1 maka restore`, `jika count sama dengan 0 maka skip` tanpa menyentuh stok; `revalidateCatalog()` wajib dipanggil after-commit setelah `prisma.$transaction` resolve dan hanya jika minimal satu order benar-benar expired, dilarang di dalam transaksi. Alasan bisnis dan teknis: implementasi naif yang merestorasi di luar guard akan menambah stok order `PAID` yang dimenangkan webhook, sedangkan `revalidateTag` atau `revalidatePath` adalah efek samping non-transaksional sehingga bila dipanggil di dalam transaksi lalu transaksi rollback maka cache sudah ter-invalidate dan UI menampilkan stok salah, dan bila `revalidate` throw maka transaksi dianggap gagal padahal DB commit.
- Req 20: pembatalan user atau admin memakai state-machine sama dengan Req 3 tetapi konteks user: `auth()` plus `sameOriginGuard` untuk mutasi browser, melempar `OrderStatusUserError` dengan `code USER_STATUS_GUARD` ke `400 atau 409`, dengan concurrency guard kondisional yang sama dan `revalidateCatalog()` bila data publik berubah.
- Req 21: gerbang tiap tiket adalah `npm run lint`, `tsc --noEmit`, dan `TEST_DATABASE_URL menunjuk db test lalu npx vitest --run` dengan guard `tests/setup-env.ts` plus truncate DB test. Bukti sah adalah log PR dan artifact CI hijau, keduanya wajib. Untuk tiket yang menyentuh `shipping slash cost` atau `POS snap-token` atau file klaster webhook, gerbang ditambah `npx playwright test` untuk skenario `checkout plus webhook mock` mengikuti critical path buyer di `AGENTS.md`. Alasan proses: tiket dapat hijau unit tetapi rusak E2E bila gate berhenti di vitest.
- Req 22: secret server (`MIDTRANS_SERVER_KEY`, `RAJAONGKIR_API_KEY`, `AUTH_SECRET`) hanya server-side dengan placeholder kosong di `.env.example`, semua schema memakai param `error` Zod v4 tanpa sisa `errorMap` atau `required_error`, dan audit exhaustive enum kurir dan channel Midtrans dan `OrderStatus`.

## Data Models

Perubahan skema memakai Prisma 7 dengan `prisma.config.ts` sebagai sumber koneksi CLI dan adapter eksplisit `PrismaPg` pada runtime. Konstruktor `PrismaPg` wajib di dalam ekspresi `nullish` singleton agar hot-reload dev tidak membocorkan koneksi.

```mermaid
erDiagram
  User ||--o{ Order : places
  User ||--o{ IdempotencyKey : owns
  Order ||--o{ PaymentLog : has
  Order ||--o{ Review : receives
  Order ||--o{ OrderItem : contains
  Parfum ||--o{ OrderItem : snapshots
  User {
    string id
    int sessionVersion
  }
  Parfum {
    string id
    int weightGrams
  }
  Order {
    string id
    string status
    decimal total
    string destinationLabel
    string destinationProvinceId
    string destinationCityId
    string destinationDistrictId
    string paymentTransactionId
    datetime expiresAt
  }
  OrderItem {
    string id
    int qty
    decimal priceSnapshot
    int weightGramsSnapshot
  }
  IdempotencyKey {
    string key
    string userId
    string clientIp
    string status
    string orderId
    datetime expiresAt
  }
  PaymentLog {
    string orderId
    string midtransTransactionId
    string transactionStatus
  }
  Review {
    string userId
    string orderId
    string parfumId
  }
```

- `Parfum.weightGrams: Int` adalah berat live master yang dapat berubah sewaktu-waktu oleh admin. `OrderItem.weightGramsSnapshot: Int` adalah salinan beku saat add-to-cart atau checkout dan satu-satunya sumber yang dibaca `shipping-service`. Lazy-fill snapshot null wajib didahului `SELECT FOR UPDATE` atas `OrderItem` dan `Parfum` dalam transaksi checkout yang sama. Alasan bisnis: audit ongkir checkout ulang harus merefleksikan berat saat order dibuat, bukan berat master terbaru. Migrasi backfill wajib mengisi snapshot null dari live sebelum constraint diketatkan.
- `Order`: tambah `destinationLabel TEXT`, `destinationProvinceId STRING`, `destinationCityId STRING`, `destinationDistrictId STRING NULLABLE`. Alasan bisnis: label lengkap siap tampil mencegah salah ongkir akibat ambiguitas Kota atau Kabupaten. Semua kolom uang wajib `Decimal @db.Decimal(12,2)` eksplisit di `prisma/schema.prisma`: `Order.total`, `OrderItem.priceSnapshot`, `Order.subtotal`, `Order.shippingCost`, `Order.discount`, `Order.tax` bila ada. Alasan teknis: tanpa `@db.Decimal(12,2)`, Prisma memetakan ke `Decimal(65,30)` di Postgres sehingga tidak ada overflow guard di DB dan nilai di atas `9 digit 9` lolos ke database; dengan constraint DB, overflow ditolak di level penyimpanan sebagai pertahanan kedua setelah validasi Zod dan guard `400`.
- `IdempotencyKey`: `key UNIQUE`, `userId NULLABLE`, `clientIp NULLABLE`, `fingerprintHash NULLABLE`, `status PENDING atau COMPLETED`, `orderId NULLABLE`, `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`, `expiresAt` untuk TTL 24 jam dan cleanup harian. `umur = now minus createdAt` adalah satu-satunya ukuran untuk reclaim 5 menit; `updatedAt` tidak boleh dipakai untuk umur. Reclaim wajib `UPDATE createdAt ke now` beserta `clientIp` dan `fingerprintHash` peminta kini. `clientIp` plus `fingerprintHash` wajib diisi untuk baris guest sebagai scope anti-hijack lintas-IP sesuai formula normalisasi pada komponen Req 2. Khusus checkout; dilarang dipakai webhook. Kolom ini terpisah dari key rate-limit anonim `rate:anon:{hash}:{route}` pada Req 11 yang tidak disimpan di tabel ini.
- `PaymentLog`: constraint rangkap-tiga `@@unique([orderId, midtransTransactionId, transactionStatus])` sebagai satu-satunya source of truth idempotensi webhook, plus `@@index([orderId])` untuk guard query `WHERE orderId` saja. Alasan teknis: tanpa index order saja, lookup guard webhook menjadi seq-scan pada tabel log yang tumbuh cepat. Migrasi Prisma wajib mencerminkan constraint dan index ini.
- `Review`: `@@unique([userId, orderId, parfumId])` untuk satu review per pasangan user-order-item selamanya.
- `User.sessionVersion`: default `0` plus migrasi backfill `COALESCE null ke 0` untuk user lama pra-migrasi.
- Cart-item mempertahankan `@@unique([cartId, parfumId])` sebagai basis `upsert` atomik Req 8.

## Error Handling

Penanganan error mengikuti dua sumbu: mapping status HTTP per konteks dan pemisahan error class per domain di service layer.

Matriks retry terpusat adalah satu-satunya acuan dan mengalahkan interpretasi lokal:

1. Konteks webhook Midtrans ke server: `200` berarti no-retry termasuk penolakan validasi Zod dan signature dan nominal dan transisi ilegal yang tetap `200 {error}` tanpa mutasi; `5xx` berarti retry hanya untuk transient atau DB. Webhook tidak pernah mengembalikan `4xx` ke Midtrans karena Midtrans me-retry respons non-`200`.
2. Konteks client ke server: `4xx` (`400, 401, 403, 409, 422, 429`) berarti no-retry dengan body `{error}`; `5xx` berarti retry oleh client. Pengecualian terkunci: retry `PENDING` in-progress di bawah 5 menit menjadi `409` plus header `Retry-After`, retry setelah 5 menit di-reclaim dan dieksekusi, bukan ditolak permanen.
3. Kegagalan outbound sinkron sebelum commit: validasi destinasi atau parameter termasuk `200-empty` RajaOngkir menjadi `400` tanpa buat order; transient timeout atau jaringan atau upstream `5xx` menjadi `500` tanpa buat order; gagal tulis DB di webhook menjadi `500` plus rollback agar Midtrans retry; penolakan bisnis deterministik di webhook menjadi `200` no-mutate agar tidak retry.

Pemetaan status konkret: `400` validasi Zod dan destinasi dan berat yang live-nya juga kosong dan total negatif dan overflow `Decimal(12,2)` dan `order_id` melebihi 50 char dan identitas client anonim pada route sensitif; `401` sesi hilang dan `CRON_SECRET` hilang atau salah; `403` otorisasi Snap token; `409` idempotency completed atau milik orang lain atau milik sesi guest lain atau in-progress plus `Retry-After` dan `P2002` review dan writer konkuren kedua; `422` idempotency expired; `429` rate-limit dengan threshold terkunci (`10 per menit per IP` shipping publik, `30 per menit per IP` checkout, `10 per menit per IP tambah user` POS strict, `5 per jam per user` review, tanpa rate-limit IP pada webhook); `500` transient dan DB.

Backing store dan failover rate-limit terkunci: threshold di atas wajib didukung adapter tipis `src/lib/rate-limit.ts` berbasis `Upstash Redis` primer dengan tabel `Postgres rate_limit` sebagai fallback atomik memakai window geser. `Map` in-memory per lambda dilarang sebagai store produksi karena tiap instance serverless memiliki memori sendiri sehingga attacker dapat mem-bypass limit dengan menyebar hit ke instance berbeda. Failover mengikat: bila Redis error atau timeout, wajib fallback ke Postgres atomik dalam request yang sama dan catat metric; bila Postgres fallback juga error, wajib balas `500 {error}` plus metric, dilarang fail-open diam-diam menjadi `200` tanpa limit. Key `unknown` literal bersama dilarang; fallback anonim wajib memakai `rate:anon:{hashHex}:{route}` per sesi per route atau `skip plus warn` untuk publik dan `400` untuk sensitif sesuai Req 11. Bila Redis belum tersedia, gunakan tabel Postgres sebagai default dan nyatakan trade-off latensi tambah versus konsistensi lintas-instance pada dokumen tiket. Alasan teknis: tanpa store bersama dan tanpa failover eksplisit, angka threshold hanya berlaku per-instance dan produksi akan fail-open diam-diam saat Redis down sehingga proteksi brute-force hilang tanpa sinyal.

Pemisahan class terkunci di `src/lib/order-errors.ts`: `OrderStatusWebhookError` dengan `code WEBHOOK_STATUS_GUARD` hanya untuk webhook ke `200`, `OrderStatusUserError` dengan `code USER_STATUS_GUARD` hanya untuk user atau admin ke `400 atau 409`; route memetakan berdasarkan `code` sebagai penentu utama dengan `instanceof` sebagai fallback. Domain lain mengikuti pola proyek: `ShippingError`, `StockError`, `CartError`, `ReviewError`, masing-masing dipetakan eksplisit di route tanpa `catch` generik yang menelan `P2002` menjadi `500`. Mapping webhook tambahan yang wajib: `Prisma dot P2002 dengan target PaymentLog menjadi 200 { error: "duplicate notification" }` no-mutate; `P2002` review tetap `409`; `P2002` cart-item tetap jalur fallback defensif Req 8.

## Testing Strategy

Strategi adalah test-driven per tiket kanban dengan gerbang verifikasi Req 21 yang mengikat: `npm run lint`, `tsc --noEmit`, dan `TEST_DATABASE_URL menunjuk db test lalu npx vitest --run` atau skrip `npm run test` setara yang menjamin guard `tests slash setup-env dot ts` plus truncate DB test, ditambah `npx playwright test` untuk tiket yang menyentuh `shipping slash cost`, `POS snap-token`, atau file klaster webhook dengan skenario `checkout plus webhook mock`. Menarget DB non-test dilarang. Bukti sah adalah log PR dan artifact CI hijau; log tanpa artifact adalah unverified dan tiket tidak boleh dinyatakan selesai.

- Unit: formula berat `jumlah snapshot dikali qty` dengan snapshot versus live yang sengaja dibedakan plus lazy-fill backfill saat snapshot null termasuk assert `SELECT FOR UPDATE` dieksekusi sebelum tulis; formula total POS per-baris lalu final termasuk overflow `10 digit 0` menjadi `400`; normalisasi telepon pada tiga format `08xx` dan `plus 62` dan `62`; normalisasi fingerprint pada tiga varian UA yaitu Chrome minor update beda versi dan Firefox versus Chrome dan UA kosong dengan fallback accept-language; ekstraksi IP pada enam kasus (`trust 1` tengah, `trust 2` pertama, spoof terbuang, fallback tanpa header memakai `rate:anon:{hash}:{route}` bukan bucket bersama, IPv6 plus varian zona, `XFF satu IP` dengan trust 2 memakai `x-real-ip` plus log warn); perbandingan `Decimal` skala 2 memakai `sumExact` versus `sumRounded` dengan toleransi `min(1 dot 00, 0 dot 5 dikali jumlahBaris)` termasuk kasus 50 baris `Rp 33 dot 335` yang harus cocok via `sumExact` dan akan mismatch bila memakai `sumRounded`; Zod upstream `costs` untuk payload `rajaongkir dot results 0 dot costs` termasuk envelope `results` kosong dan `results[0]` hilang dan `costs` kosong dan `cost` kosong dan seleksi `costs 0 dot cost 0` versus `service` match dan mismatch; signature hash-then-compare termasuk jalur dummy 64-byte; webhook Zod menolak payload tanpa `order_id` sebelum verify; mapping error `code WEBHOOK_STATUS_GUARD` versus `USER_STATUS_GUARD` lolos baik via `code` maupun via `instanceof`.
- Integrasi DB test: race `addToCart` konkuren pada `Read Committed` menghasilkan satu baris qty benar tanpa `500`; unique review memetakan `P2002` ke `409`; idempotency checkout pada pemilik sama dan pemilik beda login dan guest beda IP menjadi `409` milik sesi lain dan expired dan completed plus reclaim `PENDING` umur di atas 5 menit dapat dieksekusi ulang dan di bawah 5 menit menjadi `409` plus `Retry-After` plus test konkurensi 2 worker hanya satu committer; order_id POS assert panjang max 50 via mock Midtrans; webhook duplikat `settlement` konkuren memetakan `P2002 PaymentLog` ke `200 duplicate notification` dengan hanya satu mutasi via triple unique; decrement stok kondisional tidak ganda; cron batch 100 dengan seleksi `expiresAt` dan race webhook-menang assert `count 0 maka skip` tanpa restore stok dan tanpa panggil `revalidateCatalog`, sedangkan `count 1` memanggil `revalidate` exactly once after-commit; guard secret hilang versus salah versus benar assert `401`; rate-limit lintas-instance assert limit bersama via Redis atau Postgres bukan `Map` lokal plus assert dua IP anonim berbeda tidak berbagi bucket plus assert dua route berbeda tidak berbagi bucket `rate:anon:{hash}:{route}`; failover Redis down assert fallback Postgres tetap menegakkan limit, dan bila keduanya down assert `500` plus metric bukan `200`.
- Cron after-commit terkunci: mock `revalidateTag` sebagai spy, jalankan `expire-orders` dengan satu order expired dan assert `expect(revalidateTag).toHaveBeenCalledTimes(1)` hanya setelah `prisma.$transaction` resolve, lalu ulangi dengan `count 0` (tidak ada expired atau webhook menang) dan assert `expect(revalidateTag).toHaveBeenCalledTimes(0)` serta stok tidak berubah. Spy di dalam transaksi dilarang; assert harus membuktikan tidak ada pemanggilan sebelum resolve.
- Regresi guard dan kalkulasi: setiap tiket yang menyentuh guard atau kalkulasi atau transisi wajib menyertakan minimal satu test yang mengassert `parseBody()` plus Zod `{error}`, guard `auth` dan `sameOriginGuard` dan rate-limit dengan angka threshold konkret, matriks transisi `7x7` bila menyentuh status (34 kasus ilegal plus tujuh contoh eksplisit), dan pemanggilan `revalidateCatalog()` bila data publik berubah dengan assert after-commit bukan di dalam transaksi.
- Matriks sesi Req 6: `0 ke 0` valid, `0 ke 1` invalid, `1 ke 1` valid, `null ke 0` valid, `undefined ke 0` valid, `null ke 1` invalid, `0 ke null` valid, plus test backfill `COALESCE`.
- E2E dan seed: alur buyer register lalu login lalu cart lalu checkout lalu review tetap hijau via Playwright; seed ulang menghormati `isSeedData` agar tidak menghapus data user asli.

## Tasks

Urutan kanban mengikat: kerjakan sekuensial `Task 15 lalu 4 lalu 3 lalu 5 lalu 14` (atau satu tiket gabungan webhook), dengan bagian webhook Req 2 dikerjakan bersama Task 14. Setelah klaster webhook hijau, kerjakan `Task 1, 2, 6, 7, 8, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 21, 22` sekuensial. Setiap task wajib merah-hijau: tulis test gagal dulu, lalu implementasi sampai hijau, lalu gerbang Req 21. Tanpa artifact CI hijau, task tidak boleh dinyatakan selesai.

### Task 15: Verifikasi signature webhook timing-safe (Req 15)

- Task 15.1: Zod webhook sebelum verify. Files: `src/app/api/midtrans/webhook/route.ts`. Test: payload tanpa `order_id` merah menjadi `200 {error}` no-mutate no-retry plus `warn`. Gate Req 21: lint, tsc, vitest.
- Task 15.2: Hash-then-compare 64-byte. Files: `src/lib/midtrans.ts`, `src/app/api/midtrans/webhook/route.ts`. Test: signature salah menempuh dummy compare lalu `200` kategori 401; compare `===` dilarang via review. Gate Req 21 ditambah Playwright `checkout plus webhook mock`.

### Task 4: Verifikasi gross_amount (Req 4)

- Task 4.1: Normalisasi `Decimal` skala 2 plus `sumExact` versus `sumRounded`. Files: `src/lib/order-service.ts`. Test: `100000` versus `100000 dot 00` cocok; 50 baris `Rp 33 dot 335` cocok via `sumExact` dengan toleransi `min(1, 0 dot 5 dikali 50)`; string tidak parseable menjadi mismatch `200`. Gate Req 21 ditambah Playwright webhook mock.

### Task 3: Guard transisi status webhook (Req 3)

- Task 3.1: Matriks `7x7` plus split class. Files: `src/lib/order-errors.ts`, `src/lib/order-service.ts`. Test: 34 kasus ilegal ditolak no-mutate; self-transition no-op `200`; mapping via `code` hijau walau `instanceof` false negative. Gate Req 21 ditambah Playwright webhook mock.

### Task 5: Pemetaan paymentTransactionId (Req 5)

- Task 5.1: Guard konjungsi null. Files: `src/lib/order-service.ts`. Test: update hanya bila `IS NULL AND newValue IS NOT NULL`; overwrite nilai benar ditolak; `COALESCE` atau `OR` dilarang via review. Gate Req 21 ditambah Playwright webhook mock.

### Task 14: Atomicitas webhook (Req 14)

- Task 14.1: Transaksi tunggal plus triple unique. Files: `src/app/api/midtrans/webhook/route.ts`, `src/lib/order-service.ts`, `prisma/schema.prisma`. Test: retry `settlement` duplikat konkuren memetakan `P2002 PaymentLog` ke `200 duplicate notification` satu mutasi; decrement `WHERE stock gte qty` tidak ganda; bagian webhook Req 2 memakai triple unique bukan `idempotencyKeys`. Gate Req 21 ditambah Playwright.

### Task 1: Shipping server-side (Req 1)

- Task 1.1: Envelope Zod plus seleksi `costs`. Files: `src/lib/shipping-service.ts`, `src/app/api/shipping/cost/route.ts`. Test: `results` kosong atau `results[0]` hilang menjadi `400` bukan `500`; `service` mismatch menjadi `400`; tanpa `service` pakai `costs[0].cost[0]` plus `serviceName`. Gate Req 21 ditambah Playwright.
- Task 1.2: Berat snapshot plus lazy-fill terkunci. Files: `src/lib/shipping-service.ts`, `src/lib/order-service.ts`, migrasi backfill. Test: snapshot versus live dibedakan; snapshot null lazy-fill dengan `SELECT FOR UPDATE` atas `OrderItem` plus `Parfum` sebelum tulis; live null menjadi `400` tanpa panggil RajaOngkir. Gate Req 21.

### Task 2: Idempotensi checkout (Req 2 checkout)

- Task 2.1: Header dan skema `IdempotencyKey`. Files: `prisma/schema.prisma`, `src/lib/idempotency-service.ts`, `src/app/api/orders/checkout/route.ts`. Test: tanpa header atau bukan UUID v4 menjadi `400` tanpa DB; `umur = now minus createdAt` dipakai reclaim; `updatedAt` tidak dipakai umur. Gate Req 21.
- Task 2.2: Kepemilikan login dan guest plus reclaim. Files: `src/lib/idempotency-service.ts`. Test: login beda `userId` menjadi `409`; guest beda `clientIp` atau `fingerprintHash` menjadi `409`; `PENDING` umur di atas 5 menit reclaim dengan `UPDATE createdAt now`, di bawah 5 menit `409` plus `Retry-After`; 2 worker konkuren satu committer. Gate Req 21.

### Task 6: Sesi sessionVersion (Req 6)

- Task 6.1: Normalisasi dan backfill. Files: `src/auth.ts`, migrasi `backfill_session_version`. Test: matriks `0 ke 0` valid, `0 ke 1` invalid, `1 ke 1` valid, `null ke 0` valid, `undefined ke 0` valid, `null ke 1` invalid, `0 ke null` valid, plus `COALESCE`. Gate Req 21.

### Task 7: Total POS server-side (Req 7)

- Task 7.1: Formula `lineRounded` dan guard negatif. Files: `src/lib/pos-service.ts`. Test: `lineRounded` per baris lalu total final; hasil negatif menjadi `400` bukan clamp. Gate Req 21 ditambah Playwright bila menyentuh snap-token.

### Task 8: AddToCart atomik (Req 8)

- Task 8.1: `upsert` plus fallback defensif. Files: `src/lib/cart-service.ts`. Test: race konkuren satu baris qty benar tanpa `500`; `P2002` hanya fallback max 3x plus backoff; `StockError` menjadi `400`. Gate Req 21.

### Task 9: Review unik (Req 9)

- Task 9.1: Unique triple plus rate-limit. Files: `src/lib/review-service.ts`, `src/app/api/reviews/route.ts`. Test: `P2002` menjadi `409`; `5 per jam per user` menjadi `429`; review valid memanggil `revalidateCatalog`. Gate Req 21.

### Task 10: POS snap-token (Req 10)

- Task 10.1: Guard plus `order_id` max 50. Files: `src/app/api/pos/snap-token/route.ts`, `src/lib/midtrans.ts`. Test: tanpa `auth` menjadi `401`; `order_id` format `POS-8char-nanoid12` panjang 25 lolos, format 77 char ditolak `400`; mock Midtrans assert max 50. Gate Req 21 ditambah Playwright.

### Task 11: getClientIp dan anon key (Req 11)

- Task 11.1: Trust-proxy plus anonim testable. Files: `src/lib/get-client-ip.ts`, `src/lib/rate-limit.ts`. Test: enam kasus IP hijau; anon memakai `rate:anon:{hash}:{route}` terpisah dari `IdempotencyKey.fingerprintHash`; dua route tidak berbagi bucket; publik kosong menjadi skip plus warn, sensitif menjadi `400`. Gate Req 21.

### Task 12: Normalisasi telepon (Req 12)

- Task 12.1: Schema tunggal Zod v4. Files: `src/lib/validations/phone.ts`. Test: `08xx` dan `plus 62` dan `62` ternormalisasi; param `error` bukan `errorMap`. Gate Req 21.

### Task 13: Listing orders (Req 13)

- Task 13.1: Paginasi plus scope milik sendiri. Files: `src/app/api/orders/route.ts`. Test: `{data, meta}` default 20 max 100; halaman luar rentang list kosong bukan `500`; `PENDING` tampil dengan aksi bayar. Gate Req 21.

### Task 16: Higiene top-level (Req 16)

- Task 16.1: Lazy `getBaseUrl` plus lint rule. Files: `src/lib/*`, `eslint.config.mjs`. Test: tidak ada `fetch` atau `randomUUID` top-level; lint `no-top-level-side-effect` hijau. Gate Req 21.

### Task 17: Cron expire-orders (Req 17)

- Task 17.1: Batch kondisional plus after-commit assert. Files: `src/app/api/cron/expire-orders/route.ts`. Test: seleksi `PENDING AND expiresAt lampau`; `count 0` skip tanpa restore dan `expect(revalidateTag).toHaveBeenCalledTimes(0)`; `count 1` restore dalam transaksi dan `expect(revalidateTag).toHaveBeenCalledTimes(1)` setelah resolve, bukan di dalam transaksi; secret salah menjadi `401`. Gate Req 21.

### Task 18: Overflow Decimal (Req 18)

- Task 18.1: Constraint `@db.Decimal(12,2)`. Files: `prisma/schema.prisma`, `src/lib/pos-service.ts`. Test: `10 digit 0` menjadi `400`; migrasi memuat `Decimal(12,2)`. Gate Req 21.

### Task 19: Akses guest shipping (Req 19)

- Task 19.1: Publik plus rate-limit IP. Files: `src/app/api/shipping/cost/route.ts`. Test: tanpa sesi tetap `200` dengan kalkulasi server; `10 per menit per IP` menjadi `429`. Gate Req 21 ditambah Playwright.

### Task 20: Pembatalan user (Req 20)

- Task 20.1: `OrderStatusUserError` plus guard kondisional. Files: `src/app/api/orders/[id]/cancel/route.ts`. Test: ilegal menjadi `400 atau 409` bukan `200`; writer konkuren satu menang; `revalidateCatalog` bila publik berubah. Gate Req 21.

### Task 21: Gerbang verifikasi (Req 21)

- Task 21.1: Gate tiap tiket. Files: `.github/workflows/ci.yml`, `tests/setup-env.ts`. Test: tiap task melampirkan log `lint`, `tsc --noEmit`, `vitest`, plus Playwright untuk shipping dan POS dan webhook; target DB non-test ditolak. Gate Req 21 adalah task ini sendiri.

### Task 22: Higiene secret dan enum (Req 22)

- Task 22.1: Audit secret dan Zod. Files: `.env.example`, `src/lib/validations/*`. Test: secret server tidak terbaca client; tidak ada sisa `errorMap` atau `required_error`; enum kurir dan channel dan `OrderStatus` exhaustive. Gate Req 21.
