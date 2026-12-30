# Kontrak API Read-Only untuk Modul Chatbot

> Pemulihan: 11 Oktober 2026, TASK-318, dari draft TASK-189 yang sudah approved.
> Audit TASK-188 telah diterima (komentar Kanban
> `096a7306-5990-427f-b368-bf8f0484dfc8`); status belum disetujui pada
> header lampiran audit adalah snapshot historis. Commit pemulihan ini
> diserahkan untuk review PM, bukan penutupan atau merge TASK-189.
> Baseline historis audit dan HTTP lokal 8 Oktober 2026:
> `2f50d95730bb491a310789f00a0bdc0dc714e358`.
> Baseline pemeriksaan sumber TASK-318 pada 11 Oktober 2026:
> `545dd06302092d799b4013ba9fc4ab950ef25455`, status worktree awal bersih.
> Tiga route katalog, parfum-service, proxy, scope, dan tipe katalog cocok
> dengan baseline historis; delta api-types hanya pada OrderDetailResponse.
> Tidak ada run server/HTTP/DB baru. Bukti HTTP historis ada di §4;
> runtime current dan integrasi Python tetap **UNCHECKED**. Bagian daftar
> artikel (§2.4) belum diaudit ulang. Contoh JSON adalah ilustrasi,
> bukan hasil request aktual atau bukti runtime current.
>
> Kode menunjukkan perilaku aktual; izin integrasi tetap mengikuti keputusan
> owner. Bila dokumen dan kode berbeda, periksa Git dan file sumber dahulu,
> lalu catat perbedaannya sebelum mengubah kontrak. Nomor baris di §2.1–2.3
> merujuk baseline historis dan cocok pada baseline pemeriksaan sumber;
> gunakan juga nama fungsi saat kode berubah.

Provenance pemulihan (lampiran pada kartu Kanban TASK-318, bukan file `tasks/`):

| Lampiran | SHA256 |
|---|---|
| Audit TASK-188 | `471713337cf946a4cdd1fad17f6f10062b98e8631312f4c1c337f70792e569c0` |
| Evidence sumber TASK-188 | `1a85dd100dee853ef9c2edf2e08b65e93f2c75973a3d77a2f377ce1270514cd0` |
| Draft kontrak TASK-189 approved yang dipulihkan | `865410d41163a29c54c4a1edd6f36c06a1153ff369f3a58416b13660fa191c9a` |

Ketiga hash diperiksa ulang pada TASK-318. Isi koreksi memakai kembali
draft tersebut; pembaruan terbatas pada provenance, status review,
dan batas bukti.

## 1. Aturan HTTP-only

Modul chatbot Python (Nazril/Andrew) mengakses data katalog Fhreiz Fragrance
**hanya lewat HTTP API Next.js** yang didokumentasikan di bawah (basis URL
diambil dari variabel `NEXT_PUBLIC_APP_URL`, lihat `.env.example`) —
**dilarang** membuka koneksi langsung ke Postgres (`DATABASE_URL` /
`DIRECT_URL`) dan **dilarang** memakai Prisma Client Python atau library
ORM/DB lain untuk membaca database toko; seluruh kebutuhan baca (daftar
parfum, detail parfum, saran pencarian, daftar artikel) menggunakan
endpoint GET di bawah. Kalau ada data yang belum tersedia lewat HTTP,
minta ditambahkan endpoint baru ke Fhreiz, jangan bypass lewat DB.

## 2. Endpoint

Endpoint di bawah memakai method `GET`; handler mengembalikan respons
sukses `200` berupa JSON. Error yang ditangani handler berbentuk
`{ "error": "<pesan>" }` (status per endpoint ada di tabel).
Timeout, kegagalan jaringan, atau respons dari lapisan deployment dapat
tidak memiliki bentuk tersebut, bahkan tidak menghasilkan respons HTTP.
Konsumen perlu memeriksa status dan format respons sebelum membaca data;
kegagalan mengambil data tidak boleh ditafsirkan sebagai katalog kosong.

Tiga route katalog yang diaudit (§2.1–2.3) tidak meminta autentikasi atau
header khusus. Python tidak perlu membuat CSP nonce. Akses dari host Python
dan proteksi deployment belum diverifikasi (sumber akses:
`src/proxy.ts:61-83`, audit TASK-188).

Contoh respons hanya menunjukkan satu kemungkinan data. Aturan field
nullable/opsional mengikuti catatan setiap endpoint dan mapper aktual,
dengan tipe di `src/lib/api-types.ts` sebagai referensi pendamping.

