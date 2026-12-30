# Requirements Document

## Introduction

Fitur ini menyatukan akses pengalaman pribadi Fhreiz Fragrance melalui pusat **Akun Saya** pada URL `/profile`. Pengguna mobile dan desktop dapat mengakses profil pribadi, alamat tersimpan, pesanan, invoice, dan keamanan akun melalui navigasi. `/user/[id]` tetap menjadi profil publik serta pintu masuk koleksi dan aktivitas komunitas.

Dokumen ini merupakan satu-satunya versi kanonis requirements fitur ini. Penomoran 1–14 dipertahankan untuk keterlacakan:

- **Requirement 4–9:** kebutuhan produk, keamanan, kompatibilitas, dan acceptance yang dapat diamati.
- **Requirement 1–3 dan 10–14:** execution plan dan quality contract; bukan kebutuhan produk.

Keputusan kanonis:

- `aria-current="page"` digunakan tepat pada `/profile`; `"location"` digunakan pada turunannya.
- Heading form profil adalah **Edit profil**.
- Deskripsi halaman menggunakan teks persis dalam R6.1.
- Pesanan memiliki ringkasan maksimal tiga item, lalu daftar sepuluh item per halaman.
- Invoice langsung ditampilkan sepuluh item per halaman, tanpa ringkasan tiga item.
- State daftar yang dapat dinavigasi disimpan dalam URL; detail menggunakan route halaman terpisah.
- Callback dibaca dari query mentah pada ingress server, divalidasi sebelum normalisasi URL, dan disimpan dalam transaksi login sekali pakai.
- Count dan fetch setiap halaman menggunakan satu snapshot database.
- Kontrak alamat, nama tampilan, password, dan invoice ditetapkan di dokumen ini. Audit memeriksa kompatibilitas existing, bukan memilih aturan produk.
- Kekurangan fasilitas runtime Google menghalangi gate runtime terkait, bukan otomatis menghalangi persetujuan design.
- Verdict review diikat pada manifest input relevan dan kondisi Git yang direkam, bukan pada istilah “working tree akhir” yang tidak terdefinisi.

Urutan pekerjaan adalah **requirements → audit → design → tasks → implementasi → verifikasi → acceptance**. Penyusunan dokumen ini tidak mengotorisasi implementasi, dispatch worker, atau eksekusi command. Kelulusan T1 saja tidak cukup untuk acceptance atau merge.

Konteks bukti yang diberikan pada 25 Oktober 2026:

- MCP `git_status` dan `git_log(limit 3)` melaporkan branch `main` pada HEAD `9fc8580f4e5d93951f4f090f53884e863e8c0cfa`, didahului `7a29b37` dan `2ece2b7`.
- Working tree dilaporkan memiliki 8 dokumen deleted, 6 file modified—4 aset branding, `storefront/parfum/page.tsx`, dan `lib/validations/shipping.ts`—serta artefak audit/chatbot untracked. Seluruh perubahan lokal tersebut dilindungi.
- Indeks semantik mengindikasikan entry akun mobile menuju profil publik atau login. Tautan avatar desktop belum diaudit.
- Indeks semantik mengindikasikan `/profile` memiliki auth guard serta kapabilitas profil, pesanan, alamat, password, dan invoice melalui komponen existing.
- Informasi tersebut adalah bukti historis yang diberikan, bukan hasil pembacaan ulang source atau verifikasi pada revisi ini. Tidak ada klaim bahwa command, test, browser, DB, skill, atau panduan lokal telah dijalankan atau dibaca.

Status merged paket sebelumnya bukan bukti acceptance fitur ini. Audit harus mencocokkan catatan dengan git dan source aktual sebelum design dibuat. Kapabilitas yang terbukti memenuhi requirements tidak dikerjakan ulang.

## Assumptions

- `/profile`, label **Akun Saya**, dan pemisahan profil publik `/user/[id]` merupakan keputusan produk dalam spesifikasi ini.
- Koleksi dan aktivitas komunitas tetap diakses melalui profil publik. Memindahkannya ke `/profile` atau menambah fitur komunitas baru berada di luar scope.
- Backend existing diperkirakan mendukung sebagian kebutuhan. **Perlu dikonfirmasi melalui pembacaan source**, terutama snapshot pagination, invoice persisted, transaksi login, rotasi sesi, transport JSON, alamat, password, dan cache. Gap tidak mengotorisasi penambahan backend diam-diam.
- Scope Edit profil adalah **nama tampilan**. Kesesuaian form existing **perlu dikonfirmasi**; email, avatar, role, provider, password, dan atribut sistem bukan field editable form ini.
- Ketersediaan dependency lokal, runner unit tanpa DB, lingkungan test terisolasi, dan alat browser existing **perlu dikonfirmasi** saat audit.
- Ketersediaan proyek Google OAuth nonproduksi, origin test tetap, akun Google khusus pengujian, dan manusia pemilik akun tersebut **perlu dikonfirmasi sebelum gate Google dijalankan**. Detail fasilitas yang belum tersedia boleh dicatat sebagai prasyarat runtime tanpa mengubah kontrak design yang sudah pasti.
- Dukungan ingress existing untuk mempertahankan raw request target **perlu dikonfirmasi**. Nilai yang sudah di-decode atau dinormalisasi tidak boleh diasumsikan ekuivalen.
- Bagas adalah `suggested_persona` pelaksana dan Sora adalah `suggested_persona` reviewer teknis. Penugasan aktual **perlu dikonfirmasi** oleh pemilik proyek; persona agent tidak otomatis memiliki kewenangan acceptance manusia.
- Tidak ada tenggat atau kewajiban eksekusi paralel. Pekerjaan dilakukan satu checkpoint pada satu waktu, dengan review manusia sebelum checkpoint berikutnya.

## Execution Plan dan Quality Contract — Baseline

### Requirement 1 — Tahapan dan Artefak

**Objective:** Memastikan keputusan produk disepakati sebelum design dan implementasi.

#### Acceptance Criteria

1. WHEN requirements sedang direvisi, THEN penyusun SHALL hanya menghasilkan dokumen yang diminta tanpa implementasi, dispatch, atau verifikasi.
2. WHEN requirements disetujui dan audit diotorisasi, THEN audit SHALL memverifikasi konteks historis sebelum keputusan design dibuat.
3. WHEN audit disetujui, THEN design SHALL memetakan R4–R9 ke navigasi, bagian halaman, batas Server/Client Component, transport, kontrak data, lifecycle sesi, dan strategi pengujian.
4. WHEN design disetujui pemilik proyek, THEN tasks SHALL memetakan setiap acceptance criterion ke checkpoint, dependensi, file scope, dan bukti yang diperlukan.
5. WHEN plan dibuat, THEN plan SHALL mencantumkan konteks yang sudah selesai, asumsi **perlu dikonfirmasi**, dependensi, batas scope, serta command dan output eksekusi yang wajib dilampirkan sesuai R13.
6. WHEN langkah eksekusi diberi nomor, THEN satu langkah SHALL mewakili satu perilaku atau satu artefak review yang diskret, dan diakhiri **STOP** dengan kriteria review konkret. Persiapan, tes, implementasi, dan pencatatan bukti untuk perilaku yang sama boleh menjadi bullet dalam langkah tersebut.
7. WHEN checkpoint selesai, THEN pelaksana SHALL berhenti sebelum checkpoint berikutnya sampai keputusan manusia tercatat sesuai R14. Kelulusan command tidak menjadi persetujuan otomatis.

### Requirement 2 — Audit Source dan Baseline

**Objective:** Mencegah planning berdasarkan catatan yang tertinggal.

#### Acceptance Criteria

1. WHEN audit diotorisasi, THEN pelaksana SHALL membaca `AGENTS.md`, skill yang berlaku, panduan Next lokal yang relevan, source utuh, dan tests terkait sebelum menetapkan design.
2. WHEN penggunaan antislop belum memiliki keputusan pengguna yang tercatat, THEN waktu penerapannya SHALL dikonfirmasi sesuai instruksi lokal. Pernyataan reviewer tentang penggunaan saat review tidak membuktikan pilihan pengguna untuk implementasi.
3. WHEN source diaudit, THEN cakupan SHALL meliputi navigasi mobile/desktop, ingress URL, login/callback, transaksi login, guard `/profile`, profil publik, koleksi, penulis review, kapabilitas akun, otorisasi order/invoice, dan cache privat.
4. WHEN baseline direkam, THEN evidence SHALL memuat command dan hasil aktual `git status --short --untracked-files=all`, `git log -3 --oneline`, `git rev-parse HEAD`, staged/unstaged diff, inventaris untracked, serta rujukan `source:baris`. Penyimpanan dan pembagian hasil SHALL mengikuti R13.
5. IF notes, indeks, commit, dan source berbeda, THEN pelaksana SHALL mencatat konflik dan mengaudit git log serta isi file terkait sebelum meneruskan planning.
6. WHEN audit menemukan kapabilitas wajib tidak tersedia, THEN gap SHALL diberi status `BLOCKED_COMPATIBILITY` beserta bukti, requirement terdampak, dan pemilik tindak lanjut. Bagian design yang independen boleh dilanjutkan; design implementasi bagian terdampak tidak boleh disetujui tanpa penyelesaian atau revisi scope.
7. WHEN kontrak diaudit, THEN hasil SHALL memetakan:
   - Ingress raw URL, konfigurasi origin, penyimpanan transaksi login, integrasi CSRF/state Auth.js, dan rotasi sesi.
   - Route halaman serta Route Handler yang memenuhi R6 dan R8.
   - Field persisted invoice, status pembayaran/refund, timestamp dan ID sorting.
   - Payload alamat, schema nama/password, limiter, dan aturan alamat utama.
   - Isolation database, jalur Server Component/RSC, serta seluruh cache privat.
8. WHEN audit selesai, THEN pelaksana SHALL menyerahkan matriks requirement → source → kontrak → gap, tanpa mengganti keputusan produk dengan perilaku existing yang berbeda. **STOP — review manusia memeriksa output Git, source, konflik catatan, manifest R13, dan gap kompatibilitas sebelum design.**

### Requirement 3 — Perlindungan Perubahan Lokal

**Objective:** Mempertahankan pekerjaan pengguna secara operasional dan dapat diperiksa.

#### Acceptance Criteria

1. WHEN baseline diambil, THEN setiap file modified, deleted, staged, dan untracked SHALL dicatat beserta status dan identitas konten sesuai R13; file deleted dicatat sebagai tombstone.
2. WHILE pekerjaan berlangsung, THEN pelaksana SHALL tidak menjalankan `reset --hard`, `clean`, restore/checkout yang membuang perubahan, stash otomatis, penghapusan untracked, pemulihan file deleted, atau penimpaan keseluruhan file untuk mengganti perubahan pengguna.
3. BEFORE mengedit, THEN pelaksana SHALL membandingkan scope target dengan inventaris baseline dan status aktual, termasuk dependency yang menentukan perilaku target.
4. IF file target sudah modified, deleted, staged, atau untracked, THEN pelaksana SHALL menyiapkan usulan patch terpisah tanpa menerapkannya ke file overlap. **STOP — pemilik proyek meninjau patch tersanitasi dan mengotorisasi penggabungan dengan perubahan pengguna.**
5. WHEN overlap dapat digabung tanpa konflik tekstual, THEN review overlap tetap SHALL diperlukan.
6. IF konten file berubah setelah pemeriksaan overlap, THEN pelaksana SHALL mengaudit ulang sebelum menulis.
7. IF perubahan hanya berada di luar manifest relevan dan tidak mengubah dependency terkait, THEN pelaksana SHALL mencatat rekonsiliasi baseline sesuai R14 sebelum melanjutkan pekerjaan yang telah diotorisasi.
8. WHEN scope perlu diperluas, THEN alasan, file tambahan, dan dampaknya SHALL direview manusia sebelum perluasan dikerjakan.

