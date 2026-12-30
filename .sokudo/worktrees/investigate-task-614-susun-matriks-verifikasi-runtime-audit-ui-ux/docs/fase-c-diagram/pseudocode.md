# Pseudocode Berbasis Source untuk Diagram Fase C

Dokumen ini adalah pasangan teks editable untuk activity diagram A01 sampai A09 dan class/service diagram C01 sampai C05 pada [`diagram-sistem.drawio`](./diagram-sistem.drawio). Pseudocode hanya merepresentasikan perilaku yang ditemukan pada source repository. Dokumen ini tidak mengubah fungsi TypeScript menjadi kelas baru dan tidak mengasumsikan perilaku internal provider eksternal.

## Status pemeriksaan

- Commit source yang diperiksa: `abc13df150ad9f00d72afd06850118d7c270cb3f`.
- Worktree bersih sebelum penyusunan dokumen. Tidak ada perilaku lokal yang belum terlacak untuk diperlakukan sebagai sumber kanonik.
- Sumber kebutuhan: `docs/analisis/use-case/Use_Case_Lengkap_44.docx`.
- Sumber diagram: `docs/fase-c-diagram/diagram-sistem.drawio`, khususnya halaman `00 Indeks dan Keterlacakan`, A01 sampai A09, serta konteks C01 sampai C05.
- Sumber perilaku: file yang dirujuk pada setiap algoritma di bawah.
- Pemeriksaan ini berbasis source dan struktur dokumen. Tidak ada transaksi database, panggilan provider, E2E, atau inspeksi visual diagrams.net yang dijalankan.

### Arti status bukti

- **VERIFIED FROM SOURCE**: route, component, service, model, guard, atau boundary ditemukan langsung pada source dan dirujuk dengan simbol serta rentang baris.
- **INFERRED FROM SOURCE**: hubungan dirangkum dari beberapa bukti source, tetapi tidak memiliki satu jalur implementasi langsung atau belum diverifikasi pada runtime.
- **UNCHECKED**: implementasi kanonik tidak ditemukan atau pembuktiannya memerlukan sistem/provider di luar source yang diperiksa.

Rekap mapping 44 use case pada commit yang diperiksa: 43 `VERIFIED FROM SOURCE`, 0 `INFERRED FROM SOURCE`, dan 1 `UNCHECKED`. Status tersebut tidak berarti telah lulus pengujian runtime.

## Notasi pseudocode

| Notasi | Arti |
|---|---|
| `JIKA`, `JIKA TIDAK`, `SELESAI JIKA` | Keputusan dan akhir cabang |
| `UNTUK SETIAP` | Iterasi |
| `MULAI TRANSAKSI` | Awal unit atomik database |
| `KOMIT` | Seluruh perubahan dalam transaksi berhasil |
| `ROLLBACK` | Seluruh perubahan dalam transaksi dibatalkan karena error |
| `PANGGIL EKSTERNAL` | Batas jaringan/provider, bukan perilaku internal provider |
| `KEMBALIKAN` | Respons atau hasil fungsi |
| `NO-OP` | Tidak ada mutasi domain baru |

## Hubungan dengan class/service diagram

| Halaman aktivitas | Konteks class/service | Batas pemodelan |
|---|---|---|
| A01, A02 | C01 Auth dan User | `NextAuth`, callback, route, dan service tetap fungsi/modul TypeScript. Tidak dimodelkan sebagai kelas domain baru. |
| A03, A09 | C02 Katalog dan Review | Model Prisma menjadi entitas persisten. Service TypeScript tetap modul operasional. |
| A04, A05, A06, A07 | C03 Cart, Order, Payment, Shipping dan C05 boundary eksternal | Snapshot checkout, idempotency checkout, payment log webhook, history, dan provider boundary dibedakan. |
| A08 | C04 Inventory, Supplier, Purchase Order | Ledger stok, PO, receipt, dan item mengikuti model Prisma serta transaction boundary yang ada. |
| Seluruh halaman | C05 Batas Layanan dan Sistem Eksternal | Provider hanya disebut pada titik pemanggilan. Keberhasilan runtime provider tidak diasumsikan. |

## A01 Registrasi, Login, Logout, dan Profil

### ALG-A01-01 Registrasi akun

- **Use case**: S3-1-A.
- **Halaman aktivitas**: A01.
- **Aktor**: Pengunjung; Google sebagai boundary alternatif melalui Auth.js.
- **Input**: nama, email, password, atau pilihan Google.
- **Output**: `{ ok: true }`, respons validasi/rate-limit, atau sesi OAuth melalui Auth.js.
- **Prakondisi**: request berasal dari origin yang diterima; untuk registrasi kredensial, body memenuhi skema.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/register/route.ts`, simbol `POST`, baris 9-60.
  - `src/auth.ts`, konfigurasi `NextAuth`, baris 40-114.

```text
ALGORITMA REGISTRASI_AKUN(request)
  JIKA origin request ditolak
    KEMBALIKAN respons CSRF
  SELESAI JIKA

  JIKA rate limit IP aktif
    KEMBALIKAN 429
  SELESAI JIKA

  VALIDASI body dengan registerSchema
  JIKA tidak valid
    KEMBALIKAN 400 dengan error validasi
  SELESAI JIKA

  NORMALISASI input sesuai schema
  TAMBAH counter rate limit
  CARI User berdasarkan email
  JIKA User ditemukan
    KEMBALIKAN { ok: true } tanpa mengungkap bahwa email sudah terdaftar
  SELESAI JIKA

  HASH password dengan bcrypt cost 12
  SIMPAN User dengan role default dari schema database
  CATAT security event
  KEMBALIKAN { ok: true }

ALTERNATIF GOOGLE
  SERAHKAN autentikasi ke provider Google yang terdaftar pada Auth.js
  JIKA konfigurasi Google tidak lengkap
    provider tidak dipasang atau callback diarahkan ke error OAuth
  SELESAI JIKA
```

### ALG-A01-02 Login dan refresh sesi

- **Use case**: S3-1-F.
- **Halaman aktivitas**: A01.
- **Aktor**: Pengunjung, Pembeli, Admin Toko, Pemilik Toko; Google sebagai boundary alternatif.
- **Input**: email dan password, atau callback Google.
- **Output**: user untuk token JWT, `null` bila login gagal, atau redirect OAuth.
- **Prakondisi**: akun kredensial memiliki `passwordHash`, atau provider Google tersedia.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/lib/auth-callbacks.ts`, simbol `authorizeCredentials`, baris 83-172.
  - `src/auth.ts`, callback `signIn`, `jwt`, `session`, dan `redirect`, baris 85-219.

```text
ALGORITMA LOGIN_KREDENSIAL(credentials)
  JIKA email atau password kosong
    KEMBALIKAN null
  SELESAI JIKA

  NORMALISASI email menjadi huruf kecil dan trim
  COBA baca rate limit email
    JIKA store rate-limit gagal dengan kegagalan store yang dikenali
      CATAT warning dan lanjutkan secara fail-open
    JIKA error lain
      GAGALKAN login dan KEMBALIKAN null melalui catch terluar
  SELESAI COBA

  JIKA email sedang dibatasi
    CATAT security event
    KEMBALIKAN null
  SELESAI JIKA

  CARI User berdasarkan email
  JIKA User tidak ada atau tidak memiliki passwordHash
    CATAT percobaan gagal
    KEMBALIKAN null
  SELESAI JIKA

  BANDINKAN password dengan hash bcrypt
  JIKA tidak cocok
    CATAT percobaan gagal
    KEMBALIKAN null
  SELESAI JIKA

  RESET rate limit email
  KEMBALIKAN id, email, nama, image, dan role User

ALGORITMA REFRESH_JWT(token, userLoginOpsional)
  JIKA ini login baru
    BACA role dan sessionVersion terbaru dari database
    SIMPAN role, sessionVersion, dan roleFetchedAt pada token
    KEMBALIKAN token
  SELESAI JIKA

  JIKA roleFetchedAt belum lewat sekitar 5 menit
    KEMBALIKAN token tanpa query database
  SELESAI JIKA

  CARI User berdasarkan token.sub
  JIKA User tidak ada ATAU sessionVersion token tidak sama dengan database
    KEMBALIKAN token kosong untuk menolak sesi
  SELESAI JIKA

  PERBARUI role, sessionVersion, dan roleFetchedAt
  KEMBALIKAN token

CATATAN
  Perubahan role atau password menaikkan sessionVersion, tetapi sesi JWT lama
  baru ditolak ketika callback JWT melakukan refresh database berikutnya,
  sekitar setelah jendela lima menit. Source tidak membuktikan logout seketika.
```

### ALG-A01-03 Logout

- **Use case**: S3-1-G.
- **Halaman aktivitas**: A01.
- **Aktor**: pengguna yang telah login.
- **Input**: aksi keluar pada navbar.
- **Output**: sesi Auth.js diakhiri dan browser diarahkan ke `/`.
- **Prakondisi**: komponen menerima status sesi terautentikasi.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/components/layout/Navbar.tsx`, handler `signOut`, baris 168-175 dan 242-247.
  - `src/auth.ts`, binding `signOut` dari `NextAuth`, baris 40-40.

```text
ALGORITMA LOGOUT()
  PANGGIL signOut Auth.js dengan callbackUrl "/"
  SERAHKAN penghapusan/akhir sesi kepada Auth.js
  ARAHKAN browser ke halaman utama
```

### ALG-A01-04 Reset password

- **Use case**: S3-6-C.
- **Halaman aktivitas**: A01.
- **Aktor**: Pengunjung; layanan email sebagai boundary eksternal.
- **Input**: email pada permintaan reset; token dan password baru pada penyelesaian reset.
- **Output**: respons generik `{ ok: true }`, atau error token/validasi.
- **Prakondisi**: origin diterima dan request tidak terkena rate limit.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/auth/forgot-password/route.ts`, simbol `POST`, baris 12-65.
  - `src/app/api/auth/reset-password/route.ts`, simbol `POST`, baris 10-71.

```text
ALGORITMA MINTA_RESET_PASSWORD(request)
  VALIDASI origin, rate limit, dan body email
  TAMBAH counter rate limit
  CARI User berdasarkan email
  JIKA User tidak ada ATAU tidak memiliki passwordHash
    KEMBALIKAN { ok: true } agar keberadaan email tidak terungkap
  SELESAI JIKA

  BUAT token acak dan expiry satu jam
  SIMPAN hash token, email, dan expiry
  BENTUK tautan reset
  PANGGIL EKSTERNAL pengiriman email secara fire-and-forget
  KEMBALIKAN { ok: true }

ALGORITMA SELESAIKAN_RESET_PASSWORD(request)
  VALIDASI origin, rate limit, token, dan password baru
  CARI PasswordResetToken menggunakan hash token
  JIKA token tidak ada ATAU kedaluwarsa
    KEMBALIKAN 400
  SELESAI JIKA

  HASH password baru
  MULAI TRANSAKSI
    PERBARUI User.passwordHash
    NAIKKAN User.sessionVersion
    HAPUS token agar hanya dapat dipakai sekali
  JIKA salah satu operasi gagal
    ROLLBACK
    KEMBALIKAN 500 generik
  JIKA TIDAK
    KOMIT
    KEMBALIKAN { ok: true }
  SELESAI JIKA
```

