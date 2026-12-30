# Payment API Integration Guide — Fhreiz Fragrance

> Panduan lengkap integrasi **Midtrans** (Payment Gateway) dan **RajaOngkir** (Shipping Cost) menggunakan **Postman**.
> Ditujukan untuk belajar pertama kali menggunakan Postman API.
> Berdasarkan dokumentasi resmi kedua penyedia layanan.

---

## ⚠️ Status Verifikasi (baca ini dulu)

Guide ini awalnya disusun dari campuran dokumentasi resmi yang ternyata **gak semuanya akurat** — beberapa contoh response & format endpoint di versi awal gak match sama API yang beneran live. Bagian yang udah dites langsung di Postman dan dikonfirmasi cocok ditandai **✅ Terverifikasi (12 Sep 2026)**. Bagian yang **belum** ditandai gitu artinya masih murni dari dokumentasi resmi/asumsi — **jangan dianggap pasti benar sebelum dites beneran**, khususnya section Midtrans (§3-4) yang belum ada satu request pun yang dijalankan.

| Bagian | Status |
|---|---|
| RajaOngkir — Get Provinces | ✅ Terverifikasi (12 Sep 2026) |
| RajaOngkir — Get Cities by Province | ✅ Terverifikasi (12 Sep 2026), 1 URL diperbaiki, TAPI ambigu Kota/Kabupaten (lihat §2.5) — gak disarankan dipakai buat form alamat |
| RajaOngkir — Domestic Destination (Direct Search) | ✅ Terverifikasi (12 Sep 2026) — disarankan buat form alamat checkout |
| RajaOngkir — Calculate Domestic Cost | ✅ Terverifikasi (12 Sep 2026), dites 2 skenario (dekat & jauh provinsi) — struktur & format request cukup matang buat mulai dikodekan |
| Midtrans (semua) | ✅ **Di-implementasi** (17 Sep 2026) — `src/lib/midtrans-service.ts`, `/api/payment/midtrans`, `/api/webhook/midtrans` |
| Webhook & verifySignature | ✅ **Di-implementasi** — SHA512 signature verification, idempotent handler, status mapping |
| RajaOngkir — Get Provinces | ✅ Terverifikasi (12 Sep 2026) |
| RajaOngkir — Get Cities by Province | ✅ Terverifikasi (12 Sep 2026) |
| RajaOngkir — Domestic Destination | ✅ Terverifikasi (12 Sep 2026) |
| RajaOngkir — Calculate Shipping Cost | ✅ Terverifikasi (12 Sep 2026) |

> ⚠️ **Status Implementasi:**
> Guide ini awalnya adalah dokumentasi Postman untuk belajar API. **Sekarang sudah di-implementasi secara penuh** di kode sumber. Lihat `PROGRESS.md §19-20` untuk detail implementasi.
>
> - **Midtrans Snap API**: Di-integrasi ke checkout kasir (`/admin/kasir/checkout`)
> - **Webhook handler**: `POST /api/webhook/midtrans` dengan signature verification
> - **RajaOngkir**: `src/lib/shipping-service.ts` sudah ada, tinggal di-integrasi ke `createOrder()` untuk POS delivery (saat ini POS pakai `shippingCost: 0`)

---

## Daftar Isi

