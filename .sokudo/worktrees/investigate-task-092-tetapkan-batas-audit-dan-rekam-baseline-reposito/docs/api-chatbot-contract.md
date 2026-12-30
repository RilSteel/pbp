# Kontrak API Read-Only untuk Modul Chatbot

> Sumber kebenaran: kode di `src/`. Dokumen ini hanya ringkasan — kalau ada
> perbedaan antara dokumen dan kode, kode yang menang. Setiap endpoint
> mencantumkan file sumber + nomor barisnya; cek ke sana dulu sebelum
> bertanya.

## 1. Aturan HTTP-only

Modul chatbot Python (Nazril/Andrew) mengakses data katalog Fhreiz Fragrance
**hanya lewat HTTP API Next.js** yang didokumentasikan di bawah (basis URL
diambil dari variabel `NEXT_PUBLIC_APP_URL`, lihat `.env.example`) —
**dilarang** membuka koneksi langsung ke Postgres (`DATABASE_URL` /
`DIRECT_URL`) dan **dilarang** memakai Prisma Client Python atau library
ORM/DB lain untuk membaca database toko; seluruh kebutuhan baca (daftar
parfum, detail parfum, saran pencarian, daftar artikel) sudah dicover
endpoint GET di bawah, dan kalau ada data yang belum tersedia lewat HTTP,
minta ditambahkan endpoint baru ke Fhreiz, jangan bypass lewat DB.

## 2. Endpoint

Semua endpoint memakai method `GET`, respons sukses `200` dengan
`Content-Type: application/json`, dan respons gagal berbentuk
`{ "error": "<pesan>" }` (lihat per endpoint untuk status codenya).
Tidak ada autentikasi / header khusus untuk keempat endpoint ini —
cukup `GET` biasa. Contoh respons di bawah adalah bentuk **minimal**
yang dijamin ada, disalin dari tipe kanonis di `src/lib/api-types.ts`
(field lain bisa ikut terkirim sesuai tipe penuh, tapi jangan jadikan
field di luar contoh sebagai ketergantungan keras tanpa cek kode dulu).

### 2.1. Daftar parfum — `GET /api/parfum`

Sumber: `src/app/api/parfum/route.ts:15-35` (parsing query),
`src/lib/parfum-service.ts:124-181` (`getParfumListDb`),
`src/lib/parfum-service.ts:110-122` (format `price`),
`src/lib/parfum-service.ts:54-73` (nilai `sort`),
`src/lib/api-types.ts:37-61` (bentuk respons).

| Query param | Tipe | Default | Keterangan |
|---|---|---|---|
| `accord` | `string \| null` | tidak ada filter | Nama accord tag, cocok persis (mis. `Woody`). Nilai `Semua` atau kosong = tanpa filter (`parfum-service.ts:136-138`). |
| `brand` | `string \| null` | tidak ada filter | **Brand ID** (`Brand.id`), bukan slug — diteruskan ke `where.brandId` (`parfum-service.ts:139-141`). Kosong = tanpa filter. |
| `gender` | `string \| null` | tidak ada filter | Diteruskan apa adanya ke enum `Gender` Prisma (`UNISEX` / `PRIA` / `WANITA`); nilai `Semua` atau kosong = tanpa filter (`parfum-service.ts:148-150`). Label `Unisex` / `Pria` / `Wanita` hanya muncul di **respons**, bukan di query. |
| `price` | `string \| null` | tidak ada filter | Rentang `min-max` dalam rupiah, mis. `500000-2000000`. Ujung boleh kosong (`2000000-` = di atas 2 jt); sisi yang tidak valid diabaikan (`parfum-service.ts:110-122`). |
| `sort` | `string \| null` | `popular` | `popular` (jumlah review terbanyak) · `rating` (rating tertinggi) · `newest` (tahun rilis terbaru) · `az` (nama A–Z). Nilai lain/unknown jatuh ke `popular` (`parfum-service.ts:54-73`). |
| `page` | `number` (string di URL) | `1` | Halaman mulai dari 1; tidak valid / `< 1` = fallback ke default; dibatasi maks. `100` (`route.ts:7-13`, `route.ts:17`). |
| `pageSize` | `number` (string di URL) | `8` | Jumlah item per halaman; tidak valid / `< 1` = fallback ke default; dibatasi maks. `24` (`route.ts:4-5`, `route.ts:18`). |