### ALG-A01-05 Mengubah password sendiri

- **Use case**: S3-6-A.
- **Halaman aktivitas**: A01.
- **Aktor**: pengguna terautentikasi.
- **Input**: password lama dan password baru.
- **Output**: `{ ok: true }`, 400/401/409 untuk error bisnis, atau 500 generik.
- **Prakondisi**: sesi valid dan akun memiliki password kredensial.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/profile/password/route.ts`, simbol `PATCH`, baris 8-38.
  - `src/lib/profile-password-service.ts`, simbol `changeOwnPassword`, baris 11-40.

```text
ALGORITMA UBAH_PASSWORD_SENDIRI(userId, passwordLama, passwordBaru)
  VALIDASI sesi, origin, rate limit, dan body
  CARI User dengan passwordHash dan sessionVersion
  JIKA User tidak ada
    KEMBALIKAN 401
  JIKA passwordHash kosong
    KEMBALIKAN 400 karena akun belum memiliki password kredensial
  JIKA password lama tidak cocok
    KEMBALIKAN 400
  SELESAI JIKA

  HASH password baru
  UPDATE MANY User
    DENGAN syarat id, passwordHash lama, dan sessionVersion lama masih sama
    SET passwordHash baru dan sessionVersion + 1
  JIKA jumlah baris berubah bukan 1
    KEMBALIKAN 409 karena terjadi perubahan konkuren
  JIKA TIDAK
    KEMBALIKAN { ok: true }
  SELESAI JIKA
```

### ALG-A01-06 Memperbarui profil sendiri

- **Use case**: S3-6-B.
- **Halaman aktivitas**: A01.
- **Aktor**: pengguna terautentikasi.
- **Input**: nama, image opsional, website opsional.
- **Output**: profil yang diperbarui atau error 400/401.
- **Prakondisi**: sesi valid; URL image, bila dikirim, harus berasal dari folder profil pengguna sendiri.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/profile/route.ts`, simbol `PATCH`, baris 10-42.
  - `src/app/api/sign-cloudinary-params/route.ts`, simbol `POST`, baris 23-84.

```text
ALGORITMA PERBARUI_PROFIL(request, sessionUserId)
  JIKA sesi tidak ada
    KEMBALIKAN 401
  SELESAI JIKA
  VALIDASI origin dan body profil
  JIKA image dikirim dan bukan URL unggahan milik sessionUserId
    KEMBALIKAN 400
  SELESAI JIKA

  UPDATE User WHERE id = sessionUserId
  JANGAN menerima userId target dari body atau parameter
  REVALIDASI cache katalog
  CATAT security event
  KEMBALIKAN nama, image, dan website terbaru
```

## A02 Hak Akses dan Administrasi Akun

### ALG-A02-01 Melihat daftar akun

- **Use case**: S1-3-A.
- **Halaman aktivitas**: A02.
- **Aktor**: Pemilik Toko.
- **Input**: query pencarian dan halaman.
- **Output**: daftar akun terpaginasikan beserta role dan jumlah review.
- **Prakondisi**: sesi valid dan role owner.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/users/route.ts`, simbol `GET`, baris 16-50.

```text
ALGORITMA LIHAT_DAFTAR_AKUN(request)
  JIKA sesi tidak ada
    KEMBALIKAN 401
  SELESAI JIKA
  VALIDASI origin
  JIKA role bukan owner
    KEMBALIKAN 403
  SELESAI JIKA

  BACA q dan page, dengan page minimum 1
  BENTUK filter nama/email bila q tidak kosong
  HITUNG total akun dan total halaman
  AMBIL maksimal 10 akun sesuai halaman
  KEMBALIKAN users, total, totalPages, dan currentPage
```

### ALG-A02-02 Mengubah peran akun

- **Use case**: S1-3-B.
- **Halaman aktivitas**: A02.
- **Aktor**: Pemilik Toko.
- **Input**: target user ID dan role `user`, `admin`, atau `owner`.
- **Output**: akun dengan role baru, no-op bila sama, atau 404/409/500.
- **Prakondisi**: sesi owner valid; target bukan akun aktor sendiri.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/users/[id]/route.ts`, simbol `PATCH`, baris 32-55.
  - `src/lib/user-role-service.ts`, simbol `changeUserRole`, baris 49-76.
  - `src/auth.ts`, callback `jwt`, baris 115-183.

```text
ALGORITMA UBAH_ROLE_AKUN(actorUserId, targetUserId, roleBaru)
  VALIDASI sesi, origin, role owner, dan body role
  MULAI TRANSAKSI
    JIKA actorUserId = targetUserId
      ROLLBACK dan KEMBALIKAN 409
    SELESAI JIKA

    KUNCI semua owner dan target dengan FOR UPDATE
    JIKA target tidak ada
      ROLLBACK dan KEMBALIKAN 404
    SELESAI JIKA
    JIKA target adalah owner terakhir dan roleBaru bukan owner
      ROLLBACK dan KEMBALIKAN 409
    SELESAI JIKA
    JIKA role target sudah sama
      KOMIT tanpa update dan KEMBALIKAN target
    SELESAI JIKA

    UPDATE role target dan NAIKKAN sessionVersion
  KOMIT
  REVALIDASI cache katalog
  KEMBALIKAN akun terbaru

CATATAN
  JWT aktif membaca role/sessionVersion dari database pada refresh berkala,
  sehingga perubahan role tidak dibuktikan efektif seketika pada semua sesi lama.
```

## A03 Katalog, Koleksi, dan Detail Parfum

### ALG-A03-01 Menelusuri katalog dan melihat detail

- **Use case**: S3-2-A, S3-2-D.
- **Halaman aktivitas**: A03.
- **Aktor**: Pengunjung atau Pembeli.
- **Input**: filter accord, brand, gender, harga, sort, halaman, atau slug.
- **Output**: daftar terpaginasikan, detail parfum, atau empty/not-found.
- **Prakondisi**: tidak ada autentikasi wajib untuk pembacaan publik.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/lib/parfum-service.ts`, simbol `getParfumListDb`, baris 146-203.
  - `src/lib/parfum-service.ts`, simbol `getParfumDetailDb`, baris 205-299.

```text
ALGORITMA TELUSURI_KATALOG(filter, page, pageSize)
  BENTUK where dari accord, brand, gender, dan rentang harga
  JALANKAN paralel:
    AMBIL baris parfum terurut dan terpaginasikan
    HITUNG total baris dengan filter yang sama
  KEMBALIKAN items, total, page, pageSize, dan hasMore
  JIKA items kosong
    KEMBALIKAN daftar kosong yang valid, bukan data rekaan
  SELESAI JIKA

ALGORITMA LIHAT_DETAIL_PARFUM(slug)
  CARI id parfum berdasarkan slug
  JIKA tidak ada
    KEMBALIKAN null untuk dipetakan menjadi not-found
  SELESAI JIKA
  JALANKAN paralel:
    AMBIL parfum, brand, accords, notes, 10 review terbaru, dan total review
    HITUNG agregat vote performa
  BENTUK DTO detail dan badge verifiedPurchase dari orderItemId review
  KEMBALIKAN detail
```

### ALG-A03-02 Mengelola data katalog

- **Use case**: S2-2-A, S2-2-B, S2-2-C.
- **Halaman aktivitas**: A03.
- **Aktor**: Admin Toko atau Pemilik Toko yang memenuhi `isAdminRole`.
- **Input**: data parfum, brand, note, atau accord.
- **Output**: resource baru/terbarui/terhapus atau error 400/403/404/409.
- **Prakondisi**: sesi admin dan origin valid.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/parfum/route.ts`, simbol `POST`, baris 16-77.
  - `src/app/api/admin/parfum/[id]/route.ts`, simbol `PATCH` dan `DELETE`, baris 11-140.
  - `src/app/api/admin/brands/[id]/route.ts`, simbol `DELETE`, baris 48-78.
  - `src/app/api/admin/notes/[id]/route.ts`, simbol `DELETE`, baris 66-105.
  - `src/app/api/admin/accords/[id]/route.ts`, simbol `DELETE`, baris 43-73.

```text
ALGORITMA TAMBAH_PARFUM(input, adminId)
  VALIDASI role admin, origin, dan parfumCreateSchema
  JIKA slug sudah dipakai
    KEMBALIKAN 409
  SELESAI JIKA

  MULAI TRANSAKSI
    BUAT Parfum dengan stok dari input dan default source yang relevan
    BUAT StockMovement OPENING_BALANCE, termasuk bila stok = 0
  JIKA salah satu operasi gagal
    ROLLBACK
  JIKA TIDAK
    KOMIT
  SELESAI JIKA
  REVALIDASI katalog
  KEMBALIKAN 201

ALGORITMA UBAH_DATA_KATALOG(resource, id, input)
  VALIDASI role, origin, dan skema parsial resource
  JIKA resource tidak ditemukan
    KEMBALIKAN 404
  SELESAI JIKA
  JIKA identitas unik baru bertabrakan
    KEMBALIKAN 409
  SELESAI JIKA
  JIKA resource = Parfum dan body membawa key stock
    KEMBALIKAN 400 dan arahkan ke penyesuaian stok
  SELESAI JIKA
  UPDATE hanya field yang dikirim
  REVALIDASI katalog
  KEMBALIKAN resource terbaru

ALGORITMA HAPUS_DATA_KATALOG(resource, id)
  VALIDASI role dan origin
  JIKA resource tidak ditemukan
    KEMBALIKAN 404
  SELESAI JIKA
  JIKA resource Brand/Note/Accord masih dipakai
    KEMBALIKAN 409 tanpa menghapus
  JIKA resource Parfum
    HAPUS Parfum dan biarkan relasi Cascade yang didefinisikan schema berjalan
  JIKA TIDAK
    HAPUS resource yang tidak lagi direferensikan
  SELESAI JIKA
  REVALIDASI katalog

CATATAN KONFLIK DOKUMEN
  Deskripsi use case menyatakan pemeriksaan keterkaitan sebelum penghapusan.
  Source menerapkannya pada Brand, Note, dan Accord, sedangkan penghapusan
  Parfum secara eksplisit mengandalkan relasi Cascade. Pseudocode tidak
  menyamakan kedua perilaku tersebut.
```

### ALG-A03-03 Mengelola gambar produk

