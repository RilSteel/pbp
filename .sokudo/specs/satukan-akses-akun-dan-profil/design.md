# Design Document

## Overview

Fitur **Akun Saya** menyatukan akses pribadi pada `/profile`: pesanan, invoice, alamat tersimpan, nama tampilan, keamanan akun, serta tautan ke profil publik. `/user/[id]` tetap melayani profil publik, koleksi, aktivitas komunitas, dan tautan penulis review.

Dokumen ini adalah **proposal design yang belum disetujui untuk implementasi**. Revisi dokumen tidak membuktikan kondisi source, database, runtime, provider, atau hasil pengujian. Revisi juga tidak mengotorisasi instalasi, migrasi, deployment, atau perubahan data.

Empat blocker persetujuan:

| Blocker | Bukti yang belum tersedia | Batas aktivitas |
|---|---|---|
| `BLOCKED_REQUIREMENTS_BASELINE` | Teks kanonis lengkap R1–R14, sumber, revisi, dan persetujuan pengecualian | Hanya pengumpulan baseline dan review provisional |
| `BLOCKED_SOURCE_AUDIT` | Source aktual, Git, konfigurasi, schema, tests, seluruh writer dan consumer terkait | Tidak menyimpulkan kapabilitas existing atau mengaktifkan implementasi |
| `BLOCKED_AUTH_PRIVACY_COMPATIBILITY` | Seam Auth.js, limiter login, ingress, registry, seluruh consumer, cutover dan lifecycle browser | Tidak mengaktifkan login atau sesi baru |
| `BLOCKED_MONEY_REFUND_COMPATIBILITY` | Unit uang, seluruh jalur pembayaran, identitas event dan verifikasi refund | Tidak mengaktifkan writer invoice/refund atau konversi uang |

Baseline requirements dan audit source adalah **deliverable prasyarat**, bukan pekerjaan yang dapat digantikan oleh persetujuan proposal ini. Tanpa keduanya, verdict tetap **BLOCKED**, sekalipun setiap bagian proposal sudah konsisten secara internal.

Katalog implementasi merupakan antrean bersyarat. Hanya satu task yang boleh diaktifkan pada setiap checkpoint.

### Konteks dan batas bukti

Bukti historis 25 Oktober 2026 menyebut branch `main`, HEAD `9fc8580f4e5d93951f4f090f53884e863e8c0cfa`, delapan dokumen deleted, enam file modified, dan artefak untracked. Informasi tersebut belum dibaca ulang dan bukan baseline workspace saat ini.

Tidak ada implementasi yang dinyatakan selesai dalam revisi ini. Perubahan lokal existing harus dipertahankan.

Indeks semantik, knowledge base, dan catatan handoff merupakan petunjuk audit. Kapabilitas hanya diberi `VERIFIED_EXISTING` setelah source aktual dan pengujian relevan memenuhi kontrak. Kapabilitas tersebut tidak dibuat ulang.

Jika notes menyatakan “belum” tetapi commit mengindikasikan implementasi sudah ada, audit harus membandingkan `git log`, diff, isi file, dan tests. Sampai rekonsiliasi selesai, statusnya `UNCHECKED`.

**Lampiran baseline yang wajib diserahkan:**

| Artefak | Isi wajib | Kondisi sekarang |
|---|---|---|
| `requirements-baseline` | Teks persis R1–R14, termasuk seluruh subklausul | Belum tersedia |
| `requirements-source` | Path atau sumber resmi, revisi, identitas konten nonrahasia | Belum tersedia |
| `requirements-matrix` | Setiap klausul ke design, acceptance, scope, dan pengecualian | Belum dapat disahkan |
| `source-audit` | HEAD, worktree, source dengan nomor baris, tests, batas bukti | Belum tersedia |
| `consumer-manifest` | Seluruh consumer sesi dan semua issuer cookie | Belum tersedia |
| `payment-writer-manifest` | Seluruh transisi pembayaran dan writer invoice/refund | Belum tersedia |
| `review-decisions` | Keputusan manusia terhadap konflik dan tambahan scope | Belum tersedia |

Nama artefak tersebut adalah nama logis; path akhirnya **perlu dikonfirmasi** setelah audit workspace. Seluruh artefak harus terikat ke manifest input yang sama.

Desain session registry, login durable, invoice, dan refund tidak otomatis dianggap diwajibkan R1–R14. Matrix harus mengklasifikasikan setiap bagian sebagai:

- diwajibkan klausul kanonis;
- dependensi teknis untuk memenuhi klausul tertentu;
- tambahan scope yang memerlukan persetujuan eksplisit;
- di luar scope.

Bagian tanpa dasar requirement atau keputusan eksplisit tidak diaktifkan.

Revisi ini mempertahankan arah UI yang diberikan. Mode antislop untuk perubahan UI/copy berikutnya **perlu dikonfirmasi** sebelum task UI tersebut dimulai. Hal itu tidak menunda penyelesaian revisi dokumen ini.

### Cakupan dan keterlacakan

Tabel berikut adalah indeks provisional, bukan pengganti teks requirements.

| Requirement | Interpretasi provisional | Bagian design | Bukti |
|---|---|---|---|
| R1 | Baseline dan batas pekerjaan | Konteks; checkpoint | E00–E02 |
| R2 | Audit source sebelum implementasi | Asumsi; checkpoint | E01, E03 |
| R3 | Preservasi perubahan lokal | Evidence; T1 | E02, E04 |
| R4 | Entry akun mobile/desktop | Navigasi akun | N01–N03 |
| R5 | Guard, callback, origin, login, CSRF, sesi | Ingress; login; cutover; transport | A01–A14, C01–C06 |
| R6 | Pesanan, invoice, alamat, profil, password | Components; Data Models | D01–D05, W01–W04, I01–I10, M01–M05, P01–P08 |
| R7 | Identitas dan profil publik | Batas publik; ID | O01–O04 |
| R8 | Ownership, cache, privacy, sign-out, restore | Privacy boundary | O01–O04, V01–V10 |
| R9 | Heading, fokus, keyboard, layout, motion | Fokus; browser | U01–U05 |
| R10 | Breakdown dan checkpoint | Katalog task | E03, E05 |
| R11 | Verifikasi dan T1 | T1 | E04 |
| R12 | Evidence dan acceptance | Evidence; matriks | E04–E06 |
| R13 | Rekonsiliasi dan verdict | Evidence akhir | E02, E06 |
| R14 | Belum diketahui | Lampiran baseline | E00, E06 |

Seluruh baris menunggu perbandingan per klausul. R14 tidak direkonstruksi dari konteks. R11.3 juga tidak dianggap lengkap.

**Freeze design, acceptance akhir, dan implementasi dilarang sebelum E00 dan E01 disetujui.** Review independen tetap berstatus provisional.

Koleksi inline, fitur komunitas baru, perubahan breakpoint, field profil tambahan, password lokal untuk Google-only, unduhan invoice baru, void invoice, dan credit note berada di luar scope provisional.

### Asumsi dan dependensi persetujuan

| Hal | Keputusan proposal | Bukti penutup |
|---|---|---|
| Requirements | R1–R14 perlu dikonfirmasi lengkap | Lampiran dan mapping per klausul |
| Existing implementation | Perlu dikonfirmasi; tidak dibuat ulang tanpa audit | Source, tests, command/output |
| Raw target | Preservasi byte perlu dikonfirmasi | Receipt ingress dan corpus end-to-end |
| Auth.js | Seam verifikasi dan penerbitan cookie perlu dikonfirmasi | Source versi terpasang dan reproducer |
| Session registry | Proposal untuk invalidasi langsung | Dasar requirement, inventaris consumer, uji revoke |
| Cutover | Penolakan seluruh sesi legacy pada aktivasi enforcement | Persetujuan dampak login ulang dan rehearsal |
| Credentials limiter | Existing policy dipertahankan; tidak ditebak | Policy manifest dan test kompatibilitas |
| HTML/RSC/router | Header dan pembuangan snapshot perlu dibuktikan | Runtime produksi dan panduan lokal |
| Uang | Proposal IDR skala aplikasi nol | Audit unit setiap seam |
| Refund | Provider verification dan revision ordering perlu dikonfirmasi | Fixture serta receipt provider |
| Alamat | User sebagai anchor lock | Audit seluruh writer dan PostgreSQL |
| Pagination | Read-only `REPEATABLE READ`, collation `C` | Query dan concurrency test |
| Public ID | Grammar target membutuhkan mapping legacy | Inventaris ID |
| Trusted IP | Topologi ingress perlu dikonfirmasi | Spoof test dan canonicalization |
| Browser/breakpoint | Versi dan nilai existing perlu dikonfirmasi | Source CSS dan receipt environment |
| Pelaksana/reviewer | Perlu dikonfirmasi | Penunjukan pemilik proyek |

Blocker kompatibilitas menunjukkan bukti yang belum cukup, bukan kesimpulan bahwa library atau implementasi existing gagal.

## Architecture

### Batas publik dan privat

Server Component memegang shell dan guard halaman privat. Pembacaan awal memanggil service server secara langsung. Client Component mengelola form, fokus, pagination, dan privacy boundary. Pembacaan lanjutan serta mutasi menggunakan Route Handler JSON; fitur ini tidak menambah Server Action.

Nama komponen dan service di dokumen adalah tanggung jawab logis. Path aktual dibekukan melalui audit.

```mermaid
flowchart TD
    N["Entry akun"] --> S{"Status sesi"}
    S -- "Loading" --> L["Kontrol disabled"]
    S -- "Tamu" --> A["Login kanonis"]
    S -- "Valid" --> P["Halaman profile"]
    P --> G["Guard identitas"]
    G -- "Diizinkan" --> V["Service privat"]
    G -- "Ditolak" --> I["Pemulihan sesi"]
    G -- "Gangguan" --> E["Retry verifikasi"]
    V --> B["Privacy boundary"]
    B --> U["Bagian akun"]
    U --> J["Handler JSON"]
    J --> V
    U --> K["Profil publik"]
```

Owner database hanya berasal dari sesi server yang tervalidasi. Parameter route memilih resource, bukan owner. Query order, invoice, dan alamat membatasi ownership di database. Detail tidak memakai helper yang melakukan lazy write.

Dalam mode enforcement, guard memeriksa signature, expiry, registry, status user, sessionVersion, browser binding, dan epoch pada setiap request. Callback JWT berkala tidak menggantikan pemeriksaan ini. Database unavailable menghasilkan `503`; identitas cache lama tidak diterima.

Mutasi memvalidasi ulang identitas di bawah lock user. Pembacaan yang sudah diotorisasi sebelum revocation commit dapat selesai; request baru setelah commit harus ditolak.

Kegagalan satu bagian tidak membatalkan bagian lain. Kegagalan identitas global menutup seluruh konten privat.

### Komposisi data awal dan hidrasi

Shell menyediakan hasil awal per bagian dan identitas siklus pengambilan. Dataset dengan identitas dan parameter sama mempunyai satu pengambilan logis per siklus. Hidrasi menggunakan hasil server tanpa request duplikat.

Retry, refresh, perubahan parameter, dan restore membentuk siklus baru. Deduplikasi hanya berlaku dalam request atau memori client generasi sesi aktif.

Data privat tidak memakai cache katalog, shared cache, static generation, atau persistent storage aplikasi. `/api/account/profile` menyediakan profil dan capability. Setiap form mutasi hanya mempunyai satu instance.

HTML, RSC, props awal, dan DOM boleh mengandung data privat yang telah diotorisasi. `hidden` dan `inert` hanya membatasi presentasi; keduanya tidak menghapus payload.

### Ingress dan callback login

**Status: `BLOCKED_AUTH_PRIVACY_COMPATIBILITY`.**

```mermaid
flowchart TD
    R["Raw target ASCII"] --> Q["Pisahkan query luar"]
    Q --> D["Periksa encoding"]
    D --> F["Decode sekali"]
    F --> C{"Satu callback valid"}
    C -- "Tidak" --> Z["Fallback profile"]
    C -- "Ya" --> P["Periksa pathname"]
    P --> X["Periksa query dan fragment"]
    X --> O["Periksa origin"]
    O --> K["Callback kanonis"]
    Z --> K
    K --> T["Transaksi login"]
```

Kontrak parser:

- Raw target ASCII; Unicode harus percent-encoded UTF-8.
- Query luar dipisah pada `&`, kemudian `=` pertama, sebelum decoding.
- Semua pasangan diperiksa, termasuk parameter selain callback.
- Malformed escape, UTF-8 invalid, overlong encoding, surrogate, dan code point invalid menolak kandidat callback.
- Form-decoding tepat sekali; `+` menjadi spasi.
- Cardinality `callbackUrl` dihitung setelah decoding nama dan case-sensitive. Nol, kosong, atau ganda menghasilkan `/profile`.
- Pathname diawali tepat satu `/`, sesuai allowlist, tanpa `%`, backslash, whitespace, kontrol, slash ganda, atau segmen `.`/`..`.
- URL absolut dan protocol-relative ditolak sebelum normalisasi URL.
- Query internal dipisah sebelum form-decoding sekali. Fragment percent-decoded sekali tanpa mengubah `+`.
- Komponen internal dengan malformed encoding, kontrol, backslash, atau `%` tersisa ditolak.
- Unknown/duplicate key, fragment tidak dikenal, atau nilai di luar schema menghasilkan fallback.
- Serializer mengurutkan key leksikografis dan menggunakan UTF-8 percent-encoding dengan `%20`.
- Tidak ada decoding berulang atau nested redirect.

`callbackUrl=%252F%252Fevil.example` ditolak.

