# Requirements Document

## Introduction

Fitur ini melanjutkan aplikasi existing Fhreiz Fragrance dengan prioritas menutup acceptance outstanding pada antrean Kanban lama sebelum melanjutkan checkout ONLINE menggunakan RajaOngkir dan Midtrans Sandbox, kemudian POS. Stack, provider, framework, dan model otorisasi existing dipertahankan; rebuild, fitur baru, Production, dan refund berada di luar scope.

Pemeriksaan sesi ini terbatas pada kartu dan komentar, belum mencakup Git, source, atau runtime. TASK-206 dan TASK-253 tercatat Done dengan beberapa anak masih terbuka; TASK-307 tercatat Done dan mengimplementasikan TASK-257. Catatan tersebut harus direuse, tetapi status administratif tidak membuktikan acceptance atau merge. Mandat koordinasi tercatat pada komentar TASK-253 `f2983062-0467-4198-a37e-b902d9c40237`.

Checkpoint pertama dan satu-satunya yang diaktifkan setelah requirements disetujui adalah rekonsiliasi acceptance/approval TASK-254 dan TASK-257 menggunakan laporan serta komentar existing, diakhiri STOP untuk review manusia. Checkpoint berikutnya tetap bersyarat dan tidak diaktifkan sekaligus.

## Assumptions

- Delegasi pengelolaan dari owner mencakup penentuan urutan teknis dan reuse tiket existing; keputusan merge tetap melalui Approve manusia.
- Target selesai payment pada tahap ini adalah Sandbox; go-live Production di luar scope.
- Hubungan dependensi tiket importer/recovery terhadap checkout dan POS perlu dikonfirmasi dari bukti, bukan diasumsikan.

### Requirement 1

**User Story:** As a owner, I want acceptance outstanding dipetakan ke tiket dan bukti existing terlebih dahulu, so that pekerjaan yang sudah dilakukan tidak diulang dan antrean lama dapat diselesaikan secara terarah.

#### Acceptance Criteria

1. WHEN requirements diajukan untuk review THEN dokumen SHALL menempatkan pemetaan acceptance outstanding sebagai langkah pertama sebelum audit teknis atau implementasi.
2. WHEN Neiru menyusun pemetaan THEN Neiru SHALL mencatat tiket existing, acceptance outstanding, laporan/komentar yang direuse, bukti approval, bukti merge jika relevan, gap bukti, dan checkpoint berikutnya.
3. WHEN pemetaan mencakup TASK-254 dan TASK-257 THEN Neiru SHALL mereuse laporan serta komentar existing dan mencocokkan klaim implementasi TASK-257 dengan bukti TASK-307.
4. WHEN pemetaan mencakup TASK-206 atau TASK-253 THEN Neiru SHALL menelusuri acceptance anak yang masih outstanding tanpa mendispatch ulang parent audit yang sudah Done.
5. IF kebutuhan sudah tercakup tiket existing THEN Neiru SHALL mereuse tiket tersebut tanpa membuat tiket duplikat atau audit luas berulang.
6. WHEN pemetaan awal selesai THEN Neiru SHALL STOP dan menyajikan matriks tiket–acceptance–referensi bukti–gap untuk review manusia sebagai bagian checkpoint rekonsiliasi.

### Requirement 2

**User Story:** As a reviewer manusia, I want rekonsiliasi TASK-254 dan TASK-257 menjadi satu-satunya checkpoint awal, so that keputusan lanjutan didasarkan pada bukti acceptance dan approval.

#### Acceptance Criteria