- **Use case**: S2-3-B.
- **Halaman aktivitas**: A03.
- **Aktor**: Admin Toko; Cloudinary sebagai boundary eksternal.
- **Input**: parameter penandatanganan unggahan yang dibatasi.
- **Output**: signature private/no-store atau error 400/401/403/429/500.
- **Prakondisi**: sesi valid, origin valid, dan konfigurasi Cloudinary tersedia.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/sign-cloudinary-params/route.ts`, simbol `POST`, baris 23-84.
  - `src/app/api/admin/parfum/[id]/route.ts`, field `imageUrl` pada `PATCH`, baris 64-106.

```text
ALGORITMA SIAPKAN_UNGGAH_GAMBAR(request, session)
  VALIDASI sesi, origin, rate limit, timestamp, folder, public_id, dan koordinat
  JIKA unggahan profil
    PAKSA folder dan public_id milik user sendiri
  JIKA unggahan admin
    IZINKAN hanya folder katalog yang ditetapkan
    TOLAK public_id admin yang dikirim client
  SELESAI JIKA
  JIKA konfigurasi Cloudinary tidak lengkap
    KEMBALIKAN 500
  SELESAI JIKA
  BUAT signature menggunakan SDK Cloudinary
  KEMBALIKAN signature dengan Cache-Control private, no-store

  PANGGIL EKSTERNAL upload Cloudinary dari client
  SETELAH URL hasil tersedia, SIMPAN imageUrl melalui create/update resource
```

### ALG-A03-04 Mengelola koleksi pribadi

- **Use case**: S3-9-A.
- **Halaman aktivitas**: A03.
- **Aktor**: Pembeli terautentikasi.
- **Input**: parfumId atau permintaan daftar koleksi.
- **Output**: `{ added: boolean }`, status keanggotaan, atau daftar koleksi.
- **Prakondisi**: sesi valid untuk seluruh operasi.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/collections/route.ts`, simbol `POST` dan `GET`, baris 12-52.
  - `src/lib/collection-service.ts`, simbol `toggleCollection`, `isInCollection`, `getUserCollections`, baris 7-54.

```text
ALGORITMA TOGGLE_KOLEKSI(userId, parfumId)
  VALIDASI sesi, origin, dan parfumId
  MULAI TRANSAKSI
    CARI Collection berdasarkan pasangan userId dan parfumId
    JIKA ada
      HAPUS Collection
      HASIL added = false
    JIKA TIDAK
      COBA BUAT Collection
      JIKA kalah race unique P2002
        HAPUS baris pasangan tersebut dan HASIL added = false
      JIKA TIDAK
        HASIL added = true
      SELESAI JIKA
    SELESAI JIKA
  KOMIT
  REVALIDASI katalog
  KEMBALIKAN HASIL

ALGORITMA BACA_KOLEKSI(userId, parfumIdOpsional)
  JIKA parfumId tersedia
    KEMBALIKAN apakah pasangan userId-parfumId ada
  JIKA TIDAK
    KEMBALIKAN seluruh koleksi user, terbaru lebih dulu
  SELESAI JIKA
```

## A04 Checkout Online dan Perhitungan Pengiriman

### ALG-A04-01 Mengelola keranjang

- **Use case**: S3-3-A.
- **Halaman aktivitas**: A04.
- **Aktor**: Pembeli terautentikasi.
- **Input**: parfumId, quantity, itemId, atau perintah clear.
- **Output**: cart canonical dari server, null/not-found, atau error stok/kuantitas.
- **Prakondisi**: cart selalu diikat ke userId sesi, bukan cartId dari client.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/lib/cart-service.ts`, simbol `getCart`, baris 68-109.
  - `src/lib/cart-service.ts`, simbol `addToCart`, `updateCartItemQuantity`, `removeCartItem`, `clearCart`, baris 117-290.
  - `src/app/api/cart/route.ts`, simbol `GET`, `POST`, `DELETE`, baris 11-73.

```text
ALGORITMA TAMBAH_KE_KERANJANG(userId, parfumId, quantity)
  VALIDASI quantity bilangan bulat 1 sampai 20
  CARI atau BUAT Cart milik userId
  JIKA create Cart kalah race unique
    BACA Cart yang dibuat request pemenang
  SELESAI JIKA

  MULAI TRANSAKSI
    CARI Parfum
    JIKA tidak ada KEMBALIKAN 404 melalui error bisnis
    JIKA stok habis KEMBALIKAN error stok
    KUNCI Cart dengan FOR UPDATE
    HITUNG desired = quantity lama + quantity baru
    JIKA desired melebihi stok atau 20
      ROLLBACK dan KEMBALIKAN error
    SELESAI JIKA
    UPSERT CartItem
  KOMIT
  KEMBALIKAN cart canonical dari database

ALGORITMA UBAH_ATAU_HAPUS_ITEM(userId, itemId, quantityOpsional)
  CARI CartItem dengan filter itemId DAN cart.userId
  JIKA tidak ada KEMBALIKAN null
  JIKA hapus ATAU quantity <= 0
    HAPUS item
  JIKA TIDAK
    VALIDASI quantity terhadap batas dan stok
    UPDATE quantity
  SELESAI JIKA
  KEMBALIKAN cart canonical
```

### ALG-A04-02 Mengelola alamat pengiriman

- **Use case**: S3-3-E.
- **Halaman aktivitas**: A04.
- **Aktor**: Pembeli terautentikasi.
- **Input**: data alamat, addressId, atau perintah set-default/delete.
- **Output**: daftar alamat canonical atau error 401/404/409.
- **Prakondisi**: seluruh writer memfilter `userId` sesi dan mengunci baris user.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/lib/address-service.ts`, simbol `createUserAddress`, baris 93-145.
  - `src/lib/address-service.ts`, simbol `updateUserAddress`, baris 147-192.
  - `src/lib/address-service.ts`, simbol `setDefaultUserAddress`, baris 194-239.
  - `src/lib/address-service.ts`, simbol `deleteUserAddress`, baris 241-289.

```text
ALGORITMA BUAT_ALAMAT(userId, input)
  MULAI TRANSAKSI
    KUNCI User dengan FOR UPDATE
    JIKA User tidak ada KEMBALIKAN 401
    HITUNG jumlah alamat
    JIKA jumlah >= 3 KEMBALIKAN 409
    BUAT Address
    SET isDefault = true hanya bila alamat pertama
    BACA daftar alamat terbaru
  KOMIT
  KEMBALIKAN daftar alamat

ALGORITMA UBAH_ALAMAT(userId, addressId, input)
  MULAI TRANSAKSI
    KUNCI User
    CARI Address dengan id DAN userId
    JIKA tidak ada KEMBALIKAN 404
    UPDATE hanya field yang dikirim
    BACA daftar alamat terbaru
  KOMIT

ALGORITMA SET_DEFAULT_ALAMAT(userId, addressId)
  MULAI TRANSAKSI
    KUNCI User dan validasi kepemilikan Address
    JIKA target sudah default
      KEMBALIKAN daftar tanpa mengubah updatedAt
    SELESAI JIKA
    NONAKTIFKAN default lama
    AKTIFKAN target sebagai default
  KOMIT

ALGORITMA HAPUS_ALAMAT(userId, addressId)
  MULAI TRANSAKSI
    KUNCI User dan validasi kepemilikan Address
    HAPUS target
    JIKA target adalah default dan masih ada alamat lain
      PILIH alamat tertua secara deterministik sebagai default baru
    SELESAI JIKA
  KOMIT
```

### ALG-A04-03 Checkout order online idempoten

- **Use case**: S3-3-B.
- **Halaman aktivitas**: A04.
- **Aktor**: Pembeli terautentikasi.
- **Input**: `Idempotency-Key`, snapshot tujuan, courier/service, shippingCost klaim, dan paymentMethod Midtrans.
- **Output**: order baru 201, replay 200, atau error 400/401/403/409/429/500/502/503.
- **Prakondisi**: key idempotency UUID valid, channel ONLINE, paymentMethod Midtrans, cart tidak kosong, dan konfigurasi pembayaran tersedia.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/orders/route.ts`, simbol `POST`, baris 49-303.
  - `src/lib/idempotency-service.ts`, simbol `handleIdempotency` dan `completeIdempotency`, baris 191-305.
  - `src/lib/order-service.ts`, simbol `verifyShippingServerSide`, baris 172-218.
  - `src/lib/order-service.ts`, simbol `createOrder`, baris 283-529.
  - `src/lib/stock-service.ts`, simbol `decrementStock`, baris 29-67.

```text
ALGORITMA CHECKOUT_ONLINE(request)
  PARSE Idempotency-Key sebelum autentikasi
  JIKA key tidak valid KEMBALIKAN 400
  VALIDASI sesi, origin, rate limit, batas pending order, dan body
  JIKA channel ONLINE dan paymentMethod bukan midtrans KEMBALIKAN 400
  JIKA Midtrans belum dikonfigurasi KEMBALIKAN 503

  HASIL_KEY = handleIdempotency(key, identitas request, hash payload)
  JIKA key dimiliki pihak lain, payload berbeda, masih in-progress, atau expired
    KEMBALIKAN status idempotency yang sesuai
  SELESAI JIKA
  JIKA HASIL_KEY = replay
    BACA order milik user
    JIKA ditemukan KEMBALIKAN order 200 tanpa membuat order atau mengurangi stok
  SELESAI JIKA

  PRA-TRANSAKSI:
    BACA cart untuk menghitung berat
    PANGGIL EKSTERNAL layanan ongkir di luar transaksi
    COCOKKAN service secara tepat dan shippingCost client dengan hasil fresh
    JIKA upstream validasi gagal KEMBALIKAN 400
    JIKA upstream timeout/5xx/429 LEMPAR ShippingError untuk dipetakan 502

  MULAI TRANSAKSI createOrder
    JIKA Order dengan userId + idempotencyKey aktif sudah ada
      KEMBALIKAN Order existing tanpa mutasi stok
    SELESAI JIKA
    KUNCI Cart dengan FOR UPDATE
    CEK ulang replay setelah lock
    JIKA Cart tidak ada/kosong ROLLBACK dan KEMBALIKAN 400
    HITUNG ulang berat dalam transaksi
    JIKA berat berubah setelah verifikasi ongkir ROLLBACK
    VALIDASI harga dan stok setiap item
    HITUNG subtotal dari harga database
    SET shippingServer dari hasil verifikasi, bukan klaim client
    BUAT Order, OrderItem, snapshot alamat/ongkir, expiry, dan status PENDING_PAYMENT
    UNTUK SETIAP item
      decrementStock dengan update bersyarat stock >= quantity
      BUAT StockMovement SALE
      JIKA satu decrement gagal ROLLBACK seluruh order, item, history, cart, dan ledger
    SELESAI UNTUK
    BUAT OrderStatusHistory dari null ke PENDING_PAYMENT
    HAPUS seluruh CartItem
  KOMIT

  COBA completeIdempotency(key, order.id)
    JIKA gagal
      CATAT error; JANGAN membatalkan order yang sudah commit
  SELESAI COBA
  REVALIDASI katalog
  KEMBALIKAN order 201