| Callback | Query | Fragment |
|---|---|---|
| `/profile` | Tidak ada | Kosong atau keenam fragment akun |
| Halaman existing lain | Schema exact hasil audit | Allowlist exact hasil audit |

Tidak ada wildcard subtree. `/api`, `/admin`, login, auth handler, logout, endpoint mutasi, aset, dan turunannya dilarang.

Inventaris callback existing wajib selesai agar fitur tidak mengubah seluruh login menjadi selalu menuju `/profile`. Query daftar `/profile` tidak otomatis valid sebagai callback login.

Ingress hanya menerima raw target dari sumber dengan preservasi byte terbukti. Header client yang meniru metadata internal dibuang. `Request.url` tidak diasumsikan raw.

### Origin dan integrasi Google

`APP_ORIGIN` merupakan satu-satunya origin tepercaya. Nilai berupa origin absolut tanpa credentials, query, fragment, atau path selain `/`. HTTPS wajib kecuali loopback development/test.

`Host`, `Forwarded`, dan `X-Forwarded-Host` tidak menentukan origin tepercaya. Callback valid di-resolve terhadap konfigurasi, dibandingkan origin-nya, lalu dikembalikan sebagai path root-relative.

Nilai development, test, staging bila dipakai, dan production **perlu dikonfirmasi** sebelum runtime terkait.

State, nonce, dan PKCE Auth.js dipertahankan. Redirect callback bukan seam finalisasi sesi.

Receipt integrasi wajib memuat:

| Bukti | Isi minimum |
|---|---|
| Versi | Package, lockfile, dependency terpasang |
| Ingress | Sumber raw target dan corpus byte |
| Start | Transaksi durable sebelum provider dimulai |
| OAuth binding | State, transaksi, binding, attempt, nonce, PKCE |
| Callback | Path exact dan redirect URI setiap environment |
| Verification | Titik proof dipercaya dan disimpan |
| Preparation | Seam sebelum header untuk mengendalikan cookie |
| Response ownership | Tidak ada issuer cookie sesi kedua |
| Cookie lifecycle | Nama, format, chunking, atribut, expiry, cleanup |
| Recovery | Artefak identik dan failure injection |
| Documentation | Panduan lokal dan sumber resmi versi aktual |
| Runtime | Fixture tanpa secret dan output aktual |

Jika seam tidak memenuhi kontrak, desain direvisi. Hook setelah cookie terbit atau pengurangan state/PKCE tidak diterima.

Nama env provider, path callback, dan format cookie tidak ditebak.

### Transaksi login dan penerbitan sesi

Login kanonis adalah `/login?callbackUrl=%2Fprofile`. Sesi yang valid menurut mode deployment aktif langsung menuju callback valid.

#### Identitas browser dan multi-tab

Browser berarti satu cookie jar origin aplikasi.

- Binding menggunakan nonce acak 256 bit; database menyimpan hash.
- HTTPS: `__Host-ff-login-binding`; loopback HTTP: `ff-login-binding-dev`.
- Cookie host-only, `HttpOnly`, `SameSite=Lax`, `Path=/`, tanpa `Domain`, `Secure` pada HTTPS.
- Transaction ID base64url 43 karakter dari 32 byte acak.
- Expiry absolut transaksi sepuluh menit.
- Start memerlukan binding yang sudah round-trip; jika belum, `409 LOGIN_BINDING_REQUIRED`, tanpa transaksi baru.
- Tab kedua tidak membatalkan tab pertama.
- Restart membatalkan hanya transaksi yang disebut eksplisit.

Start mengunci binding, menggunakan waktu database, membersihkan expiry dan epoch usang, lalu menghitung `ACTIVE`, `VERIFIED`, `PREPARING`, dan `READY`. Batas lima diperiksa dan insert dilakukan dalam transaksi yang sama. Dua start saat jumlah empat menghasilkan satu `201` dan satu `429 LOGIN_TRANSACTION_LIMIT`.

Locator bertahan pada `/login/transactions/{transactionId}` dan bukan credential.

Recovery nonce disimpan dalam cookie per transaksi:

- HTTPS: `__Secure-ff-login-recovery-{transactionId}`;
- loopback: `ff-login-recovery-{transactionId}`;
- `HttpOnly`, `SameSite=Lax`, tanpa `Domain`;
- Path `/api/account-login/transactions/{transactionId}`;
- expiry sama dengan transaksi.

Database menyimpan hash nonce. Cookie Path bukan otorisasi. Nonce tidak berada di URL, HTML, Web Storage, atau log.

Reload mengambil state transaksi; tidak memulai login baru otomatis.

#### Commit dan retry

DB commit dan delivery cookie tidak atomik. Artefak harus durable sebelum header dikirim.

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: Mulai
    ACTIVE --> ACTIVE: Coba autentikasi lagi
    ACTIVE --> VERIFIED: Proof durable
    VERIFIED --> PREPARING: Ambil lease
    PREPARING --> PREPARING: Takeover
    PREPARING --> VERIFIED: Lepas lease
    PREPARING --> READY: Commit sesi
    READY --> READY: Delivery ulang
    READY --> CONSUMED: Akui sesi
    ACTIVE --> CANCELLED: Batal
    VERIFIED --> CANCELLED: Batal
    PREPARING --> CANCELLED: Batal
    READY --> CANCELLED: Batal
    ACTIVE --> EXPIRED: Kedaluwarsa
    VERIFIED --> EXPIRED: Kedaluwarsa
    PREPARING --> EXPIRED: Kedaluwarsa
    READY --> EXPIRED: Kedaluwarsa
    ACTIVE --> SUPERSEDED: Epoch berubah
    VERIFIED --> SUPERSEDED: Epoch berubah
    PREPARING --> SUPERSEDED: Epoch berubah
    READY --> SUPERSEDED: Epoch berubah
    ACTIVE --> FAILED: Proof dicabut
    VERIFIED --> FAILED: Proof dicabut
    PREPARING --> FAILED: Proof dicabut
    READY --> FAILED: Proof dicabut
    CONSUMED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
    SUPERSEDED --> [*]
    FAILED --> [*]
```

Tabel berikut normatif; diagram hanya ringkasan.

| State asal | Trigger dan predicate | State hasil | Perubahan atomik dan respons |
|---|---|---|---|
| Tidak ada | Start valid, slot tersedia | `ACTIVE` | Insert transaksi; `201` |
| `ACTIVE` | Credentials salah | `ACTIVE` | Catat hasil attempt nonrahasia; respons generik |
| `ACTIVE` | Provider denied, timeout, code sudah terpakai, atau proof attempt ditolak | `ACTIVE` | Tutup attempt terkait; proof tidak disimpan; retry memerlukan attempt baru |
| `ACTIVE` | Proof valid, attempt belum dipakai, epoch/version cocok | `VERIFIED` | Persist proof metadata dan tandai attempt consumed |
| `ACTIVE` | Finalize tanpa proof | Tetap | `409 LOGIN_NOT_VERIFIED` |
| `VERIFIED` | Lease diambil | `PREPARING` | Lease 30 detik, fencing token naik |
| `PREPARING` | Lease aktif milik worker lain | Tetap | `409 LOGIN_PREPARING`, `Retry-After: 1` |
| `PREPARING` | Lease expired, transaksi masih valid | `PREPARING` | Takeover menaikkan fencing; worker lama tidak dapat commit |
| `PREPARING` | Worker melepas lease sebelum commit | `VERIFIED` | Conditional update fencing; tidak ada sesi |
| `PREPARING` | Seluruh predicate finalisasi valid | `READY` | Registry, epoch, revocation lama, dan artefak commit bersama |
| `READY` | Retry, registry dan epoch masih valid | `READY` | Delivery artefak sama; tidak memperpanjang expiry |
| `READY` | Request membawa sesi hasil transaksi yang valid | `CONSUMED` | Acknowledgement tepat sekali; hapus material recovery sensitif |
| `ACTIVE`, `VERIFIED`, `PREPARING`, `READY` | Cancel valid | `CANCELLED` | Fence worker; cabut registry provisional bila ada; tanpa rollback epoch |
| `ACTIVE`, `VERIFIED`, `PREPARING`, `READY` | Expiry DB tercapai | `EXPIRED` | Fence worker dan cabut provisional |
| `ACTIVE`, `VERIFIED`, `PREPARING`, `READY` | Binding epoch tidak lagi sesuai | `SUPERSEDED` | Fence worker dan cabut provisional milik transaksi tersebut |
| `ACTIVE`, `VERIFIED`, `PREPARING`, `READY` | User disabled, proof yang pernah dipercaya dicabut, atau sessionVersion tidak cocok | `FAILED` | Hapus proof/delivery sensitif dan cabut provisional |
| `CONSUMED` | Finalize/retry dengan sesi hasil transaksi | Tetap | `200` tujuan; tidak menerbitkan cookie lagi |
| `CONSUMED` | Finalize/retry tanpa sesi hasil transaksi | Tetap | `409 LOGIN_RESTART_REQUIRED` |
| `CONSUMED` | Cancel | Tetap | `409 LOGIN_ALREADY_CONSUMED`; gunakan sign-out |
| Terminal selain `CONSUMED` | Cancel ulang dengan proof recovery sah | Tetap | `200`; tanpa side effect baru |
| Terminal | Start ulang | Transaksi baru | Bootstrap/start eksplisit; tidak menghidupkan transaksi lama |

Malformed locator, binding salah, recovery nonce salah, atau CSRF salah tidak mengubah state. Callback dengan state/PKCE invalid tidak boleh membatalkan transaksi berdasarkan locator saja.

Provider attempt merupakan record terpisah dari transaksi login. Start provider baru menutup attempt lama secara atomik. Callback lama tidak dapat mengganti proof yang sudah disimpan. Kegagalan attempt bukan otomatis kegagalan terminal transaksi.

**Finalisasi epoch:**

- Start menyimpan `startEpoch=e`.
- Artefak dipersiapkan untuk `sessionEpoch=e+1`.
- Finalisasi mengunci binding, transaksi login, lalu user.
- Predicate: binding masih `e`, state `PREPARING`, fencing cocok, lease/transaction belum expired, proof sah, sessionVersion cocok.
- Update epoch memakai CAS; affected row tepat satu.
- Registry menyimpan epoch `e+1`.
- Registry baru, revocation registry epoch lama, kenaikan epoch, dan `READY` commit bersama.
- Finalisasi lain pada epoch sama menjadi `SUPERSEDED`.

Respons lama tetap dapat menimpa cookie browser setelah epoch berikutnya terbentuk. Server menolak cookie usang; desain tidak menjamin urutan `Set-Cookie` lintas koneksi.

AAD enkripsi delivery mengikat transaksi, sesi, binding, epoch, provider, callback, dan expiry. Retry menggunakan cookie value dan expiry absolut semula.

**Cleanup terminal:**

- Material proof, lease, recovery hash, dan ciphertext dihapus atau dibuat tidak dapat digunakan sesuai state terminal.
- Tombstone transaksi nonrahasia dipertahankan 24 jam setelah terminal untuk diagnosis dan respons deterministik.
- Setelah hash recovery dihapus, endpoint tanpa sesi hasil transaksi mengembalikan error invalid generik; cookie browser expired/dihapus pada respons berikutnya.
- Cookie tidak dapat dihapus dari browser oleh cron; expiry browser tetap berlaku.
- Cleanup `CONSUMED` tidak mencabut sesi aktif. Cleanup state terminal lainnya tidak pernah mengaktifkan sesi kembali.
- Job cleanup memakai predicate state/fencing dan lock yang sama, diuji terhadap finalize/cancel konkuren.

#### Wire contract recovery login

Semua respons `private, no-store`. Unknown query dan field ditolak, dengan pengecualian query callback provider yang mengikuti schema provider terverifikasi.

| Endpoint | Request dan otorisasi | Hasil |
|---|---|---|
| `POST /api/account-login/bootstrap` | Origin exact, same-origin metadata, `{}` | `200`, bootstrap CSRF; binding bila perlu |
| `POST /api/account-login/transactions` | Binding round-trip, bootstrap CSRF, `{ provider, callbackUrl }` | `201`, ID, expiry, resumePath; recovery cookie |
| `GET /api/account-login/transactions/{id}` | Binding, recovery cookie, same-origin fetch | `200`, state, actions, login CSRF |
| `POST .../{id}/credentials` | Binding, recovery cookie, login CSRF, `{ email, password }` | `200 VERIFIED` atau error generik |
| `POST .../{id}/provider` | Otorisasi sama, `{}` | `200`, URL provider server |
| Callback provider existing | State, nonce, PKCE, attempt mapping | Proof durable; redirect resume |
| `POST .../{id}/finalize` | Otorisasi sama, `{}` | Delivery atau state error |
| `POST .../{id}/retry` | Otorisasi sama, `{}` | Recovery tanpa membuat artefak sesi baru |
| `POST .../{id}/cancel` | Otorisasi sama, `{}` | `200` cancel idempoten atau consumed conflict |

Provider hanya `credentials` atau `google`. Finalize/retry tidak menerima callback override. GET state tidak mengautentikasi atau mengirim cookie sesi.

Respons tambahan:

- `400 LOGIN_TRANSACTION_INVALID`: locator/binding/recovery invalid;
- `403 CSRF_INVALID`: token login invalid;
- `409 LOGIN_SUPERSEDED`;
- `410 LOGIN_TRANSACTION_EXPIRED`;
- `409 LOGIN_RESTART_REQUIRED`: cancelled/failed atau consumed tanpa sesi yang cocok;
- `503 LOGIN_DELIVERY_RETRYABLE`: transien.

Resume tidak menampilkan identitas sebelum sesi tervalidasi. Kebijakan referer mencegah pengiriman path recovery ke provider. Tidak ada analytics URL recovery.

| Kegagalan | State durable | Recovery |
|---|---|---|
| Sebelum proof durable | `ACTIVE` | Attempt autentikasi baru |
| Code provider ditukar tetapi proof belum durable | `ACTIVE` | OAuth baru; jangan replay code |
| Proof durable | `VERIFIED` | Finalize tanpa password ulang |
| Persiapan gagal | `PREPARING` atau `VERIFIED` | Lease release/takeover |
| Commit gagal | Tidak ada `READY` | Tidak kirim cookie |
| Commit sukses, respons hilang | `READY` | Delivery artefak identik |
| Cookie diterima, body hilang | `READY` atau `CONSUMED` | Validasi dan acknowledgement |
| Cookie sesi hilang setelah consumed | `CONSUMED` | Login baru |
| Semua cookie hilang | Tidak dapat diotorisasi | Login baru |

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Auth server
    participant D as Database
    B->>A: Kirim proof autentikasi
    A->>D: Simpan proof durable
    A->>A: Siapkan artefak sesi
    A->>D: Finalisasi epoch
    D-->>A: READY
    A-->>B: Cookie dan tujuan
    B->>A: Request sesi
    A->>D: Validasi dan akui
    D-->>A: CONSUMED
    A-->>B: Data terotorisasi
```