### 2.1. Daftar parfum — `GET /api/parfum`

Sumber: `src/app/api/parfum/route.ts:15-35` (parsing query),
`src/lib/parfum-service.ts:146-203` (`getParfumListDb`),
`src/lib/parfum-service.ts:132-143` (`parsePriceRangeParam`),
`src/lib/parfum-service.ts:76-95` (`buildParfumOrderBy`),
`src/lib/parfum-service.ts:57-73` (`toListItem`),
`src/lib/api-types.ts:37-61` (bentuk respons).

| Query param | Tipe | Default | Keterangan |
|---|---|---|---|
| `accord` | `string \| null` | tidak ada filter | Nama accord tag, cocok persis (mis. `Woody`). Nilai `Semua` atau kosong = tanpa filter (`parfum-service.ts:158-160`). |
| `brand` | `string \| null` | tidak ada filter | **Brand ID** (`Brand.id`), bukan slug — diteruskan ke `where.brandId` (`parfum-service.ts:161-163`). Kosong = tanpa filter. |
| `gender` | `string \| null` | tidak ada filter | Gunakan `UNISEX` / `PRIA` / `WANITA`; nilai `Semua` atau kosong = tanpa filter. Service melakukan cast tanpa validasi enum (`parfum-service.ts:170-172`). Label `Unisex` / `Pria` / `Wanita` hanya untuk **respons**. |
| `price` | `string \| null` | tidak ada filter | Rentang `min-max` rupiah, batas inklusif. `500000-2000000` mencakup kedua batas; `2000000-` berarti ≥2 juta; `-2000000` berarti ≤2 juta. Ujung kosong atau bukan angka finite diabaikan (`parfum-service.ts:132-143,176-179`). |
| `sort` | `string \| null` | `popular` | `popular` (jumlah review terbanyak) · `rating` (rating tertinggi) · `newest` (tahun rilis terbaru, bukan waktu ditambahkan) · `az` (nama A–Z). Nilai lain jatuh ke `popular` (`parfum-service.ts:76-95`). |
| `page` | angka dalam string URL; kirim bilangan bulat | `1` | Hasil konversi yang tidak finite atau `< 1` memakai default; dibatasi maks. `100`. Parser belum memeriksa integer (`route.ts:9-17`). |
| `pageSize` | angka dalam string URL; kirim bilangan bulat | `8` | Hasil konversi yang tidak finite atau `< 1` memakai default; dibatasi maks. `24`. Parser belum memeriksa integer (`route.ts:9-18`). |

Route hanya membaca parameter dalam tabel. `q`, `note`, dan `brandSlug`
tidak diteruskan oleh route list, meskipun service memiliki opsi `brandSlug`.
Filter harga dengan setidaknya satu batas mengecualikan produk berharga
`null`. Parser belum memeriksa min ≤ max. Desimal pagination dan gender
invalid perlu verifikasi runtime terpisah; jangan mengandalkan respons
validasi `400` untuk kasus tersebut.

Contoh request:

```http
GET /api/parfum?accord=Woody&sort=rating&page=1&pageSize=8
```