BATAS PENTING
  Stok dikurangi pada checkout di dalam createOrder.
  Webhook pembayaran tidak melakukan decrement kedua.
```

## A05 Pembayaran dan Webhook Midtrans

### ALG-A05-01 Membuat atau memakai ulang token pembayaran

- **Use case**: S3-3-D.
- **Halaman aktivitas**: A05.
- **Aktor**: Pembeli; Midtrans sebagai boundary eksternal.
- **Input**: orderId, amount klaim opsional, dan channel ONLINE.
- **Output**: snapToken/redirectUrl baru atau reused, atau error 400/403/404/409/410/429/500/503/504.
- **Prakondisi**: sesi valid, order PENDING_PAYMENT, channel sesuai, dan order dimiliki user atau user admin.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/payment/midtrans/checkout/route.ts`, simbol `POST`, baris 26-172.
  - `src/lib/midtrans-token-service.ts`, simbol `getOrCreateMidtransToken`, baris 42-100.

```text
ALGORITMA DAPATKAN_TOKEN_MIDTRANS(orderId, user, claimedAmount)
  VALIDASI sesi, origin, rate limit, dan orderId
  MULAI TRANSAKSI
    SET lock_timeout dan statement_timeout lokal
    KUNCI Order dengan FOR UPDATE
    JIKA Order tidak ada KEMBALIKAN 404
    JIKA ONLINE dan bukan pemilik/admin KEMBALIKAN 403 sebagai not-found aman
    JIKA channel atau status bukan yang diharapkan KEMBALIKAN 400
    JIKA claimedAmount numerik tidak sama dengan total server KEMBALIKAN 409
    JIKA order kedaluwarsa KEMBALIKAN 410
    JIKA snapToken belum kedaluwarsa
      KEMBALIKAN token existing dengan reused = true
    SELESAI JIKA

    PANGGIL EKSTERNAL createSnapToken dengan timeout aplikasi
    JIKA provider terlalu lama KEMBALIKAN 504 melalui error service
    SIMPAN snapToken, expiry, paymentMethod, dan paymentStatus
  KOMIT
  JIKA token baru
    PANGGIL EKSTERNAL email konfirmasi secara fire-and-forget
  SELESAI JIKA
  KEMBALIKAN token dan redirectUrl

CATATAN BOUNDARY
  Source menahan row lock selama panggilan provider pada fungsi ini.
  Pseudocode tidak mengklaim transaksi provider ikut rollback bila commit lokal gagal.
```

### ALG-A05-02 Memproses webhook Midtrans

- **Use case**: S3-3-D.
- **Halaman aktivitas**: A05.
- **Aktor**: Server Midtrans.
- **Input**: payload webhook, signature_key, gross_amount mentah, transaction_id, transaction_status, fraud_status.
- **Output**: 200 untuk hasil deterministik/no-retry, 404 untuk order tidak ada, atau 500 untuk invariant/transient agar provider dapat retry.
- **Prakondisi**: payload lolos skema dan signature SHA512 valid.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/webhook/midtrans/route.ts`, simbol `POST`, baris 17-179.
  - `src/lib/midtrans-service.ts`, simbol `verifySignature` dan `mapMidtransStatusToOrderStatus`, baris 259-295.
  - `src/lib/order-service.ts`, simbol `processMidtransNotification`, baris 703-892.
  - `src/lib/order-service.ts`, simbol `setPaymentTransactionIdOnce`, baris 549-561.
  - `src/lib/order-service.ts`, simbol `verifyGrossAmount`, baris 1323-1428.

```text
ALGORITMA WEBHOOK_MIDTRANS(request)
  BACA rawText dari clone request
  AMBIL gross_amount mentah sebagai string untuk input signature
  VALIDASI bentuk payload dengan webhookSchema
  JIKA payload cacat
    CATAT warning
    KEMBALIKAN 200 { error } agar payload deterministik tidak di-retry
  SELESAI JIKA

  VERIFIKASI signature timing-safe:
    SHA512(order_id + status_code + gross_amount_mentah + serverKey)
  JIKA serverKey tidak tersedia KEMBALIKAN 500
  JIKA signature tidak valid KEMBALIKAN 200 { error } tanpa mutasi

  MULAI TRANSAKSI
    KUNCI Order dengan FOR UPDATE
    JIKA Order tidak ada
      KOMIT tanpa mutasi dan HASIL not-found
    SELESAI JIKA

    JIKA status Order bukan PENDING_PAYMENT
      KOMIT tanpa mutasi dan HASIL final-noop
      CATAT bahwa nama outcome source adalah final-noop, tetapi guard berlaku
      untuk setiap status non-PENDING_PAYMENT, termasuk PROCESSING
      CATAT bahwa guard non-PENDING_PAYMENT berjalan sebelum verifikasi gross
    SELESAI JIKA

    BACA OrderItem
    HITUNG expectedGross = jumlah harga snapshot x quantity + shippingCost server
    JIKA order tanpa item
      KOMIT tanpa mutasi dan HASIL empty-order
    JIKA gross tidak cocok di luar toleransi
      KOMIT tanpa mutasi dan HASIL gross-mismatch
    SELESAI JIKA

    JIKA transaction_status = capture dan fraud_status bukan accept
      KOMIT tanpa PaymentLog dan HASIL capture-not-accepted
    SELESAI JIKA

    PETAKAN status Midtrans ke OrderStatus
    JIKA transisi ilegal
      KOMIT tanpa mutasi dan HASIL illegal-transition
    SELESAI JIKA

    BUAT PaymentLog dengan unique(orderId, transactionId, transactionStatus)
    SET paymentTransactionId hanya bila kolom masih NULL
    JIKA status hasil sama dengan status Order
      UPDATE paymentStatus tanpa history baru
      KOMIT dan HASIL recorded
    SELESAI JIKA

    JIKA status hasil = CANCELLED
      UNTUK SETIAP item yang masih memiliki parfumId
        restoreStock dan BUAT StockMovement CANCEL_RESTORE
      SELESAI UNTUK
    SELESAI JIKA
    UPDATE status, timestamp terkait, dan paymentStatus
    BUAT OrderStatusHistory
  KOMIT

  JIKA insert PaymentLog gagal karena triple unique yang sama
    ROLLBACK transaksi dan KEMBALIKAN 200 duplicate, tanpa mutasi baru
  JIKA error database/transient lain
    ROLLBACK dan KEMBALIKAN 500 agar Midtrans retry
  PETAKAN hasil deterministik:
    not-found -> 404
    final-noop untuk semua status non-PENDING_PAYMENT -> 200 { error }
    gross-mismatch, capture-not-accepted, illegal-transition -> 200 { error }
    empty-order -> 500 karena invariant order tanpa item
    recorded -> 200 OK
  JIKA transisi diterapkan
    SETELAH commit, kirim notifikasi status best-effort
    KEMBALIKAN 200 OK
  SELESAI JIKA

BATAS STOK
  Webhook tidak mengurangi stok. Decrement telah dimiliki checkout.
```

## A06 Pemrosesan dan Pelacakan Pesanan Online

### ALG-A06-01 Melihat daftar dan detail status pesanan

- **Use case**: S3-4-A, S2-5-A.
- **Halaman aktivitas**: A06.
- **Aktor**: Pembeli untuk order sendiri; Admin Toko untuk daftar admin.
- **Input**: userId sesi, filter status, page, limit, atau orderId.
- **Output**: daftar, detail, timeline status, courier/service, dan nomor resi bila tersedia.
- **Prakondisi**: sesi valid dan kepemilikan/role sesuai.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/orders/route.ts`, simbol `GET`, baris 322-368.
  - `src/lib/order-service.ts`, simbol `listOrders`, baris 1086-1129.
  - `src/lib/order-service.ts`, simbol `getOrderById`, baris 1131-1177.
  - `src/app/(storefront)/orders/[id]/page.tsx`, rendering tracking, baris 404-420.

```text
ALGORITMA DAFTAR_ORDER_SENDIRI(userId, filter)
  VALIDASI sesi
  VALIDASI status terhadap enum aktual
  BENTUK where = userId DAN status opsional
  JALANKAN transaction read untuk list dan count
  KEMBALIKAN data dan metadata pagination
  JIKA halaman di luar rentang
    KEMBALIKAN data kosong dengan metadata valid
  SELESAI JIKA

ALGORITMA DETAIL_ORDER(id, userId, isAdmin)
  BACA Order, OrderItem, dan statusHistory urut lama ke baru
  JIKA tidak ada ATAU bukan pemilik dan bukan admin
    KEMBALIKAN null
  SELESAI JIKA
  BENTUK timeline tanpa mengekspos changedBy
  KEMBALIKAN status aplikasi, history, courier, service, dan trackingNumber

CATATAN
  Tracking adalah status/history aplikasi dan nomor resi. Tidak ada lokasi kurir live.
```

### ALG-A06-02 Memperbarui status, resi, dan notifikasi

- **Use case**: S2-5-B, S2-5-C, S2-5-D.
- **Halaman aktivitas**: A06.
- **Aktor**: Admin Toko atau Pemilik Toko.
- **Input**: orderId, status target, trackingNumber opsional.
- **Output**: status baru, 400/403/409, atau 500.
- **Prakondisi**: role admin, origin valid, dan transisi diizinkan state machine.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/orders/[id]/route.ts`, simbol `PATCH`, baris 14-65.
  - `src/lib/order-status.ts`, konstanta `TRANSITIONS`, `ORDER_STATUSES`, dan `normalizeTrackingNumber`, baris 17-59.
  - `src/lib/order-service.ts`, simbol `transitionOrder`, baris 924-1046.
  - `src/lib/order-notifications.ts`, simbol `notifyOrderStatusChange`, baris 14-38.

```text
ALGORITMA TRANSISI_ORDER_ADMIN(orderId, statusTarget, trackingNumber, adminId)
  VALIDASI role admin, origin, dan statusTarget terhadap enum:
    PENDING_PAYMENT, PAID, PROCESSING, SHIPPED, COMPLETED, CANCELLED
  NORMALISASI trackingNumber

  MULAI TRANSAKSI
    BACA Order dan item
    JIKA Order tidak ada KEMBALIKAN error bisnis
    SET paymentTransactionId first-write-wins bila patch payment tersedia
    JIKA status saat ini = statusTarget
      UPDATE paymentStatus hanya bila dikirim; jangan buat history baru
      KOMIT dan KEMBALIKAN existing/updated
    SELESAI JIKA
    JIKA transisi tidak ada pada TRANSITIONS
      ROLLBACK dan KEMBALIKAN 400/409
    SELESAI JIKA
    JIKA pelunasan manual ONLINE
      ROLLBACK dan KEMBALIKAN 409
    SELESAI JIKA
    JIKA statusTarget = SHIPPED dan channel ONLINE dan resi tidak valid
      ROLLBACK dan KEMBALIKAN 400
    SELESAI JIKA
    JIKA statusTarget = CANCELLED
      restoreStock untuk setiap item yang masih memiliki parfumId
    SELESAI JIKA
    UPDATE status, timestamp, trackingNumber, dan paymentStatus yang relevan
    BUAT OrderStatusHistory
  KOMIT

  SETELAH commit, JIKA status benar-benar berubah
    PANGGIL EKSTERNAL email status hanya untuk order ONLINE dengan email snapshot
    GAGAL kirim tidak membatalkan transisi
  SELESAI JIKA