## Product Requirements

### Requirement 4

**User Story:** As a pengguna yang sudah masuk, I want tombol Akun dan avatar pribadi membuka Akun Saya, so that saya dapat menemukan pengaturan pribadi langsung dari navigasi.

#### Acceptance Criteria

1. WHEN sesi authenticated memiliki identitas pengguna yang valid, THEN entry akun mobile dan avatar atau entry akun desktop SHALL menuju tepat `/profile`.
2. WHEN entry akun dapat digunakan, THEN accessible name-nya SHALL **Akun Saya**; mobile SHALL menampilkan label tersebut secara terlihat.
3. WHEN pathname adalah `/profile` atau diawali `/profile/`, THEN entry akun mobile dan desktop SHALL memiliki indikator aktif yang terlihat.
4. WHEN pathname tepat `/profile`, THEN entry SHALL memiliki `aria-current="page"`. WHEN pathname diawali `/profile/`, THEN entry SHALL memiliki `aria-current="location"`.
5. WHEN URL memiliki query string atau hash, THEN penentuan aktif SHALL hanya menggunakan pathname. `/profile?orders=all`, `/profile#pesanan`, dan `/profile/orders/example` termasuk aktif; `/profiles`, `/profile-settings`, dan `/user/[id]` tidak.
6. WHEN avatar desktop aktif, THEN indikator SHALL berupa garis luar yang tetap terlihat di sekitar kontrol avatar. Navigasi mobile SHALL menampilkan penanda garis pada entry aktif. Indikator SHALL tidak bergantung hanya pada perubahan warna.
7. WHEN pathname berada di luar subtree `/profile`, THEN indikator aktif akun dan `aria-current` SHALL tidak dipasang, termasuk pada profil publik milik pengguna sendiri.

### Requirement 5

**User Story:** As a tamu atau pengguna dengan sesi yang sedang dimuat, I want alur masuk akun tetap jelas, so that saya tidak diarahkan ke halaman yang salah.

#### Acceptance Criteria

1. WHEN tamu memilih entry akun mobile atau desktop, THEN tujuan SHALL menggunakan URL kanonis `/login?callbackUrl=%2Fprofile`.
2. WHEN tamu membuka `/profile` atau halaman privat turunannya secara langsung, THEN guard server SHALL mengarahkan ke URL login kanonis tersebut sebelum data privat dikirimkan.
3. WHEN login berhasil melalui alur akun, THEN aplikasi SHALL membuka `/profile`, baik melalui Credentials maupun Google existing.
4. WHEN pengguna dengan sesi valid membuka `/login?callbackUrl=%2Fprofile` atau `/login?callbackUrl=/profile`, THEN aplikasi SHALL langsung mengarahkannya ke `/profile` tanpa menampilkan form login yang dapat dikirim ulang.
5. WHILE sesi navigasi loading, THEN setiap entry akun SHALL berupa kontrol disabled tanpa `href`, memiliki accessible name **Memuat akun**, `aria-busy="true"`, dan indikator loading yang tidak mengubah ukuran area navigasi. Klik, Enter, dan Space SHALL tidak menavigasi atau memicu login; kontrol SHALL tidak masuk urutan Tab.
6. WHEN status sesi menjadi authenticated atau unauthenticated, THEN kontrol SHALL berubah menjadi tautan yang sesuai tanpa terlebih dahulu mengarahkan pengguna ke tujuan lain.

7. WHEN callback dibaca, THEN kontrak representasi berikut SHALL digunakan secara berurutan:

| Tahap | Representasi | Operasi yang diizinkan |
|---|---|---|
| Ingress | Raw request target ASCII yang diterima server, sebelum parsing query framework | Ambil byte setelah `?`; fragment tidak dikirim oleh browser |
| Query luar | Pasangan raw name/value, dipisahkan `&`, lalu pada `=` pertama | Validasi escape dan UTF-8 ketat, kemudian form-decode sekali |
| Kandidat callback | String Unicode hasil decode query luar | Validasi bentuk; pisahkan pathname, query internal, fragment tanpa decode ulang keseluruhan |
| Komponen internal | Raw komponen query/fragment di dalam kandidat | Decode masing-masing sekali sesuai R5.10 |
| Callback kanonis | String root-relative yang diserialisasi validator | Simpan sebagai nilai bertipe kanonis; bukan query mentah |
| Redirect akhir | URL absolut sementara dari callback kanonis dan origin konfigurasi | Periksa origin, kembalikan tujuan root-relative |

   Layer pembaca SHALL merupakan adapter ingress server sebelum `URLSearchParams`, `nextUrl.searchParams`, atau page `searchParams`. Adapter SHALL menerima raw request target dari server/platform yang kontrak preservasinya telah dibuktikan. `Request.url` hanya boleh dipakai bila uji ingress membuktikan byte query yang relevan tidak diubah oleh platform; nama properti tersebut saja bukan bukti.

   Jika ingress dan parser terpisah, raw query SHALL diteruskan hanya melalui konteks internal server. Header dari client dengan nama yang sama SHALL dibuang dan tidak dipercaya. Ketidaktersediaan sumber raw yang terbukti SHALL menjadi gap kompatibilitas; parser tidak boleh merekonstruksi raw query dari nilai decoded.

8. WHEN query luar diproses, THEN parser SHALL:
   - Menolak seluruh callback jika suatu komponen name/value memiliki `%` tanpa dua digit hex, urutan UTF-8 tidak valid, overlong encoding, surrogate, atau code point di luar Unicode.
   - Menolak byte non-ASCII literal pada request target; karakter Unicode harus dikirim sebagai percent-encoded UTF-8.
   - Mengartikan `+` literal sebagai spasi hanya pada tahap form-decoding komponen query.
   - Memisahkan pasangan sebelum decoding, sehingga `%26` tidak menjadi pemisah parameter.
   - Menghitung seluruh nama yang setelah decoding tepat sama dengan `callbackUrl`, case-sensitive.
   - Menerima tepat satu nilai tidak kosong; nol, kosong, atau ganda menggunakan `/profile`, tanpa memilih nilai pertama/terakhir.
   - Tidak menggunakan decoder toleran yang mengganti byte invalid dengan replacement character.
   - Tidak melakukan decoding berulang sampai input terlihat valid.

9. WHEN pathname kandidat callback divalidasi, THEN pathname SHALL diawali tepat satu `/`, cocok dengan allowlist spesifik, dan tidak mengandung `%`, backslash, whitespace, karakter kontrol, segmen `.`/`..`, atau slash ganda. URL absolut dan protocol-relative SHALL ditolak sebelum pemanggilan parser URL yang dapat menormalisasinya.

   Allowlist SHALL selalu mencakup `/profile`. Halaman existing lain hanya boleh ditambahkan setelah route, parameter dinamis, dan guard dibaca dari source. Wildcard subtree tanpa schema parameter tidak diperbolehkan. `/api`, `/admin`, login, auth handler, logout, endpoint mutasi, aset, dan route nonhalaman beserta turunannya SHALL ditolak.

10. WHEN callback memiliki query atau fragment, THEN:
    - Design SHALL mencatat key, cardinality, tipe, dan fragment yang diizinkan untuk setiap route; default adalah tidak ada.
    - Query internal SHALL dipisahkan menjadi pasangan raw sebelum form-decoding sekali; fragment SHALL menggunakan percent-decoding sekali tanpa mengubah `+` menjadi spasi.
    - Encoding malformed, karakter kontrol, backslash, atau `%` yang masih tersisa setelah decode komponen SHALL menolak callback.
    - Key ganda, key/fragment tidak dikenal, dan nilai di luar schema SHALL menggunakan `/profile`.
    - Query SHALL diserialisasi dengan key berurutan leksikografis dan percent-encoding UTF-8; spasi diserialisasi `%20`. Fragment berasal dari allowlist.
    - `/profile` sebagai callback SHALL menerima fragment `pesanan`, `invoice`, `alamat-tersimpan`, `edit-profil`, `keamanan-akun`, atau `profil-publik-dan-komunitas`, tanpa query callback. Query navigasi daftar R6 bukan otomatis query callback yang diizinkan.
    - Tidak ada komponen yang boleh ditafsirkan sebagai redirect lain.

11. WHEN origin aplikasi digunakan, THEN sumber tunggal SHALL konfigurasi server `APP_ORIGIN` per environment: development lokal, test, staging bila ada, dan production. Nilainya SHALL berupa satu origin absolut tanpa credentials, path selain `/`, query, atau fragment; HTTPS wajib kecuali loopback development/test.

    Setelah pathname dan komponen lolos validasi, server SHALL membentuk URL absolut sementara terhadap `APP_ORIGIN`, membandingkan properti origin hasilnya dengan origin konfigurasi yang telah dikanonisasi, lalu mengeluarkan hanya pathname/query/fragment root-relative. Host, `Forwarded`, dan `X-Forwarded-Host` dari request SHALL tidak menentukan origin kepercayaan. Design SHALL mencatat nilai nonrahasia origin tiap environment yang tersedia serta kesesuaiannya dengan konfigurasi Auth.js dan redirect URI provider.

12. WHEN login dimulai, THEN server SHALL membuat transaksi login dengan:
    - ID acak kriptografis minimal 256 bit.
    - Callback kanonis, waktu pembuatan, expiry absolut 10 menit, provider yang dipilih, dan status transaksi.
    - Binding ke nonce browser melalui cookie host-only `HttpOnly`, `Secure` pada HTTPS, `SameSite=Lax`, `Path=/`, tanpa `Domain`; development HTTP memakai nama cookie berbeda tanpa prefix `__Host-`.
    - Penyimpanan server yang mendukung konsumsi atomik sekali pakai. Cookie hanya memuat handle/nonce opak, bukan callback atau credential.

    Satu browser SHALL mempunyai satu transaksi login aktif; transaksi baru membatalkan transaksi sebelumnya. Query/body callback tambahan pada submit SHALL tidak menimpa callback transaksi.

    Credentials SHALL memakai ID transaksi dan token CSRF yang terikat transaksi. Google SHALL memakai pemeriksaan OAuth state/PKCE existing Auth.js; record transaksi SHALL dikorelasikan dengan state yang dihasilkan Auth.js melalui integrasi server yang diaudit, tanpa mengganti atau melemahkan mekanisme provider tersebut.

    Sebelum sesi diterbitkan dan redirect final, server SHALL memverifikasi binding, expiry, provider, state/CSRF, serta konsumsi atomik. Callback kanonis SHALL divalidasi ulang sebagai representasi kanonis, tanpa decoding query luar lagi.