1. [Setup Awal Postman](#1-setup-awal-postman)
2. [RajaOngkir — Shipping Cost API](#2-rajaongkir--shipping-cost-api)
3. [Midtrans — Payment Gateway](#3-midtrans--payment-gateway)
4. [Webhook Notification (Midtrans)](#4-webhook-notification-midtrans)
5. [Mapping ke Project Fhreiz Fragrance](#5-mapping-ke-project-fhreiz-fragrance)
6. [Urutan Testing di Postman](#6-urutan-testing-di-postman)
7. [Troubleshooting](#7-troubleshooting)
8. [Referensi Dokumentasi Resmi](#8-referensi-dokumentasi-resmi)

---

## 1. Setup Awal Postman

### 1.1 Install Postman

- Download dari https://www.postman.com/downloads
- Install sesuai OS (Windows/macOS/Linux)
- Buat akun gratis (opsional, tapi disarankan untuk sync)

### 1.2 Buat Workspace

1. Buka Postman → klik **Workspaces** → **Create Workspace**
2. Nama: `Fhreiz API Lab`
3. Visibility: **Private**
4. Klik **Create**

### 1.3 Buat Environment

1. Klik gear icon ⚙️ di pojok kanan atas → **Environments** → **+ Add**
2. Isi:

```
Environment Name: Fhreiz Sandbox

Variable              | Initial Value                                      | Current Value
---------------------|----------------------------------------------------|--------------------------
BASE_URL_MIDTRANS     | https://api.sandbox.midtrans.com                    | (sama)
BASE_URL_RAJAONGKIR   | https://rajaongkir.komerce.id/api/v1                | (sama)
MIDTRANS_SERVER_KEY   | (isi nanti)                                        | (sama)
MIDTRANS_CLIENT_KEY   | (isi nanti)                                        | (sama)
RAJAONGKIR_API_KEY    | (isi nanti)                                        | (sama)
```

3. Klik **Save**

### 1.4 Verifikasi Environment

Setiap request akan menggunakan `{{BASE_URL_MIDTRANS}}` atau `{{BASE_URL_RAJAONGKIR}}` dan `{{MIDTRANS_SERVER_KEY}}` / `{{RAJAONGKIR_API_KEY}}`.

---

## 2. RajaOngkir — Shipping Cost API

**Dokumentasi resmi:** https://rajaongkir.com/docs/

### 2.1 Daftar API Key

1. Buka https://collaborator.komerce.id
2. Klik **Register** → isi data diri
3. Login ke dashboard
4. Navigasi ke **Developer** → **Settings** → **Api Key**
5. Copy **Shipping Cost APIKEY**
6. Paste ke environment variable `RAJAONGKIR_API_KEY` di Postman

### 2.2 Authentication

Semua request menggunakan header:
```
key: {{RAJAONGKIR_API_KEY}}
```

Contoh cURL:
```bash
curl --request GET \
  --url https://rajaongkir.komerce.id/api/v1/destination/province \
  --header 'key: YOUR_API_KEY'
```

### 2.3 Base URL

- **Live Environment:** `https://rajaongkir.komerce.id/api/v1/`
- **Catatan:** Tidak ada sandbox terpisah — API selalu terhubung ke data live

### 2.4 Endpoints

| Endpoint | Method | Deskripsi |
|----------|--------|-----------|
| `/destination/province` | GET | Daftar semua provinsi |
| `/destination/city/{province_id}` | GET | Kota berdasarkan province ID — **ID di path, BUKAN `?province=`** (koreksi, lihat §2.5) |
| `/destination/domestic-destination` | GET | Pencarian langsung (Direct Search) |
| `/calculate/domestic-cost` | POST | Hitung ongkir domestik |
| `/calculate/international-cost` | POST | Hitung ongkir internasional |
| `/track/waybill` | POST | Tracking paket |

### 2.5 Step-by-Step Testing di Postman

#### Request 1: Get Provinces

```
GET {{BASE_URL_RAJAONGKIR}}/destination/province
Headers:
  key: {{RAJAONGKIR_API_KEY}}
```

**✅ Response asli (terverifikasi 12 Sep 2026)** — struktur beda dari dokumentasi awal, `id` berupa number bukan string, wrapper `meta` bukan `status`:
```json
{
  "meta": { "message": "Success Get Province", "code": 200, "status": "success" },
  "data": [
    { "id": 1, "name": "NUSA TENGGARA BARAT (NTB)" },
    { "id": 5, "name": "JAWA BARAT" },
    { "id": 10, "name": "DKI JAKARTA" },
    ...
  ]
}
```
⚠️ Nama provinsi ALL CAPS, dan ID gak berurutan alfabetis — jangan hardcode ID dari contoh manapun (termasuk contoh lama di guide ini), selalu ambil dari response asli. Jawa Barat = id **5**, bukan 3.

#### Request 2: Get Cities by Province

⚠️ **Koreksi:** endpoint aslinya pakai path parameter, BUKAN query string kayak ditulis sebelumnya (`?province=` return 404).

```
GET {{BASE_URL_RAJAONGKIR}}/destination/city/{{provinceId}}
Headers:
  key: {{RAJAONGKIR_API_KEY}}
```

Contoh: `/destination/city/5` (Jawa Barat)

**✅ Response asli (terverifikasi 12 Sep 2026):**
```json
{
  "meta": { "message": "Success Get City By Province ID", "code": 200, "status": "success" },
  "data": [
    { "id": 55, "name": "BANDUNG" },
    { "id": 63, "name": "BEKASI" },
    { "id": 77, "name": "BOGOR" },
    ...
  ]
}
```
✅ **Terkonfirmasi (12 Sep 2026):** Direct Search di level kecamatan (`id` unik per kecamatan) MEMANG solusinya, tapi field `city_name` di response-nya tetap ambigu — "MALANG" muncul baik buat Kota Malang (id 46720, kec. Blimbing) maupun Kabupaten Malang (id 47079, kec. Kepanjen). `id`-nya presisi (gak ketuker pas dipake di Calculate Cost), tapi **UI checkout wajib nampilin field `label` yang lengkap** (bukan cuma `city_name`) biar user bisa milih dengan benar. Kesimpulan: pakai **Direct Search (`/destination/domestic-destination`)** buat form alamat checkout, bukan step-by-step `/destination/city/{province_id}` yang ambigu di level ID-nya sendiri.

#### Request 3: Direct Search (Alternatif)

```
GET {{BASE_URL_RAJAONGKIR}}/destination/domestic-destination?search=jakarta&limit=5&offset=0
Headers:
  key: {{RAJAONGKIR_API_KEY}}
```

#### Request 4: Calculate Shipping Cost

```
POST {{BASE_URL_RAJAONGKIR}}/calculate/domestic-cost
Headers:
  key: {{RAJAONGKIR_API_KEY}}
  Content-Type: application/json

Body (JSON):
{
  "origin": "152",
  "destination": "355",
  "weight": 1000,
  "courier": "jne"
}
```

| Field | Deskripsi | Contoh |
|-------|-----------|--------|
| `origin` | ID kota asal | `"152"` (Jakarta) |
| `destination` | ID kota tujuan | `"355"` (Surabaya) |
| `weight` | Berat barang dalam gram | `1000` |
| `courier` | Kode kurir | `"jne"`, `"tiki"`, `"pos"`, `"jnt"`, `"sicepat"` |

**✅ Response asli (terverifikasi 12 Sep 2026) — STRUKTUR BEDA TOTAL dari dokumentasi awal:**
```json
{
  "meta": { "message": "Success Calculate Domestic Shipping cost", "code": 200, "status": "success" },
  "data": [
    { "name": "Jalur Nugraha Ekakurir (JNE)", "code": "jne", "service": "CTC", "description": "JNE City Courier", "cost": 7000, "etd": "1 day" },
    { "name": "Jalur Nugraha Ekakurir (JNE)", "code": "jne", "service": "JTR", "description": "JNE Trucking", "cost": 40000, "etd": "3 day" }
  ]
}
```
⚠️ **Perbedaan krusial dari contoh lama di guide ini (jangan pakai contoh lama buat nulis kode):**
- `data` adalah **array datar** berisi objek per-layanan, BUKAN `data.results[].services[]` bertingkat 3.
- `cost` adalah **angka polos** (`7000`), BUKAN array `[{value, etd, note}]`.
- Gak ada `origin_details`/`destination_details` sama sekali di response.
- Request body pakai **`x-www-form-urlencoded`**, bukan raw JSON (dites & terkonfirmasi jalan).
- Opsi layanan yang keluar tergantung jarak origin-destination — **terkonfirmasi 2x**: Malang↔Malang (1 kota) cuma keluar CTC/JTR (city courier), Jakarta↔Surabaya (beda provinsi) keluar **REG** (Rp 60.000, 5 hari) dan **JTR** (Rp 165.000, 7 hari), gak ada CTC sama sekali. REG kemungkinan besar opsi paling relevan buat mayoritas pelanggan toko (luar kota/pulau).

### 2.6 Kurir yang Didukung

| Kurir | Code | Domestik | Internasional | AWB |
|-------|------|----------|---------------|-----|
| JNE | `jne` | ✅ | ✅ | ✅ |
| SiCepat | `sicepat` | ✅ | ❌ | ❌ |
| IDExpress | `ide` | ✅ | ❌ | ❌ |
| SAP Express | `sap` | ✅ | ❌ | ✅ |
| Ninja | `ninja` | ✅ | ❌ | ✅ |
| J&T Express | `jnt` | ✅ | ❌ | ✅ |
| TIKI | `tiki` | ✅ | ✅ | ✅ |
| Wahana Express | `wahana` | ✅ | ❌ | ✅ |
| POS Indonesia | `pos` | ✅ | ✅ | ✅ |
| Sentral Cargo | `sentral` | ✅ | ❌ | ❌ |
| Lion Parcel | `lion` | ✅ | ❌ | ✅ |
| Royal Express Asia | `rex` | ✅ | ❌ | ❌ |
| SPX | `spx` | ✅ | ❌ | ✅ |

### 2.7 Two Integration Methods

**Step-by-Step Method (Hierarchical):**
- Best untuk dropdown form terstruktur
- Province → City → District → Subdistrict
- Biaya bisa per District ID atau Subdistrict ID

**Direct Search Method:**
- Best untuk search box modern
- Cari langsung: `destination/domestic-destination?search=jakarta`
- Otomatis return Subdistrict ID
- Lebih sedikit API calls

### 2.8 Best Practices

- **Cache data statis** (province, courier list) — jarang berubah
- **Gunakan debouncing** untuk search (tunggu user selesai ketik)
- **Jangan expose API Key** di frontend — selalu di server-side
- **Gunakan environment variable** di Postman untuk konsistensi

---

## 3. Midtrans — Payment Gateway

> ⚠️ **Belum divalidasi.** Semua contoh URL/response di section ini murni dari dokumentasi resmi Midtrans, BELUM ada satupun yang dites di Postman. Section RajaOngkir sebelumnya kebukti ada 2 hal yang gak akurat dari dokumentasi awal (struktur response, format endpoint) — jadi anggap section ini punya kemungkinan sama sampai beneran dites & endpoint/response-nya dikonfirmasi manual satu-satu, sama kayak alur yang dipakai buat RajaOngkir di atas.

**Dokumentasi resmi:** https://docs.midtrans.com/

### 3.1 Daftar Akun Sandbox

1. Buka https://dashboard.midtrans.com/register
2. Isi data diri dan bisnis
3. Verifikasi email
4. Login ke Merchant Administration Portal (MAP)

### 3.2 Ambil Server Key & Client Key

1. Login ke http://dashboard.midtrans.com
2. Pilih environment: **Sandbox** (toggle pojok kanan atas)
3. Go to **SETTINGS** → **ACCESS KEYS**
4. Copy **Server Key**
5. Copy **Client Key**
6. Paste ke environment variable Postman:
   - `MIDTRANS_SERVER_KEY`
   - `MIDTRANS_CLIENT_KEY`

### 3.3 Import Postman Collection

**Opsi 1 — Run in Postman Button:**
1. Buka https://app.getpostman.com/run-collection/af068be08b5d1a422796
2. Klik **Run in Postman**
3. Collection akan muncul di workspace

**Opsi 2 — GitHub Source:**
1. Buka https://github.com/midtrans/Midtrans-Payment-API-Postman-Collections
2. Download atau klik **Use in Postman**

**Opsi 3 — Manual Import:**
1. Postman → Import → Link → paste URL di atas

### 3.4 Configure Auth pada Collection

1. Buka folder **Midtrans Payment API** di collection
2. Klik **Auth** tab
3. Pilih **Type: Basic Auth**
4. **Username:** `{{MIDTRANS_SERVER_KEY}}`
5. **Password:** *(kosongkan)*
6. Klik **Save**

```
┌─────────────────────────────────────────┐
│ Auth Type: Basic Auth                   │
│ Username: {{MIDTRANS_SERVER_KEY}}       │
│ Password: (kosong)                      │
│                                         │
│ Base URL: {{BASE_URL_MIDTRANS}}         │
└─────────────────────────────────────────┘
```

### 3.5 Endpoints Utama

| Endpoint | Method | Deskripsi |
|----------|--------|-----------|
| `/v2/pay` | POST | Buat transaksi, dapatkan Snap token |
| `/v2/{order_id}` | GET | Cek status transaksi |
| `/v2/{order_id}/simulate` | POST | Simulasi webhook (sandbox) |
| `/v2/core-api` | POST | Core API (custom payment UI) |

### 3.6 Snap API vs Core API

| Aspek | Snap API | Core API |
|-------|----------|----------|
| **UI** | Prebuilt halaman Midtrans | Custom UI buatan sendiri |
| **Complexity** | Rendah (satu POST) | Tinggi (handle redirect, VA, dll) |
| **Best for** | Quick integration | Full control UI |
| **User flow** | Redirect ke Midtrans page | Stay di website |
| **Payment methods** | Semua otomatis | Harus configure tiap metode |

### 3.7 Step-by-Step Testing di Postman

#### Request 1: Create Transaction (Get Snap Token)

```
POST https://api.sandbox.midtrans.com/v2/pay
Headers:
  Content-Type: application/json
  Accept: application/json

Auth: Basic Auth (Username: {{MIDTRANS_SERVER_KEY}}, Password: kosong)

Body (JSON):
{
  "transaction_details": {
    "order_id": "ORDER-" + Date.now(),
    "gross_amount": 100000
  },
  "item_details": [
    {
      "id": "parfum-001",
      "price": 100000,
      "quantity": 1,
      "name": "Parfum Test EDP"
    }
  ],
  "customer_details": {
    "first_name": "Test",
    "email": "test@example.com",
    "phone": "081234567890"
  },
  "callbacks": {
    "finish": "http://localhost:3000/orders",
    "error": "http://localhost:3000/orders"
  }
}
```

**Expected Response (200 OK):**
```json
{
  "status_code": "200",
  "status_message": "OK",
  "token": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "redirect_url": "https://app.sandbox.midtrans.com/snap/v2/vtweb/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "transaction_id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "order_id": "ORDER-1700000000000",
  "gross_amount": "100000"
}
```

**Catatan:** `token` digunakan untuk redirect ke halaman pembayaran Midtrans sandbox.

#### Request 2: Check Transaction Status

```
GET https://api.sandbox.midtrans.com/v2/{order_id}
Headers:
  Accept: application/json

Auth: Basic Auth (Username: {{MIDTRANS_SERVER_KEY}}, Password: kosong)
```

**Expected Response (200 OK):**
```json
{
  "status_code": "200",
  "transaction_status": "pending",
  "fraud_status": "accept",
  "order_id": "ORDER-1700000000000",
  "gross_amount": "100000",
  "transaction_time": "2024-01-01 12:00:00",
  "transaction_id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "payment_type": null,
  "va_numbers": []
}
```

#### Request 3: Simulate Webhook (Sandbox)

```
POST https://api.sandbox.midtrans.com/v2/pay/{order_id}/simulate
Headers:
  Content-Type: application/json

Auth: Basic Auth (Username: {{MIDTRANS_SERVER_KEY}}, Password: kosong)

Body (JSON):
{
  "status_code": "200",
  "fraud_status": "accept"
}
```

Simulasi ini mengirimkan notifikasi webhook seolah-olah customer sudah bayar.

### 3.8 Transaction Status Cycle

```
PENDING_PAYMENT → capture/settlement → COMPLETE
       ↓                                         
   EXPIRED ← CANCELLED ← DENY
```

| Status | Arti |
|--------|------|
| `pending` | Menunggu pembayaran |
| `capture` | Pembayaran berhasil (card) |
| `settlement` | Pembayaran dikonfirmasi (VA, e-wallet) |
| `deny` | Ditolak |
| `expire` | Kadaluarsa |
| `cancel` | Dibatalkan |
| `challenge` | Perlu tindakan manual |

---

## 4. Webhook Notification (Midtrans)

**Dokumentasi resmi:** https://docs.midtrans.com/docs/https-notification-webhooks

### 4.1 Apa itu Webhook?

HTTP POST notification yang dikirim oleh Midtrans ke server Anda saat:
- Customer menyelesaikan pembayaran
- Status transaksi berubah
- Pembayaran gagal

### 4.2 Configure Notification URL

1. Login ke MAP (https://dashboard.midtrans.com)
2. **SETTINGS** → **CONFIGURATION**
3. Masukkan **Payment Notification URL**: `https://yourdomain.com/api/webhook/midtrans`
4. Klik **Update**

### 4.3 Webhook Payload (Sample)

**Card Payment:**
```json
{
  "transaction_time": "2020-01-09 18:27:19",
  "transaction_status": "capture",
  "transaction_id": "57d5293c-e65f-4a29-95e4-5959c3fa335b",
  "status_message": "midtrans payment notification",
  "status_code": "200",
  "signature_key": "16d6f84b2fb0468e2a9cf99a8ac4e5d8...",
  "payment_type": "credit_card",
  "order_id": "Postman-1578568851",
  "merchant_id": "G141532850",
  "gross_amount": "10000.00",
  "fraud_status": "accept",
  "eci": "05",
  "currency": "IDR",
  "channel_response_message": "Approved",
  "channel_response_code": "00",
  "card_type": "credit",
  "bank": "bni",
  "approval_code": "1578569243927"
}
```

**GoPay:**
```json
{
  "transaction_time": "2021-06-15 18:45:13",
  "transaction_status": "settlement",
  "order_id": "Order-5100",
  "gross_amount": "154600.00",
  "payment_type": "gopay",
  "settlement_time": "2021-06-15 18:45:28",
  "signature_key": "2496c78cac93a70ca08014bdaaff08eb...",
  "currency": "IDR"
}
```

**VA (Virtual Account):**
```json
{
  "transaction_time": "2021-06-23 11:18:59",
  "transaction_status": "settlement",
  "order_id": "permata-va-01",
  "gross_amount": "185000.00",
  "payment_type": "bank_transfer",
  "permata_va_number": "8562000087926752",
  "signature_key": "0c0df82489931602577d9e434966c054..."
}
```

### 4.4 Verifikasi Signature

```
signature_key = MD5(order_id + status_code + gross_amount + ServerKey)
```

Server Anda harus:
1. Hitung ulang signature_key
2. Bandingkan dengan yang dikirim Midtrans
3. Jika cocok → proses update status order
4. Jika tidak cocol → abaikan (potensi spoofing)

### 4.5 Cara Testing Webhook Lokal

Karena Midtrans tidak bisa kirim ke `localhost`:

1. Install **ngrok**: https://ngrok.com/
2. Jalankan: `ngrok http 3000`
3. Copy URL publik (contoh: `https://abc123.ngrok.io`)
4. Masukkan ke MAP: `https://abc123.ngrok.io/api/webhook/midtrans`
5. Test di Postman dengan `POST /v2/pay/{id}/simulate`

### 4.6 Important Notes

- **Wajib HTTPS** (kecuali untuk sandbox dengan ngrok)
- **Idempotent** — handle duplicate notification
- **Response 200** — wajib dikembalikan agar Midtrans tidak retry
- **Log semua incoming webhook** untuk debugging

---

## 5. Mapping ke Project Fhreiz Fragrance

### 5.1 Schema Changes (Prisma Migration)

Tambahkan field di model `Order` di `prisma/schema.prisma`:

```prisma
model Order {
  // ... existing fields ...
  
  // Payment gateway integration
  paymentMethod    String?    // "midtrans", "bank_transfer", "qris", "cash"
  paymentTransactionId String?  // Transaction ID dari Midtrans
  paymentStatus    String?    // "pending", "capture", "settlement", "expire", "cancel", "deny"
  paymentProvider  String?    // "midtrans"
  
  // ... existing fields ...
}
```

Jalankan migration:
```bash
npx prisma migrate dev --name add_payment_fields
```

### 5.2 Environment Variables

Tambahkan di `.env.example`:

```env
# Midtrans
MIDTRANS_SERVER_KEY=""
MIDTRANS_CLIENT_KEY=""
NEXT_PUBLIC_MIDTRANS_IS_SANDBOX="true"

# RajaOngkir
RAJAONGKIR_API_KEY=""
```

### 5.3 API Routes Baru

| Route | Method | Deskripsi |
|-------|--------|-----------|
| `/api/shipping/cost` | POST | Hitung ongkir via RajaOngkir |
| `/api/payment/midtrans` | POST | Buat Snap token |
| `/api/webhook/midtrans` | POST | Handle webhook notification |

### 5.4 Package Dependencies

```bash
npm install midtrans-client
```

### 5.5 State Machine Mapping

Status dari webhook Midtrans → status di database:

| Midtrans Status | OrderStatus | Keterangan |
|-----------------|-------------|------------|
| `capture` / `settlement` | `PAID` | Pembayaran sukses |
| `pending` | `PENDING_PAYMENT` | Belum bayar |
| `deny` | `CANCELLED` | Ditolak |
| `expire` | `CANCELLED` | Kadaluarsa |
| `cancel` | `CANCELLED` | Dibatalkan |
| `challenge` | `PENDING_PAYMENT` | Perlu tindakan manual |

### 5.6 Checkout Flow

```
┌─────────────────────────────────────────────┐
│  User klik "Checkout"                        │
│                                              │
│  1. POST /api/orders (ONLINE)                │
│     → Order created, status PENDING_PAYMENT  │
│                                              │
│  2. POST /api/payment/midtrans               │
│     → Return Snap token                      │
│     → Redirect ke Midtrans payment page      │
│                                              │
│  3. User bayar di halaman Midtrans           │
│                                              │
│  4. Midtrans kirim webhook                   │
│     POST /api/webhook/midtrans               │
│     → Verify signature                       │
│     → transitionOrder → PAID                 │
│                                              │
│  5. User redirected ke finish URL            │
│     → Lihat status order                     │
└─────────────────────────────────────────────┘
```

---

## 6. Urutan Testing di Postman

### Tahap 1 — RajaOngkir (3 Requests)

| # | Request | Method | URL | Expected |
|---|---------|--------|-----|----------|
| 1 | Get Provinces | GET | `{{BASE_URL_RAJAONGKIR}}/destination/province` | 200 OK dengan daftar provinsi |
| 2 | Get Cities | GET | `{{BASE_URL_RAJAONGKIR}}/destination/city?province=3` | 200 OK dengan daftar kota |
| 3 | Calculate Cost | POST | `{{BASE_URL_RAJAONGKIR}}/calculate/domestic-cost` | 200 OK dengan estimasi ongkir |

### Tahap 2 — Midtrans (3 Requests)

| # | Request | Method | URL | Expected |
|---|---------|--------|-----|----------|
| 4 | Create Transaction | POST | `{{BASE_URL_MIDTRANS}}/v2/pay` | 200 OK dengan token & redirect_url |
| 5 | Check Status | GET | `{{BASE_URL_MIDTRANS}}/v2/{order_id}` | 200 OK dengan status pending |
| 6 | Simulate Webhook | POST | `{{BASE_URL_MIDTRANS}}/v2/pay/{id}/simulate` | Webhook diterima |

### Tahap 3 — Webhook Handler (1 Request)

| # | Request | Method | URL | Expected |
|---|---------|--------|-----|----------|
| 7 | Verify Webhook | POST | `http://localhost:3000/api/webhook/midtrans` | 200 OK dengan status update |

### Tahap 4 — End-to-End (1 Flow)

| # | Flow | Expected |
|---|------|----------|
| 8 | Checkout → Pay → Verify | Order status = PAID |

---

## 7. Troubleshooting

### 7.1 RajaOngkir

| Error | Penyebab | Solusi |
|-------|----------|--------|
| `401 Unauthorized` | API Key salah atau belum di-set | Cek `key` header di Postman |
| `400 Bad Request` | Parameter salah (weight, origin/destination) | Validasi format input |
| `429 Too Many Requests` | Rate limit | Tunggu, cek tier subscription |

### 7.2 Midtrans

| Error | Penyebab | Solusi |
|-------|----------|--------|
| `401 Access denied` | Server Key salah | Cek Basic Auth di Postman |
| `402 Merchant doesn't have access` | Payment method belum aktif | Aktifkan di MAP |
| `411 Token id is missing` | Request body salah | Validasi JSON format |
| `Webhook not received` | URL tidak public | Gunakan ngrok |
| `Invalid signature` | Server Key tidak cocok | Regenerate key di MAP |

### 7.3 Postman-Specific

| Issue | Solusi |
|-------|--------|
| Environment variable tidak bekerja | Pastikan environment dipilih di dropdown atas |
| Auth gagal | Pastikan Basic Auth dengan password kosong |
| SSL certificate error | Nonaktifkan di Settings → Certificates |
| Request timeout | Cek server sedang jalan, cek ngrok |

---

## 8. Referensi Dokumentasi Resmi

### Midtrans
- **Docs Index:** https://docs.midtrans.com/
- **Snap API Overview:** https://docs.midtrans.com/docs/snap-api-overview
- **Getting Started:** https://docs.midtrans.com/docs/snap-preparation
- **Integration Guide:** https://docs.midtrans.com/docs/snap-snap-integration-guide
- **Testing on Sandbox:** https://docs.midtrans.com/docs/testing-payment-on-sandbox
- **Webhooks:** https://docs.midtrans.com/docs/https-notification-webhooks
- **Postman Collection:** https://docs.midtrans.com/docs/midtrans-api-postman-collection
- **API Authorization:** https://docs.midtrans.com/docs/api-authorization-headers
- **Transaction Status Cycle:** https://docs.midtrans.com/docs/transaction-status-cycle
- **Error Codes:** https://docs.midtrans.com/docs/error-code-and-response-code
- **Switch to Production:** https://docs.midtrans.com/docs/switching-to-production-mode

### RajaOngkir
- **Home:** https://rajaongkir.com/docs/
- **Getting Started:** https://rajaongkir.com/docs/shipping-cost/getting_started/about
- **Authorization:** https://rajaongkir.com/docs/shipping-cost/getting_started/apikey
- **Endpoints:** https://rajaongkir.com/docs/shipping-cost/getting_started/endpoint
- **Postman Collection:** https://rajaongkir.com/docs/shipping-cost/getting_started/postman_collection
- **Courier List:** https://rajaongkir.com/docs/shipping-cost/getting_started/courier_availability

---

## Checklist Implementasi

- [ ] Postman terinstall dan workspace dibuat
- [ ] Environment `Fhreiz Sandbox` dibuat dengan variabel yang benar
- [ ] RajaOngkir API Key didaftarkan dan di-set di environment
- [ ] Midtrans akun sandbox didaftarkan dan Server Key di-copy
- [ ] Midtrans Postman Collection di-import
- [ ] Auth Basic Auth dikonfigurasi pada collection
- [ ] Request 1-3 (RajaOngkir) berhasil di-test
- [ ] Request 4-6 (Midtrans) berhasil di-test
- [ ] Webhook endpoint dibuat di project
- [ ] Ngrok dikonfigurasi untuk testing lokal
- [ ] Prisma migration untuk payment field dibuat
- [ ] `.env.example` diperbarui dengan key baru
- [ ] End-to-end flow berhasil

---

## Catatan Proyek

| Detail | Value |
|--------|-------|
| **Project** | Fhreiz Fragrance |
| **Stack** | Next.js 16, React 19, Prisma 7, PostgreSQL |
| **Auth** | Auth.js v5 (Google OAuth + Credentials) |
| **Payment Gateway** | Midtrans (sandbox) |
| **Shipping API** | RajaOngkir |
| **Order Status Machine** | `PENDING_PAYMENT → PAID → SHIPPED → COMPLETED` |
| **Status Machine File** | `src/lib/order-status.ts` |
| **Cron Expiry** | `/api/cron/expire-orders` (30 menit) |
| **Implementation Date** | **17 September 2026** |
| **Payment Gateway** | Midtrans Snap API (sandbox) |
| **Webhook Signature** | SHA512 HMAC |
| **Receipt** | `@media print` CSS (no PDF library) |

---

*Terakhir diperbarui: 17 September 2026 — implementasi Midtrans + webhook + receipt selesai. Diresmikan sebagai kode produksi, bukan lagi panduan Postman.*