```

### ALG-A06-03 Mengonfirmasi pesanan diterima

- **Use case**: S3-4-E.
- **Halaman aktivitas**: A06.
- **Aktor**: Pembeli pemilik order.
- **Input**: orderId.
- **Output**: status COMPLETED atau error 400/401/404/500.
- **Prakondisi**: order ONLINE milik user dan berstatus SHIPPED.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/orders/[id]/receive/route.ts`, simbol `POST`, baris 18-58.
  - `src/lib/order-service.ts`, simbol `transitionOrder`, baris 924-1046.

```text
ALGORITMA KONFIRMASI_DITERIMA(orderId, userId)
  VALIDASI origin dan sesi
  BACA Order dengan id
  JIKA tidak ada, bukan milik user, atau channel bukan ONLINE
    KEMBALIKAN 404 agar keberadaan order lain tidak bocor
  SELESAI JIKA
  JIKA status bukan SHIPPED
    KEMBALIKAN 400
  SELESAI JIKA
  PANGGIL transitionOrder(orderId, COMPLETED, userId)
  REVALIDASI katalog
  KEMBALIKAN status COMPLETED
```

### ALG-A06-04 Menampilkan dan mencetak invoice

- **Use case**: S3-5-A.
- **Halaman aktivitas**: A06.
- **Aktor**: Pembeli pemilik order.
- **Input**: orderId dan userId sesi.
- **Output**: data invoice atau not-found; cetak melalui dialog browser.
- **Prakondisi**: query invoice difilter dengan order ID dan user ID.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/lib/invoice-service.ts`, simbol `getOwnInvoiceOrder` dan `getOwnInvoiceHistory`, baris 6-27.
  - `src/components/orders/PrintInvoiceButton.tsx`, simbol `PrintInvoiceButton`, baris 5-6.

```text
ALGORITMA BACA_INVOICE_SENDIRI(orderId, userId)
  JIKA orderId atau userId kosong KEMBALIKAN null
  BACA Order WHERE id = orderId DAN userId = userId
  PILIH hanya field invoice dan item yang diperlukan
  JIKA tidak ada KEMBALIKAN not-found
  KEMBALIKAN data invoice

ALGORITMA CETAK_INVOICE()
  PANGGIL window.print()
  SERAHKAN pilihan printer atau "Simpan sebagai PDF" kepada browser
  JANGAN mengklaim dedicated PDF generator
```

## A07 Transaksi Offline Kasir

### ALG-A07-01 Membuat transaksi POS dan memproses pembayaran

- **Use case**: S2-1-A, S2-1-E.
- **Halaman aktivitas**: A07.
- **Aktor**: Admin Toko atau Pemilik Toko sebagai kasir.
- **Input**: cart POS, paymentMethod, recipientName opsional, dan Idempotency-Key.
- **Output**: order POS PAID untuk cash, atau PENDING_PAYMENT untuk non-cash.
- **Prakondisi**: role admin; item, harga, dan stok valid.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/orders/route.ts`, simbol `POST`, baris 49-303.
  - `src/lib/order-service.ts`, simbol `createOrder`, baris 283-529.
  - `src/app/api/payment/midtrans/route.ts`, simbol `POST`, baris 12-83.

```text
ALGORITMA BUAT_ORDER_POS(request, kasir)
  VALIDASI Idempotency-Key, sesi, origin, rate limit, dan body
  JIKA channel = POS dan role bukan admin KEMBALIKAN 403
  JIKA paymentMethod = midtrans dan konfigurasi tidak tersedia KEMBALIKAN 503
  JALANKAN handleIdempotency sebelum createOrder
  JIKA replay KEMBALIKAN order existing 200

  MULAI TRANSAKSI createOrder
    KUNCI cart dan validasi ulang harga/stok
    SET shippingCost = 0 untuk POS
    HITUNG setiap harga snapshot = pembulatan harga database ke integer rupiah
    HITUNG subtotal = jumlah harga snapshot x quantity
    SET total = subtotal karena shippingCost POS = 0
    JIKA paymentMethod kosong ATAU cash
      BUAT Order dengan status PAID, paidAt, expiresAt null
    JIKA TIDAK
      BUAT Order dengan status PENDING_PAYMENT, paymentStatus pending,
      dan expiry dua jam untuk POS non-cash
    SELESAI JIKA
    BUAT OrderItem
    decrementStock dan BUAT ledger SALE untuk setiap item
    BUAT history null -> PENDING_PAYMENT
    JIKA cash
      BUAT history PENDING_PAYMENT -> PAID dengan timestamp setelah history pertama
    SELESAI JIKA
    HAPUS CartItem
  KOMIT

  JALANKAN completeIdempotency secara best-effort setelah commit
  JIKA paymentMethod = midtrans
    route token POS memvalidasi admin dan memakai getOrCreateMidtransToken channel POS
  SELESAI JIKA
  KEMBALIKAN order

CATATAN
  Cash POS menjadi PAID dan dua history dibuat di dalam transaksi createOrder.
  Tidak ada transisi PAID terpisah setelah order cash berhasil dibuat.
  Fungsi standalone calculatePosTotals memiliki test unit, tetapi tidak dipanggil
  oleh POST /api/orders atau createOrder pada commit yang diperiksa. Karena itu,
  diskon, pajak, dan clientTotal dari fungsi tersebut tidak dimasukkan sebagai
  perilaku executable transaksi POS ini.
```

### ALG-A07-02 Menampilkan dan mencetak struk

- **Use case**: S2-1-F.
- **Halaman aktivitas**: A07.
- **Aktor**: Kasir pada area admin.
- **Input**: orderId.
- **Output**: halaman struk atau not-found; cetak melalui browser.
- **Prakondisi**: halaman berada di bawah `AdminLayout` yang memeriksa sesi dan role.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/admin/layout.tsx`, simbol `AdminLayout`, baris 11-29.
  - `src/app/admin/kasir/receipt/[orderId]/page.tsx`, simbol `getOrder` dan `ReceiptPage`, baris 9-125.
  - `src/components/admin/kasir/PrintReceiptButton.tsx`, simbol `PrintReceiptButton`, baris 6-13.

```text
ALGORITMA TAMPILKAN_STRUK_POS(orderId)
  AdminLayout memeriksa sesi dan role admin
  BACA Order dan OrderItem berdasarkan orderId
  JIKA tidak ditemukan KEMBALIKAN not-found
  TAMPILKAN metode pembayaran, status, transactionId bila ada, item, subtotal, dan total

ALGORITMA CETAK_STRUK()
  PANGGIL window.print()
  JANGAN mengklaim dedicated PDF generator
```

## A08 Stok, Pemasok, PO, dan Penerimaan Barang

### ALG-A08-01 Menyesuaikan stok parfum

- **Use case**: S2-2-E.
- **Halaman aktivitas**: A08.
- **Aktor**: Admin Toko atau Pemilik Toko.
- **Input**: mode delta/target, nilai, dan alasan minimal sesuai schema.
- **Output**: stok terbaru dan movement, atau error 400/403/404/500.
- **Prakondisi**: parfum ada dan role admin valid.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/parfum/[id]/adjust/route.ts`, simbol `POST`, baris 14-79.
  - `src/lib/stock-service.ts`, simbol `adjustStock`, baris 138-190.

```text
ALGORITMA SESUAIKAN_STOK(parfumId, mode, nilai, alasan, adminId)
  VALIDASI role, origin, schema, keberadaan parfum, dan alasan
  MULAI TRANSAKSI
    KUNCI Parfum dengan FOR UPDATE
    JIKA mode = delta
      delta = nilai
    JIKA mode = target
      delta = targetStock - stockSaatIni
    SELESAI JIKA
    JIKA delta bukan integer, delta = 0, atau hasil stok < 0
      ROLLBACK dan KEMBALIKAN 400
    SELESAI JIKA
    UPDATE stok
    BUAT StockMovement ADJUSTMENT setelah update stok
    BACA movement dengan seq terbesar
  KOMIT
  REVALIDASI katalog
  CATAT security event
  KEMBALIKAN stok dan movement
```

### ALG-A08-02 Melihat riwayat perubahan stok

- **Use case**: S2-2-F.
- **Halaman aktivitas**: A08.
- **Aktor**: Admin Toko atau Pemilik Toko.
- **Input**: parfumId, page, pageSize.
- **Output**: movement terpaginasikan urut `seq DESC`.
- **Prakondisi**: role admin dan parfum ada.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/parfum/[id]/movements/route.ts`, simbol `GET`, baris 9-46.
  - `prisma/schema.prisma`, model `StockMovement`, baris 950-989.

```text
ALGORITMA LIHAT_RIWAYAT_STOK(parfumId, page, pageSize)
  VALIDASI role admin dan origin
  NORMALISASI page minimum 1 dan pageSize 1 sampai 100
  JIKA Parfum tidak ada KEMBALIKAN 404
  JALANKAN paralel:
    HITUNG total StockMovement untuk parfumId
    AMBIL movement urut seq menurun sesuai halaman
  KEMBALIKAN items, page, pageSize, total
```

### ALG-A08-03 Mengelola pemasok

- **Use case**: S2-2-G.
- **Halaman aktivitas**: A08.
- **Aktor**: Admin Toko atau Pemilik Toko.
- **Input**: data supplier baru atau perubahan termasuk `isActive`.
- **Output**: daftar, supplier baru, supplier terbarui, atau error 403/404.
- **Prakondisi**: role admin dan origin valid.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/suppliers/route.ts`, simbol `GET` dan `POST`, baris 8-33.
  - `src/app/api/admin/suppliers/[id]/route.ts`, simbol `PATCH`, baris 8-27.

```text
ALGORITMA KELOLA_SUPPLIER(operasi, input)
  VALIDASI role admin dan origin
  JIKA operasi = LIST
    AMBIL Supplier, aktif lebih dulu lalu nama menaik
  JIKA operasi = CREATE
    VALIDASI supplierCreateSchema
    BUAT Supplier
  JIKA operasi = UPDATE
    VALIDASI supplierUpdateSchema
    JIKA Supplier tidak ada KEMBALIKAN 404
    UPDATE Supplier
  SELESAI JIKA
  KEMBALIKAN hasil

CATATAN
  Source route yang diperiksa menyediakan list, create, dan update.
  Penghapusan fisik supplier tidak dibuat dalam pseudocode karena tidak ditemukan pada route ini.
```