13. WHEN transaksi login hilang, expired, dibatalkan, binding salah, atau diputar ulang, THEN aplikasi SHALL tidak membuat atau mengganti sesi dan tidak memakai callback dari request. UI SHALL menampilkan **Sesi masuk berakhir. Silakan mulai kembali.** dengan aksi **Mulai kembali** menuju login kanonis. API submit SHALL mengembalikan `400` dengan kode `LOGIN_TRANSACTION_INVALID`.

    Callback tidak valid pada awal alur SHALL disimpan sebagai fallback `/profile` dalam transaksi baru yang valid. Jika integritas callback tersimpan gagal pada finalisasi transaksi yang selain itu valid, tujuan SHALL `/profile` dan kejadian dicatat tanpa nilai sensitif. Kegagalan transaksi/CSRF tidak boleh diperlakukan sekadar sebagai fallback redirect.

14. WHEN callback diuji, THEN kasus SHALL mencakup ingress raw, nama encoded, ganda bernilai sama/berbeda, malformed percent/UTF-8, pemisah encoded, URL absolut, protocol-relative, backslash, kontrol, dot-segment, route terlarang, serta encoding bertingkat. `callbackUrl=%252F%252Fevil.example` SHALL ditolak setelah decoding luar karena pathname masih mengandung `%2F`.

    Callback halaman internal lain yang memenuhi allowlist SHALL tetap berfungsi. Fitur ini tidak memaksa seluruh login existing ke `/profile`.

15. WHEN Credentials dikirim, THEN hanya POST same-origin dengan token CSRF valid dan transaksi browser aktif SHALL diterima. `Origin` SHALL cocok dengan `APP_ORIGIN`; request browser mutasi tanpa origin valid SHALL ditolak `403`. Token CSRF hilang/salah, cross-site form, dan transaksi browser lain SHALL ditolak sebelum verifikasi password serta sebelum perubahan sesi.

16. WHEN login berhasil, THEN Auth.js SHALL menerbitkan token sesi baru; token sesi atau identifier yang disuplai client SHALL tidak diadopsi. Semua nama/chunk cookie sesi aplikasi lama pada browser aktif SHALL ditimpa atau dihapus sesuai mekanisme Auth.js existing. Design SHALL membuktikan perilaku rotasi pada strategi JWT existing dan tidak mengklaim pencabutan seketika token lama yang disalin di perangkat lain. Ketidakmampuan existing memenuhi rotasi browser aktif menjadi gap kompatibilitas.

17. WHEN sesi authenticated tidak memiliki identitas server yang dapat divalidasi, THEN aplikasi SHALL mengikuti R7 tanpa mengambil data privat atau menampilkan loading tanpa batas.

### Requirement 6

**User Story:** As a pemilik akun, I want pusat Akun Saya mudah dipindai, so that saya dapat menemukan kebutuhan pribadi tanpa membuka halaman secara coba-coba.

#### Acceptance Criteria

1. WHEN `/profile` ditampilkan dengan identitas valid, THEN halaman SHALL memiliki satu `h1` **Akun Saya**, deskripsi **Kelola profil, alamat, pesanan, invoice, dan keamanan akun Anda.**, serta tautan bagian yang terlihat.
2. WHEN bagian halaman ditampilkan, THEN urutan `h2` SHALL: **Pesanan**, **Invoice**, **Alamat tersimpan**, **Edit profil**, **Keamanan akun**, dan **Profil publik dan komunitas**. Tautan bagian SHALL mengikuti urutan tersebut dan memakai fragment R5.10.
3. WHEN ringkasan pesanan dimuat, THEN bagian Pesanan SHALL menampilkan inline maksimal tiga pesanan, diurutkan `createdAt DESC, id DESC`. ID string SHALL dibandingkan menurut byte UTF-8 dengan collation database deterministik, bukan locale client. Setiap item SHALL menampilkan nomor pesanan, tanggal, status, total termasuk ongkir, dan **Lihat detail pesanan**.
4. WHEN **Lihat semua pesanan** dipilih, THEN URL SHALL berubah melalui satu history push menjadi `/profile?orders=all#pesanan`, dengan query bagian lain yang valid tetap dipertahankan. Bagian Pesanan SHALL menampilkan halaman 1, sepuluh item per halaman, **Sebelumnya**, **Berikutnya**, dan **Perbarui daftar**.
5. WHEN **Lihat detail pesanan** dipilih, THEN aplikasi SHALL melakukan navigasi halaman ke `/profile/orders/[orderId]`, bukan modal. Halaman SHALL mempunyai satu `h1` **Detail pesanan**, menampilkan order yang diminta melalui layanan existing, dan tidak membuat order atau mutasi tersembunyi.
6. WHEN bagian Invoice dimuat, THEN halaman SHALL langsung menampilkan inline sepuluh invoice per halaman dengan **Sebelumnya**, **Berikutnya**, dan **Perbarui daftar**, tanpa ringkasan tiga item. Setiap item SHALL menampilkan nomor invoice, tanggal penerbitan, nomor pesanan, total invoice awal, status invoice, dan **Lihat invoice**.
7. WHEN invoice diterbitkan dan diurutkan, THEN kontrak berikut SHALL berlaku:
   - Satu invoice persisted per order diterbitkan tepat sekali saat pembayaran pertama kali dikonfirmasi berhasil oleh server dan transisi ke status domain `PAID` committed. Pesanan `PENDING`, pembayaran gagal, expired, atau cancelled sebelum pembayaran berhasil tidak menghasilkan invoice.
   - Order yang kemudian berada pada status fulfillment seperti `SHIPPED` tetap memiliki invoice yang sama.
   - `issuedAt` SHALL ditetapkan dari waktu server/database pada transaksi penerbitan, tidak berubah pada render, retry webhook, fulfillment, refund, atau cancellation.
   - Invoice SHALL mempunyai ID dan nomor unik persisted serta snapshot nilai uang saat diterbitkan. Pembacaan invoice tidak boleh melakukan lazy write.
   - Urutan SHALL `issuedAt DESC, invoiceId DESC`, dengan perbandingan ID deterministik yang sama dengan R6.3.
   - Invoice lama tanpa timestamp/snapshot yang dapat dibuktikan SHALL menjadi gap migrasi terpisah; waktu order atau `updatedAt` tidak boleh dipakai sebagai substitusi diam-diam.
8. WHEN invoice dibuka, THEN route SHALL `/profile/invoices/[invoiceId]` dengan satu `h1` **Invoice**, bukan modal; pengunduhan baru tidak diwajibkan.

   Nilai uang SHALL disimpan/dihitung sebagai integer unit minor mata uang order. `totalInvoice = subtotalBarang + ongkir + pajak - diskon`; nilai ongkir, pajak, dan diskon nol tetap eksplisit. Nilai ini merupakan snapshot awal dan tidak berkurang akibat refund.

   Refund hanya dihitung ketika berhasil dan committed. Tampilan SHALL menyajikan `totalRefund` kumulatif serta `netPaid = totalInvoice - totalRefund`; total refund tidak boleh melebihi total invoice. Status invoice SHALL `ISSUED`, `PARTIALLY_REFUNDED`, atau `REFUNDED` sesuai refund berhasil nol, sebagian, atau penuh.

   Cancellation sesudah pembayaran tidak menghapus, menerbitkan ulang, atau mengubah snapshot invoice; status order cancellation ditampilkan terpisah. Cancellation saja tidak dianggap refund. Invoice dalam scope ini tidak mempunyai aksi void; koreksi fiskal/credit note baru berada di luar scope.

9. WHEN daftar dipaginasi, THEN data SHALL terkini per request, tanpa snapshot lintas halaman. Count, perhitungan halaman efektif, dan fetch item SHALL dijalankan dalam satu transaksi read-only PostgreSQL `REPEATABLE READ` pada snapshot yang sama. Dua query biasa tanpa transaksi tidak memenuhi kontrak.

   Respons SHALL memuat `items`, `totalItems`, `effectivePage`, `pageSize=10`, dan `totalPages`. Nomor halaman hanya menerima digit desimal integer positif dalam rentang safe integer; bentuk lain menjadi 1. Halaman melebihi batas dinormalisasi ke halaman terakhir. Dataset kosong memiliki `effectivePage=1`, `totalPages=1`, empty state, dan kedua kontrol nonaktif. Ringkasan pesanan tidak memakai pagination sepuluh item.

10. WHEN dataset berubah di antara request, THEN request berikutnya SHALL memakai snapshot baru. Item boleh bergeser, muncul kembali, atau terlewati antarhalaman; UI tidak mengklaim snapshot tetap. **Perbarui daftar** dan mutasi yang diketahui mengubah daftar SHALL memuat halaman 1 bagian terkait tanpa mereset bagian lain.
11. WHEN halaman yang diminta tidak lagi tersedia, THEN transaksi pembacaan SHALL mengembalikan halaman terakhir yang valid. Respons lama SHALL tidak menimpa respons terbaru; identitas request dan generasi sesi SHALL diperiksa sebelum commit state UI.
12. WHEN pagination gagal, THEN data dan URL halaman terakhir yang berhasil SHALL tetap dipertahankan. Pesan gagal dan **Coba lagi** SHALL menunjuk halaman yang diminta. URL halaman baru hanya committed setelah request berhasil.

13. WHEN alamat digunakan, THEN operasi wajib SHALL mencakup tambah, edit milik sendiri, hapus milik sendiri, tetapkan utama, serta pembacaan ulang daftar. Kontrak payload kanonis adalah:

| Field | Required | Aturan kanonis |
|---|---|---|
| `recipientName` | Ya | Unicode NFC, trim whitespace Unicode di tepi, 1–100 Unicode code point; tanpa karakter kategori kontrol `Cc` |
| `recipientPhone` | Ya | Trim ASCII whitespace tepi; bentuk `0` diikuti 7–14 digit atau `+62` diikuti 7–13 digit; spasi internal, huruf, dan tanda lain ditolak; prefix `0` disimpan sebagai `+62` |
| `addressLine` | Ya | Unicode NFC, trim tepi, 5–250 code point; satu baris, tanpa karakter kontrol |
| `provinceCode` | Ya | ID wilayah valid pada sumber pengiriman server |
| `cityCode` | Ya | ID kota/kabupaten valid dan anak dari provinsi terpilih |
| `districtCode` | Ya | ID kecamatan valid dan anak dari kota/kabupaten terpilih |
| `villageCode` | Ya | ID desa/kelurahan valid dan anak dari kecamatan terpilih |
| `postalCode` | Ya | Tepat lima digit ASCII setelah trim tepi |

   Negara SHALL tetap Indonesia. Label alamat tidak editable dalam fitur ini. Nama field storage existing boleh dipetakan melalui adapter yang didokumentasikan; kewajiban produk tidak boleh berubah karena nama field existing berbeda.

   Payload tambah/edit SHALL menolak unknown key, owner ID, ID record sebagai field editable, dan atribut sistem dengan `400`. ID target edit berasal dari route. Alamat pertama otomatis menjadi utama. Alamat berikutnya bukan utama sampai aksi **Jadikan utama**. Mengedit alamat tidak mengubah penanda utama.

   Penghapusan alamat utama SHALL memilih alamat tersisa paling awal menurut `createdAt ASC, id ASC`; bila tidak ada, tidak ada alamat utama. Penetapan dan penggantian utama SHALL atomik; setiap akun dengan minimal satu alamat mempunyai tepat satu alamat utama. Penghapusan memerlukan konfirmasi bernama **Hapus alamat**.