1. WHILE card requirements belum disetujui THEN Neiru SHALL membatasi aktivitas pada review requirements tanpa menjalankan worker, transaksi, atau eksekusi checkpoint.
2. WHEN requirements disetujui THEN Neiru SHALL mengaktifkan hanya checkpoint rekonsiliasi acceptance/approval TASK-254 dan TASK-257.
3. WHEN rekonsiliasi dilakukan THEN Neiru SHALL membandingkan setiap acceptance dengan laporan, komentar, keputusan approval, dan referensi bukti existing tanpa menyatakan Git/source/runtime telah diperiksa pada sesi ini.
4. IF laporan mengklaim selesai tetapi bukti acceptance atau approval tidak tersedia THEN Neiru SHALL mencatat gap spesifik dan bukti minimum yang diperlukan tanpa mengasumsikan klaim benar atau salah.
5. WHEN rekonsiliasi selesai THEN Neiru SHALL menghasilkan keputusan per acceptance berupa terbukti atau gap beserta status PASS, FAIL, UNCHECKED, atau HOLD dan alasan yang dapat ditelusuri.
6. WHEN hasil rekonsiliasi tersedia THEN Neiru SHALL STOP untuk review manusia atas matriks TASK-254/TASK-257, referensi laporan/komentar, bukti approval, dan daftar gap sebelum mengaktifkan pekerjaan lain.

### Requirement 3

**User Story:** As a solo developer, I want antrean lama ditangani satu checkpoint pada satu waktu, so that pekerjaan tetap dapat direview tanpa menumpuk aktivitas.

#### Acceptance Criteria

1. WHEN manusia menyetujui hasil checkpoint awal THEN Neiru SHALL mengusulkan satu checkpoint berikutnya berdasarkan acceptance outstanding dan dependensi terbukti, dengan prioritas penutupan antrean lama sebelum implementasi fitur.
2. WHILE pekerjaan baru berlangsung THEN Neiru SHALL membatasi eksekusi pada satu worker aktif dan mempertahankan pekerjaan berikutnya sebagai bersyarat.
3. IF TASK-317 dipertimbangkan kembali THEN Neiru SHALL mempertahankan status terinterupsi dan batas retry yang telah habis tanpa restart otomatis.
4. WHEN TASK-283→TASK-288→TASK-292→TASK-296 dipertimbangkan untuk aktivasi THEN Neiru SHALL mensyaratkan bukti readiness dan aktivasi asli sesuai tiket; keberhasilan Node saja SHALL tidak dianggap memenuhi readiness.
5. WHILE TASK-232/TASK-234 tertahan ledger recovery THEN Neiru SHALL mempertahankan HOLD dan melarang tindakan `stash apply`, `stash pop`, `stash drop`, atau `reset` dalam pekerjaan ini.
6. IF blocker importer/recovery dinyatakan menghalangi checkout atau POS THEN Neiru SHALL menyertakan bukti dependensi spesifik; tanpa bukti tersebut hubungan SHALL dicatat sebagai perlu dikonfirmasi.
7. WHEN satu checkpoint antrean selesai THEN Neiru SHALL STOP dengan hasil acceptance, bukti readiness yang relevan, blocker tersisa, dan usulan satu langkah berikutnya untuk review manusia tanpa tenggat buatan.

### Requirement 4

**User Story:** As a developer payment, I want kondisi Git dan source aktual dicocokkan dengan catatan existing, so that implementasi berikutnya hanya menangani gap yang terbukti.

#### Acceptance Criteria

1. WHEN checkpoint antrean telah disetujui dan kelanjutan payment diizinkan THEN Neiru SHALL melakukan audit read-only atas Git log, Git status, SHA HEAD, dan source aktual sebelum menetapkan implementasi.
2. WHEN audit payment dilakukan THEN Neiru SHALL mencocokkan TASK-185, TASK-201, TASK-202, serta tiket POS/payment existing lain dengan acceptance dan bukti implementasinya.
3. IF notes menyebut pekerjaan belum selesai tetapi commit/source mengindikasikan sebaliknya, atau kebalikannya THEN Neiru SHALL mengaudit gap tersebut sebelum menyusun implementasi di atas salah satu klaim.
4. WHEN source diperiksa THEN Neiru SHALL mencatat path dan bagian relevan untuk konfigurasi, checkout, ongkir, order, token, webhook, stok, serta POS sesuai scope tiket.
5. WHEN audit read-only selesai THEN Neiru SHALL STOP dengan command dan output asli `git log`, `git status --short`, `git rev-parse HEAD`, bukti isi file relevan, serta matriks acceptance–implementasi–gap untuk review manusia.

### Requirement 5

**User Story:** As a owner, I want kesiapan Sandbox diverifikasi tanpa membuka secret atau menyentuh data operasional, so that pengujian dapat dilakukan dengan aman dan hasilnya tidak dilebih-lebihkan.