Contoh request:

```http
GET /api/parfum?accord=Woody&sort=rating&page=1&pageSize=8
```

Contoh respons minimal (`200`, tipe penuh `ParfumListResponse` di
`src/lib/api-types.ts:61`):

```json
{
  "items": [
    {
      "id": "cm1abc123",
      "slug": "oud-royale",
      "name": "Oud Royale",
      "brand": "Fhreiz",
      "brandSlug": "fhreiz",
      "accord": "Woody · Amber",
      "rating": 4.8,
      "longevity": "Tahan lama",
      "emoji": "🪵",
      "bgGradient": "linear-gradient(...)",
      "large": false,
      "imageUrl": null,
      "price": 850000,
      "stock": 12
    }
  ],
  "total": 42,
  "page": 1,
  "pageSize": 8,
  "hasMore": true
}
```

Error:

| Status | Bentuk | Kapan |
|---|---|---|
| `500` | `{ "error": "Gagal mengambil daftar parfum" }` | Query DB gagal (`route.ts:31-34`). |

### 2.2. Detail parfum — `GET /api/parfum/[slug]`

Sumber: `src/app/api/parfum/[slug]/route.ts:4-20`,
`src/lib/parfum-service.ts:183-277` (`getParfumDetailDb`),
`src/lib/api-types.ts:75-101` (bentuk respons).

Tidak ada query param — satu-satunya input adalah path param `slug`
(`slug` parfum, mis. `oud-royale`).

Contoh request:

```http
GET /api/parfum/oud-royale
```

Contoh respons minimal (`200`, tipe penuh `ParfumDetailResponse` di
`src/lib/api-types.ts:75-101` — yaitu semua field `ParfumListItem`
ditambah field di bawah):

```json
{
  "id": "cm1abc123",
  "slug": "oud-royale",
  "name": "Oud Royale",
  "brand": "Fhreiz",
  "rating": 4.8,
  "stock": 12,
  "concentration": "Eau de Parfum",
  "totalReviews": 36,
  "sillage": "Berat",
  "projection": "Kuat",
  "gender": "Unisex",
  "description": "Oud yang hangat dengan sentuhan amber...",
  "price": 850000,
  "volume": 50,
  "notes": {
    "top": [{ "name": "Bergamot", "emoji": "🍋" }],
    "middle": [{ "name": "Mawar", "emoji": "🌹" }],
    "base": [{ "name": "Oud", "emoji": "🪵" }]
  },
  "performance": { "longevity": 90, "sillage": 80, "projection": 85 },
  "totalPerformanceVotes": 12,
  "reviews": [
    {
      "id": "cm1rev001",
      "userId": "cm1user01",
      "user": "Rania",
      "avatar": "R",
      "rating": 5,
      "date": "2026-08-20T10:00:00.000Z",
      "text": "Wanginya tahan seharian.",
      "helpful": 3,
      "verifiedPurchase": true
    }
  ]
}
```

Catatan bentuk (disalin dari komentar `src/lib/api-types.ts:1-33`):
`Review.id` berupa `string` (cuid), `date` berupa ISO string, `avatar`
bisa berupa 1 huruf ATAU URL foto profil, `totalReviews` adalah jumlah
asli. Daftar `reviews` dibatasi 10 terbaru; `performance.*` bernilai
`null` bila belum ada vote sama sekali.

Error:

| Status | Bentuk | Kapan |
|---|---|---|
| `404` | `{ "error": "Parfum tidak ditemukan" }` | Slug tidak ada di DB (`[slug]/route.ts:12-14`). |
| `500` | `{ "error": "Gagal mengambil detail parfum" }` | Query DB gagal (`[slug]/route.ts:16-19`). |

### 2.3. Saran pencarian — `GET /api/search/suggest`

Sumber: `src/app/api/search/suggest/route.ts:6-27`,
`src/lib/parfum-service.ts:326-346` (`searchParfumsDb`).

| Query param | Tipe | Default | Keterangan |
|---|---|---|---|
| `q` | `string` | `""` (wajib diisi agar ada hasil) | Kata kunci, dicocokkan case-insensitive ke **nama parfum ATAU nama brand ATAU label note** (`parfum-service.ts:328-333`). Spasi depan/belakang di-trim; kosong = langsung respons kosong tanpa query DB (`route.ts:7-8`). |

Pencarian diurut rating tertinggi, diambil maks. 20 baris dari DB
lalu dipotong **maks. 6 item** di route (`SUGGEST_LIMIT`,
`route.ts:4`, `route.ts:13`).

Contoh request:

```http
GET /api/search/suggest?q=oud
```

Contoh respons minimal (`200`):

```json
{
  "items": [
    {
      "slug": "oud-royale",
      "name": "Oud Royale",
      "brand": "Fhreiz",
      "emoji": "🪵",
      "bgGradient": "linear-gradient(...)",
      "rating": 4.8
    }
  ],
  "total": 3
}
```

Catatan: `total` adalah jumlah total yang cocok di DB (bisa lebih
besar dari panjang `items` yang dipotong 6). Query kosong
(`GET /api/search/suggest` tanpa `q`) mengembalikan
`{ "items": [], "total": 0 }` dengan status `200`, bukan error.

Error:

| Status | Bentuk | Kapan |
|---|---|---|
| `500` | `{ "error": "Gagal mengambil saran pencarian" }` | Query DB gagal (`route.ts:23-26`). |

### 2.4. Daftar artikel — `GET /api/artikel`

Sumber: `src/app/api/artikel/route.ts:16-33` (parsing query),
`src/lib/artikel-service.ts:38-48` (nilai `sort`),
`src/lib/artikel-service.ts:57-82` (`getArtikelListDb`),
`src/lib/api-types.ts:103-119` (bentuk respons).

| Query param | Tipe | Default | Keterangan |
|---|---|---|---|
| `tag` | `string \| null` | tidak ada filter | Tag artikel, cocok persis (mis. `Panduan`). Nilai `Semua` atau kosong = tanpa filter (`artikel-service.ts:63`). |
| `sort` | `string \| null` | `newest` | `newest` (terbaru) · `terpopuler` (likes terbanyak) · `paling-dibaca` (views terbanyak). Nilai lain/unknown jatuh ke `newest` (`artikel-service.ts:38-48`). |
| `page` | `number` (string di URL) | `1` | Sama seperti parfum: mulai dari 1, tidak valid = fallback, maks. `100` (`route.ts:10-14`, `route.ts:18`). |
| `pageSize` | `number` (string di URL) | `6` | Jumlah item per halaman (default **6**, bukan 8); tidak valid = fallback, maks. `24` (`route.ts:4-5`, `route.ts:19`). |

Contoh request:

```http
GET /api/artikel?tag=Panduan&sort=newest&page=1&pageSize=6
```

Contoh respons minimal (`200`, tipe penuh `ArtikelListResponse` di
`src/lib/api-types.ts:119`):

```json
{
  "items": [
    {
      "id": "cm1art001",
      "slug": "panduan-memilih-oud",
      "title": "Panduan Memilih Oud",
      "tag": "Panduan",
      "readTime": "5 menit",
      "date": "2026-08-20T10:00:00.000Z",
      "emoji": "📖",
      "bgGradient": "linear-gradient(...)",
      "excerpt": "Cara memilih oud sesuai kepribadian...",
      "large": false,
      "views": 120,
      "likes": 15,
      "imageUrl": null
    }
  ],
  "total": 18,
  "page": 1,
  "pageSize": 6,
  "hasMore": true
}
```