14. WHEN nama tampilan diubah, THEN payload SHALL tepat `{ displayName }`. Server SHALL menolak field lain dengan `400`; target pengguna selalu dari sesi.

    Nilai SHALL dinormalisasi Unicode NFC lalu di-trim whitespace Unicode di tepi, memiliki panjang 1–80 Unicode code point, dan tidak mengandung karakter kontrol `Cc`, line separator `U+2028`, atau paragraph separator `U+2029`. Unicode non-Latin dan emoji diperbolehkan; whitespace internal dipertahankan. Kosong atau hanya whitespace ditolak. Client SHALL menampilkan hasil normalisasi server setelah sukses. Email boleh tampil read-only.

15. WHEN capability password diperlukan, THEN server SHALL mengirim boolean `canChangePassword` berdasarkan keberadaan password lokal pada identitas tervalidasi. Hash, salt, password, dan record credential mentah SHALL tidak dikirim atau dicatat.
16. WHEN `canChangePassword=true`, THEN form SHALL tersedia untuk akun lokal maupun gabungan lokal/Google, dengan field `currentPassword`, `newPassword`, dan `confirmPassword`.
17. WHEN `canChangePassword=false`, THEN bagian SHALL menampilkan **Akun ini menggunakan Google untuk masuk. Kelola sandi melalui akun Google Anda.** Form tidak dirender. Pembuatan password lokal atau penambahan provider berada di luar scope.
18. WHEN capability loading atau gagal, THEN form SHALL tidak dirender sampai boolean valid tersedia; error tidak dianggap bukti akun Google-only.

19. WHEN bagian dimuat, THEN state minimum SHALL mengikuti tabel. Loading memiliki nama yang ditetapkan dan `aria-busy="true"`; form tanpa data tidak dapat disubmit.

| Bagian | Loading | Empty atau tidak tersedia | Error |
|---|---|---|---|
| Pesanan | **Memuat pesanan** | **Belum ada pesanan**; tanpa detail | **Pesanan gagal dimuat** dan **Coba lagi** |
| Invoice | **Memuat invoice** | **Belum ada invoice**; tanpa aksi invoice | **Invoice gagal dimuat** dan **Coba lagi** |
| Alamat | **Memuat alamat** | **Belum ada alamat tersimpan** dan tambah | **Alamat gagal dimuat** dan **Coba lagi** |
| Edit profil | **Memuat profil** | Identitas hilang mengikuti R7 | **Profil gagal dimuat** dan **Coba lagi** |
| Keamanan akun | **Memuat keamanan akun** | Pesan R6.17 bila false | **Informasi keamanan gagal dimuat** dan **Coba lagi** |

20. WHEN pembacaan satu bagian gagal, THEN bagian lain yang berhasil SHALL tetap dapat digunakan. Kegagalan autentikasi atau identitas global SHALL memblokir seluruh konten privat. Retry satu bagian tidak memuat ulang form atau dataset bagian lain.
21. WHEN tambah/edit/hapus/default alamat, perubahan nama, atau perubahan password berlangsung, THEN operasi terkait SHALL menunjukkan pending. Pencegahan duplicate submit SHALL menjadi perilaku tersendiri: satu interaksi berulang saat request aktif menghasilkan paling banyak satu request mutasi, tanpa mengunci operasi independen yang aman.
22. WHEN mutasi nonpassword gagal, THEN UI SHALL menampilkan error field atau server secara aksesibel, mempertahankan input nonrahasia, dan tidak mengumumkan sukses. Setelah sukses, state terkait SHALL diperbarui tanpa duplikasi atau reset bagian lain; sukses diumumkan melalui live region. Retry SHALL berupa aksi eksplisit pengguna, bukan loop mutasi otomatis.
23. WHEN perubahan password dilakukan, THEN:
    - Password tidak di-trim, dinormalisasi Unicode, atau diubah case.
    - `currentPassword` wajib tidak kosong; batas transport 1.024 byte UTF-8. Verifikasi memakai persis nilai input, tanpa menerapkan kebijakan password baru terhadap password lama.
    - `newPassword` wajib 12–64 Unicode code point dan maksimal 72 byte UTF-8, tanpa karakter kontrol `Cc`. Spasi dan Unicode diperbolehkan, tanpa syarat komposisi huruf/angka/simbol.
    - `confirmPassword` wajib sama persis dengan `newPassword`.
    - Password baru yang sama dengan password sekarang SHALL ditolak. Riwayat password lama selain password sekarang tidak diperiksa.
    - Client dan server SHALL memeriksa panjang code point dan byte UTF-8, bukan hanya HTML `maxlength`.
    - Request lengkap ke endpoint password dibatasi lima percobaan per akun per jendela tetap 15 menit dan 20 per identitas IP per jendela yang sama, menggunakan waktu server. Percobaan setelah autentikasi dan CSRF valid dihitung, baik sukses maupun gagal validasi/password. Request berikutnya mendapat `429` dan `Retry-After` dalam detik; counter tidak direset oleh sukses.
    - Limiter password SHALL memakai namespace khusus tanpa mengubah kebijakan limiter existing lain. Store limiter tidak tersedia menghasilkan `503` dan tidak melakukan perubahan password.
    - Semua hasil request password SHALL mengikuti tabel berikut.

| Hasil | Field password | Pesan dan fokus | Retry |
|---|---|---|---|
| Validasi lokal; request belum dikirim | Pertahankan di memori form aktif | Pesan field; fokus invalid pertama | Perbaiki lalu submit |
| `400` validasi server | Kosongkan ketiganya | Pesan field dari kode error; fokus invalid pertama; **Masukkan ulang ketiga kolom sandi.** | Isi ulang semua |
| `403 CURRENT_PASSWORD_INVALID` | Kosongkan ketiganya | **Sandi saat ini tidak sesuai. Masukkan ulang ketiga kolom sandi.**; fokus current password | Isi ulang semua |
| `429` | Kosongkan ketiganya | **Terlalu banyak percobaan. Coba lagi setelah {waktu}. Masukkan ulang ketiga kolom sandi.**; fokus error form | Setelah `Retry-After` |
| `5xx` atau jaringan gagal/timeout | Kosongkan ketiganya | **Perubahan sandi belum dapat dikonfirmasi. Masukkan ulang ketiga kolom sandi sebelum mencoba lagi.**; fokus error form | Eksplisit; tidak otomatis |
| `401` atau CSRF invalid | Kosongkan ketiganya | Ikuti pemulihan sesi/CSRF; jangan mempertahankan form privat | Mulai ulang alur valid |
| Sukses | Kosongkan ketiganya | **Sandi berhasil diubah.** diumumkan; fokus submit selama masih tampil | Tidak diperlukan |

   Kegagalan jaringan tidak boleh diklaim memastikan mutasi belum terjadi. Perubahan password sukses SHALL mengakhiri sesi browser aktif melalui sign-out existing setelah pengumuman, lalu menuju login kanonis; fokus halaman tujuan mengikuti R9. Penundaan invalidasi sesi lain mengikuti R7.9.

24. WHEN validasi diterapkan, THEN client dan server SHALL memakai kontrak field R6.13, R6.14, dan R6.23 yang sama. HTML constraint SHALL tidak menolak nilai yang schema terima; pemeriksaan lintas field dan hierarki wilayah SHALL direplikasi pada validasi client serta ditegakkan server.

    Acceptance SHALL memiliki corpus per field: batas bawah/atas, kosong, whitespace, Unicode, input malformed, normalisasi, dan unknown key. Pengujian SHALL membandingkan hasil client/server untuk setiap input; pengecekan string source saja tidak cukup. Pengecualian keamanan yang hanya server, seperti kepemilikan, current-password verification, CSRF, dan limiter, SHALL dinyatakan terpisah, bukan disebut pelonggaran input.

25. WHEN kapabilitas dikomposisikan, THEN layanan existing SHALL digunakan tanpa form mutasi ganda. Dataset dengan parameter dan identitas sama SHALL mempunyai satu pengambilan logis per siklus navigasi/render; hydration tidak mengulangi request yang sudah memiliki data valid dari server. Retry, refresh eksplisit, dan perubahan parameter adalah siklus baru. Request diagnostik/prefetch tidak boleh membawa payload privat tanpa kebutuhan.
26. WHEN **Keluar** dipilih, THEN aplikasi SHALL menjalankan sign-out existing, membersihkan state privat, dan menampilkan state tamu sesuai R8.
27. IF kontrak existing tidak mendukung perilaku wajib, THEN acceptance SHALL tetap belum terpenuhi. Penambahan backend, migrasi invoice, penyimpanan transaksi login, atau perubahan aturan bisnis memerlukan pekerjaan kompatibilitas terpisah yang diotorisasi; requirements ini bukan izin implementasinya.

28. WHEN state navigasi daftar direpresentasikan, THEN URL `/profile` SHALL memakai:
    - `orders=all` untuk daftar penuh; tanpa key berarti ringkasan.
    - `ordersPage=N` hanya ketika `orders=all`; halaman 1 dihilangkan dari URL.
    - `invoicePage=N`; halaman 1 dihilangkan.
    - Satu fragment bagian dari R5.10; fragment tidak menentukan dataset.

    Key ganda/tidak dikenal SHALL dihapus melalui history replace. Nilai page invalid menjadi 1. Query diserialisasi berurutan leksikografis. Pagination berhasil menggunakan history push; normalisasi halaman oleh server menggunakan replace pada entry tujuan tersebut. Bagian lain dipertahankan.

29. WHEN Reload, Back, atau Forward terjadi, THEN daftar SHALL direkonstruksi dari URL setelah validasi sesi R8, bukan hanya state client. Navigasi historis SHALL tidak membuat entry baru. Pagination orders memfokuskan `h2` Pesanan; pagination invoice memfokuskan `h2` Invoice. **Lihat semua pesanan** dan refresh memfokuskan heading bagian terkait setelah sukses.

    Detail memiliki tautan **Kembali ke Akun Saya** menuju `/profile#pesanan` atau `/profile#invoice`. Browser Back kembali ke URL daftar sebelumnya dengan halaman sebelumnya dan data terkini. Kedatangan detail memfokuskan `h1` detail; pemulihan daftar melalui history memfokuskan heading fragment yang valid, atau `h1` bila tanpa fragment. Tidak ada private payload yang diperlukan dalam history state untuk perilaku ini.

### Requirement 7

**User Story:** As a pengguna komunitas, I want profil publik dan koleksi tetap dapat diakses, so that penyatuan akun pribadi tidak menghilangkan fungsi publik.

#### Acceptance Criteria