### ALG-A08-04 Mengelola lifecycle purchase order

- **Use case**: S2-2-H.
- **Halaman aktivitas**: A08.
- **Aktor**: Admin Toko atau Pemilik Toko.
- **Input**: supplier, item katalog/manual, quantity, cost, note, atau perintah order/cancel.
- **Output**: PO DRAFT/ORDERED/CANCELLED atau error validasi/status.
- **Prakondisi**: supplier aktif; item dan brand konsisten; perubahan detail hanya saat DRAFT.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/purchase-orders/route.ts`, simbol `POST`, baris 29-87.
  - `src/app/api/admin/purchase-orders/[id]/route.ts`, simbol `PATCH`, baris 27-102.
  - `src/app/api/admin/purchase-orders/[id]/order/route.ts`, simbol `POST`, baris 7-40.
  - `src/app/api/admin/purchase-orders/[id]/cancel/route.ts`, simbol `POST`, baris 7-34.

```text
ALGORITMA BUAT_PO(input, adminId)
  VALIDASI role, origin, dan schema
  VALIDASI Supplier ada dan aktif
  VALIDASI setiap parfum/brand ada, brand cocok, dan item tidak duplikat
  BUAT PurchaseOrder status DRAFT beserta item nested
  KEMBALIKAN 201

ALGORITMA UBAH_PO_DRAFT(poId, input)
  MULAI TRANSAKSI
    KUNCI PurchaseOrder dengan FOR UPDATE
    JIKA tidak ada KEMBALIKAN 404
    JIKA status bukan DRAFT KEMBALIKAN 409
    VALIDASI supplier aktif serta identitas parfum/brand/item
    JIKA items dikirim
      HAPUS semua item lama dan BUAT ulang item tervalidasi
    SELESAI JIKA
    UPDATE supplier/note yang dikirim
  KOMIT

ALGORITMA PESAN_PO(poId)
  MULAI TRANSAKSI
    KUNCI PO
    WAJIB status DRAFT, minimal satu item, dan semua item tertaut parfum
    UPDATE status ORDERED dan orderedAt
  KOMIT

ALGORITMA BATALKAN_PO(poId)
  MULAI TRANSAKSI
    KUNCI PO
    IZINKAN hanya DRAFT atau ORDERED
    UPDATE status CANCELLED dan cancelledAt
  KOMIT

CATATAN
  PO PARTIALLY_RECEIVED atau RECEIVED tidak dapat dibatalkan melalui route ini.
```

### ALG-A08-05 Mencatat penerimaan barang

- **Use case**: S2-2-H.
- **Halaman aktivitas**: A08.
- **Aktor**: Admin Toko atau Pemilik Toko.
- **Input**: poId, requestId unik, daftar purchaseOrderItemId dan qty, note opsional.
- **Output**: receipt 201, replay 200, atau error 400/403/404/409.
- **Prakondisi**: PO berstatus ORDERED atau PARTIALLY_RECEIVED dan item tertaut ke parfum.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/admin/purchase-orders/[id]/receive/route.ts`, simbol `POST`, baris 16-120.
  - `src/lib/stock-service.ts`, simbol `receiveStock`, baris 100-134.

```text
ALGORITMA TERIMA_BARANG_PO(poId, requestId, items, adminId)
  VALIDASI role, origin, dan schema
  MULAI TRANSAKSI
    KUNCI PurchaseOrder dengan FOR UPDATE
    JIKA tidak ada KEMBALIKAN 404

    CARI GoodsReceipt berdasarkan requestId
    JIKA ditemukan untuk PO yang sama
      KOMIT tanpa mutasi baru dan KEMBALIKAN replay 200
    JIKA ditemukan untuk PO lain
      ROLLBACK dan KEMBALIKAN 409
    SELESAI JIKA

    JIKA status bukan ORDERED atau PARTIALLY_RECEIVED
      ROLLBACK dan KEMBALIKAN 409
    SELESAI JIKA
    VALIDASI seluruh item milik PO, qty tidak melebihi sisa, dan parfumId ada
    BUAT GoodsReceipt dan GoodsReceiptItem

    URUTKAN item berdasarkan parfumId untuk urutan lock stabil
    UNTUK SETIAP item
      TAMBAH qtyReceived
      KUNCI Parfum dengan FOR UPDATE
      TAMBAH stok
      BUAT StockMovement PO_RECEIPT setelah update stok
    SELESAI UNTUK

    JIKA semua qtyReceived >= qtyOrdered
      SET status PO = RECEIVED
    JIKA TIDAK
      SET status PO = PARTIALLY_RECEIVED
    SELESAI JIKA
  KOMIT
  REVALIDASI katalog hanya untuk receipt baru

  JIKA unique requestId kalah race
    BACA receipt existing di luar transaksi gagal
    KEMBALIKAN replay 200 bila PO sama, atau 409 bila PO berbeda
  SELESAI JIKA
```

## A09 Artikel, Review, dan Pelaporan

### ALG-A09-01 Mengelola dan membaca artikel

- **Use case**: S2-3-A.
- **Halaman aktivitas**: A09.
- **Aktor**: Admin Toko untuk mutasi; Pengunjung/Pembeli untuk membaca.
- **Input**: artikel, blok konten, slug, tag, sort, dan pagination.
- **Output**: artikel/list/detail atau error 400/403/404/409.
- **Prakondisi**: mutasi memerlukan role admin; pembacaan publik tidak memerlukan login.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/lib/artikel-service.ts`, simbol `getArtikelListDb` dan `getArtikelDetailDb`, baris 57-114.
  - `src/app/api/admin/artikel/route.ts`, simbol `POST`, baris 12-79.
  - `src/app/api/admin/artikel/[id]/route.ts`, simbol `PATCH` dan `DELETE`, baris 10-150.

```text
ALGORITMA BACA_ARTIKEL(filter)
  JIKA detail diminta
    CARI Artikel berdasarkan slug dengan content urut
    JIKA tidak ada KEMBALIKAN null
    KEMBALIKAN detail
  JIKA TIDAK
    AMBIL daftar berdasarkan tag, sort, dan halaman
    HITUNG total
    KEMBALIKAN list dan metadata
  SELESAI JIKA

ALGORITMA MUTASI_ARTIKEL(operasi, input)
  VALIDASI role admin, origin, dan schema
  JIKA CREATE
    TOLAK slug duplikat dengan 409
    BUAT Artikel dan blok content nested dalam satu operasi Prisma
  JIKA UPDATE
    TOLAK not-found/slug duplikat
    UPDATE field parsial
    JIKA content dikirim
      VALIDASI maksimal 500 blok, tipe, teks, dan panjang
      GANTI seluruh blok dengan urutan array baru
    SELESAI JIKA
  JIKA DELETE
    TOLAK not-found
    HAPUS Artikel; blok content mengikuti Cascade schema
  SELESAI JIKA
  REVALIDASI katalog
```

### ALG-A09-02 Melihat dan menghapus review sebagai admin

- **Use case**: S2-4-A, S2-4-B.
- **Halaman aktivitas**: A09.
- **Aktor**: Admin Toko atau Pemilik Toko.
- **Input**: query/page untuk daftar, atau reviewId untuk hapus.
- **Output**: daftar review/empty state atau `{ ok: true }`.
- **Prakondisi**: halaman admin dilindungi layout; delete route memeriksa `isAdminRole` dan origin.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/admin/reviews/page.tsx`, simbol `AdminReviewsListPage`, baris 13-120.
  - `src/app/api/admin/reviews/[id]/route.ts`, simbol `DELETE`, baris 10-42.
  - `src/lib/parfum-service.ts`, simbol `recomputeParfumRating`, baris 103-129.

```text
ALGORITMA DAFTAR_REVIEW_ADMIN(q, page)
  BENTUK filter nama parfum bila q tersedia
  HITUNG total dan normalisasi halaman
  AMBIL maksimal 10 review dengan field yang dirender saja
  JIKA kosong TAMPILKAN empty state sesuai ada/tidaknya query
  KEMBALIKAN daftar dan pagination

ALGORITMA HAPUS_REVIEW_ADMIN(reviewId, adminId)
  VALIDASI role admin dan origin
  CARI Review
  JIKA tidak ada KEMBALIKAN 404
  MULAI TRANSAKSI
    HAPUS Review
    HITUNG ULANG rating parfum dengan transaction client yang sama
  JIKA delete atau recompute gagal
    ROLLBACK; JANGAN revalidasi atau log sukses
  JIKA TIDAK
    KOMIT
    REVALIDASI katalog
    CATAT security event
    KEMBALIKAN { ok: true }
  SELESAI JIKA
```

### ALG-A09-03 Memberi review dan vote performa

- **Use case**: S3-8-A.
- **Halaman aktivitas**: A09.
- **Aktor**: Pembeli terautentikasi.
- **Input**: parfumId, rating, text; atau longevity, sillage, projection.
- **Output**: review baru dengan badge verified opsional; vote dan agregat terbaru.
- **Prakondisi**: sesi valid dan parfum ada.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/reviews/route.ts`, simbol `POST`, baris 11-82.
  - `src/lib/review-service.ts`, simbol `createReview`, baris 53-127.
  - `src/app/api/performance-votes/route.ts`, simbol `POST`, baris 8-58.

```text
ALGORITMA BUAT_REVIEW(userId, parfumId, rating, text)
  VALIDASI sesi, origin, body, dan rate limit review
  JIKA Parfum tidak ada KEMBALIKAN 404
  CARI OrderItem berstatus PAID/PROCESSING/SHIPPED/COMPLETED milik user
  JIKA ditemukan
    SET orderId dan orderItemId untuk badge verified purchase
  JIKA TIDAK
    SET orderId = null dan orderItemId = null
    REVIEW TETAP DIIZINKAN
  SELESAI JIKA

  CEK duplikat userId + parfumId + orderId
  JIKA ada KEMBALIKAN 409
  MULAI TRANSAKSI
    BUAT Review
    HITUNG ULANG rating parfum
  JIKA unique race P2002
    ROLLBACK dan KEMBALIKAN 409
  JIKA TIDAK
    KOMIT
  SELESAI JIKA
  CATAT rate-limit hanya setelah sukses
  REVALIDASI katalog
  KEMBALIKAN review 201

ALGORITMA UPSERT_VOTE_PERFORMA(userId, input)
  VALIDASI sesi, origin, body, dan keberadaan parfum
  UPSERT satu PerformanceVote per user dan parfum
  SETELAH write, HITUNG agregat rata-rata dan total vote
  REVALIDASI katalog
  KEMBALIKAN myVote dan aggregate