#### Acceptance Criteria

1. WHEN konfigurasi diperiksa THEN Neiru SHALL memperlakukan pernyataan owner bahwa key sudah terpasang sebagai informasi yang belum membuktikan koneksi atau pembayaran berhasil.
2. WHEN bukti konfigurasi dikumpulkan THEN Neiru SHALL memeriksa keberadaan dan pemilihan environment Sandbox tanpa meminta, mencetak, atau menyertakan nilai secret.
3. BEFORE instalasi atau generate diperlukan, WHEN persiapan environment dilakukan THEN Neiru SHALL memverifikasi `prisma.config.ts`, konfigurasi koneksi yang valid, keberadaan `DATABASE_URL`/`DIRECT_URL`, dan penggunaan adapter PrismaPg pada `src/lib/prisma.ts`.
4. WHEN runtime akan diuji THEN Neiru SHALL membuktikan identitas DB test terisolasi melalui bukti yang tidak memuat secret sebelum menjalankan tindakan yang memodifikasi data.
5. IF isolasi DB test belum terbukti THEN Neiru SHALL memberi status HOLD pada pengujian runtime dan SHALL tidak melakukan truncate DB dev/prod.
6. WHEN kesiapan konfigurasi dan environment selesai diperiksa THEN Neiru SHALL STOP dengan command/output asli, exit code, SHA/Git status, hasil pemeriksaan konfigurasi tanpa secret, dan bukti identitas DB test untuk review manusia.

### Requirement 6

**User Story:** As a pembeli online, I want checkout Sandbox menghitung ongkir dan mengelola pembayaran secara konsisten, so that total order serta status pembayaran sesuai dengan transaksi saya.

#### Acceptance Criteria

1. WHEN checkpoint checkout diaktifkan setelah review kesiapan THEN implementasi SHALL dibatasi pada gap terbukti menggunakan stack, RajaOngkir, dan Midtrans Sandbox existing.
2. WHEN checkout menerima pilihan pengiriman THEN sistem SHALL memverifikasi ongkir di server dan menyimpan total order termasuk ongkir pada DB.
3. WHEN pembayaran dibuat atau callback divalidasi THEN sistem SHALL menggunakan total order DB termasuk ongkir sebagai dasar kecocokan `gross_amount`.
4. WHEN order dibuat, token diminta, pembayaran dicoba ulang, atau order kedaluwarsa THEN sistem SHALL mengikuti kontrak existing yang telah diverifikasi dan menghasilkan state yang konsisten tanpa duplikasi order atau efek stok akibat retry.
5. IF kontrak order/token/retry/expiry belum dapat ditentukan dari source dan keputusan existing THEN Neiru SHALL menandainya perlu dikonfirmasi sebelum mengubah perilaku.
6. WHEN bukti pembayaran disajikan THEN Neiru SHALL membedakan callback Midtrans Sandbox nyata dari mock; hasil mock SHALL tidak menjadi bukti keberhasilan integrasi nyata.
7. WHEN satu irisan checkout selesai diverifikasi THEN Neiru SHALL STOP dengan skenario, expected/actual result, bukti total DB dan `gross_amount` tanpa secret, command/output asli, exit code, serta SHA/Git status untuk review manusia.

### Requirement 7

**User Story:** As a owner, I want webhook pembayaran tahan retry dan kegagalan, so that status order dan stok tetap konsisten.

#### Acceptance Criteria

1. WHEN webhook mengubah state pembayaran THEN sistem SHALL menjalankan seluruh perubahan terkait dalam satu transaksi DB dengan idempotensi berdasarkan `paymentTransactionId`.
2. WHEN callback duplikat atau konkuren diterima THEN sistem SHALL menerapkan efek bisnis paling banyak sekali dan mempertahankan hasil yang konsisten.
3. IF kegagalan transient terjadi THEN webhook SHALL mengembalikan HTTP 5xx agar retry dapat dilakukan dan SHALL tidak menyamarkannya sebagai HTTP 200 berhasil.
4. WHEN callback settlement atau capture diproses THEN sistem SHALL tidak mengurangi stok kembali karena pengurangan stok dimiliki checkout.
5. WHEN validasi webhook diuji THEN verifikasi SHALL mencakup callback duplikat, konkurensi, kegagalan transaksi, transient failure, ketidakcocokan nominal, dan guard status final existing.
6. WHEN checkpoint webhook selesai THEN Neiru SHALL STOP dengan bukti HTTP response, perubahan DB sebelum/sesudah, rollback atau no-op yang diharapkan, jumlah efek stok, command/output asli, exit code, serta SHA/Git status untuk review manusia.