1. WHEN identitas tervalidasi server, THEN bagian **Profil publik dan komunitas** SHALL menyediakan **Lihat profil publik** menuju `/user/[id]` milik pengguna tersebut.
2. WHEN bagian ditampilkan, THEN aplikasi SHALL menyatakan **Koleksi dan aktivitas komunitas tersedia di profil publik Anda.** Koleksi inline atau route komunitas baru tidak ditambahkan.
3. WHEN profil publik dibuka, THEN koleksi dan aktivitas komunitas existing SHALL tetap dapat diakses dengan perilaku sebelumnya.
4. WHEN nama/avatar penulis review dipilih, THEN tujuan SHALL tetap `/user/[id]` penulis terkait.
5. WHEN `/user/[id]` diakses, THEN route SHALL tetap menjadi profil publik tanpa redirect menyeluruh ke `/profile`.
6. IF sesi authenticated memiliki ID kosong, malformed, pengguna tidak ada, atau stale menurut validasi server existing, THEN aplikasi SHALL tidak membentuk tautan publik atau mengambil data privat. UI SHALL menampilkan **Sesi akun tidak valid. Silakan masuk kembali.** serta **Masuk kembali** yang mengakhiri sesi invalid lalu membuka login kanonis.
7. IF validasi identitas gagal sementara, THEN UI SHALL menampilkan **Akun gagal diverifikasi** dan **Coba lagi**, tanpa menyimpulkan pengguna telah dihapus atau memaksa sign-out.
8. WHILE identitas divalidasi, THEN tautan publik SHALL diganti **Memuat profil publik** tanpa `href`. URL tidak boleh dibangun dari ID kosong, `undefined`, atau `null`.
9. WHEN perubahan password diuji, THEN fitur SHALL tidak mengklaim invalidasi seketika seluruh sesi lain jika refresh sesi existing belum menyediakannya. Design SHALL mencatat jendela refresh yang dibuktikan source/test. Batas ini tidak mengurangi kewajiban sign-out sesi browser aktif atau validasi pemulihan halaman R8.

### Requirement 8

**User Story:** As a pemilik akun, I want data pribadi hanya tersedia bagi pemiliknya, so that perubahan navigasi tidak membuka akses lintas akun atau menampilkan ulang data setelah keluar.

#### Acceptance Criteria

1. WHEN data privat dibaca/diubah, THEN server SHALL menentukan pemilik dari sesi valid. Transport aplikasi SHALL ditetapkan sebagai berikut:

| Operasi | Transport kanonis |
|---|---|
| Render `/profile` dan detail privat | Server Component untuk shell/guard; data melalui service server terotorisasi |
| Validasi sesi saat pemulihan | `GET /api/account/session` Route Handler JSON |
| Baca profil dan capability | `GET /api/account/profile` Route Handler JSON |
| Ubah nama | `PATCH /api/account/profile` Route Handler JSON |
| Baca/tambah alamat | `GET` / `POST /api/account/addresses` Route Handler JSON |
| Edit/hapus alamat | `PATCH` / `DELETE /api/account/addresses/[addressId]` Route Handler JSON |
| Tetapkan utama | `POST /api/account/addresses/[addressId]/default` Route Handler JSON |
| Ubah password | `POST /api/account/password` Route Handler JSON |
| Ringkasan/daftar pesanan | `GET /api/account/orders` Route Handler JSON |
| Detail pesanan | `GET /api/account/orders/[orderId]` Route Handler JSON |
| Daftar/detail invoice | `GET /api/account/invoices`, `GET /api/account/invoices/[invoiceId]` Route Handler JSON |
| Credentials, Google, sign-out | Handler/protokol Auth.js existing dengan binding R5 |

   Query ringkasan order SHALL `view=summary`; daftar `view=all&page=N`; invoice `page=N`. Server Component boleh memanggil service yang sama tanpa HTTP round-trip. Mutasi fitur ini tidak menggunakan Server Action. Path existing yang berbeda menjadi gap adapter yang harus diotorisasi, bukan alasan menerapkan status HTTP JSON pada Server Action.

   Endpoint JSON SHALL memakai bentuk error `{ error: { code, message, fieldErrors? } }` tanpa metadata privat. Mutasi JSON SHALL memeriksa CSRF dan origin; proteksi Auth.js tidak diasumsikan otomatis melindungi endpoint akun.

2. WHEN tamu membuka halaman privat, THEN guard SHALL mengarahkan ke login kanonis. WHEN request JSON privat tanpa sesi valid, THEN Route Handler SHALL mengembalikan `401` tanpa data privat.
3. WHEN A meminta order/invoice B, THEN Route Handler SHALL mengembalikan `404`; halaman detail SHALL menampilkan **Data tidak ditemukan** tanpa metadata B.
4. WHEN ID order/invoice tidak ada, THEN hasil SHALL identik dengan lintas pemilik: `404` JSON generik dan UI **Data tidak ditemukan**.
5. WHEN A memanipulasi target profil atau alamat B, THEN server SHALL menolak tanpa mutasi. Route alamat B menghasilkan `404`. Target profil dalam route/parameter yang mencoba memilih pengguna lain menghasilkan `404`; field owner/ID yang disisipkan ke payload canonical menghasilkan `400` unknown field. Tambah selalu memakai pemilik sesi.
6. WHEN sesi mengacu pada identitas hilang/stale yang ditolak server, THEN endpoint privat SHALL mengembalikan `401`; UI mengikuti R7.6.
7. WHEN gangguan sementara menghalangi validasi atau pembacaan, THEN endpoint SHALL mengembalikan `5xx` tanpa data privat. Password salah menghasilkan kode khusus R6.23, bukan `401` sesi invalid.
8. WHEN profil publik ditampilkan, THEN respons, payload client, dan UI SHALL tidak menyertakan alamat, order, invoice, capability password, atau pengaturan privat.
9. WHEN keamanan diuji, THEN A/B SHALL diuji melalui request langsung dengan ID B. Pengujian halaman SHALL memeriksa redirect/UI dan payload; angka HTTP aplikasi R8.2–R8.7 wajib pada Route Handler, bukan pada envelope RSC atau Server Action.
10. WHEN fitur diterapkan, THEN konvensi `403` route admin SHALL tetap di luar scope.

11. WHEN HTML privat, respons JSON privat, atau payload RSC/navigation privat dikirim, THEN respons SHALL menggunakan `Cache-Control: private, no-store`. CDN, proxy, service worker, static generation, Full Route Cache, dan cache data bersama SHALL tidak menyimpan payload tersebut. Uji SHALL mencakup document request dan request RSC yang benar-benar dihasilkan router.
12. WHEN data privat dibaca, THEN hasil SHALL tidak masuk cache katalog, cache lintas request, atau cache yang tidak mengikat identitas. Deduplikasi dalam request boleh setelah otorisasi. Server Component SHALL memvalidasi identitas sebelum query privat; metadata, prefetch, serta error boundary tidak boleh membocorkan data. Dua akun yang meminta URL sama secara berurutan SHALL diuji pada JSON, HTML, dan RSC.

13. WHEN client menyimpan state, THEN private business payload—nama/email privat, alamat, order/invoice, capability, input form, dan credential—SHALL tidak ditulis aplikasi ke `localStorage`, `sessionStorage`, IndexedDB, Cache Storage, atau field custom `history.state`.

    Larangan ini tidak melarang metadata navigasi internal Next.js yang tidak berisi private business payload. Cache router framework di memori mengikuti R8.14–R8.18, bukan dianggap otomatis bebas risiko.

    Inspeksi SHALL memakai fixture sentinel unik per akun, membaca storage dan `history.state` pada baseline, sesudah load, pagination, detail, dan sign-out; output tersanitasi SHALL mencatat lokasi sentinel jika ditemukan. Pemanggilan `pushState`/`replaceState` aplikasi SHALL diinstrumentasi pada test. Jika framework ternyata menyimpan sentinel privat dalam history state, hasil tetap `FAIL`; namespace internal bukan pengecualian kebocoran.

14. WHEN sign-out dimulai atau `401` diterima, THEN privacy boundary SHALL langsung ditutup dan generasi sesi client dinaikkan. Setelah sign-out berhasil, state privat dan cache query terkait SHALL dibuang, request aktif dibatalkan bila mungkin, dan semua respons generasi lama diabaikan. Navigasi menuju state tamu SHALL mengganti dokumen atau memakai mekanisme existing yang terbukti membuang cache router privat. Masing-masing pembersihan store dan penolakan respons terlambat SHALL diuji terpisah.

15. WHEN dokumen privat dapat meninggalkan foreground, THEN boundary SHALL berada dalam state tertutup secara default sebelum hydration dan memasang handler capture untuk:
    - `visibilitychange` ke `hidden`: tutup boundary secara sinkron.
    - `pagehide`, baik `persisted` true maupun false: tutup boundary secara sinkron, kosongkan field rahasia, dan tandai validasi lama tidak berlaku.

    Boundary tertutup SHALL membuat seluruh konten privat tidak terlihat, tidak focusable, dan tidak berada pada accessibility tree; hanya **Memverifikasi sesi** yang tampil. Tidak boleh ada animasi penutupan. Penutupan tidak boleh menunggu React render, network, promise, atau `pageshow`. Handler SHALL aktif sebelum boundary pertama kali dibuka. `unload` bukan mekanisme utama.

16. WHEN `pageshow`, `visibilitychange` kembali visible, atau pemulihan history terjadi, THEN boundary SHALL tetap tertutup sampai validasi sesi uncached berhasil dan data untuk identitas/generasi terkini tersedia. `pageshow.persisted=true` SHALL selalu memicu validasi baru. Identitas berganti membuang seluruh data lama; invalid mengikuti login/R7; gangguan jaringan menampilkan retry tanpa snapshot lama.
17. WHEN privasi riwayat diuji, THEN skenario SHALL dipisah per browser, route profil/order/invoice, dan keadaan:
    - A → keluar → Back.
    - A → keluar → Forward ke dokumen privat yang pernah dibuka.
    - A → keluar → B masuk → kembali ke dokumen A.
    - Restore dengan jaringan gagal.
    - Restore dengan validasi sengaja ditunda.

    Target produk adalah tidak ada frame privat lama saat restore. Bukti minimum SHALL mencakup state boundary pada akhir `pagehide`/hidden, nilai `pageshow.persisted`, urutan lifecycle, dan rekaman frame/screenshot sebelum validasi ditahan hingga selesai. Evidence SHALL menyatakan resolusi temporal alat; rekaman tanpa kebocoran tidak boleh diklaim membuktikan setiap frame compositor yang tidak diobservasi.

18. WHEN BFCache diuji, THEN matriks SHALL memakai browser nyata target R9.12, dengan paling sedikit satu restore `pageshow.persisted=true` yang terbukti pada setiap keluarga browser target untuk jalur positif BFCache. Header produksi tidak boleh dilemahkan untuk memaksa hit.

    Run tanpa hit membuktikan navigasi biasa saja. Tes lifecycle terkontrol membuktikan handler saja. Jika browser target tidak dapat menghasilkan hit dengan konfigurasi produksi, gate BFCache target tersebut SHALL `UNCHECKED`, beserta alasan/diagnostik; acceptance memerlukan run yang valid atau revisi target yang disetujui. `pageshow` cleanup saja tidak memenuhi R8.15.