Contoh respons ilustratif (`200`, tipe penuh `ParfumListResponse` di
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

Aturan data list berdasarkan `toListItem`:

| Field | Bentuk pada mapper aktual | Perlakuan konsumen |
|---|---|---|
| `price` | `number` atau `null`; mapper selalu mengisi key, meskipun tipe TS mengizinkannya opsional | `null` berarti harga belum tersedia, bukan nol/gratis. |
| `imageUrl` | `string` atau `null` | Jangan mengharuskan foto tersedia. |
| `brandSlug` | `string`; mapper mengisi key meskipun tipe TS opsional | Gunakan `brand` (ID) untuk filter, bukan nilai ini. |
| `stock` | `number`, termasuk `0` | Informasi katalog saat dibaca; checkout tetap memvalidasi ulang. |

`items` dapat kosong. `total` menghitung seluruh kecocokan filter;
`hasMore` dihitung sebagai `page * pageSize < total`
(`getParfumListDb:196-202`).

Error:

| Status | Bentuk | Kapan |
|---|---|---|
| `500` | `{ "error": "Gagal mengambil daftar parfum" }` | Query DB gagal (`route.ts:31-34`). |

### 2.2. Detail parfum — `GET /api/parfum/[slug]`

Sumber: `src/app/api/parfum/[slug]/route.ts:4-20`,
`src/lib/parfum-service.ts:205-299` (`getParfumDetailDb`),
`src/lib/api-types.ts:75-101` (bentuk respons).

Tidak ada query param — satu-satunya input adalah path param `slug`
(`slug` parfum, mis. `oud-royale`).

Contoh request:

```http
GET /api/parfum/oud-royale
```

Contoh respons ilustratif (`200`, tipe penuh `ParfumDetailResponse` di
`src/lib/api-types.ts:75-101`). Contoh ini menyingkat sebagian field list;
perhatikan aturan field opsional di bawah sebelum membuat parser Python:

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

Aturan data detail berdasarkan `getParfumDetailDb:262-297`:

| Field | Bentuk JSON yang perlu diterima |
|---|---|
| `price`, `volume`, `year` | Angka jika tersedia; **key tidak muncul** jika data DB null karena mapper menghasilkan `undefined`. |
| `dupeInfo` | String jika tersedia; key tidak muncul jika data DB null. |
| `imageUrl` | String atau `null`, seperti list. |
| `notes.top`, `notes.middle`, `notes.base`, `reviews` | Array, bisa kosong. |
| `performance.longevity`, `.sillage`, `.projection` | Angka atau `null`; tanpa vote semuanya null, bukan skor nol. |

Harga yang hilang berarti belum tersedia; jangan mengubahnya menjadi nol
atau menebak harga dari contoh. `stock` tetap dikirim sebagai angka.

Catatan bentuk (`src/lib/api-types.ts:63-101` dan mapper detail):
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
`src/lib/parfum-service.ts:348-367` (`searchParfumsDb`).

| Query param | Tipe | Default | Keterangan |
|---|---|---|---|
| `q` | `string` | `""` (wajib diisi agar ada hasil) | Kata kunci, dicocokkan dengan `contains` case-insensitive ke **nama parfum ATAU nama brand ATAU label note** (`parfum-service.ts:350-355`). Spasi depan/belakang di-trim; kosong = langsung respons kosong tanpa query DB (`route.ts:7-8`). |

Pencarian diurut rating tertinggi, diambil maks. 20 baris dari DB
lalu dipotong **maks. 6 item** di route (`SUGGEST_LIMIT`,
`route.ts:4`, `route.ts:13`).

Contoh request:

```http
GET /api/search/suggest?q=oud
```

Contoh respons ilustratif (`200`):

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

Respons hanya mengirim enam field item pada contoh: `slug`, `name`,
`brand`, `emoji`, `bgGradient`, dan `rating`. **Harga, stok, dan notes
tidak dikirim.** Ambil `GET /api/parfum/[slug]` untuk data tersebut,
dengan aturan field opsional §2.2.

Suggest tidak memiliki pagination atau filter harga/accord/gender.
Ini pencarian teks, bukan pencarian semantik. Tidak ada satu endpoint
yang diaudit yang menggabungkan `q` dengan budget. Menyaring enam saran
berdasarkan detail hanya menyaring kandidat itu; jangan menyebutnya
seluruh katalog yang cocok dengan note + budget.

Error:

| Status | Bentuk | Kapan |
|---|---|---|
| `500` | `{ "error": "Gagal mengambil saran pencarian" }` | Query DB gagal (`route.ts:23-26`). |

### 2.4. Daftar artikel — `GET /api/artikel`

Bagian ini dipertahankan dari kontrak sebelumnya dan **belum diaudit ulang**
pada TASK-188/189; jangan menganggap koreksi katalog membuktikan perilakunya.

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

**Keputusan terbuka — perlu dikonfirmasi owner:**
`docs/scope-1-semester.md:18,51` juga mengizinkan detail artikel
`GET /api/artikel/[slug]`, sedangkan kontrak ini belum memasukkannya.
Revisi ini tidak menyelesaikan konflik izin tersebut atau menambah endpoint
yang boleh dipanggil. Jangan memakai detail artikel sebelum keputusan dicatat.
Scope juga menulis search “6–20 item” (:52); batas respons HTTP aktual
adalah **6**, sedangkan 20 adalah batas pengambilan internal service (§2.3).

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

### Bukti HTTP historis yang sudah direview

Lampiran evidence pada masing-masing kartu Kanban TASK-195–199 dibaca ulang
pada TASK-318. Request berikut berlangsung **8 Oktober 2026**, baseline
historis di header, terhadap web lokal `127.0.0.1:3000` dengan target DB
dev `127.0.0.1:5433/fragrance_dev`, tanpa Cookie/Authorization. Setiap
hasil menyertakan command, timestamp, status/body dan curl exit `0`;
status HTTP diperiksa terpisah dari exit curl. Tidak ada request baru
pada pemulihan ini. Keberhasilan sampel historis tidak menjadi PASS
runtime current, deployment, UI, pembayaran atau integrasi chatbot Python.

| Kartu Kanban pemegang bukti | Sampel HTTP historis | Hasil yang dibuktikan |
|---|---|---|
| TASK-195, lampiran `evidence-task-195-2026-10-08.txt` | List `?page=1&pageSize=1`, suggest `?q=Rare+Reef`, detail `/rare-reef` | Ketiganya `200` JSON; identitas sampel konsisten. Suggest memuat tepat enam field item. Satu hasil belum menguji pemotongan enam saran. Array reviews detail pada lampiran disamarkan secara eksplisit. |
| TASK-196, lampiran `evidence-task-196-2026-10-08.txt` | Suggest tanpa `q` | `200`, body persis `{ "items": [], "total": 0 }`. Tidak membuktikan semua variasi q kosong/spasi. |
| TASK-197, lampiran `evidence-task-197-2026-10-08.txt` | Detail slug penanda yang tidak ditemukan | `404`, body persis `{ "error": "Parfum tidak ditemukan" }`. |
| TASK-198, lampiran `evidence-task-198-2026-10-08.txt` | List `?sort=az&page=1&pageSize=24` dan detail `/9am-dive-biru` | Keduanya `200`; sampel list mengirim `price: null`, detail tidak memuat key `price` dan `volume`. Identitas produk cocok dengan sampel DB READ ONLY historis. |
| TASK-199, lampiran `evidence-task-199-2026-10-08.txt` | Suggest `?q=audit-task-199-no-match-20261008-2f50d957` | Query nonkosong menghasilkan `200`, body persis `{ "items": [], "total": 0 }`; berbeda dari kasus tanpa q. |

Rujukan di tabel adalah **ID tiket dan nama lampiran Kanban**, bukan
tautan relatif ke file repo yang tidak tersedia. TASK-195–199 sudah Done
setelah review bukti historis; TASK-194 ditutup sebagai duplikat TASK-195.

### Dasar kontrak dan batas yang belum dibuktikan

- **Dasar integrasi katalog pada baseline ini:** path dan query §2.1–2.3,
  mapper respons beserta aturan nullable/opsional, dan error yang ditangani
  handler. Contoh JSON tidak menjamin setiap field selalu ada. Perubahan
  kontrak perlu dicatat dan dikomunikasikan ke tim Python.
- **Dapat berubah** (jangan jadikan ketergantungan keras tanpa
  konfirmasi): nilai enum tampilan (`gender` label, `accord` tag
  utama — daftar chip filter dikurasi editorial di frontend, bukan
  diturunkan otomatis dari DB, lihat komentar
  `src/lib/parfum-service.ts:383-391`), batas `page`/`pageSize`
  maks., `SUGGEST_LIMIT = 6`, jumlah review yang diikutkan di detail
  (saat ini 10 terbaru), dan field tambahan di luar cakupan dokumentasi ini.
- **UNCHECKED pada runtime current:** tidak ada run baru pada TASK-318;
  sampel HTTP historis di atas tidak membuktikan kondisi runtime/data saat
  ini. Filter dan pagination invalid (termasuk desimal/gender invalid),
  batas harga, pemotongan enam saran, error DB/transport, dan akses
  deployment belum dibuktikan oleh sampel tersebut. Parsing Python,
  retrieval corpus, serta integrasi chatbot belum diuji. Daftar/detail
  artikel tidak diverifikasi oleh koreksi katalog ini; konflik izin detail
  artikel tetap terbuka (§3).
- **Batas pekerjaan:** TASK-179 tetap terpisah; TASK-191 ditunda;
  TASK-317 dan importer B01 tetap HOLD. Pemulihan satu file ini tidak
  melanjutkan corpus, importer atau implementasi API/Python.
- **Yang ditanya**: Fhreiz — untuk permintaan endpoint baru,
  perubahan kontrak, atau klarifikasi nilai filter yang valid,
  hubungi Fhreiz dengan menyebut file sumber + baris yang dirujuk
  (kolom "Sumber" di tiap endpoint) supaya diskusinya nyambung ke
  kode yang sama.