Callback tersimpan yang rusak hanya boleh fallback `/profile` bila seluruh otorisasi lain sah. Fallback tidak mengubah proof invalid menjadi sukses.

#### Perlindungan credentials login

Endpoint credentials baru **disabled** sampai policy existing dipetakan dan acceptance A12 lulus.

Policy manifest wajib mencantumkan path verifier dan limiter existing, normalisasi email, namespace key, threshold/window, trusted IP, failure mode store, respons, timing, lockout, dan jalur login alternatif.

Kontrak aktivasi:

1. Endpoint baru dan entry credentials existing menggunakan policy limiter dan verifier yang sama. Tidak ada bucket baru yang memungkinkan pengguna menghindari limit dengan berpindah endpoint.
2. Threshold/window existing dipertahankan sampai perubahan tersendiri disetujui. Nilai yang belum diaudit tidak diganti angka proposal.
3. Gate policy memeriksa setidaknya pembatasan berbasis account identifier dan sumber request terpercaya. Jika existing belum menyediakannya, remediation terpisah menjadi blocker aktivasi.
4. Email yang tidak ada, password salah, akun disabled, dan akun tanpa password lokal menghasilkan status/body generik yang sama: `401 AUTHENTICATION_FAILED`.
5. Account bucket dihitung dari HMAC email ternormalisasi, termasuk email yang tidak terdaftar. Respons rate limit tidak mengungkap keberadaan akun.
6. Unknown account dan account tanpa hash lokal menjalankan dummy password verification dengan algoritme/cost setara. Akun valid menjalankan satu verification. Tidak ada fast return berdasarkan keberadaan akun setelah transport valid.
7. Tidak ada klaim constant-time jaringan. Test memeriksa call path dan jumlah verifier; pengukuran distribusi timing staging memeriksa perbedaan sistematis tanpa logging credential.
8. Tidak ada permanent account lockout baru. Temporary throttling/lockout existing harus dicatat, dibatasi waktu, konsisten untuk account tidak ada, dan tidak diperpanjang tanpa batas oleh request yang sudah ditolak.
9. Invalid Origin/CSRF/binding tidak menjalankan verifier. Payload malformed/oversized mengikuti proteksi ingress yang diaudit; tidak melewati kontrol abuse hanya karena ditolak lebih awal.
10. Attempt credentials memakai `Idempotency-Key` scoped transaksi login. Fingerprint HMAC tidak menyimpan password. Duplicate attempt aktif tidak mendebit limiter atau menjalankan verifier kedua; password berbeda memerlukan key baru.
11. Store error mengikuti policy existing yang disetujui. Jika policy fail-open dipertahankan, limiter ingress independen harus terbukti membatasi abuse; jika belum, endpoint baru tetap disabled.
12. Tidak ada respons login yang memasukkan email, user ID, provider akun, status disabled, atau keberadaan password lokal.

Status limiter credentials adalah `429 LOGIN_RATE_LIMITED`, dengan `Retry-After` sesuai policy. Kegagalan infrastruktur yang tidak dapat diproses aman menghasilkan `503 LOGIN_UNAVAILABLE`.

#### Coexistence, cutover, dan rollback sesi

Tidak ada migrasi otomatis dari JWT legacy menjadi registry hanya karena cookie valid secara kriptografis. Proposal memilih **login ulang saat cutover**. Dampak ini perlu persetujuan requirement dan pemilik deployment.

Satu record kontrol authoritative di database menyimpan `authMode`, `policyGeneration`, dan `cutoverAt`. Seluruh consumer membaca mode melalui guard bersama; cache mode lintas request tidak diizinkan untuk enforcement.

| Mode | Penerbit sesi | Consumer | Cookie legacy |
|---|---|---|---|
| `LEGACY` | Issuer existing | Perilaku existing | Diterima menurut policy existing |
| `SHADOW` | Issuer existing | Keputusan legacy; pemeriksaan shadow hanya evidence | Tetap diterima |
| `MAINTENANCE` | Tidak ada login/finalize baru | Jalur privat ditutup dengan respons maintenance | Tidak memberi akses |
| `REGISTRY_REQUIRED` | Hanya issuer registry | Registry wajib pada semua consumer | Ditolak meskipun JWT belum expired |

Endpoint akun baru tetap disabled dalam `LEGACY` dan `SHADOW`. Shadow tidak menerbitkan cookie baru dan tidak mengklaim invalidasi langsung.

Urutan deployment:

1. Deploy schema additive dan kode dual-mode ke seluruh replica, worker, auth callback, serta consumer existing. Tetap `LEGACY`.
2. Aktifkan `SHADOW`. Isi consumer manifest dengan path, symbol, route, guard chain, status unauthenticated, test revoke, dan build identity.
3. Verifikasi semua instance menjalankan build yang mendukung enforcement. Instance lama dikeluarkan dari routing; rollback image lama tidak boleh menjadi fallback otomatis.
4. Masuk `MAINTENANCE`, hentikan login/finalize, drain request privat yang sudah berjalan, dan pastikan consumer baru tidak menerima traffic.
5. Naikkan `policyGeneration`, tetapkan `cutoverAt`, tutup transaksi login pra-cutover, lalu ubah mode menjadi `REGISTRY_REQUIRED`.
6. Jalankan smoke test pada setiap replica melalui routing aktual. Uji legacy cookie ditolak pada HTML, RSC, JSON, admin, Server Action existing, dan background consumer yang memakai identitas user.
7. Buka issuer registry dan entry akun setelah smoke lulus. Bersihkan seluruh nama/chunk cookie lama menurut receipt cookie. Sesi lama harus login ulang.

Cookie registry memakai nama atau format yang dapat dibedakan tegas dari legacy, ditetapkan dalam receipt Auth.js. Tidak ada dua issuer aktif setelah cutover.

Tidak ada aktivasi consumer satu per satu dalam production enforcement. Pemasangan guard dilakukan bertahap dalam kode yang belum diaktifkan, kemudian enforcement diaktifkan bersama setelah inventaris lengkap.

**Kondisi rollback:** consumer masih menerima legacy, issuer ganda, registry bypass, revocation tidak konsisten, error auth melewati ambang rollout yang disetujui, atau invariant epoch gagal.

- Sebelum cutover: kembali ke `LEGACY`; schema additive dipertahankan.
- Sesudah cutover: masuk `MAINTENANCE`, hentikan issuer, cabut sesi yang diduga terdampak, lalu deploy build sebelumnya yang **tetap mendukung registry enforcement**.
- Tidak boleh kembali menerima JWT legacy atau menurunkan sessionVersion/epoch.
- Jika tidak ada build kompatibel yang sehat, tetap maintenance sampai forward fix.
- DB tidak tersedia tidak mengaktifkan fallback legacy.
- Data registry, receipt, dan audit tidak dihapus untuk mempermudah rollback.

Cutover belum dianggap selesai sampai traffic aktual dan seluruh consumer manifest menunjukkan policy generation yang sama.

### Navigasi daftar dan snapshot database

Refresh, reload, Back, dan Forward membaca state daftar dari URL.

| Key | Arti |
|---|---|
| `orders=all` | Daftar penuh; tanpa key berarti ringkasan |
| `ordersPage=N` | Hanya bersama `orders=all`; halaman 1 dihilangkan |
| `invoicePage=N` | Halaman invoice; halaman 1 dihilangkan |
| Fragment | Target fokus |

Controller halaman membersihkan unknown/duplicate key dengan replace. Page malformed menjadi 1; leading zero dikanonisasi; key diurutkan. API tidak melakukan toleransi ini: API menolak query invalid.

Setiap daftar menyimpan parameter committed, target pending, request ID monotonik, dan generasi sesi. Pending tidak mengubah URL atau menghapus data sukses terakhir.

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant C as Pengendali daftar
    participant H as Handler
    participant D as PostgreSQL
    U->>C: Minta halaman
    C->>H: Parameter target
    H->>D: Mulai snapshot baca
    H->>D: Count owner
    H->>D: Fetch halaman efektif
    D-->>H: Data snapshot
    H->>D: Akhiri transaksi
    H-->>C: Data dan metadata
    C->>C: Periksa request dan generasi
    C-->>U: Commit data URL dan fokus
```

Count, clamp, fetch, serta aggregate invoice memakai satu transaksi read-only `REPEATABLE READ`.

Order diurutkan `createdAt DESC, id DESC`; invoice `issuedAt DESC, id DESC`. ID text menggunakan `COLLATE "C"`. Dataset kosong menghasilkan effectivePage dan totalPages 1. Ringkasan maksimal tiga item; daftar sepuluh.

- Pagination sukses membuat satu history push ke URL efektif.
- Clamp tidak membuat entry untuk target invalid.
- Normalisasi/reload/history menggunakan replace.
- **Lihat semua pesanan** menuju `orders=all#pesanan` halaman 1, mempertahankan query bagian lain.
- Refresh mengulang committed parameter.
- Back/Forward mengambil data baru tanpa history entry tambahan.
- Error mempertahankan data dan URL sukses terakhir; retry mengulang target gagal.
- Respons lama ditolak berdasarkan request ID dan generasi.
- Restore menutup data lama sampai sesi dan data baru valid.

Snapshot konsisten untuk satu request, bukan posisi item lintas request.

### Privacy boundary dan lifecycle sesi

#### Threat model dan batas jaminan

Target:

- otorisasi setiap pembacaan/mutasi;
- tidak ada shared cache atau persistent storage aplikasi untuk payload privat;
- penutupan tampilan/fokus ketika lifecycle handler berjalan;
- penolakan request baru setelah revocation commit;
- pembuangan state aplikasi dan penolakan respons generasi lama.

| Jalur | Bukti wajib |
|---|---|
| HTML privat | Guard sebelum query/render, dynamic rendering, header document |
| RSC | Guard setiap render/service, no-store, revoke antarnavigasi |
| JSON akun | Guard dan header pada sukses/error |
| Prefetch | Link privat tanpa prefetch; request langsung tetap diotorisasi |
| Full Route Cache/data cache | Source dan runtime dua identitas |
| Router client | Generation reset, Back/Forward, document replacement |
| Auth.js consumer | Setiap `auth()`/JWT consumer tercatat dan memakai mode guard |
| Server Action existing | Exact path/symbol dan revoke test |
| Admin | Registry guard dengan konvensi admin `403` tetap |
| Proxy/CDN/service worker | Konfigurasi dan capture tidak menyimpan respons privat |
| Worker lain | Identitas user tidak diterima dari JWT tanpa guard policy |

Header HTML/RSC harus dibuktikan pada versi Next terpasang. `headers()` atau konfigurasi route tidak dianggap cukup tanpa runtime evidence.

Boundary tidak menjamin penghapusan byte dari HTML/RSC yang sudah diterima, DevTools, snapshot browser, BFCache, swap, screenshot, extension, atau OS. XSS dan browser yang dikuasai penyerang di luar jaminan komponen.

Jika requirement kanonis melarang data privat dalam HTML/RSC atau mewajibkan tidak ada frame lama setelah crash, proposal SSR harus direvisi.

| Lokasi | Kebijakan |
|---|---|
| HTML/RSC/JSON | Data minimum, `private, no-store` |
| DOM/memori | Generasi valid saja |
| Cache router/query | Dibuang saat invalidasi; document replacement jika purge tidak terbukti |
| BFCache | Snapshot di luar kontrol penuh aplikasi |
| Web Storage/IndexedDB/Cache Storage | Tidak ditulis payload privat |
| Custom history state | Metadata nonprivat |
| Log/evidence | Tanpa secret atau payload pribadi mentah |

#### Penutupan dan pembuangan state

Markup awal tertutup, tidak focusable, dan tidak masuk accessibility tree. Tampil **Memverifikasi sesi**.

```mermaid
stateDiagram-v2
    [*] --> CLOSED
    CLOSED --> VERIFYING: Validasi
    VERIFYING --> OPEN: Valid
    VERIFYING --> RETRY: Gangguan
    VERIFYING --> INVALID: Ditolak
    OPEN --> CLOSED: Hidden
    OPEN --> CLOSED: Sign out
    OPEN --> CLOSED: Unauthorized
    CLOSED --> VERIFYING: Restore
    RETRY --> VERIFYING: Coba lagi
    INVALID --> [*]: Login
```