### Requirement 9

**User Story:** As a pengguna mobile, desktop, atau keyboard, I want pusat akun dapat digunakan secara konsisten, so that perangkat dan cara interaksi tidak menghalangi akses.

#### Acceptance Criteria

1. WHEN UI diuji, THEN viewport minimum SHALL `320×568`, `390×844`, `768×1024`, dan `1280×800` CSS pixel, masing-masing light/dark.
2. WHEN breakpoint navigasi existing dibaca, THEN design SHALL mencatat nilai tepatnya; pengujian SHALL mencakup satu pixel di bawah dan tepat pada breakpoint. Breakpoint tidak diubah.
3. WHEN layout diuji, THEN tidak boleh ada horizontal overflow halaman, teks/kontrol terpotong, atau overlap. Konten panjang SHALL membungkus; wadah scroll berlabel hanya digunakan untuk konten yang memang memerlukan dua dimensi, bukan untuk menghindari reflow form/daftar.
4. WHEN keyboard digunakan, THEN seluruh entry, tautan bagian/publik/detail, pagination, refresh, retry, form, dan Keluar SHALL dapat dicapai serta dioperasikan tanpa focus trap.
5. WHEN fokus berpindah, THEN urutannya SHALL mengikuti DOM/visual, terlihat, dan tidak tertutup sticky header atau bottom navigation.
6. WHEN heading digunakan, THEN halaman SHALL memiliki satu `h1`, bagian `h2`, dan subbagian `h3` tanpa lompatan tingkat.
7. WHEN entry akun atau login berakhir di `/profile` tanpa target bagian, THEN fokus SHALL menuju `h1` **Akun Saya** sekali, tanpa dicuri kembali setelah interaksi.
8. WHEN tautan bagian, daftar, detail, Reload, atau history digunakan, THEN fokus SHALL mengikuti R6.29. Kedatangan dengan fragment valid memfokuskan heading fragment; detail selalu memfokuskan `h1` detail. Invalid/error detail memfokuskan heading **Data tidak ditemukan**. Reload daftar tanpa fragment memfokuskan `h1`.
9. WHEN form gagal validasi, THEN fokus SHALL menuju field invalid pertama dengan pesan terkait. Gagal server/jaringan memfokuskan error form; sukses mempertahankan fokus pada submit dan mengumumkan sukses. Pengecualian password salah, rate limit, dan redirect sesudah sukses mengikuti R6.23.
10. WHEN UI ditampilkan, THEN teks normal SHALL mempunyai kontras minimal `4.5:1`, teks besar `3:1`, serta indikator fokus dan batas kontrol `3:1`. Target utama minimal `24×24` CSS pixel.
11. WHEN tombol dalam scope dibuat/diubah, THEN implementasi SHALL memakai `Button` existing. Migrasi unrelated tidak termasuk scope.

12. WHEN browser target ditetapkan, THEN matriks minimum SHALL mencakup Chrome desktop, Firefox desktop, Safari macOS, Chrome Android, dan Safari iOS. Design SHALL membekukan versi stable yang tersedia saat pengujian beserta OS/perangkat; versi tidak boleh ditulis “latest” tanpa nomor. Emulasi WebKit/viewport tidak menggantikan Safari atau perangkat nyata untuk gate BFCache dan fokus platform. Setiap keluarga desktop menjalankan navigasi, keyboard, fokus, dan BFCache; target mobile menjalankan navigasi sentuh, fokus terkait, layout, dan BFCache.

13. WHEN zoom/reflow diuji, THEN desktop SHALL diuji pada zoom browser 200% dan 400% dari viewport content awal `1280×800`; lebar CSS efektif SHALL direkam. Pada 400%, halaman SHALL tetap berfungsi sekitar lebar 320 CSS pixel tanpa scroll horizontal halaman atau hilangnya informasi/aksi. Uji viewport 320 saja tidak menggantikan zoom browser.
14. WHEN pembesaran teks diuji, THEN Firefox desktop SHALL diuji dengan text-only zoom 200%, dan mobile target dengan ukuran teks sistem/browser terbesar yang didukung test environment, mencatat nilai aktual. Field, pesan, dan aksi SHALL tetap terbaca serta operable tanpa clipping/overlap.
15. WHEN `prefers-reduced-motion: reduce` aktif, THEN smooth scrolling, animasi perpindahan, dan shimmer nonesensial SHALL dinonaktifkan. Status loading tetap dapat dipahami melalui teks; privacy boundary selalu menutup langsung pada kedua preferensi.
16. WHEN bukti aksesibilitas dicatat, THEN satu checkpoint SHALL menguji satu kombinasi browser, preferensi, viewport/zoom, tema, dan perilaku. Hasil otomatis tidak menggantikan pemeriksaan keyboard/fokus dan reflow yang diwajibkan.

## Execution Plan and Quality Contract — Delivery

### Requirement 10

**Objective:** Menghasilkan checkpoint kecil dengan satu perilaku yang dapat diuji dan direview secara mandiri.

#### Acceptance Criteria

1. WHEN tasks dibuat, THEN urutan dasar SHALL mengikuti katalog berikut. Notasi `{...}` adalah generator checkpoint: setiap nilai menjadi langkah bernomor tersendiri. Produk kartesius hanya dibuat untuk dimensi yang diwajibkan requirement terkait. Tidak ada baris generator yang boleh dieksekusi sebagai batch.

| Checkpoint | Perilaku atau artefak tunggal | Bukti review |
|---|---|---|
| C0a | Baseline workspace | Output Git, inventaris, manifest R13 |
| C0b | Peta kontrak/gap | Requirement → source → kontrak → gap |
| C0c | Kontrak transport | Route/handler/service terpetakan |
| C0d | Kontrak ingress | Raw request target dan bukti preservasi |
| C1 / C2 | Entry authenticated mobile / desktop, terpisah | Tujuan dan accessible name |
| C3-{mobile,desktop} | Loading satu entry | Disabled, tanpa href, keyboard inert |
| C4-{mobile,desktop} | Active state satu entry | Matriks pathname dan aria-current |
| C5a | Entry tamu | URL login kanonis |
| C5b | Guard halaman privat | Redirect sebelum payload |
| C6a | Ekstraksi raw query | Input ingress belum decoded |
| C6b | Validasi percent-encoding | Kasus escape invalid |
| C6c | Validasi UTF-8 | Byte sequence invalid ditolak |
| C6d | Cardinality decoded key | Nama encoded dan duplicate |
| C6e | Larangan decode ulang | Encoding bertingkat |
| C6f | Allowlist pathname | Route diterima/ditolak |
| C6g | Query internal | Schema dan serialisasi |
| C6h | Fragment | Allowlist dan serialisasi |
| C6i | Origin konfigurasi | Pembentukan absolut dan comparison |
| C6j | Already authenticated | Tidak ada form login |
| C6k | Pembuatan transaksi login | Binding browser dan expiry |
| C6l-{missing,expired,changed,replayed} | Satu kegagalan transaksi | Tidak menerbitkan sesi |
| C6m | Konsumsi transaksi konkuren | Tepat satu finalisasi |
| C6n | Binding Google state | Transaksi cocok state Auth.js |
| C6o | Credentials CSRF | Request lintas situs ditolak |
| C6p | Rotasi sesi browser | Cookie/token baru, token client diabaikan |
| C6q | Redirect final | Callback kanonis transaksi divalidasi ulang |
| C7a | Identitas invalid | Tanpa query/tautan privat |
| C7b | Gangguan identitas | Error sementara dan retry |
| C8a | H1 | Satu h1 dengan teks persis |
| C8b | Deskripsi | Teks persis |
| C8c-{bagian} | Heading satu bagian | Level dan label |
| C8d | Urutan bagian | Urutan DOM enam bagian |
| C8e-{bagian} | Anchor satu bagian | Fragment menuju heading yang tepat |
| C9a | Sorting pesanan | Timestamp sama dan ID |
| C9b | Ringkasan pesanan | Batas tiga |
| C9c | Field item pesanan | Kontrak item |
| C9d | Buka seluruh pesanan | URL dan halaman 1 |
| C9e | Ukuran halaman pesanan | Maksimal sepuluh |
| C9f-{previous,next} | Satu arah pagination pesanan | Item dan URL hasil |
| C9g-{invalid,out-of-range,empty} | Satu normalisasi halaman | Effective page |
| C9h | Snapshot count/fetch pesanan | Mutasi konkuren tidak memecah respons |
| C9i | Pergeseran dataset pesanan | Request berikut memakai data baru |
| C9j | Halaman pesanan hilang | Clamp halaman terakhir |
| C9k | Refresh pesanan | Halaman 1 saja yang diperbarui |
| C9l | Race respons pesanan | Respons lama diabaikan |
| C9m-{loading,empty,error,retry} | Satu state pesanan | Pesan/aksi yang sesuai |
| C9n | Pagination pesanan gagal | Data/URL sukses terakhir tetap |
| C10a | Detail pesanan | Route dan order yang benar |
| C10b-{other-owner,missing,guest} | Satu penolakan detail | Status JSON/pesan generik |
| C11a | Kelayakan penerbitan invoice | Hanya pembayaran committed |
| C11b | Idempotensi penerbitan invoice | Satu invoice per order |
| C11c | Waktu penerbitan | `issuedAt` persisted dan immutable |
| C11d | Total invoice | Snapshot subtotal/ongkir/pajak/diskon |
| C11e | Refund invoice | Refund berhasil dan netPaid |
| C11f | Cancellation invoice | Snapshot tetap; status terpisah |
| C11g | Sorting invoice | `issuedAt DESC, id DESC` |
| C11h | Presentasi item invoice | Field wajib |
| C11i | Ukuran halaman invoice | Sepuluh tanpa ringkasan |
| C11j-{previous,next} | Satu arah pagination invoice | Item dan URL |
| C11k-{invalid,out-of-range,empty} | Satu normalisasi invoice | Effective page |
| C11l | Snapshot count/fetch invoice | Snapshot tunggal |
| C11m | Pergeseran dataset invoice | Data terkini |
| C11n | Halaman invoice hilang | Clamp |
| C11o | Refresh invoice | Halaman 1 |
| C11p | Race respons invoice | Respons lama diabaikan |
| C11q-{loading,empty,error,retry} | Satu state invoice | Pesan/aksi |
| C11r | Pagination invoice gagal | Data/URL terakhir tetap |
| C11s | Detail invoice | Route, identitas, snapshot |
| C11t-{other-owner,missing,guest} | Satu penolakan invoice | Status/pesan tanpa bocor |
| C12a-{loading,empty,error,retry} | Satu state alamat | Pesan/aksi |
| C12b | Alamat pertama | Otomatis utama |
| C12c | Alamat tambahan | Tidak mengambil status utama |
| C12d | Edit alamat | Status utama tetap |
| C12e | Konfirmasi hapus | Mutasi hanya setelah konfirmasi |
| C12f | Hapus utama | Pengganti deterministik |
| C12g | Hapus alamat terakhir | Tidak ada utama |
| C12h | Set utama konkuren | Tepat satu utama |
| C12i-{edit,delete,default} | Satu operasi terhadap alamat B | `404`, tanpa mutasi |
| C13a-{loading,error,retry} | Satu state profil | Form/aksi sesuai |
| C13b | Allowlist patch profil | Hanya nama |
| C13c | Target profil B | Tidak ada mutasi |
| C14a | Capability server | Boolean, tanpa credential |
| C14b-{local,google-only,combined} | Satu jenis akun | Form/pesan sesuai |
| C14c-{loading,error,retry} | Satu state capability | Tidak render prematur |
| C14d | Verifikasi current password | Nilai persis dan penolakan |
| C14e | Reuse password sekarang | Ditolak |
| C14f-{account,ip} | Satu batas rate limit | Window dan `Retry-After` |
| C14g | Store limiter gagal | `503`, tanpa mutasi |
| C14h | Sign-out sesudah perubahan | Sesi aktif berakhir |
| C15a | Tautan profil sendiri | ID tervalidasi |
| C15b | Pesan komunitas | Teks persis |
| C15c | Koleksi existing | Tidak regresi |
| C15d | Aktivitas existing | Tidak regresi |
| C15e | Penulis review | Tujuan penulis |
| C16a | Sign-out | Sesi aktif berakhir |
| C16b-{store} | Bersihkan satu store privat terinventaris | Store kosong |
| C16c | Abort request | Request aktif dibatalkan bila didukung |
| C16d | Abaikan respons sesi lama | Tidak mengisi ulang UI |
| C16e | Cache router privat | Dokumen/cache lama tidak digunakan |
| C16f-{html,json,rsc} | Header satu transport privat | `private, no-store` aktual |
| C16g | Server Component otorisasi | Guard sebelum query |
| C16h | RSC isolation | URL sama untuk A/B tidak bocor |
| C16i | Data cache isolation | Tidak masuk shared/catalog cache |
| C16j-{storage} | Larangan persistence satu storage | Sentinel tidak ditemukan |
| C16k | History state aplikasi | Tidak berisi payload bisnis |
| C16l | Visibility hidden | Boundary menutup sinkron |
| C16m | Pagehide | Boundary tertutup sebelum snapshot |
| C16n | Pageshow | Tetap tertutup selama validasi |
| C16o-{browser}-{route}-{skenario} | Satu pemulihan history | Hit BFCache/lifecycle/frame evidence |
| C17a | Fokus kedatangan akun | H1 sekali |
| C17b-{bagian} | Fokus anchor | Heading target |
| C17c-{orders,invoices} | Fokus pagination | Heading daftar |
| C17d-{order,invoice} | Fokus detail | H1 detail |
| C17e-{reload,back,forward} | Satu pemulihan navigasi | State URL/fokus sesuai |
| C17f-{kelompok-kontrol} | Keyboard satu kelompok | Operable tanpa trap |
| C17g-{browser}-{viewport}-{tema} | Layout satu kombinasi | Overflow/clipping/overlap |
| C17h-{batas}-{tema} | Satu sisi breakpoint | Navigasi existing |
| C17i-{tema} | Kontras satu tema | Rasio terukur |
| C17j | Ukuran target | Ukuran aktual |
| C17k-{browser}-{zoom}-{tema} | Satu zoom/reflow | Lebar efektif dan fungsi |
| C17l-{platform}-{tema} | Pembesaran teks | Tidak clipping |
| C17m | Reduced motion | Gerak nonesensial nonaktif |
| C18a | Gate T1 final | Command/output/exit |
| C18b | Integration final | DB test dan hasil |
| C18c | E2E Credentials | Login sampai `/profile` |
| C18d | Round-trip Google | Bukti R12 |
| C18e-{checkpoint-browser} | Revalidasi satu perilaku browser terdampak | Bukti spesifik, bukan satu batch matriks |
| C18f | Production build | Command/output/exit |
| C18g | Rekonsiliasi evidence | Matriks dan manifest |
| C18h | Handoff | Status dan prasyarat tersisa |