### Requirement 8

**User Story:** As a admin toko, I want POS existing diselesaikan setelah checkout ONLINE disetujui, so that transaksi kasir mengikuti otorisasi dan pencatatan stok aplikasi.

#### Acceptance Criteria

1. WHEN acceptance checkout ONLINE dan webhook telah disetujui manusia THEN Neiru SHALL mengusulkan checkpoint POS berdasarkan gap source dan tiket existing.
2. WHEN operasi POS diakses THEN sistem SHALL menerapkan model otorisasi admin existing tanpa mengganti provider atau mekanisme otorisasi.
3. WHEN cash payment berhasil THEN sistem SHALL mencatat hasil transaksi dan perubahan stok/movement tepat sekali sesuai kontrak existing.
4. WHEN cash payment gagal atau dicoba ulang THEN sistem SHALL menjaga konsistensi transaksi tanpa meninggalkan order pending yatim atau menggandakan stok/movement.
5. IF metode POS lain ditemukan dalam source atau keputusan existing THEN Neiru SHALL mencocokkan acceptance metode tersebut dengan bukti existing tanpa menambah metode baru.
6. IF keputusan produk diperlukan untuk menutup gap POS THEN Neiru SHALL menandainya perlu dikonfirmasi saat checkpoint terkait dan menahan perubahan yang bergantung pada keputusan tersebut.
7. WHEN satu irisan POS selesai diverifikasi THEN Neiru SHALL STOP dengan bukti otorisasi, cash payment, retry, status order, stok/movement, command/output asli, exit code, serta SHA/Git status untuk review manusia.

### Requirement 9

**User Story:** As a reviewer manusia, I want setiap checkpoint memiliki bukti dan batas status yang tegas, so that persetujuan tidak bergantung pada klaim worker.

#### Acceptance Criteria

1. WHEN dokumen checkpoint disusun THEN dokumen SHALL memuat konteks pekerjaan yang sudah selesai dan tidak diulang, asumsi belum pasti bertanda perlu dikonfirmasi, serta langkah bernomor yang masing-masing berakhir STOP dengan kriteria review konkret.
2. WHEN hasil verifikasi diklasifikasikan THEN Neiru SHALL menggunakan PASS untuk acceptance yang terbukti memenuhi kriteria, FAIL untuk hasil aktual yang melanggar kriteria, UNCHECKED untuk hal yang belum diverifikasi, dan HOLD untuk pekerjaan yang tertahan prasyarat atau keputusan.
3. IF command atau pengujian belum dijalankan THEN Neiru SHALL mencatat UNCHECKED atau HOLD sesuai penyebab tanpa membuat output, exit code, atau klaim keberhasilan.
4. WHEN klaim teknis “beres” diajukan THEN Neiru SHALL menyertakan command, output asli yang tidak mengekspos secret, exit code, SHA yang diverifikasi, dan Git status; bukti administratif SHALL tetap dirujuk sebagai bukti administratif.
5. WHEN pengujian E2E diperlukan THEN Neiru SHALL menggunakan hanya E2E Sokudo tanpa menambahkan framework browser lain.
6. WHEN worker menyelesaikan pekerjaan THEN hasil SHALL tetap menunggu review dan SHALL tidak disebut Done sebelum Approve manusia dan merge terbukti.
7. WHEN review checkpoint berakhir THEN Neiru SHALL memperbarui catatan acceptance, bukti, approval/merge, dan gap tersisa sebelum mengusulkan aktivasi checkpoint berikutnya.
8. WHEN paket review akhir tersedia THEN Neiru SHALL STOP dan menyajikan acceptance yang PASS, FAIL, UNCHECKED, atau HOLD secara terpisah tanpa mengklaim scope Sandbox sebagai kesiapan Production.