Handler dipasang sebelum pembukaan pertama:

- Hidden/pagehide menutup DOM sinkron, menaikkan generasi, mengosongkan password, membuang state privat, dan menjadwalkan unmount.
- Abort hanya tambahan; respons generasi lama selalu ditolak.
- Visible/pageshow/history restore membutuhkan sesi uncached dan data baru.
- `pageshow.persisted=true` selalu siklus baru.
- Sign-out/pergantian akun memakai document navigation jika purge router tidak terbukti.
- Restore memvalidasi `/api/account/session` sebelum membuka data.

Jika event tidak berjalan, aplikasi tidak menjamin snapshot sempat disembunyikan. Frame sebelum JavaScript berjalan berada di luar jaminan.

#### Kontrak sign-out dan pergantian akun

Endpoint kanonis: `POST /api/account/sign-out`, body `{}`.

Request membawa Origin exact, `X-CSRF-Token`, dan UUID v4 `Idempotency-Key`. Sign-out memiliki receipt khusus karena retry harus tetap dapat berhasil setelah sesi dicabut.

Saat aksi dimulai, client menutup boundary sinkron, menaikkan generasi, menghapus password/state privat, dan menonaktifkan kontrol akun. Network failure tidak membuka konten kembali.

Bootstrap sesi menyediakan otorisasi sign-out terikat session, binding, dan policy generation. Server menyimpan hash token serta receipt proof terbatas selama 24 jam untuk retry sign-out. Proof ini hanya dapat mencabut atau mengonfirmasi pencabutan sesi yang sama; tidak memberi akses ke data akun.

Urutan server:

1. Validasi wire, Origin, binding, session credential kriptografis, dan proof sign-out.
2. Untuk request pertama, validasi registry aktif. Untuk retry exact, cocokkan receipt milik session/binding/key yang sama meskipun registry sudah revoked.
3. Lock binding lalu user dan receipt sign-out.
4. Cabut registry target; batalkan CSRF terkait; naikkan binding epoch hanya bila epoch target masih aktif; batalkan transaksi login lama pada binding itu.
5. Simpan hasil terminal dan instruksi cleanup cookie atomik.
6. Commit, kemudian kirim `200 { data: { signedOut: true, next: "/login?callbackUrl=%2Fprofile" } }` dan cleanup cookie.

Sign-out tidak mencabut seluruh browser lain. Perubahan password mencabut seluruh sesi user.

| Kondisi | Hasil |
|---|---|
| Retry exact setelah commit atau respons hilang | `200` hasil sama; tidak mencabut sesi baru |
| Key sama, intent berbeda | `409 IDEMPOTENCY_KEY_REUSED` |
| Proof/CSRF tidak sah | `403 CSRF_INVALID` |
| Credential tidak dapat dipetakan dan tidak ada receipt sah | `401 SESSION_INVALID` |
| Kegagalan DB sebelum commit | `503 SIGN_OUT_RETRYABLE` |
| Commit tidak diketahui client | Tetap tertutup; retry explicit dengan proof/key sama |
| Cleanup cookie gagal | Revocation tetap berlaku; retry cleanup |
| Sesi browser sudah berganti | `409 SIGN_OUT_SUPERSEDED`; tidak membersihkan cookie sesi baru secara sengaja |

Proof retry tidak memperpanjang sesi dan tidak mengizinkan account lookup. Setelah proof expiry, client dapat menghapus cookie lokal dan menuju login, tetapi tidak mengklaim server sign-out berhasil tanpa receipt atau verifikasi registry.

Pergantian akun dimulai setelah sign-out sukses atau server membuktikan sesi lama tidak aktif. Login baru menaikkan epoch. Tab lain menerima sinyal nonprivat untuk menutup boundary; keamanan tetap ditentukan registry, bukan BroadcastChannel.

Account switch dan login dalam satu cookie jar diserialisasi oleh controller browser bila tersedia. Respons cleanup lama tetap berpotensi menghapus cookie baru lintas koneksi; hal ini dapat memerlukan login ulang, tetapi tidak boleh mengaktifkan sesi lama.

## Components and Interfaces

### Navigasi akun

| State | Kontrol | Tujuan |
|---|---|---|
| Loading | `Button` disabled, tanpa href | **Memuat akun**, `aria-busy`, tidak masuk Tab |
| Authenticated valid | Link | `/profile`, **Akun Saya** |
| Tamu | Link | Login kanonis, **Akun Saya** |
| Identitas invalid | Recovery | Tidak membentuk URL publik atau fetch privat |

Mobile selalu menampilkan **Akun Saya**. Placeholder menjaga ukuran navigasi.

`/profile` memakai `aria-current="page"`; `/profile/` memakai `"location"`. `/profiles`, `/profile-settings`, dan `/user/[id]` tidak aktif.

Avatar desktop memakai outline; mobile garis. Indikator tidak hanya warna. Breakpoint existing dipertahankan.

### Shell dan bagian halaman

Satu `h1` **Akun Saya**:

> Kelola profil, alamat, pesanan, invoice, dan keamanan akun Anda.

| Bagian | Fragment |
|---|---|
| Pesanan | `pesanan` |
| Invoice | `invoice` |
| Alamat tersimpan | `alamat-tersimpan` |
| Edit profil | `edit-profil` |
| Keamanan akun | `keamanan-akun` |
| Profil publik dan komunitas | `profil-publik-dan-komunitas` |

Semua tombol yang dibuat/diubah memakai `Button` existing. Tidak ada migrasi tombol unrelated.

### Transport kanonis

#### Aturan wire umum

Aturan berikut berlaku pada seluruh endpoint JSON dalam dokumen, termasuk login dan sign-out. Callback provider adalah pengecualian eksplisit dengan schema provider terverifikasi.

| Jenis request | Body | Content-Type |
|---|---|---|
| GET | Tepat nol byte | Tidak diwajibkan; tidak diinterpretasikan |
| DELETE alamat | Tepat nol byte | Tidak diwajibkan; bila ada harus media type JSON yang didukung |
| POST/PATCH JSON | Wajib satu JSON object | `application/json`, opsional `charset=utf-8` |
| POST tanpa field bisnis | Wajib `{}` | JSON wajib |

- Empty body berbeda dari `{}`. POST yang mewajibkan object menolak empty/whitespace-only body dengan `400 INVALID_JSON`.
- DELETE menolak `{}`, whitespace, `null`, atau byte lain dengan `400 BODY_NOT_ALLOWED`.
- GET dengan body nonempty ditolak `400 BODY_NOT_ALLOWED`.
- JSON array, scalar, `null`, duplicate object key, malformed UTF-8, dan unknown field ditolak.
- Content encoding selain identity ditolak `415`.
- Body JSON maksimal 16 KiB sebelum parsing; melebihi batas `413 PAYLOAD_TOO_LARGE`.
- Semua endpoint menolak unknown/duplicate query dengan `400 INVALID_QUERY`; endpoint tanpa query menerima hanya query kosong.
- Page API harus desimal integer positif safe integer. Leading zero ditolak pada API; controller halaman menormalisasinya.
- Login transaction callbackUrl dalam body memakai parser callback tersendiri.
- HTML `/profile` tetap memiliki aturan normalisasi URL halaman; aturan toleran tersebut tidak diterapkan ke API.
- Timestamp RFC 3339 UTC dengan milidetik.
- Version string desimal integer positif.
- Semua respons privat, termasuk error, `Cache-Control: private, no-store`.
- Sukses `{ "data": ... }`; list menambah `meta`.
- Error `{ "error": { "code": "...", "message": "...", "fieldErrors": {} } }`; fieldErrors opsional.
- Tidak ada Prisma record mentah, ownerDbId, session ID internal, password/hash, atau credential provider dalam DTO.

**ID publik:**

- Grammar resource `[A-Za-z0-9_-]{16,128}`, case-sensitive, ASCII.
- Login transaction ID tepat 43 karakter base64url.
- Owner database tetap internal.
- ID dibuat server; tidak menerima ID pilihan client untuk create.
- Serializer tunggal menghasilkan root-relative path.
- Encoded separator, percent, slash, backslash, whitespace, Unicode, query/fragment, dan decoding kedua ditolak.
- Malformed resource ID menghasilkan `404 NOT_FOUND`, sama dengan missing/lintas pemilik.
- Alias legacy diputuskan melalui audit; PK/URL existing tidak diubah diam-diam.

Uang berupa string integer nonnegatif kanonis tanpa leading zero selain `"0"`, pecahan, tanda, separator, atau eksponen.

#### CSRF

Akun menggunakan synchronizer token:

- Acak 256 bit; hash server terikat sesi, sessionVersion, issue/expiry.
- Berlaku 30 menit dan tidak melewati expiry sesi.
- `GET /api/account/session` menerbitkan setelah guard valid.
- Bootstrap memerlukan same-origin metadata atau Origin exact bila metadata tidak tersedia.
- Token hanya di memori tab dan `X-CSRF-Token`.
- Beberapa token aktif boleh bersamaan.
- Mutasi memerlukan Origin exact; missing/null/different ditolak.
- Missing/expired/mismatch token: `403 CSRF_INVALID`.
- Sesi invalid: `401 SESSION_INVALID`.
- Revocation membatalkan token data/mutasi; proof sign-out hanya tetap berlaku untuk retry sign-out terbatas.

Recovery CSRF mengambil token baru dan meminta submit eksplisit. Password dikosongkan. Tidak ada auto-replay.

Login memakai token terpisah untuk binding/transaksi; OAuth tetap memerlukan state/nonce/PKCE.

#### Idempotency dan precondition

Profil, alamat, dan password memerlukan UUID v4 `Idempotency-Key` per intent.

Intent mencakup operation, method, public target, body kanonis, dan `If-Match` semula. Fingerprint memakai HMAC; password memakai key terpisah. Tidak menyimpan password mentah.

Receipt unique `(user_id, operation, key)`:

| State | Data wajib |
|---|---|
| `PENDING` | Fingerprint, target, lease owner, fencing token, lease_until, created_at |
| `SUCCEEDED` | Semua identitas intent, completed_at, terminal status, body bytes, replayable headers, expires_at |
| `REJECTED` | Field terminal yang sama dengan `SUCCEEDED`, termasuk code/message/body penolakan |

Constraint memastikan terminal result wajib pada kedua state terminal dan null pada `PENDING`.

Header replayable terbatas pada `Content-Type`, ETag, Location, dan Retry-After yang relevan. Header transport seperti Date/request ID dibuat baru. `Set-Cookie` tidak disimpan dalam receipt mutasi umum. Cache-Control selalu dipasang kembali.

**Penolakan terminal disimpan persis.** Tidak mengevaluasi ulang bisnis, ownership, atau version ketika replay receipt terminal dengan fingerprint sama. Body penolakan harus minimal: tidak menyimpan data resource, current version, owner lain, atau capability lengkap. Receipt merupakan bukti hasil intent milik user saat itu.

Perubahan resource, deletion, atau version setelah penolakan tidak mengubah hasil replay. Intent baru membutuhkan key baru. Receipt tidak menjadi hak membaca resource.

Urutan umum profil/alamat:

1. Wire, guard, Origin, CSRF, ID/schema, dan grammar precondition.
2. Lock user dan lookup receipt scoped.
3. Replay terminal exact sebelum lookup resource.
4. Jika intent baru by-ID, query owner-scoped. Missing/lintas pemilik `404`, tanpa receipt.
5. Reserve `PENDING` durable.
6. Eksekusi dengan lock user, receipt, resource; periksa ulang sesi, fencing, lease, ownership, dan precondition.
7. Mutasi dan `SUCCEEDED`, atau penolakan bisnis/precondition dan `REJECTED`, commit atomik.

Stale version adalah `REJECTED 412`; malformed/missing `If-Match` ditolak sebelum reservation. Jika resource hilang setelah reservation, simpan `REJECTED 404`.

| Kondisi | Respons |
|---|---|
| Key sama, fingerprint berbeda | `409 IDEMPOTENCY_KEY_REUSED` |
| Terminal sama fingerprint | Replay status/body/replayable headers |
| Pending lease aktif | `409 REQUEST_IN_PROGRESS`, `Retry-After: 1` |
| Pending lease expired | Takeover conditional, fencing naik |
| Transien saat eksekusi | Rollback mutasi; receipt tetap pending |
| Key hilang setelah reload | GET state sebelum intent baru |

Lease 30 detik menurut waktu DB. Worker lama tidak boleh commit setelah fencing berubah. Takeover tidak melewati transaksi yang sedang memegang lock receipt.

Terminal receipt disimpan minimal 24 jam sejak completed_at. Pending tidak dihapus karena TTL; cleanup harus mengunci dan menutup secara aman tanpa menebak status commit.

Profil ETag `"profile-N"`; collection alamat `"addresses-N"`. Missing `428`; wildcard/malformed `400 INVALID_PRECONDITION`; stale `412`. Body atau If-Match berubah berarti key baru.

**Password:** receipt terikat juga ke session ID asal. Setelah commit, sesi lama ditolak sebelum lookup. Sesi baru tidak dapat membuka atau replay receipt password lama. Tidak ada endpoint status berbasis key saja.

#### DTO kanonis