2. WHEN tasks mengembangkan katalog, THEN setiap langkah SHALL memiliki satu perilaku utama, requirement, dependensi, file scope, command/prosedur tes, dan **STOP — review diff, output red/green atau audit, serta acceptance langkah ini sebelum lanjut**.

3. WHEN operasi mutasi dibuat menjadi tasks, THEN katalog berikut SHALL diperluas wajib untuk setiap operasi `{address-add, address-edit, address-delete, address-default, profile-name, password}`. Checkpoint sukses ini menjadi pemilik acceptance sukses operasi; checkpoint khusus C12–C14 hanya menguji aturan tambahan yang berbeda.

| ID generator | Perilaku tunggal |
|---|---|
| M-{operasi}-pending | Indikator pending |
| M-{operasi}-duplicate | Submit ulang tidak menambah request |
| M-{operasi}-local | Validasi lokal atau prasyarat konfirmasi/target sebelum request |
| M-{operasi}-success | Mutasi sukses dan state terkait diperbarui |
| M-{operasi}-server-error | Error `5xx` tanpa klaim sukses |
| M-{operasi}-network-error | Kegagalan jaringan tanpa klaim hasil pasti |
| M-{operasi}-retry | Retry eksplisit setelah kegagalan |
| M-{operasi}-validation-focus | Fokus invalid pertama |
| M-{operasi}-server-focus | Fokus error server |
| M-{operasi}-success-announcement | Sukses diumumkan dan fokus sesuai |
| M-password-{server-validation,current-invalid,rate-limit,csrf-invalid,success}-clear | Pengosongan field untuk satu kelas hasil |
| M-password-{server-error,network-error}-clear | Pengosongan dan pesan ketidakpastian untuk satu kelas |

   Hapus/default tidak mempunyai field teks; checkpoint local membuktikan konfirmasi/target valid dan ditandai demikian, bukan menciptakan validasi input palsu.

   Generator tambahan wajib:

| ID generator | Perilaku tunggal |
|---|---|
| V-{form}-{field} | Parity client/server satu field menggunakan corpus R6.24 |
| V-{form}-unknown-key | Penolakan field tidak diotorisasi |
| V-address-{relasi-wilayah} | Validasi satu relasi parent-child |
| V-password-confirmation | Kesamaan exact password/konfirmasi |
| I-{bagian-gagal} | Kegagalan satu bagian tidak merusak bagian lain |
| D-{dataset} | Tidak ada request dataset identik ganda |
| D-{form} | Hanya satu instance form mutasi |
| N-{daftar}-{reload,back,forward} | State satu daftar direkonstruksi dari URL |

4. BEFORE perubahan perilaku, THEN pelaksana SHALL memperoleh red yang sah untuk perilaku yang sama, menerapkan perubahan terbatas, dan memperoleh green sebelum perilaku berikutnya. Red yang sah adalah:
   - Assertion test gagal karena expected outcome requirement belum terpenuhi.
   - Untuk CSS visual: pemeriksaan browser terukur sebelum perubahan, dengan ukuran, screenshot, dan kriteria gagal yang dicatat.
   - Untuk fokus: assertion `activeElement`/urutan keyboard pada browser target.
   - Untuk BFCache: skenario runtime dengan lifecycle dan restore yang terbukti; simulasi handler hanya sah untuk perubahan handler, bukan bukti BFCache browser.
   - Untuk header: respons aktual transport terkait yang gagal assertion header.

   Kesalahan setup, dependency hilang, atau test tidak dapat berjalan bukan red perilaku.

5. WHEN satu checkpoint mempunyai kegagalan independen, THEN checkpoint SHALL dipecah. Satu red tidak membenarkan perubahan perilaku lain.
6. WHEN existing sudah memenuhi requirement, THEN langkah SHALL `VERIFIED_EXISTING` dengan source dan tes perilaku lulus; tidak membuat kegagalan palsu.
7. WHEN perubahan hanya dokumentasi, audit, atau inventaris evidence, THEN review artefak menggantikan red/green. Perubahan visual dan fokus tetap perubahan perilaku, bukan pengecualian dokumentasi.
8. WHEN runtime untuk red/green belum diotorisasi, THEN test/spec boleh disiapkan dalam scope yang diotorisasi tetapi berstatus `UNCHECKED`. Slice runtime-dependent SHALL menunggu; slice independen yang mempunyai red sah pada T1 boleh dilanjutkan setelah checkpoint manusia. Tidak ada kewajiban memaksa seluruh proyek berhenti atau mengarang red.
9. WHEN langkah terlalu besar, THEN tasks SHALL membaginya lagi tanpa tenggat paksa atau dispatch paralel otomatis. Katalog merupakan urutan dependensi dan cakupan, bukan komitmen menyelesaikan seluruhnya dalam satu sesi.
10. WHEN gate final dilakukan, THEN gate SHALL memverifikasi integrasi hasil checkpoint, bukan menggantikan checkpoint perilaku, parity, isolasi, cache RSC, atau deduplikasi yang hilang.

### Requirement 11

**Objective:** Menetapkan kontrak verifikasi T1 yang dapat direproduksi tanpa kontak DB atau runtime aplikasi.

#### Acceptance Criteria

1. WHEN T1 dimulai, THEN audit SHALL memeriksa scripts `package.json`, konfigurasi unit, setup test, dan pemuatan env. `env -i` saja tidak menjamin isolasi jika runner memuat `.env`.
2. WHEN wrapper T1 disiapkan, THEN pelaksana SHALL menetapkan path absolut repo, binary Node terverifikasi, dan scratch baru di luar repo. Scratch menyediakan `home`, `tmp`, dan `npm-cache`; HOME/cache pengguna tidak dipakai.
3. WHEN command T1 dijalankan, THEN wrapper SHALL berbentuk berikut, dengan placeholder diganti nilai absolut aktual dalam evidence.

```bash
/usr/bin/env -i \
  PATH="<verified-node-bin>:/usr/bin:/bin" \
  HOME="<scratch>/home" \
  TMPDIR="<scratch>/tmp" \
  npm_config_cache="<scratch>/npm-cache" \
  npm_config_update_notifier=false \
  npm_config_audit=false \
  npm_config_fund=false \
  CI=1 \
  NODE_ENV=test \
  TZ=UTC \
  LANG=C.UTF-8 \
  LC_ALL=C.UTF-8 \
  /bin/bash --noprofile --norc -c \
  'cd -- "$1" && shift && exec "$@"' \
  t1 "<repo-absolute-path>" <command> <arguments>
```

4. WHEN env tambahan diperlukan, THEN nama, tujuan, dan nilai fixture non-secret SHALL dicatat sebelum dipakai. Connection string nyata, credential provider, dan secret tidak diwariskan. HOME/config pengguna tidak dibaca sebagai fallback.
5. WHEN unit memerlukan env aplikasi, THEN hanya fixture non-secret serta mock dependency teraudit SHALL digunakan. Runner yang membuka DB, membaca secret lokal, atau memerlukan runtime tidak dijalankan sebagai T1.
6. WHEN gate T1 dilakukan, THEN command SHALL mencakup:
   - Binary lokal `tsc --noEmit --incremental false`.
   - Binary lokal ESLint pada file tersentuh yang didukung, tanpa `--fix`.
   - Unit relevan melalui `npm run test:unit -- <argumen-filter-yang-diverifikasi>`.
   - Seluruh `npm run test:unit`.