CATATAN BOUNDARY
  Upsert vote dan pembacaan agregat bukan satu explicit transaction.
  Jika agregasi gagal setelah upsert, source memungkinkan vote sudah tersimpan.
```

### ALG-A09-04 Memberi helpful vote

- **Use case**: S3-8-C.
- **Halaman aktivitas**: A09.
- **Aktor**: Pembeli terautentikasi selain penulis review.
- **Input**: reviewId.
- **Output**: jumlah helpful terbaru atau 400/401/404.
- **Prakondisi**: review ada dan bukan milik voter.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/api/reviews/[id]/helpful/route.ts`, simbol `POST`, baris 8-69.

```text
ALGORITMA TOGGLE_HELPFUL(userId, reviewId)
  VALIDASI sesi dan origin
  CARI Review
  JIKA tidak ada KEMBALIKAN 404
  JIKA review.userId = userId KEMBALIKAN 400

  MULAI TRANSAKSI
    CARI HelpfulVote pasangan userId-reviewId
    JIKA ada HAPUS vote
    JIKA TIDAK COBA BUAT vote
      JIKA kalah race P2002 HAPUS pasangan sebagai hasil toggle
    SELESAI JIKA
    HITUNG total HelpfulVote review
    UPDATE Review.helpful dengan total tersebut
  KOMIT
  REVALIDASI katalog
  KEMBALIKAN jumlah helpful
```

### ALG-A09-05 Rekap dan unduh laporan penjualan

- **Use case**: S1-1-A, S1-1-E.
- **Halaman aktivitas**: A09.
- **Aktor**: Pemilik Toko.
- **Input**: rentang tanggal WIB, channel opsional, paymentMethod opsional.
- **Output**: rekap layar/print browser atau download CSV.
- **Prakondisi**: sesi owner; maksimal 2000 order pada hasil query.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/lib/sales-report-service.ts`, simbol `getSalesReport`, baris 80-164.
  - `src/app/admin/laporan/penjualan/page.tsx`, simbol `SalesReportPage`, baris 83-139.
  - `src/app/api/admin/laporan/penjualan/csv/route.ts`, simbol `GET`, baris 13-48.
  - `src/lib/report-csv.ts`, simbol `buildSalesReportCsv`, baris 34-36.

```text
ALGORITMA BANGUN_LAPORAN_PENJUALAN(range)
  VALIDASI sesi owner dan rentang/filter
  PILIH status selain PENDING_PAYMENT dan CANCELLED
  QUERY order berdasarkan paidAt dalam rentang dan filter dimensi
  HITUNG terpisah order berstatus penjualan tetapi paidAt null
  JIKA hasil query > 2000
    KEMBALIKAN error agar pengguna mempersempit rentang
  SELESAI JIKA
  AGREGASI jumlah order, item, revenue, channel, paymentMethod, dan hari
  KEMBALIKAN report

ALGORITMA UNDUH_CSV_PENJUALAN(request)
  JIKA sesi tidak ada ATAU bukan owner KEMBALIKAN 403
  VALIDASI origin dan range
  BANGUN report
  ESCAPE setiap sel dan lindungi awalan formula spreadsheet
  KEMBALIKAN attachment text/csv dengan nama berdasarkan rentang

ALGORITMA CETAK_LAPORAN_PENJUALAN()
  PANGGIL window.print() melalui tombol halaman laporan
  JANGAN menyamakan print browser dengan download CSV
```

### ALG-A09-06 Melihat statistik koleksi katalog

- **Use case**: S1-1-F.
- **Halaman aktivitas**: A09.
- **Aktor**: Pemilik Toko.
- **Input**: sesi owner.
- **Output**: agregat brand, jumlah parfum, stok legacy, produk terlaris, dan jumlah parfum bervarian.
- **Prakondisi**: sesi valid dan role owner.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/admin/laporan/koleksi/collection-report-service.ts`, simbol `getCollectionReport`, baris 55-106.
  - `src/app/admin/laporan/koleksi/page.tsx`, simbol `CollectionReportPage`, baris 29-126.

```text
ALGORITMA STATISTIK_KOLEKSI(session)
  JIKA tidak login KEMBALIKAN status akses 401
  JIKA bukan owner KEMBALIKAN status akses 403
  JALANKAN paralel:
    GROUP Parfum per brand dan jumlahkan stok legacy parent
    GROUP OrderItem per parfumName untuk status penjualan yang sah, ambil 10 teratas
    HITUNG Parfum dengan hasVariants = true
  BACA metadata brand
  GABUNGKAN nama brand dan agregat
  KEMBALIKAN totals, brands, bestSellers, variantParfumCount

CATATAN
  Laporan menyatakan stok legacy parent dan tidak menjumlahkan stok varian.
```

### ALG-A09-07 Melihat dan mencetak laporan katalog

- **Use case**: S1-2-A, S1-2-C.
- **Halaman aktivitas**: A09.
- **Aktor**: Pemilik Toko.
- **Input**: sesi owner dan nomor halaman.
- **Output**: maksimal 50 produk per halaman dan dialog print browser.
- **Prakondisi**: sesi owner valid.
- **Status bukti**: VERIFIED FROM SOURCE.
- **Bukti source**:
  - `src/app/admin/laporan/katalog/catalog-report-service.ts`, simbol `getCatalogReport`, baris 54-93.
  - `src/app/admin/laporan/katalog/PrintCatalogButton.tsx`, simbol `printCurrentCatalogPage`, baris 5-7.

```text
ALGORITMA LIHAT_LAPORAN_KATALOG(session, requestedPage)
  JIKA tidak login KEMBALIKAN status akses 401
  JIKA bukan owner KEMBALIKAN status akses 403
  HITUNG total Parfum dan totalPages
  NORMALISASI requestedPage ke rentang 1 sampai totalPages
  JIKA total = 0
    KEMBALIKAN items kosong
  JIKA TIDAK
    AMBIL maksimal 50 parfum urut nama dan id
  SELESAI JIKA
  KEMBALIKAN items dan metadata halaman

ALGORITMA CETAK_HALAMAN_KATALOG()
  PANGGIL window.print()
  CETAK hanya halaman katalog aktif
  SERAHKAN pilihan "Simpan sebagai PDF" kepada browser
```

### ALG-A09-08 Chatbot

- **Use case**: S3-7-A.
- **Halaman aktivitas**: A09, dicatat sebagai UNCHECKED tanpa edge aktivitas implementasi.
- **Aktor**: belum dapat diverifikasi dari implementasi kanonik.
- **Input/output**: tidak didokumentasikan sebagai algoritma executable.
- **Prakondisi**: tidak tersedia.
- **Status bukti**: UNCHECKED.
- **Bukti pemeriksaan**: pencarian `rg -n -i 'chatbot|chat bot' src` pada commit yang diperiksa menghasilkan 0 hit.

```text
ALGORITMA CHATBOT
  UNCHECKED
  TIDAK ADA route, component, service, model, atau provider adapter kanonik
  yang ditemukan pada src untuk membentuk pseudocode implementasi.
  JANGAN membuat alur spekulatif.
```

## Mapping 44 use case ke algoritma dan halaman aktivitas

Setiap ID pada indeks Draw.io dan DOCX muncul tepat satu kali sebagai row pada tabel ini. Beberapa ID berbagi algoritma karena source menggunakan route/service yang sama untuk satu lifecycle.