| DTO | Field |
|---|---|
| Session | `identity`, `csrf` |
| Identity | `publicUserId`, `displayName`, `publicProfilePath` |
| Profile | `displayName`, `email`, `version`, `capabilities` |
| Capabilities | `canChangePassword`, `passwordMode`, `canManageAddresses` |
| AddressInput | `recipientName`, `recipientPhone`, `addressLine`, empat kode wilayah, `postalCode` |
| Address | Input, `id`, `isDefault`, `createdAt` |
| OrderSummary | `id`, `number`, `createdAt`, `status`, `currency`, `amountScale`, `totalMinor`, `detailPath`, `invoice` |
| OrderDetail | Summary, `items`, `shippingAddress`, `amounts` |
| InvoiceSummary | `id`, `number`, `orderId`, `orderNumber`, `issuedAt`, `currency`, `amountScale`, `totalMinor`, `refundMinor`, `netPaidMinor`, `status`, `refundReconciliation`, `detailPath` |
| InvoiceDetail | Summary, `seller`, `buyer`, `items`, `amounts`, `refunds` |

Password mode `LOCAL`, `LOCAL_AND_GOOGLE`, `GOOGLE_ONLY`; dua pertama canChangePassword true. Capability unknown menghasilkan `503 CAPABILITY_UNAVAILABLE`.

Order status: `PENDING`, `PAID`, `PROCESSING`, `SHIPPED`, `COMPLETED`, `CANCELLED`, `EXPIRED`. Nilai existing belum terpetakan menghasilkan `503 DATA_CONTRACT_UNAVAILABLE`.

Invoice availability: `AVAILABLE` dengan invoiceId, atau `NOT_ISSUED`/`UNAVAILABLE_LEGACY` dengan null.

Line item: description, quantity, unitPriceMinor, lineTotalMinor. Amounts: subtotalMinor, shippingMinor, taxMinor, discountMinor, totalMinor.

Seller/buyer: name dan addressText. Shipping address adalah snapshot dengan nama wilayah.

Refund detail hanya applied refund: id, amountMinor, succeededAt. `refundReconciliation`: `CLEAR`, `PENDING`, `LEGACY_UNKNOWN`.

#### Endpoint dan contoh kanonis

| Endpoint | Body/query | Sukses |
|---|---|---|
| `GET /api/account/session` | Tidak ada | SessionDTO |
| `POST /api/account/sign-out` | `{}` | Revocation result |
| `GET /api/account/profile` | Tidak ada | ProfileDTO, ETag |
| `PATCH /api/account/profile` | `{ displayName }` | ProfileDTO, ETag |
| `GET /api/account/addresses` | Tidak ada | Collection, ETag |
| `POST /api/account/addresses` | AddressInput | `201`, address/version, Location |
| `PATCH /api/account/addresses/[addressId]` | Seluruh input editable | Address/version |
| `DELETE /api/account/addresses/[addressId]` | Nol byte | Deleted/default/version |
| `POST /api/account/addresses/[addressId]/default` | `{}` | Address/version |
| `POST /api/account/password` | Tiga field password | Revocation result |
| `GET /api/account/orders` | `view=summary` atau `view=all&page=N` | Summary/list |
| `GET /api/account/orders/[orderId]` | Tidak ada | Detail |
| `GET /api/account/invoices` | Opsional `page=N` | List |
| `GET /api/account/invoices/[invoiceId]` | Tidak ada | Detail |

Profil/alamat memerlukan If-Match. Login dan sign-out mengikuti receipt/proof khusus masing-masing.

Contoh berikut fixture, bukan bukti runtime. Uang memakai proposal IDR skala nol.

```json
{
  "data": {
    "identity": {
      "publicUserId": "usr_fixture_00000001",
      "displayName": "Ayu",
      "publicProfilePath": "/user/usr_fixture_00000001"
    },
    "csrf": {
      "token": "TOKEN_BASE64URL",
      "expiresAt": "2026-10-26T10:30:00.000Z"
    }
  }
}
```

```json
{
  "recipientName": "Ayu Putri",
  "recipientPhone": "+628123456789",
  "addressLine": "Jalan Contoh 12",
  "provinceCode": "31",
  "cityCode": "3171",
  "districtCode": "317101",
  "villageCode": "3171011001",
  "postalCode": "10110"
}
```

Kode wilayah contoh harus ada dalam fixture; bukan klaim dataset produksi.

GET alamat menggunakan `{ "data": { "items": [], "collectionVersion": "1" } }`. DELETE:

```json
{
  "data": {
    "deletedId": "addr_fixture_00000001",
    "defaultAddressId": null,
    "collectionVersion": "3"
  }
}
```

Password request:

```json
{
  "currentPassword": "SandiLamaContoh!",
  "newPassword": "SandiBaruContoh!",
  "confirmPassword": "SandiBaruContoh!"
}
```

```json
{
  "data": {
    "passwordChanged": true,
    "sessionsRevoked": true,
    "next": "/login?callbackUrl=%2Fprofile"
  }
}
```

Pagination kosong:

```json
{
  "data": [],
  "meta": {
    "pagination": {
      "requestedPage": 4,
      "effectivePage": 1,
      "pageSize": 10,
      "totalItems": 0,
      "totalPages": 1,
      "hasPrevious": false,
      "hasNext": false
    }
  }
}
```

Invoice list menambah `meta.legacyUnavailableCount` dari snapshot yang sama.

```json
{
  "data": {
    "id": "inv_fixture_00000001",
    "number": "INV-001",
    "orderId": "ord_fixture_00000001",
    "orderNumber": "ORD-001",
    "issuedAt": "2026-10-26T09:05:00.000Z",
    "currency": "IDR",
    "amountScale": 0,
    "totalMinor": "125000",
    "refundMinor": "25000",
    "netPaidMinor": "100000",
    "status": "PARTIALLY_REFUNDED",
    "refundReconciliation": "CLEAR",
    "detailPath": "/profile/invoices/inv_fixture_00000001",
    "seller": {
      "name": "Fhreiz Fragrance",
      "addressText": "Alamat penerbit fixture"
    },
    "buyer": {
      "name": "Ayu Putri",
      "addressText": "Alamat pembeli fixture"
    },
    "items": [
      {
        "description": "Parfum Contoh",
        "quantity": 1,
        "unitPriceMinor": "100000",
        "lineTotalMinor": "100000"
      }
    ],
    "amounts": {
      "subtotalMinor": "100000",
      "shippingMinor": "25000",
      "taxMinor": "0",
      "discountMinor": "0",
      "totalMinor": "125000"
    },
    "refunds": [
      {
        "id": "ref_fixture_00000001",
        "amountMinor": "25000",
        "succeededAt": "2026-10-26T10:00:00.000Z"
      }
    ]
  }
}
```

Summary invoice menghilangkan seller, buyer, items, amounts, dan refunds.

#### Status per operasi

| Operasi | Error khusus |
|---|---|
| Semua privat | `401 SESSION_INVALID`, `503 TEMPORARY_UNAVAILABLE` |
| Wire | `400 INVALID_QUERY`, `400 INVALID_JSON`, `400 BODY_NOT_ALLOWED`, `400 VALIDATION_ERROR`, `413`, `415` |
| Detail/by-ID | `404 NOT_FOUND` |
| Mutasi | `403 ORIGIN_INVALID`, `403 CSRF_INVALID`, `409` idempotency |
| Profil/alamat | `412 PRECONDITION_FAILED`, `428 PRECONDITION_REQUIRED` |
| Capability | `503 CAPABILITY_UNAVAILABLE` |
| Password | `403 CURRENT_PASSWORD_INVALID`, `403 PASSWORD_CHANGE_NOT_ALLOWED`, `409 PASSWORD_UNCHANGED`, `429 PASSWORD_RATE_LIMITED`, `503 CLIENT_IDENTITY_UNAVAILABLE`, `503 LIMITER_UNAVAILABLE` |
| Konflik DB habis retry | `503 CONCURRENT_RETRY_REQUIRED`, `Retry-After: 1` |

Konvensi admin missing session tetap `403`.

### Pesanan dan invoice

Pesanan menampilkan nomor, tanggal, status, total termasuk ongkir, dan **Lihat detail pesanan**. Detail `/profile/orders/[orderId]` memiliki satu `h1` **Detail pesanan** dan query tanpa lazy write.

Invoice menampilkan nomor, issuedAt, nomor pesanan, total awal, aggregate refund, status, dan **Lihat invoice**. Detail mempunyai satu `h1` **Invoice**. Tidak ada modal detail atau unduhan baru.

Legacy tanpa snapshot menampilkan **Invoice historis belum tersedia**. Tidak membentuk invoice dari katalog/alamat terkini.

Link kembali menuju `/profile#pesanan` atau `/profile#invoice`. Browser Back mempertahankan URL daftar dan mengambil data baru setelah guard.

### Alamat dan nama tampilan

Alamat menggunakan isolation `READ COMMITTED`, user sebagai anchor lock, dan collection version pada user.

Urutan lock global: binding bila diperlukan, transaksi login bila diperlukan, user, receipt, order, invoice, refund/reconciliation, alamat. Alamat dikunci menurut ID `COLLATE "C"` ascending.

Semua writer alamat wajib memakai anchor yang sama. Partial unique index membatasi satu default; service menegakkan tepat satu default bila collection nonempty.

- Create pertama otomatis default.
- Create berikutnya bukan default.
- Edit tidak mengubah default.
- Delete default memilih paling awal `createdAt ASC, id ASC`.
- Set default atomik.
- Set default yang sama adalah no-op tanpa version increment.
- Mutasi efektif menaikkan collection version tepat sekali.

Dua create dengan ETag sama menghasilkan satu `201`, satu `412`. Retry setelah refresh menggunakan key baru. Key sama hanya menghasilkan satu alamat.

Deadlock/serialization failure maksimal tiga percobaan total dengan jitter; sesudahnya `503`. Tidak ada side effect eksternal dalam transaksi retry.

Profil menerima tepat displayName. Normalisasi server menjadi nilai UI. Email, avatar, role, provider, dan atribut sistem tidak editable.

### Keamanan akun

Form tampil hanya jika capability valid mengizinkan. Google-only:

> Akun ini menggunakan Google untuk masuk. Kelola sandi melalui akun Google Anda.

Loading/error tidak dianggap Google-only.

#### Identitas limiter

Namespace password terpisah dari login.

Ingress menghapus header IP client dan menyediakan identitas dari proxy chain terpercaya. Tidak mengambil elemen pertama X-Forwarded-For tanpa verifikasi.

IPv4 diparse ke empat byte; IPv4-mapped IPv6 menjadi IPv4; IPv6 ke enam belas byte. Port, zone ID, dan bentuk ambigu ditolak. Bucket IPv4 alamat penuh; IPv6 prefix `/64`.

Key memakai HMAC-SHA-256 dengan salt/version. Raw IP tidak masuk log/evidence. Rotasi salt membaca dua versi selama satu window.

Identitas tidak terbukti menghasilkan `503 CLIENT_IDENTITY_UNAVAILABLE`, tanpa reservation atau debit.

#### Counter dan perubahan password

Fixed window 15 menit: lima attempt per akun dan 20 per IP. Pemeriksaan/debit dua bucket atomik. Request terbatasi tidak menaikkan counter. Sukses tidak mereset window.

**Decision table normatif password:**

| Tahap/kondisi | Receipt | Debit limiter | Verifier/hash | Hasil/replay |
|---|---|---|---|---|
| Wire/query/media type/size invalid | Tidak | Tidak | Tidak | Error wire |
| Sesi/Origin/CSRF invalid | Tidak | Tidak | Tidak | `401`/`403` |
| JSON malformed, bukan object, duplicate key | Tidak | Tidak | Tidak | `400` |
| Unknown/missing field, field bukan string | Tidak | Tidak | Tidak | `400 VALIDATION_ERROR` |
| Password terlalu panjang, invalid Unicode, aturan field gagal, confirm mismatch | Tidak | Tidak | Tidak | `400 VALIDATION_ERROR` |
| Idempotency key malformed/missing | Tidak | Tidak | Tidak | `400` |
| Trusted IP unavailable | Tidak | Tidak | Tidak | `503` |
| Receipt password dari sesi lain | Tidak dibuka | Tidak | Tidak | `409 IDEMPOTENCY_KEY_REUSED` |
| Receipt terminal sama fingerprint dan sesi asal masih valid | Replay | Tidak | Tidak | Status/body tersimpan |
| Receipt pending lease aktif | Tetap | Tidak | Tidak | `409 REQUEST_IN_PROGRESS` |
| Intent valid baru | `PENDING` | Belum | Belum | Reservation durable |
| Capability menolak | `REJECTED` | Tidak | Tidak | `403 PASSWORD_CHANGE_NOT_ALLOWED`, replay exact |
| Limiter store error | Tetap pending; lease dilepas | Tidak diketahui atau tidak terjadi | Tidak | `503 LIMITER_UNAVAILABLE`; retry explicit |
| Bucket menolak | `REJECTED` | Tidak | Tidak | `429` dan Retry-After tersimpan |
| Bucket menerima | Pending | Sekali per execution | Current verifier | Lanjut |
| Current password salah | `REJECTED` | Sudah | Sekali | `403 CURRENT_PASSWORD_INVALID` |
| New password sama | `REJECTED` | Sudah | Pemeriksaan aman | `409 PASSWORD_UNCHANGED` |
| Sesi/version/hash berubah sebelum commit | Tidak sukses | Tidak dikompensasi | Hasil dibuang | `401` atau konflik aman |
| Commit sukses | `SUCCEEDED` | Sudah | Hash baru disimpan | `200`; semua sesi revoked |
| Retry dengan sesi lama setelah commit | Tidak dibaca | Tidak | Tidak | `401` |