7. WHEN dependency/binary tidak tersedia, THEN hasil SHALL `UNCHECKED — prasyarat tidak tersedia`; tanpa install atau unduhan `npx` otomatis.
8. WHILE izin hanya T1, THEN install, generate, DB, migrasi, seed, truncate, integration, dev server, browser, build penuh, merge, push, dan perubahan status kartu otomatis SHALL tidak dijalankan.
9. WHEN command dijalankan dan gagal, THEN hasil SHALL `FAIL`, membedakan penyebab setup dan perilaku fitur. Command yang tidak dijalankan SHALL `UNCHECKED`.
10. WHEN mock lulus, THEN bukti SHALL dibatasi pada perilaku yang diuji; source snapshot atau pencocokan string saja tidak cukup.

### Requirement 12

**Objective:** Mewajibkan bukti runtime yang sesuai dan dapat direproduksi sebelum acceptance dan merge.

#### Acceptance Criteria

1. WHEN strategi verifikasi ditetapkan, THEN pembagian bukti SHALL mengikuti matriks.

| Lapisan | Bukti yang dapat diberikan | Tidak membuktikan |
|---|---|---|
| Unit mock | Validator, state, rendering, form terisolasi, handler lifecycle terkontrol | Ingress produksi, auth nyata, DB, BFCache nyata |
| Integration DB test | Kepemilikan, status JSON, atomicity, snapshot pagination, invoice, mutasi | Fokus/layout dan provider |
| E2E/runtime | Guard, ingress, login, detail, hydration, sign-out, HTML/JSON/RSC | Seluruh edge case DB |
| Browser target | Layout, zoom, teks, keyboard, fokus, BFCache yang terbukti | Otorisasi backend |
| Google nyata | Browser ke Google dan kembali ke aplikasi test | Seluruh callback berbahaya |
| Production build | Kompatibilitas build dan batas komponen | Kebenaran seluruh runtime |

2. WHEN acceptance/merge readiness dipertimbangkan, THEN seluruh gate relevan SHALL `PASS` pada input yang dapat ditelusuri melalui R13–R14.
3. WHILE runtime belum diotorisasi, THEN slice terkait SHALL berstatus `AWAITING_RUNTIME_AUTHORIZATION`; pekerjaan T1 independen yang diotorisasi boleh diselesaikan. Fitur tidak dinyatakan accepted/ready to merge.
4. WHEN otorisasi runtime diminta, THEN permintaan SHALL menyebut command, lingkungan, fixture, potensi write, dan artefak. Tidak ada fallback DB non-test.
5. WHEN integration/E2E dijalankan, THEN DB test terisolasi dan fixture A/B SHALL digunakan, termasuk skenario guest, invalid identity, own/other/missing data, concurrent pagination, invoice/refund, transaksi login, dan mutasi alamat utama.

6. BEFORE design disetujui, THEN **kontrak Google** SHALL memuat:
   - Integrasi Auth.js existing yang dibaca dari source dan dokumentasi resmi yang relevan.
   - Rumus/path exact callback URI dari handler existing.
   - Sumber origin `APP_ORIGIN`, aturan state/PKCE, binding transaksi, expiry, replay, dan redirect final.
   - Nama env yang diperlukan, cara provisioning secret tanpa nilai, prosedur test, dan pembagian tanggung jawab.
   - Daftar prasyarat runtime dengan status tersedia/belum tersedia, pemilik, dan gate yang terblokir.

   Origin test aktual, client provider, akun test, dan jadwal manusia boleh belum tersedia ketika design kontrak disetujui, selama pilihan tersebut tidak mengubah kontrak keamanan/arsitektur. Nilai belum tersedia SHALL ditulis **perlu dikonfirmasi sebelum runtime**, bukan dipalsukan.

7. WHEN Google dijalankan, THEN manusia pemilik akun SHALL menangani password, MFA, recovery, challenge, dan consent. Agent tidak menerima credential, melewati proteksi, atau membagikan sesi provider.
8. BEFORE run Google, THEN checklist runtime SHALL sudah menetapkan origin test aktual, callback URI terdaftar, client nonproduksi, akun test beralias, keanggotaan test user bila diperlukan, secret reference, DB test/reset, browser version, dan penanggung jawab consent/MFA. Browser mulai tanpa sesi aplikasi; status sesi Google/consent dicatat.
9. WHEN alur Google diuji, THEN run SHALL bermula dari entry akun tamu, melewati Google nyata, kembali ke callback test terdaftar, dan berakhir `/profile` dengan identitas fixture benar.
10. WHEN bukti Google direkam, THEN bukti SHALL memuat waktu, alias environment/akun, identitas kode, tahap perjalanan, dan screenshot aman jika perlu. Authorization code, token, cookie, nilai state, URL callback bercredential, HAR mentah, atau input password/MFA tidak disimpan sebagai evidence.
11. IF fasilitas Google belum tersedia, THEN hanya gate runtime Google SHALL `UNCHECKED — prasyarat runtime belum tersedia`, dengan pemilik tindak lanjut. Design boleh disetujui bila kontraknya lengkap. IF integrasi state/binding atau kontrak keamanan belum dapat ditentukan, THEN bagian design terkait SHALL `BLOCKED_COMPATIBILITY`. Gangguan provider setelah run dimulai menghasilkan `FAIL`; run yang tidak dimulai tetap `UNCHECKED`. Mock tidak menggantikan gate.
12. WHEN E2E dijalankan, THEN Sokudo atau flow YAML existing SHALL diutamakan tanpa framework browser baru. Write otomatis hanya pada lingkungan/scope test yang diotorisasi.
13. BEFORE install atau Prisma generate yang diotorisasi, THEN pelaksana SHALL memverifikasi `prisma.config.ts`, konfigurasi koneksi valid, keberadaan `DATABASE_URL`/`DIRECT_URL` tanpa nilainya, dan adapter PrismaPg runtime/seed.
14. IF gate wajib tetap `FAIL`/`UNCHECKED`, THEN acceptance dan merge readiness SHALL tetap diblokir, meskipun design atau checkpoint independen sudah disetujui.

### Requirement 13

**Objective:** Mengikat evidence pada kode yang diperiksa tanpa membocorkan secret atau data pribadi.

#### Acceptance Criteria

1. WHEN checkpoint direkam, THEN evidence SHALL mempunyai `captureId` opak, HEAD, branch, baseline Git, serta `inputManifestId` untuk input relevan. Inventaris seluruh workspace membuktikan konteks preservasi; manifest relevan menjadi identitas kanonis input checkpoint. Keduanya tidak boleh disebut interchangeably sebagai “fingerprint working tree”.
2. WHEN manifest input dibuat, THEN cakupan SHALL mencakup source, tests, config nonrahasia, lockfile, toolchain, fixture, generated file yang dibaca, dan untracked relevan. Dependency transitif yang menentukan hasil SHALL dicakup atau diikat melalui inventaris instalasi yang terverifikasi. Lockfile saja tidak membuktikan `node_modules` cocok. Jika cakupan input tidak dapat ditentukan, batas bukti SHALL dinyatakan `UNCHECKED`.

3. WHEN manifest diserialisasi, THEN algoritme kanonis **FF-MANIFEST-1** SHALL:
   - Menggunakan UTF-8 tanpa BOM, LF, dan tanpa whitespace di luar string JSON.
   - Menggunakan array JSON top-level `["FF-MANIFEST-1", entries]`.
   - Mengurutkan entry menurut byte path relatif repo; path direpresentasikan sebagai hex lowercase dari byte path asli dengan separator `/`, tanpa normalisasi Unicode atau case.
   - Menggunakan tuple tetap `[pathHex, layer, kind, mode, size, digest, linkTargetHex]`.
   - Mengurutkan `layer` untuk path sama sebagai `head`, `index`, lalu `worktree`.
   - Merekam regular file dengan mode Git `100644`/`100755`, ukuran byte desimal, SHA-256 lowercase atas byte isi persis, dan `linkTargetHex=null`.
   - Merekam symlink sebagai `kind="symlink"`, mode `120000`, ukuran byte target, digest SHA-256 atas byte link target, serta target hex; symlink tidak diikuti saat hashing entry.
   - Merekam file hilang yang relevan sebagai `kind="deleted"` dengan field mode/size/digest/target `null`.
   - Merekam missing input yang belum pernah ada sebagai `kind="missing"`, bukan deleted.
   - Tidak memasukkan mtime, ctime, inode, owner, atau absolute repo path ke identitas konten. Executable bit dan target symlink termasuk identitas.
   - Menolak manifest final bila index unmerged atau path tidak dapat dibaca secara stabil; kondisi dicatat, tidak diisi digest rekaan.

   `inputManifestId` SHALL SHA-256 atas byte serialisasi kanonis manifest nonrahasia tersebut. Waktu capture, host, dan path absolut disimpan sebagai metadata receipt terpisah agar input sama menghasilkan manifest sama.

4. WHEN symlink diikuti oleh command atau input berada di luar repo, THEN target yang benar-benar dibaca SHALL dicatat sebagai input tambahan pada manifest terpisah dengan logical root alias yang stabil. Symlink target saja tidak membuktikan isi resolved file. Secret/ignored input mengikuti R13.5; toolchain/version dan mode permission yang relevan terhadap eksekusi direkam pada receipt. Input sensitif tidak boleh masuk manifest publik.

5. WHEN input sensitif memengaruhi pemeriksaan, THEN versi secret-store atau manifest privat SHALL disimpan terbatas. Manifest privat mengikuti aturan byte yang sama bila diperbolehkan, tetapi hash isi/path sensitif dan hash agregat yang mencakupnya SHALL tidak dipublikasikan. Artefak review hanya menyebut opaque input reference, versi nonrahasia bila aman, dan hasil pemeriksaan integritas oleh reviewer berwenang. Tanpa bukti byte/version integrity, preservasi SHALL `UNCHECKED`.

6. WHEN artefak dibuat, THEN klasifikasi berikut SHALL berlaku.

| Kelas | Isi | Lokasi dan akses | Retensi |
|---|---|---|---|
| Review tersanitasi | Command aman, output tersanitasi, diff nonrahasia, manifest publik, fixture sintetis | Direktori dokumen fitur; pemilik/reviewer | Sesuai riwayat proyek; hanya aman permanen masuk Git |
| Bukti mentah terbatas | Output/diff asli yang mungkin privat; manifest/ledger privat | Di luar repo, owner-only; pelaksana dan reviewer manusia ditunjuk | Maksimal 7 hari sejak capture |
| Secret | Password, token, cookie, connection string, OAuth code, key, MFA | Secret manager/environment diotorisasi | Tidak disalin ke evidence |

7. BEFORE capture, THEN tasks SHALL menetapkan path absolut bukti mentah, lokasi review, pemilik, akses, dan penghapusan. Bukti mentah tidak berada dalam repo, sinkronisasi publik, bundel share, atau upload artefak CI.