Catatan: `date` adalah ISO string dari `publishedAt`
(`src/lib/api-types.ts:109`).

Error:

| Status | Bentuk | Kapan |
|---|---|---|
| `500` | `{ "error": "Gagal mengambil daftar artikel" }` | Query DB gagal (`route.ts:29-32`). |

## 3. Batasan eksplisit (read-only)

Modul chatbot **hanya boleh memanggil keempat endpoint GET** di §2.
Semua yang di bawah ini **DILARANG** — jangan panggil, jangan tiru
logikanya, jangan impor modulnya dari Python:

- `POST` pembayaran / order / checkout — mis.
  `src/app/api/payment/midtrans/**/route.ts`,
  `src/app/api/payment/midtrans/checkout/route.ts`,
  `src/app/api/orders/route.ts` (POST), `src/app/api/cart/**/route.ts`.
- Webhook — `src/app/api/webhook/midtrans/route.ts` (hanya untuk
  dipanggil Midtrans, bukan chatbot).
- Service layer tulis — `src/lib/order-service.ts`,
  `src/lib/cart-service.ts`, dan fungsi tulis lain di
  `src/lib/parfum-service.ts` / `src/lib/artikel-service.ts`
  (mis. `recomputeParfumRating`); chatbot hanya mengonsumsi hasil
  GET, bukan memanggil fungsi tulis.
- Akses database langsung — modul `src/lib/prisma.ts`, schema
  `prisma/schema.prisma`, dan file migrasi di `prisma/migrations/`
  adalah urusan aplikasi Next.js; Python tidak boleh memakai
  `DATABASE_URL` / `DIRECT_URL` (lihat `.env.example:1-8`) untuk
  konek ke Postgres.
- Endpoint auth/admin — `src/app/api/auth/**`,
  `src/app/api/admin/**`, `src/app/api/cron/**`.

Alasan bisnisnya: perhitungan harga, stok, ongkir, dan status order
dihitung ulang di server saat checkout — nilai yang terlihat lewat
GET katalog (mis. `price`, `stock`) adalah info tampilan, bukan nilai
yang boleh dikirim balik sebagai kebenaran transaksi. Chatbot boleh
**menampilkan dan merekomendasikan**, tapi penulisan transaksi tetap
terjadi di aplikasi web lewat alur resmi (cart → checkout → Midtrans).

## 4. Status kontrak & kontak

- **Stabil** (boleh diandalkan, perubahan akan diumumkan dulu):
  path keempat endpoint, nama query param (`accord`, `brand`,
  `gender`, `price`, `sort`, `page`, `pageSize`, `tag`, `q`),
  bentuk error `{ "error": "<pesan>" }`, dan field contoh respons
  minimal di §2 (yang disalin dari `src/lib/api-types.ts`).
- **Dapat berubah** (jangan jadikan ketergantungan keras tanpa
  konfirmasi): nilai enum tampilan (`gender` label, `accord` tag
  utama — daftar chip filter dikurasi editorial di frontend, bukan
  diturunkan otomatis dari DB, lihat komentar
  `src/lib/parfum-service.ts:361-368`), batas `page`/`pageSize`
  maks., `SUGGEST_LIMIT = 6`, jumlah review yang diikutkan di detail
  (saat ini 10 terbaru), dan field tambahan di luar contoh minimal.
- **Yang ditanya**: Fhreiz — untuk permintaan endpoint baru,
  perubahan kontrak, atau klarifikasi nilai filter yang valid,
  hubungi Fhreiz dengan menyebut file sumber + baris yang dirujuk
  (kolom "Sumber" di tiap endpoint) supaya diskusinya nyambung ke
  kode yang sama.