Urutan ini menggantikan proposal menghitung object malformed sebagai percobaan password. Proteksi abuse terhadap payload invalid berada pada ingress, bukan counter verifikasi password.

`429` adalah terminal untuk intent tersebut. Replay key sama mempertahankan penolakan dan header Retry-After semula, walaupun window sudah berubah. UI tidak melakukan replay otomatis; sesudah waktu tunggu dan submit eksplisit dibuat intent/key baru.

Limiter mendukung execution marker dari receipt/fencing. Crash setelah debit tetapi sebelum marker dapat dibuktikan boleh menyebabkan debit konservatif pada takeover; tidak pernah mengurangi counter spekulatif. Batas ini harus diuji dan didokumentasikan.

Transaksi password mengunci user dan receipt, memvalidasi ulang sesi/capability/hash/version/fencing, lalu menyimpan hash baru, menaikkan sessionVersion, mencabut seluruh registry/CSRF user, dan menutup receipt bersama.

Hash mahal boleh dihitung sebelum lock; hash/version lama diperiksa ulang. Invalidasi berlaku saat commit.

Jika respons hilang, sesi lama tetap ditolak, password dikosongkan, boundary ditutup, dan pengguna menuju login. Tidak ada auto-replay.

### Fokus dan interaksi

| Peristiwa | Fokus |
|---|---|
| Masuk tanpa fragment | `h1` sekali |
| Anchor valid | `h2` bagian |
| Pagination/refresh sukses | `h2` daftar |
| Detail | `h1` |
| Missing/lintas pemilik | **Data tidak ditemukan** |
| Reload/history | Fragment valid atau `h1` |
| Validasi | Field invalid pertama |
| Server/network error | Error form |
| Mutasi biasa sukses | Submit tetap fokus; live announcement |
| Password/sign-out | Pengumuman bila tersedia, lalu login |

Heading programatis tidak menambah urutan Tab. Fokus tidak dicuri lagi setelah interaksi pengguna. Offset mempertimbangkan sticky header/bottom navigation. Reduced motion mematikan motion nonesensial; penutupan boundary selalu langsung.

## Data Models

### Representasi logis

| Model | Invariant |
|---|---|
| Identitas | Owner internal, public ID, sessionVersion |
| Browser binding | Hash nonce, epoch monotonik |
| Auth policy | Mode, generation, cutoverAt |
| Login transaction | Locator, binding, epoch, provider, callback, proof, lease/fencing, expiry |
| Provider attempt | State/nonce/PKCE mapping, status attempt, consumed marker |
| Login delivery | Session ID, ciphertext, expiry, acknowledgement |
| Session registry | User, binding, browser epoch, sessionVersion, revokedAt |
| CSRF | Hash, sesi/transaksi, expiry |
| Sign-out receipt | Proof retry terbatas, intent, hasil revocation |
| Mutation receipt | Fingerprint, lease/fencing, hasil terminal lengkap |
| Alamat | Owner internal, public ID, canonical fields, default |
| Invoice | Snapshot komersial immutable |
| Refund | Projection state per provider refund ID |
| Refund event | Fakta immutable |
| Reconciliation | Issue dan keputusan append-only |
| State bagian | Committed data, pending target, request ID, generation |

Nama logical bukan bukti physical table existing.

### Invoice dan refund

#### Physical schema target

Unit uang proposal: **IDR rupiah utuh, amountScale 0**. Nama `_minor` berarti unit aplikasi sesuai scale, bukan otomatis sen. Rp125.000 adalah `"125000"`.

Audit harus membekukan unit sebelum schema/migrasi/provider request. Semua DTO, adapter, fixture, dan schema berubah bersama jika unit proposal ditolak.

| Tabel | Constraint target |
|---|---|
| `invoices` | PK publik; order FK unique; number/order_number; issued_at; seller/buyer snapshot; currency/scale; lima amount bigint; provenance/evidence; backfilled_at sesuai provenance |
| `invoice_items` | Invoice FK; line_number positif composite PK; description nonblank; quantity positif; unit/line amount nonnegatif |
| `invoice_refunds` | Invoice FK; provider/merchant/refund ID unique; amount/currency/scale immutable setelah identitas dibekukan; provider_state; application_state; succeeded_at; projection revision |
| `invoice_refund_events` | Provider/merchant/event identity unique; digest; fakta terverifikasi; waktu/evidence; immutable |
| `invoice_refund_event_links` | Event FK, refund FK, keputusan/evidence link; append-only; satu current accepted mapping |
| `invoice_refund_delivery_conflicts` | Event identity, conflicting digest/evidence, timestamp; append-only |
| `invoice_refund_reconciliations` | Issue immutable: event/refund reference, reason, created_at |
| `invoice_refund_reconciliation_decisions` | Issue FK, sequence unique, action, evidence, reviewer reference, timestamp; append-only |
| `invoice_legacy_gaps` | Order unique FK, reason, auditedAt, evidence |

Refund linkage dipisahkan dari event sehingga event unmatched tidak perlu diedit saat kemudian dipetakan. Current reconciliation status diturunkan dari keputusan terakhir; tidak mengubah fakta event.

Lima amount invoice: subtotal, shipping, tax, discount, total. Semua nonnegatif; total = subtotal + shipping + tax − discount.

Signed BIGINT maksimum `9223372036854775807`. Perhitungan memakai BigInt; constraint aritmetika memakai numeric sebelum pemeriksaan range.

**Enforcement snapshot:**

- Row constraint menegakkan format, nonnegative, formula, dan line total.
- Deferred constraint trigger saat commit menegakkan minimal satu item dan subtotal sama jumlah line total.
- Header/items komersial tidak dapat di-update/delete setelah terbit.
- Writer invoice melakukan insert header/items bersama transisi pembayaran.
- Backfill memakai writer yang sama dengan provenance khusus.
- Render/GET/seed umum tidak menulis invoice.
- Raw SQL memakai physical table name hasil audit.

**Pemisahan snapshot dan projection:**

`invoices` tidak menyimpan `refundMinor`, `netPaidMinor`, `status`, atau `refundReconciliation`. Keempat field DTO tersebut adalah projection saat baca.

- `totalMinor`, seller/buyer, items, amounts, number, issuedAt berasal dari snapshot immutable.
- `refundMinor` adalah SUM amount refund dengan application_state `APPLIED`.
- `netPaidMinor` adalah total snapshot dikurangi sum applied.
- `status` diturunkan dari sum applied.
- `refundReconciliation` diturunkan dari unresolved issue, pending provider refund, dan legacy gap.

List/detail membaca snapshot invoice, refund applied, event/issue yang relevan, serta legacy count dalam satu transaksi read-only `REPEATABLE READ`. Tidak ada query di luar snapshot untuk melengkapi aggregate.

Sumber kebenaran financial adalah snapshot invoice dan fakta refund terverifikasi dengan keputusan application yang durable. Tidak ada counter invoice mutable atau cache aggregate authoritative.

Prioritas reconciliation: unresolved issue/pending known refund menghasilkan `PENDING`; jika tidak ada tetapi histori legacy belum lengkap, `LEGACY_UNKNOWN`; selain itu `CLEAR`.

#### Adapter uang dan integration seam

Audit setiap sumber mencatat field, tipe, unit, currency, scale, writer/reader, dan fixture exact.

| Seam | Kontrak target skala nol |
|---|---|
| Existing order | Konversi hanya dari unit yang terbukti |
| Checkout | Integer item/ongkir/tax/discount; total server sumber charge |
| Midtrans request | Nominal rupiah exact; tidak dikali 100 |
| SDK Number | Hanya safe integer dalam batas provider |
| Gross webhook | Decimal exact; `"125000.00"` menjadi `"125000"`; pecahan nonnol ditolak |
| Order ke invoice | Copy unit/amount terverifikasi |
| Refund request/event | Adapter exact yang sama |
| Backfill | Conversion version dan receipt; tidak dua kali |

Signature diverifikasi terhadap representasi yang diwajibkan provider sebelum normalisasi. Batas provider dan grammar exact dicatat setelah audit.

Corpus mencakup nol, satu rupiah, Rp125.000, ongkir Rp25.000, discount/tax, batas provider/safe integer/BIGINT, overflow, negatif, eksponen, leading zero, pecahan nonnol, currency mismatch, dan double conversion.

#### Penerbitan dan sumber refund

Invoice terbit tepat sekali bersama transisi pembayaran pertama menjadi `PAID`. Seluruh writer termasuk cash POS, jika disetujui scope, harus menggunakan seam yang sama. GET tidak menerbitkan invoice.

Payment transaction mempertahankan idempotensi paymentTransactionId, tidak mengurangi stok lagi, menjaga final-status guard sebelum gross verification, dan mengembalikan `5xx` pada transien.

```mermaid
flowchart TD
    P["Pembayaran terverifikasi"] --> T["Transaksi order"]
    T --> C{"Invoice tersedia"}
    C -- "Belum" --> I["Insert snapshot"]
    C -- "Sudah" --> N["Pertahankan snapshot"]
    I --> K["Commit"]
    N --> K
    R["Refund terverifikasi"] --> E["Persist event"]
    E --> V{"Invariant terpenuhi"}
    V -- "Ya" --> A["Terapkan refund"]
    V -- "Tidak" --> Q["Simpan quarantine"]
    A --> D["Commit fakta dan keputusan"]
    Q --> D
```

Sumber refund adalah server-to-server provider verification untuk merchant terkonfigurasi. Browser/cancellation/input admin tanpa bukti provider tidak menambah aggregate.

Event identity unique global dalam `(provider, merchant, event_identity)`. Identitas sama dengan digest sama adalah no-op. Identitas sama dengan digest berbeda membuat delivery conflict dan issue; tidak menimpa event.

Tanpa stable event ID, adapter memakai fingerprint versi atas fakta terverifikasi: merchant, refund ID, status, currency, amount, dan revision/effective timestamp bila tersedia. Transport timestamp/signature/JSON order tidak menjadi identity.

Tanpa refund ID stabil, event tetap unmatched/quarantine sampai mapping terbukti.

**State refund:**

- provider_state: `PENDING`, `FAILED`, `SUCCEEDED`;
- application_state: `UNAPPLIED`, `APPLIED`, `QUARANTINED`.

Event adalah fakta immutable. `invoice_refunds` adalah projection durable, bukan pengganti event.

| State/current fact | Event/keputusan baru | Projection hasil | Idempotensi dan aggregate |
|---|---|---|---|
| Belum ada refund | Pending valid dan mapping pasti | `PENDING / UNAPPLIED` | Insert unique refund; aggregate tetap |
| Belum ada refund | Failed valid | `FAILED / UNAPPLIED` | Aggregate tetap |
| Belum ada refund | Success valid, invariant lulus | `SUCCEEDED / APPLIED` | Terapkan sekali |
| `PENDING / UNAPPLIED` | Failed dengan ordering authoritative | `FAILED / UNAPPLIED` | Aggregate tetap |
| `FAILED / UNAPPLIED` | Pending yang lebih baru dan provider membuktikan retry aktif | `PENDING / UNAPPLIED` | Aggregate tetap |
| Pending/failed | Success authoritative, amount/mapping cocok | `SUCCEEDED / APPLIED` | Conditional application sekali |
| Pending/failed | Success tetapi invariant gagal | `SUCCEEDED / QUARANTINED` | Success durable; aggregate tetap |
| `SUCCEEDED / APPLIED` | Success identik, event ID sama atau berbeda | Tetap | Tidak menambah lagi |
| Provider sudah sukses | Pending/failed terlambat | Tetap sukses | Event disimpan; tidak downgrade |
| Any | Amount/currency/refund identity conflict | Applied tetap applied; selain itu quarantined | Issue dibuka; tidak mengubah amount lama |
| `QUARANTINED` | Observasi baru tanpa keputusan resolusi | Tetap quarantined | Tidak otomatis apply |
| `QUARANTINED` | Resolusi approved dan invariant kini lulus | `APPLIED` jika provider sukses; `UNAPPLIED` bila belum sukses | Decision dan conditional state commit bersama |
| `QUARANTINED` | Resolusi menyatakan bukan refund invoice ini | Tetap tidak applied; issue ditutup dengan keputusan | Mapping baru memakai keputusan/link baru |
| `APPLIED` | Bukti bertentangan kemudian | Tetap applied; issue terbuka | Tidak reverse otomatis |
| Any | Duplicate resolution ID | Tetap | Replay/no-op; tidak apply dua kali |

Pending/failed yang saling bertentangan tanpa ordering provider yang dapat dibuktikan menghasilkan issue quarantine. Waktu diterima aplikasi tidak digunakan sebagai kebenaran urutan provider. Success authoritative bersifat sticky.

Jika amount record awal keliru, tidak di-update diam-diam. Resolusi menggunakan koreksi/link append-only yang menetapkan fakta mana yang authoritative. Perubahan nominal applied atau reversal membutuhkan desain koreksi tersendiri di luar scope ini.

Setiap ingestion:

1. Verifikasi provider di luar transaksi financial.
2. Resolve mapping; jika ada invoice, lock order lalu invoice, refund, dan reconciliation.
3. Insert event atau tangani duplicate/conflict.
4. Periksa transition table, aggregate applied, currency/scale, dan amount.
5. Conditional update application state hanya dari state yang diizinkan.
6. Simpan keputusan/issue/outbox bersama.
7. Commit sebelum acknowledgement.

Event unmatched memakai transaksi durable tanpa mengarang invoice FK. Mapping berikutnya dijalankan service reconciliation dengan lock invoice yang sama.