| No. | ID use case | Nama kanonik | Halaman | Algoritma | Status bukti | Catatan berbagi |
|---:|---|---|---|---|---|---|
| 1 | S3-1-A | Registrasi Akun | A01 | [ALG-A01-01](#alg-a01-01-registrasi-akun) | VERIFIED FROM SOURCE | Registrasi kredensial dan boundary Google dibedakan. |
| 2 | S3-1-F | Login | A01 | [ALG-A01-02](#alg-a01-02-login-dan-refresh-sesi) | VERIFIED FROM SOURCE | Mencakup kredensial, OAuth, dan refresh JWT. |
| 3 | S3-1-G | Logout | A01 | [ALG-A01-03](#alg-a01-03-logout) | VERIFIED FROM SOURCE | Handler client Auth.js. |
| 4 | S3-6-C | Reset Password | A01 | [ALG-A01-04](#alg-a01-04-reset-password) | VERIFIED FROM SOURCE | Permintaan dan penyelesaian reset berbagi algoritma. |
| 5 | S3-6-A | Mengubah Password | A01 | [ALG-A01-05](#alg-a01-05-mengubah-password-sendiri) | VERIFIED FROM SOURCE | Memakai optimistic guard passwordHash dan sessionVersion. |
| 6 | S3-6-B | Memperbarui Profil Akun | A01 | [ALG-A01-06](#alg-a01-06-memperbarui-profil-sendiri) | VERIFIED FROM SOURCE | Target selalu user sesi. |
| 7 | S1-3-A | Melihat Daftar Akun | A02 | [ALG-A02-01](#alg-a02-01-melihat-daftar-akun) | VERIFIED FROM SOURCE | Khusus owner. |
| 8 | S1-3-B | Mengubah Peran Akun | A02 | [ALG-A02-02](#alg-a02-02-mengubah-peran-akun) | VERIFIED FROM SOURCE | Guard akun sendiri dan owner terakhir. |
| 9 | S2-2-A | Menambah Data Katalog | A03 | [ALG-A03-02](#alg-a03-02-mengelola-data-katalog) | VERIFIED FROM SOURCE | Berbagi lifecycle CRUD katalog. |
| 10 | S2-2-B | Mengubah Data Katalog | A03 | [ALG-A03-02](#alg-a03-02-mengelola-data-katalog) | VERIFIED FROM SOURCE | Update parsial, stok melalui jalur lain. |
| 11 | S2-2-C | Menghapus Data Katalog | A03 | [ALG-A03-02](#alg-a03-02-mengelola-data-katalog) | VERIFIED FROM SOURCE | Guard relasi berbeda per resource. |
| 12 | S2-3-B | Mengelola Gambar Produk | A03 | [ALG-A03-03](#alg-a03-03-mengelola-gambar-produk) | VERIFIED FROM SOURCE | Signature lokal, upload provider eksternal. |
| 13 | S2-2-E | Menyesuaikan Stok Parfum | A08 | [ALG-A08-01](#alg-a08-01-menyesuaikan-stok-parfum) | VERIFIED FROM SOURCE | Ledger ADJUSTMENT atomik. |
| 14 | S2-2-F | Melihat Riwayat Perubahan Stok | A08 | [ALG-A08-02](#alg-a08-02-melihat-riwayat-perubahan-stok) | VERIFIED FROM SOURCE | Urut seq, bukan createdAt. |
| 15 | S2-2-G | Mengelola Data Pemasok | A08 | [ALG-A08-03](#alg-a08-03-mengelola-pemasok) | VERIFIED FROM SOURCE | List/create/update, tanpa delete route. |
| 16 | S2-2-H | Mengelola Purchase Order dan Penerimaan Barang | A08 | [ALG-A08-04](#alg-a08-04-mengelola-lifecycle-purchase-order), [ALG-A08-05](#alg-a08-05-mencatat-penerimaan-barang) | VERIFIED FROM SOURCE | Satu use case mencakup dua algoritma terfokus. |
| 17 | S2-3-A | Mengelola Artikel | A09 | [ALG-A09-01](#alg-a09-01-mengelola-dan-membaca-artikel) | VERIFIED FROM SOURCE | CRUD admin dan baca publik. |
| 18 | S2-4-A | Melihat Daftar Review | A09 | [ALG-A09-02](#alg-a09-02-melihat-dan-menghapus-review-sebagai-admin) | VERIFIED FROM SOURCE | Daftar admin terpaginasikan. |
| 19 | S2-4-B | Menghapus Review | A09 | [ALG-A09-02](#alg-a09-02-melihat-dan-menghapus-review-sebagai-admin) | VERIFIED FROM SOURCE | Delete dan recompute rating satu transaksi. |
| 20 | S3-2-A | Menelusuri Katalog | A03 | [ALG-A03-01](#alg-a03-01-menelusuri-katalog-dan-melihat-detail) | VERIFIED FROM SOURCE | Berbagi service baca katalog. |
| 21 | S3-2-D | Melihat Detail Parfum | A03 | [ALG-A03-01](#alg-a03-01-menelusuri-katalog-dan-melihat-detail) | VERIFIED FROM SOURCE | Null dipetakan ke not-found. |
| 22 | S3-9-A | Mengelola Koleksi Pribadi | A03 | [ALG-A03-04](#alg-a03-04-mengelola-koleksi-pribadi) | VERIFIED FROM SOURCE | Toggle transaksional. |
| 23 | S3-3-A | Mengelola Keranjang Belanja | A04 | [ALG-A04-01](#alg-a04-01-mengelola-keranjang) | VERIFIED FROM SOURCE | State server canonical. |
| 24 | S3-3-E | Mengelola Alamat Pengiriman | A04 | [ALG-A04-02](#alg-a04-02-mengelola-alamat-pengiriman) | VERIFIED FROM SOURCE | Maksimal tiga dan satu default. |
| 25 | S3-3-B | Checkout Pesanan | A04 | [ALG-A04-03](#alg-a04-03-checkout-order-online-idempoten) | VERIFIED FROM SOURCE | Idempotency sebelum create, completion sesudah commit. |
| 26 | S3-3-D | Melakukan Pembayaran Online | A05 | [ALG-A05-01](#alg-a05-01-membuat-atau-memakai-ulang-token-pembayaran), [ALG-A05-02](#alg-a05-02-memproses-webhook-midtrans) | VERIFIED FROM SOURCE | Token request dan callback dipisah. |
| 27 | S3-4-A | Melacak Status Pesanan | A06 | [ALG-A06-01](#alg-a06-01-melihat-daftar-dan-detail-status-pesanan) | VERIFIED FROM SOURCE | Status/history/resi, bukan lokasi live. |
| 28 | S3-4-E | Mengonfirmasi Pesanan Diterima | A06 | [ALG-A06-03](#alg-a06-03-mengonfirmasi-pesanan-diterima) | VERIFIED FROM SOURCE | Hanya SHIPPED milik pembeli. |
| 29 | S3-5-A | Mengunduh Invoice | A06 | [ALG-A06-04](#alg-a06-04-menampilkan-dan-mencetak-invoice) | VERIFIED FROM SOURCE | Implementasi berupa browser print. |
| 30 | S3-8-A | Memberi Review dan Vote Performa | A09 | [ALG-A09-03](#alg-a09-03-memberi-review-dan-vote-performa) | VERIFIED FROM SOURCE | Review tanpa pembelian diizinkan. |
| 31 | S3-8-C | Memberi Helpful Vote | A09 | [ALG-A09-04](#alg-a09-04-memberi-helpful-vote) | VERIFIED FROM SOURCE | Penulis tidak boleh vote review sendiri. |
| 32 | S3-7-A | Menggunakan Chatbot | A09 | [ALG-A09-08](#alg-a09-08-chatbot) | UNCHECKED | Tidak ada implementasi kanonik pada `src`. |
| 33 | S2-5-A | Melihat Daftar Pesanan Online | A06 | [ALG-A06-01](#alg-a06-01-melihat-daftar-dan-detail-status-pesanan) | VERIFIED FROM SOURCE | Berbagi query/listing order. |
| 34 | S2-5-B | Memperbarui Status Pesanan | A06 | [ALG-A06-02](#alg-a06-02-memperbarui-status-resi-dan-notifikasi) | VERIFIED FROM SOURCE | State machine tanpa status PACKED. |
| 35 | S2-5-C | Mencatat Nomor Resi | A06 | [ALG-A06-02](#alg-a06-02-memperbarui-status-resi-dan-notifikasi) | VERIFIED FROM SOURCE | Wajib saat ONLINE menuju SHIPPED. |
| 36 | S2-5-D | Mengirim Notifikasi Status Pesanan | A06 | [ALG-A06-02](#alg-a06-02-memperbarui-status-resi-dan-notifikasi) | VERIFIED FROM SOURCE | Best-effort setelah commit. |
| 37 | S2-1-A | Melayani Transaksi Kasir | A07 | [ALG-A07-01](#alg-a07-01-membuat-transaksi-pos-dan-memproses-pembayaran) | VERIFIED FROM SOURCE | Pembuatan melalui POST `/api/orders`. |
| 38 | S2-1-E | Memproses Pembayaran Offline | A07 | [ALG-A07-01](#alg-a07-01-membuat-transaksi-pos-dan-memproses-pembayaran) | VERIFIED FROM SOURCE | Cash atomik; non-cash tetap pending. |
| 39 | S2-1-F | Mencetak Invoice/Struk | A07 | [ALG-A07-02](#alg-a07-02-menampilkan-dan-mencetak-struk) | VERIFIED FROM SOURCE | Browser print. |
| 40 | S1-1-A | Melihat Rekapitulasi Penjualan | A09 | [ALG-A09-05](#alg-a09-05-rekap-dan-unduh-laporan-penjualan) | VERIFIED FROM SOURCE | paidAt dan status penjualan. |
| 41 | S1-1-E | Mengunduh Laporan Penjualan | A09 | [ALG-A09-05](#alg-a09-05-rekap-dan-unduh-laporan-penjualan) | VERIFIED FROM SOURCE | Download CSV nyata. |
| 42 | S1-1-F | Melihat Statistik Koleksi | A09 | [ALG-A09-06](#alg-a09-06-melihat-statistik-koleksi-katalog) | VERIFIED FROM SOURCE | Statistik katalog, bukan koleksi pribadi user. |
| 43 | S1-2-A | Melihat Katalog Parfum | A09 | [ALG-A09-07](#alg-a09-07-melihat-dan-mencetak-laporan-katalog) | VERIFIED FROM SOURCE | Laporan owner, 50 produk per halaman. |
| 44 | S1-2-C | Mengunduh Laporan Katalog | A09 | [ALG-A09-07](#alg-a09-07-melihat-dan-mencetak-laporan-katalog) | VERIFIED FROM SOURCE | Browser print halaman aktif, bukan generator PDF. |

## Perbedaan requirement dan implementasi yang dipertahankan secara eksplisit

1. Review tanpa pembelian tetap valid. Pembelian hanya menentukan `verifiedPurchase` melalui `orderItemId`.
2. Perubahan `sessionVersion` tidak membuktikan logout segera. JWT lama diperiksa ulang pada refresh database sekitar lima menit.
3. Pembuatan parfum menyimpan stok input dan selalu menulis `OPENING_BALANCE`. Nilai awal UI bukan kontrak service yang di-hardcode.
4. Delete Parfum memakai Cascade, sedangkan Brand, Note, dan Accord menolak delete ketika masih direferensikan.
5. POS cash langsung `PAID` dengan dua history di dalam `createOrder`; bukan create pending lalu transisi terpisah di route.
6. Status order aktual hanya `PENDING_PAYMENT`, `PAID`, `PROCESSING`, `SHIPPED`, `COMPLETED`, dan `CANCELLED`. Tidak ada `PACKED`.
7. Tracking hanya status aplikasi, history, courier/service, dan nomor resi. Tidak ada live courier tracking.
8. Invoice, struk, laporan penjualan print, dan laporan katalog print memakai `window.print()`. Hanya laporan penjualan memiliki download CSV terpisah.
9. Supplier route yang diperiksa tidak menyediakan delete fisik. Deaktivasi dapat dilakukan melalui update bila field `isActive` dikirim.
10. Chatbot tetap `UNCHECKED`; tidak ada pseudocode spekulatif.

## Koreksi mismatch master terhadap source

Empat mismatch yang ditemukan pada kandidat sebelumnya telah dikoreksi pada master TASK-572 dan dipertahankan secara eksplisit di pseudocode ini:

1. A01 menyimpan hash token sebelum memanggil email secara fire-and-forget dengan catch lokal, lalu tetap mengembalikan `{ ok: true }`. Kegagalan provider tidak lagi digambar sebagai kegagalan request.
2. A02 hanya memberi akses GET/PATCH administrasi akun kepada owner. Sesi hilang menghasilkan 401, sedangkan role bukan owner menghasilkan 403.
3. A05 memakai `/api/webhook/midtrans` dan `processMidtransNotification`. Hasil deterministik yang tidak perlu retry memakai 200, order tidak ditemukan memakai 404, dan invariant/transient memakai 500.
4. A07 menjalankan idempotency lalu memanggil `createOrder` langsung. `calculatePosTotals` dan `PosError` tidak dimodelkan sebagai jalur create; harga dan total berasal dari database/service order.

Bukti path, simbol, rentang baris, tindakan, dan status visual setiap halaman dicatat di [`finalization-report.md`](./finalization-report.md).

## Batas validasi

- Rentang baris mengacu pada commit yang disebutkan di awal dokumen dan harus diperbarui bila source bergeser.
- Validasi source memastikan path dan identifier ada, tetapi tidak menggantikan test runtime.
- Perintah reproducible dan output aktual untuk validasi 44 ID, anchor Markdown, source path, identifier, rentang baris, serta korespondensi algoritma dengan A01-A09 dicatat pada [`README.md`, bagian Validasi kandidat](./README.md#validasi-kandidat).
- Visual diagram, ukuran teks, connector routing, dan keterbacaan saat dibuka di diagrams.net tetap `UNCHECKED` sampai handoff visual dijalankan dengan editor/render resmi.
- DOCX asli, Draw.io master, source aplikasi, schema, dan migration tidak diubah oleh dokumen ini.