Duplicate event identical `200`; quarantine durable `200`; persistence transien `5xx`. Alert dari outbox tidak menentukan keberhasilan financial commit.

Dua refund konkuren diserialisasi pada invoice. Refund yang melampaui total disimpan quarantined, tidak dibuang atau dipotong.

Resolution ID unique dan optimistic issue version mencegah dua reviewer menerapkan keputusan berbeda bersamaan. Resolusi wajib bukti provider serta reviewer berwenang; tidak mengotorisasi refund kompensasi otomatis.

| Sum applied | Status DTO invoice |
|---|---|
| Nol, termasuk invoice total nol | `ISSUED` |
| Positif kurang dari total | `PARTIALLY_REFUNDED` |
| Positif sama total | `REFUNDED` |

Cancellation/fulfillment tidak mengubah snapshot.

#### Kebijakan order lama

Cutover financial terikat deployment/migration identity.

- Pembayaran pertama setelah cutover wajib snapshot atomik.
- Backfill hanya dari bukti immutable lengkap.
- Payment timestamp tidak otomatis invoice issuedAt.
- Provenance `VERIFIED_LEGACY` menyimpan issuedAt historis dan backfilledAt.
- Bukti kurang menghasilkan legacy gap.
- Katalog/alamat terkini/waktu render tidak digunakan mengarang snapshot.
- Refund legacy tidak lengkap menghasilkan `LEGACY_UNKNOWN`.
- Backfill tidak berjalan pada GET.
- Conversion version/receipt mencegah dua kali konversi.

Jika requirements mewajibkan semua invoice historis, legacy gap tetap requirement belum terpenuhi.

### Kontrak validasi

Client/server menggunakan corpus yang sama. Server otoritatif. Unicode length dihitung scalar value setelah transform; lone surrogate ditolak. Versi Unicode dibekukan melalui audit.

| Field | Kontrak |
|---|---|
| recipientName | NFC, trim Unicode tepi, 1–100 code point, tanpa Cc |
| recipientPhone | Trim ASCII tepi; `0` diikuti 7–13 digit ASCII atau `+62` diikuti 7–13 digit ASCII |
| addressLine | NFC, trim Unicode tepi, 5–250 code point; tanpa Cc/U+2028/U+2029 |
| Wilayah | Kode string valid dalam hierarchy server |
| postalCode | Lima digit ASCII setelah trim |
| displayName | NFC, trim Unicode tepi, 1–80 code point; tanpa Cc/U+2028/U+2029 |
| currentPassword | Nonempty, maksimal 1.024 byte UTF-8; nilai persis |
| newPassword | 12–64 code point, maksimal 72 byte UTF-8, tanpa Cc; tanpa trim/NFC |
| confirmPassword | String, batas byte/code point sama dengan newPassword, sama persis |

Phone lokal `0S` dinormalisasi menjadi `+62S`; S selalu 7–13 digit pada kedua bentuk. Bahasa kanonis adalah `^\+62[0-9]{7,13}$`.

Normalisasi idempoten: normalize(normalize(x)) = normalize(x). Setiap output normalisasi harus valid sebagai input kanonis. Local suffix 14 digit maupun direct suffix 14 digit ditolak. Tidak ada spasi internal atau normalisasi berulang.

Form memakai `noValidate` dan validator client. HTML maxlength tidak dipakai untuk batas Unicode/byte. `required`, type, inputMode, autocomplete hanya hint; constraint tambahan wajib parity.

Corpus mencakup Unicode, panjang/byte, kedua bentuk telepon pada batas 6/7/13/14 digit, canonical round-trip, leading zero postal, unknown field, dan hierarchy berubah. Intentional relaxation didokumentasikan pada schema.

### Identitas evidence

Evidence memuat captureId, HEAD/branch, baseline Git, inputManifestId, command/prosedur, output aktual tersanitasi, exit code, status, batas bukti, dan keputusan manusia.

Manifest `FF-MANIFEST-1`:

- UTF-8 tanpa BOM, LF, JSON kanonis.
- Top-level `["FF-MANIFEST-1", entries]`.
- Entry `[pathHex, layer, kind, mode, size, digest, linkTargetHex]`.
- Path byte-sorted; layer head/index/worktree.
- File regular SHA-256 byte exact dan mode.
- Symlink hash target tanpa mengikuti; resolved input terpisah.
- Deleted berbeda dari missing.
- Timestamp/inode/owner/absolute path bukan identitas konten.
- Unmerged index atau pembacaan tidak stabil menolak manifest final.
- inputManifestId SHA-256 serialisasi nonrahasia.

Toolchain, dependency terpasang yang dibaca, fixture, generated input, dan untracked relevan termasuk cakupan. Lockfile saja tidak membuktikan instalasi.

Path/hash sensitif tidak dipublikasikan, termasuk aggregate hash yang memasukkannya. Gunakan opaque evidence reference. Tanpa bukti integritas byte/version, status preservasi `UNCHECKED`.

## Error Handling

### Autentikasi dan otorisasi

Awalan normatif: wire/size/media type/query → sesi → Origin → CSRF → parsing/schema sesuai operasi. Sign-out retry dan callback provider mempunyai pengecualian otorisasi terbatas yang sudah dinyatakan.

| Operasi | Setelah awalan |
|---|---|
| GET collection/profile | Query owner-scoped → DTO |
| GET detail | Grammar ID → owner-scoped query → 404 seragam |
| PATCH profile | Schema/precondition syntax → receipt → replay atau reserve → business precondition → mutation |
| POST address | Schema/precondition syntax → receipt → replay atau reserve → collection version → mutation |
| Address by-ID | ID/schema/precondition syntax → receipt replay; intent baru ownership sebelum reserve → recheck saat eksekusi |
| Password | Decision table password, tanpa pengecualian implisit |
| Sign-out | Proof retry khusus → revoke/receipt transaction → cookie cleanup |
| Credentials | Binding/attempt policy → shared limiter/verifier → proof durable |

Receipt mismatch hanya mengungkap bahwa key pemanggil dipakai berbeda; tidak lookup target baru. Receipt user lain tidak terlihat.

Terminal REJECTED replay tidak re-query resource. Penolakan baru tetap menjalankan ownership sebelum mengungkap precondition. Replay tidak mengembalikan current version.

| Kondisi | Perilaku |
|---|---|
| Tamu halaman privat | Redirect sebelum payload |
| Invalid identity | Tutup boundary; **Sesi akun tidak valid. Silakan masuk kembali.** |
| Verifikasi transien | `503`; **Akun gagal diverifikasi**, **Coba lagi** |
| Missing/lintas pemilik | `404 NOT_FOUND` identik |
| CSRF invalid | Bootstrap baru lalu submit eksplisit |
| Login invalid | **Sesi masuk berakhir. Silakan mulai kembali.** |
| Finalisasi kalah | `409 LOGIN_SUPERSEDED` |
| Sign-out tidak diketahui | Tetap tertutup; retry eksplisit |

Timing ownership tidak diklaim constant-time. Query dan bentuk error tidak boleh menjadi endpoint pencarian owner.

### State bagian

| Bagian | Loading | Empty | Error |
|---|---|---|---|
| Pesanan | Memuat pesanan | Belum ada pesanan | Pesanan gagal dimuat |
| Invoice | Memuat invoice | Belum ada invoice; legacy terpisah | Invoice gagal dimuat |
| Alamat | Memuat alamat | Belum ada alamat tersimpan | Alamat gagal dimuat |
| Profil | Memuat profil | Recovery identitas | Profil gagal dimuat |
| Keamanan | Memuat keamanan akun | Google-only dari capability valid | Informasi keamanan gagal dimuat |
| Publik | Memuat profil publik, tanpa href | Tidak membentuk URL invalid | Validasi identitas |

Error bagian menyediakan **Coba lagi**. Loading memakai aria-busy. Form tanpa data tidak dapat disubmit. Retry satu bagian tidak mereset lainnya.

Mutasi nonpassword mempertahankan input nonrahasia. Network failure tidak membuktikan mutasi belum terjadi. Retry explicit memakai request/key semula. `412` membutuhkan GET, review input, key baru.

### Hasil perubahan password

| Hasil | UI dan recovery |
|---|---|
| Validasi lokal | Fokus field invalid |
| `400` | Kosongkan semua; minta input ulang |
| Current password salah | Kosongkan; fokus current |
| CSRF invalid | Kosongkan, bootstrap, tanpa auto-submit |
| Origin invalid | Kosongkan; minta reload |
| Capability menolak | Kosongkan/hapus form, refresh capability |
| Password unchanged | Kosongkan, minta password berbeda |
| `429` | Kosongkan, tampilkan waktu tunggu; intent baru setelah submit explicit |
| `503` sebelum commit terbukti | Kosongkan; retry explicit |
| Timeout/hasil tidak diketahui | Tutup boundary dan login |
| `401` | Buang state dan login |
| `200` | **Sandi berhasil diubah. Silakan masuk kembali.** |
| Cleanup gagal setelah sukses | Tetap tertutup; sesi lama ditolak |

Hasil tidak diketahui:

> Status perubahan sandi belum dapat dikonfirmasi. Silakan masuk kembali.

Credential, hash, salt, token, dan password tidak masuk evidence.

## Testing Strategy

### Status verifikasi dan checkpoint review

Semua acceptance **belum dijalankan**. Tidak ada klaim PASS, VERIFIED_EXISTING, atau siap merge.

1. **Baseline requirements.** Lampirkan teks persis R1–R14, identitas sumber, revisi, dan mapping per klausul termasuk tambahan scope. **STOP — reviewer memeriksa E00; tanpa lampiran lengkap tetap BLOCKED_REQUIREMENTS_BASELINE.**

2. **Rekonsiliasi workspace.** Jalankan `git status --short --untracked-files=all`, `git log -3 --oneline`, `git rev-parse HEAD`, `git diff --stat`, `git diff --cached --stat`, serta baca diff/source relevan. **STOP — tampilkan command/output asli dan konflik notes/source; jangan menetapkan progress dari notes saja.**

3. **Audit source dan kapabilitas.** Isi source audit, daftar writer, consumer, entry route, package scripts, dan tests. **STOP — setiap status existing disertai source:baris dan bukti test; E01 harus disetujui sebelum implementasi.**

4. **Audit auth/login.** Buktikan raw ingress, cookie issuer, state/PKCE, limiter existing, timing, lockout, dan failure recovery. **STOP — reviewer menerima policy manifest dan receipt seam; endpoint baru tetap disabled.**

5. **Audit privacy/cutover.** Inventaris setiap consumer exact, deployment replica, header HTML/RSC/JSON, trusted IP, dan rollback build. **STOP — tidak boleh ada consumer wildcard atau unknown; tampilkan rencana rehearsal dan test revoke per consumer.**

6. **Audit wire/alamat.** Cocokkan physical schema, ID, receipt, anchor lock, validator, precondition. **STOP — tampilkan file aktual dan test matrix reservation/concurrency; belum migrasi.**

7. **Audit uang/refund.** Buktikan unit, semua PAID writer, provider identity/order semantics, dan legacy gaps. **STOP — mapping exact dan sumber provider wajib; unit ambigu tetap blocked.**

8. **Freeze kontrak.** Rekonsiliasi requirements, scope, blockers, path, scripts, rollback, dan consumer manifest. **STOP — persetujuan tertulis mengikat manifest; bagian blocked tidak disetujui implisit.**

9. **Aktifkan satu task.** Buat task card dengan exact file/symbol, test command, regression command, expected assertion, dan rollback. **STOP — reviewer menyetujui satu task konkret; antrean lain belum aktif.**

Tidak ada tenggat buatan. Satu checkpoint dapat menjadi satu sesi kerja.

Sebelum install/generate: periksa `prisma.config.ts`, valid config, env DATABASE_URL/DIRECT_URL tanpa menampilkan nilainya, serta PrismaPg runtime/seed. Jangan menjalankan install/migrasi selama revisi dokumen.

#### Katalog task implementasi diskret

Path test di bawah adalah proposal yang **perlu dikonfirmasi melalui audit**. Path produksi tidak ditebak. Task tidak aktif sampai task card menyebut exact path dan symbol existing/baru.

Setiap task mengikuti urutan:

1. Tulis focused test yang gagal karena perilaku target.
2. Tunjukkan command/output red dan alasan kegagalannya.
3. Implementasikan satu perilaku.
4. Jalankan focused green.
5. Jalankan regression dan quality gate sesuai kelas.
6. Tunjukkan diff, command/output asli, exit code, rollback, dan batas bukti.
7. **STOP untuk review manusia.**

“No tests found”, setup failure, DB unavailable, atau test error sebelum assertion bukan red perilaku. Jika existing sudah memenuhi kontrak, tidak perlu membuat red palsu: tunjukkan source dan green regression, lalu catat `VERIFIED_EXISTING`.

Setiap task maksimal lima file produksi/test utama; jika lebih, pecah sebelum eksekusi. Migration task boleh menyertakan SQL/schema serta test invariant, tetapi tidak sekaligus service/route/UI.

**Kelas acceptance command**

| Kelas | Command wajib setelah focused green |
|---|---|
| `Q` | `npx tsc --noEmit`; `npm run lint` |
| `U` | `npm run test:unit` |
| `A` | Regression auth yang exact dari audit, mencakup credentials, OAuth, admin, sessionVersion, CSRF |
| `D` | `npm run test:integration` terhadap PostgreSQL test terverifikasi |
| `P` | Regression payment/webhook/stock exact dari audit; termasuk gross amount, final status, race/idempotency |
| `N` | `npm run build` dengan DB test/config valid; smoke route produksi terkait |
| `B` | Playwright focused, lalu smoke buyer/account/auth terkait |
| `M` | Deploy migration ke DB disposable kosong dan upgrade fixture sebelumnya; constraint/rollback transaction tests PostgreSQL |

Kelas `A` dan `P` tidak boleh menjadi placeholder saat task aktif: task card wajib menuliskan command dan path test exact hasil audit. Full integration tidak menggantikan regression auth yang hanya ada di unit/E2E.

Command focused shorthand:

- `unit(file)` = `npm run test:unit -- tests/unit/account/file.spec.ts`
- `db(file)` = `npm run test:integration -- tests/integration/account/file.spec.ts`
- `browser(file)` = `npm run test:e2e -- tests/e2e/account/file.spec.ts`

Semua baris berikut berakhir dengan checkpoint STOP. Assertion kolom review adalah minimum, bukan klaim hasil.

| Task | Satu perilaku dan target konkret | Dependensi | Focused command; gate | STOP — bukti review |
|---|---|---|---|---|
| T01 | Grammar ID dan serializer public path | Freeze ID | `unit(public-id)`; Q,U | Encoded separator ditolak; ownerDbId tidak bocor |
| T02 | Parser callback kanonis | T01, ingress audit | `unit(callback)`; Q,U | Corpus duplicate/double encoding/fallback |
| T03a | Constraint physical receipt terminal | Schema freeze | `db(receipt-schema)`; Q,D,M | SUCCEEDED/REJECTED wajib result; pending tidak |
| T03b | Reservation unique satu intent | T03a | `db(receipt-reserve)`; Q,D | Dua requester menghasilkan satu reservation |
| T03c | Lease takeover dengan fencing | T03b | `db(receipt-takeover)`; Q,D | Worker lama tidak commit |
| T03d | Replay terminal sukses/penolakan | T03c | `db(receipt-replay)`; Q,D | Status/body/headers stabil setelah resource berubah |
| T04a | Schema binding/login attempt | Auth audit | `db(login-schema)`; Q,D,M | Constraints state/expiry/reference |
| T04b | Bootstrap binding round-trip | T04a | `browser(login-bootstrap)`; Q,A,N,B | Start tanpa round-trip tidak membuat transaksi |
| T04c | Start atomic batas lima | T04b | `db(login-start)`; Q,D,A | Dari empat: satu 201, satu 429 |
| T04d | Cancel nonterminal dan revoke provisional | T04c, T05c | `db(login-cancel)`; Q,D,A | Cancel PREPARING/READY memagari worker |
| T04e | Expiry/terminal cleanup | T04d | `db(login-cleanup)`; Q,D,A | Tidak ada revival; consumed session tetap aktif |
| T05a | Schema registry/delivery | T04a | `db(registry-schema)`; Q,D,M | FK/epoch/expiry/ciphertext constraints |
| T05b | Claim/takeover preparation lease | T04c,T05a | `db(login-lease)`; Q,D,A | Satu holder; stale fence gagal |
| T05c | Finalisasi CAS epoch | T05b | `db(login-epoch)`; Q,D,A | Satu winner, epoch baru, loser superseded |
| T05d | Acknowledgement sesi | T05c | `db(login-ack)`; Q,D,A | READY menjadi CONSUMED sekali |
| T06a | Retry delivery READY | T05c | `db(login-delivery)`; Q,D,A | Artefak sama setelah commit response loss |
| T06b | Resume page setelah reload | T06a,T05d | `browser(login-recovery)`; Q,A,N,B | Reload tidak membuat sesi/transaksi baru |
| T07a | Shared credentials abuse policy | Limiter audit | `db(credentials-limiter)`; Q,D,A | Endpoint lama/baru berbagi bucket; spoof/error cases |
| T07b | Credentials proof adapter | T07a,T04c | `browser(login-credentials)`; Q,A,N,B | Generic failure, dummy verifier, attempt dedup |
| T07c | Google attempt binding | OAuth receipt,T04c | `browser(login-google)`; Q,A,N,B | State/nonce/PKCE dan old callback rejection |
| T07d | Provider failure/retry transition | T07c | `db(login-provider-retry)`; Q,D,A | Failure attempt tetap ACTIVE; code tidak direplay |
| T08a | Guard registry dan mode policy | T05a | `db(session-guard)`; Q,D,A | Revoke, epoch, DB failure, legacy mode |
| T08b | Guard `GET /api/account/session` | T08a | `db(session-consumer)`; Q,D,A,N | Revoke ditolak sebelum data |
| T08c | Migrasi satu consumer existing exact | Consumer manifest,T08a | Command exact per card; Q,A,D,N bila Next | Satu path/symbol; before/after revoke |
| T08d | Cutover mode atomic | Semua T08c, issuer tests | `db(auth-cutover)`; Q,D,A | Legacy ditolak seragam; DB failure tidak fallback |
| T08e | Rehearsal cutover/rollback staging | T08d | `browser(auth-cutover)`; Q,A,N,B | Semua replica generation sama; rollback tidak menerima legacy |
| T09a | Store/expiry CSRF | T08a | `db(csrf-store)`; Q,D,A | Cross-session/expired token ditolak |
| T09b | Session bootstrap CSRF route | T08b,T09a | `db(csrf-route)`; Q,D,A,N | Same-origin, two-tab, error no-store |
| T09c | Wire envelope seluruh endpoint akun | Wire freeze | `unit(wire-contract)`; Q,U | Empty versus object, duplicate key/query, 415/413 |
| T10a | Validator displayName | Validation freeze | `unit(display-name)`; Q,U | Unicode/normalization parity |
| T10b | Profile mutation service | T03d,T10a | `db(profile-mutation)`; Q,D | No-op version, stale rejection replay |
| T10c | PATCH profile route | T09b,T09c,T10b | `db(profile-route)`; Q,D,A,N | Ownership/session/CSRF/ETag |
| T10d | Profile form | T10c | `browser(profile-form)`; Q,N,B | Satu form, error fokus, server value |
| T11a | Phone canonicalization | Validation freeze | `unit(phone)`; Q,U | Kedua prefix 7–13 digit; canonical closure |
| T11b | Address schema dan default index | Schema freeze | `db(address-schema)`; Q,D,M | Partial unique/default constraints |
| T11c | Create address pertama | T03d,T11a,T11b | `db(address-create)`; Q,D | Race pertama satu success satu stale |
| T11d | Edit address tanpa ubah default | T11c | `db(address-edit)`; Q,D | Owner scope/version/no-op |
| T11e | Delete dan default replacement | T11d | `db(address-delete)`; Q,D | Urutan deterministic; retry deleted replay |
| T11f | Set default atomik | T11e | `db(address-default)`; Q,D | Tepat satu default; no-op tidak increment |
| T11g | Satu address route | T09c, service terkait | Exact route test per card; Q,D,A,N | Body/ETag/ownership sesuai operasi |
| T11h | Satu alur form alamat | Route terkait | Exact browser test per card; Q,N,B | Parity, fokus, retry intent |
| T12a | Password decision table | T09c | `unit(password-decision)`; Q,U,A | Setiap baris receipt/debit/verifier |
| T12b | Password limiter atomic | IP audit,T12a | `db(password-limiter)`; Q,D,A | Dua bucket, Retry-After, store fail |
| T12c | Password transaction revocation | T03d,T08a,T12b | `db(password-change)`; Q,D,A | Hash/version/revoke/receipt rollback bersama |
| T12d | Password route | T09b,T12c | `db(password-route)`; Q,D,A,N | Sesi lama 401 sebelum receipt |
| T12e | Password UI unknown outcome | T12d | `browser(password-form)`; Q,A,N,B | Semua field kosong; boundary tertutup |
| T13a | Sign-out revocation receipt | T08a,T09a | `db(sign-out)`; Q,D,A | Commit loss replay; sesi baru tidak dicabut |
| T13b | Sign-out endpoint | T13a,T09c | `db(sign-out-route)`; Q,D,A,N | Status, proof retry, cookie cleanup |
| T13c | Sign-out/account switch UI | T13b | `browser(sign-out)`; Q,A,N,B | Tutup saat klik; retry; multi-tab |
| T14a | Read-only order query | Source audit | `db(order-read)`; Q,D | Owner scoped; tidak ada lazy write |
| T14b | Orders pagination snapshot | T14a | `db(order-pagination)`; Q,D | Count/clamp/fetch konsisten saat concurrent insert |
| T14c | Satu orders handler | T14b,T09c | Exact route test per card; Q,D,A,N | Query strict dan no-store |
| T14d | Orders list controller | T14c | `browser(order-navigation)`; Q,N,B | URL commit, stale response, Back/Forward |
| T14e | Order detail page | T14a | `browser(order-detail)`; Q,A,N,B | Owner isolation, heading, no writes |
| T15a | Adapter uang exact | Money freeze | `unit(money-adapter)`; Q,U,P | Seluruh seam unit dan overflow |
| T15b | Invoice immutable schema | T15a | `db(invoice-schema)`; Q,D,M,P | Deferred totals dan immutable trigger nyata |
| T15c | Invoice snapshot writer | T15b | `db(invoice-writer)`; Q,D,P | Satu invoice; transaction rollback |
| T15d | Integrasi satu PAID writer exact | T15c, writer manifest | Exact writer test per card; Q,D,P,N bila route | Payment/invoice atomik; stok tidak dikurangi lagi |
| T15e | Legacy eligibility report | Source/unit audit | `db(invoice-legacy-audit)`; Q,D | Tidak mutate; eligible/gap berbukti |
| T15f | Backfill satu batch idempoten | T15e, approval terpisah | `db(invoice-backfill)`; Q,D,M,P | Historical issuedAt; rerun no-op |
| T16a | Refund event/projection schema | Refund freeze | `db(refund-schema)`; Q,D,M,P | Identity unique; event immutable |
| T16b | Provider verified event adapter | Provider receipt | `unit(refund-provider)`; Q,U,P | Signature/status/identity exact fixtures |
| T16c | Persist duplicate/conflicting event | T16a,T16b | `db(refund-ingest)`; Q,D,P | Same digest no-op; conflict durable |
| T16d | Refund state transitions | T16c | `db(refund-transitions)`; Q,D,P | Pending/failed/success ordering table |
| T16e | Apply refund aggregate bound | T16d,T15c | `db(refund-apply)`; Q,D,P | Concurrent sum tidak melewati total |
| T16f | Quarantine resolution idempoten | T16e | `db(refund-resolution)`; Q,D,P | Append-only decision; duplicate resolution no-op |
| T16g | Refund webhook acknowledgement | T16f | `db(refund-route)`; Q,D,P,N | Durable quarantine 200; transient 5xx |
| T17a | Invoice read projection snapshot | T15c,T16e | `db(invoice-read)`; Q,D,P | Snapshot immutable; aggregate coherent |
| T17b | Satu invoice handler | T17a,T09c | Exact route test per card; Q,D,A,N | Owner scope, pagination, legacy count |
| T17c | Invoice list/detail UI | T17b | Split list/detail cards; Q,N,B | Refund state/legacy copy; tanpa invoice buatan |
| T18a | Boundary close dan generation | T09b | `browser(privacy-close)`; Q,A,N,B | Hidden/sign-out/401 menolak respons lama |
| T18b | Restore dan fresh validation | T18a | `browser(privacy-restore)`; Q,A,N,B | BFCache/Back/Forward validasi ulang |
| T18c | Header/cache satu jalur exact | Privacy manifest | Exact runtime capture per card; Q,A,N,B | HTML/RSC/JSON sukses/error no-store |
| T19a | Entry akun navigasi | T01,T08b | `browser(account-navigation)`; Q,N,B | Loading/guest/auth dan active path |
| T19b | Shell headings/anchor focus | T19a | `browser(account-shell)`; Q,N,B | Satu h1, enam h2, keyboard/reduced motion |
| T20 | Rekonsiliasi evidence akhir | Semua task scope approved | Gate akhir di bawah | Tidak ada UNCHECKED disamarkan PASS |

T08c, T11g, T11h, T14c, T15d, T17b, T17c, dan T18c adalah **kelompok antrean**, bukan satu task eksekusi. Audit wajib mengembangkannya menjadi card bernomor suffix dengan satu endpoint/path/symbol/test exact. Misalnya T08c-001 hanya dapat diaktifkan setelah path dan simbol consumer dari source nyata tercantum. Tidak ada klaim seluruh consumer selesai dari satu guard test.

Tidak ada alternatif Credentials “atau” Google dalam satu task. Keduanya memiliki task dan review terpisah.

#### Dependency graph

Graph menunjukkan dependency antarkelompok; dependency rinci per task tetap mengikuti tabel. Gate freeze mendahului seluruh implementasi.

```mermaid
flowchart TD
    E["Baseline dan source audit"] --> F["Freeze kontrak"]
    F --> W["Wire ID dan validator"]
    F --> R["Receipt mutasi"]
    F --> L["Login dan registry"]
    L --> G["Seluruh consumer"]
    G --> C["Cutover rehearsal"]
    G --> S["CSRF dan sign out"]
    W --> P["Profil dan alamat"]
    R --> P
    S --> P
    R --> K["Password"]
    S --> K
    F --> M["Unit uang"]
    M --> I["Invoice writer"]
    I --> J["Semua PAID writer"]
    M --> U["Refund event"]
    U --> V["Refund transitions"]
    V --> X["Quarantine resolution"]
    I --> D["Invoice read projection"]
    V --> D
    W --> O["Order read"]
    O --> UI["Account UI"]
    D --> UI
    P --> UI
    K --> UI
    S --> UI