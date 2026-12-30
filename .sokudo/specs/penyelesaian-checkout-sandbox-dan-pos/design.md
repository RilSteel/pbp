# Design Document

## Overview

Desain ini mengatur penyelesaian acceptance outstanding Fhreiz Fragrance secara bertahap: rekonsiliasi antrean lama, audit payment, kesiapan Sandbox, checkout ONLINE dan webhook, kemudian POS. Setiap checkpoint menghasilkan bukti yang dapat direview dan berhenti sebelum pekerjaan berikutnya diaktifkan.

Stack, provider, framework, model otorisasi, dan tiket existing dipertahankan. Rebuild, fitur baru, provider baru, Production, dan refund berada di luar scope.

### Konteks dan batas bukti

- Pemeriksaan sesi sebelumnya hanya mencakup kartu dan komentar; Git, source, serta runtime belum diperiksa.
- TASK-206 dan TASK-253 tercatat Done dengan beberapa anak masih terbuka. Parent tidak didispatch ulang; acceptance anak ditelusuri melalui bukti existing.
- TASK-307 tercatat Done dan dilaporkan mengimplementasikan TASK-257. Hubungan tersebut harus dicocokkan dengan laporan, komentar, dan acceptance; status kartu tidak membuktikan acceptance, approval, atau merge.
- Mandat koordinasi dirujuk dari komentar TASK-253 `f2983062-0467-4198-a37e-b902d9c40237`. Isi dan cakupan mandat belum diverifikasi dalam dokumen ini.
- Teks requirements R1–R9 beserta acceptance criteria aslinya tidak disertakan. Pemetaan di bawah merupakan rancangan operasional dari dokumen existing, bukan kutipan requirements yang telah disahkan.
- Dokumen ini tidak menjalankan checkpoint dan tidak menetapkan acceptance teknis sebagai PASS.

Setelah requirements dan kewenangan review terbukti disetujui, satu-satunya checkpoint awal adalah rekonsiliasi acceptance/approval TASK-254 dan TASK-257. Semua checkpoint berikutnya bersyarat.

### Asumsi

| Asumsi | Perlakuan desain |
|---|---|
| Delegasi owner mencakup urutan teknis dan reuse tiket existing | **Perlu dikonfirmasi** dari mandat; catat pemberi mandat, penerima, cakupan, timestamp, dan reference |
| Target payment tahap ini adalah Sandbox | **Perlu dikonfirmasi** pada approval requirements; bukti Sandbox tidak membuktikan kesiapan Production |
| Importer/recovery menghalangi checkout atau POS | **Perlu dikonfirmasi** melalui dependensi spesifik |
| Kontrak order, token, retry, expiry, dan POS sesuai catatan existing | **Perlu dikonfirmasi** dari source dan keputusan pada checkpoint audit |
| Key provider sudah terpasang | Informasi owner; konfigurasi, koneksi, dan transaksi belum terbukti |
| Status Done pada kartu mencerminkan approval dan merge | **Perlu dikonfirmasi** melalui bukti terpisah |
| Pemetaan R1–R9 di dokumen ini sesuai requirements asli | **Perlu dikonfirmasi** per acceptance sebelum checkpoint terkait diaktifkan |
| Mekanisme locking, constraint pembayaran, dan idempotency key sudah tersedia | **Perlu dikonfirmasi** dari schema, migration, source, dan test |

### Traceability requirements

Setiap acceptance asli harus mendapat satu baris tersendiri dalam register acceptance. Baris gabungan R1–R9 berikut hanya menjadi indeks; tidak cukup untuk mengklaim cakupan lengkap.

| Requirement | Acceptance operasional rancangan — perlu dikonfirmasi terhadap teks asli | Checkpoint | Skenario uji atau pemeriksaan | Bukti wajib | Kondisi selesai |
|---|---|---|---|---|---|---|
| R1 | Setiap acceptance TASK-254 memiliki hasil rekonsiliasi dan gap eksplisit | 1 | A01 | Teks acceptance, laporan/komentar, status bukti | Semua acceptance TASK-254 dipetakan; tidak ada kesimpulan tanpa referensi |
| R2 | Setiap acceptance TASK-257 ditautkan ke bukti TASK-307, approval, dan merge jika relevan | 1 | A02 | Teks acceptance kedua tiket, relasi laporan, keputusan manusia, referensi merge | Relasi dan gap dicatat per acceptance; Done tidak digunakan sebagai bukti tunggal |
| R3 | Antrean lama dilanjutkan satu irisan berdasarkan dependensi dan aktivasi yang sah | 2 | Q01–Q03 | Acceptance tiket, dependensi, dokumen prasyarat, aktivasi asli | Irisan terpilih memenuhi acceptance tiket dan seluruh pembatasan antrean |
| R4 | Audit payment merekonsiliasi notes dengan Git/source dan menetapkan kontrak yang dapat diuji | 3 | D01–D04 | Git/output asli, source, constraint, state machine, keputusan kontrak | Semua kontrak yang dibutuhkan irisan berikutnya memiliki referensi dan keputusan; konflik belum terselesaikan tetap HOLD |
| R5 | Sandbox dan DB test terisolasi terbukti siap untuk operasi yang diaktifkan | 4 | E01–E03 | Pemeriksaan config, adapter, identitas DB, guard test, pilihan environment | Seluruh gate konfigurasi dan isolasi PASS sebelum mutasi runtime |
| R6 | Checkout memverifikasi ongkir, memakai total DB, dan pulih dari kegagalan parsial tanpa duplikasi efek | 5 | C01–C06 | Test, DB sebelum/sesudah, request provider tersanitasi, state recovery | Semua acceptance asli R6 dan skenario terkait PASS pada scope bukti yang diwajibkan |
| R7 | Webhook mengautentikasi callback dan menerapkan transisi atomik, idempoten, serta aman terhadap urutan dan retry | 6 | W01–W12 | HTTP, DB, constraint/lock, history/movement, test konkurensi dan rollback | Semua acceptance asli R7 dan matriks transisi PASS; bukti Sandbox nyata tersedia bila diwajibkan |
| R8 | POS membatasi akses admin dan mencatat cash beserta efek stok tepat sekali, termasuk retry | 7 | P01–P05 | Kontrak key, test otorisasi, HTTP, order/payment/history/movement | Semua acceptance asli R8 PASS; tidak ada state parsial atau retry ambigu |
| R9 | Setiap checkpoint ditutup dengan catatan bukti, keputusan, merge, dan gap yang sinkron | Penutup setiap checkpoint | Z01 | Paket review berversi dan keputusan yang merujuk versi tersebut | Catatan sudah diperbarui sebelum usulan checkpoint berikutnya |

Saat teks asli diperoleh:

- Salin identitas dan teks setiap acceptance beserta reference dan versi sumbernya.
- Petakan setiap acceptance ke checkpoint, scenario ID, bukti, dan kondisi selesai.
- Catat acceptance yang belum tercakup sebagai UNCHECKED atau HOLD.
- Persyaratan dalam desain yang tidak berasal dari acceptance asli ditandai sebagai guardrail atau usulan kontrak; perubahan cakupan membutuhkan keputusan owner.
- Kelengkapan traceability hanya PASS jika tidak ada acceptance asli yang belum dipetakan.

## Architecture

### Koordinasi checkpoint

Arsitektur kerja menggunakan satu checkpoint pada satu waktu dan maksimal satu worker aktif. Penyelesaian worker menghasilkan paket review, bukan aktivasi otomatis atau status Done.

```mermaid
flowchart TD
    A["Requirements dan mandat"] --> B{"Approval terbukti"}
    B -- "Belum" --> C["HOLD"]
    B -- "Ya" --> D["Rekonsiliasi awal"]
    D --> E["Konsolidasi bukti"]
    E --> F["STOP dan review manusia"]
    F --> G{"Keputusan tercatat"}
    G -- "Revisi" --> H["Irisan yang sama"]
    H --> E
    G -- "HOLD" --> C
    G -- "Approve" --> I["Catat approval dan merge"]
    I --> J{"Penutupan lengkap"}
    J -- "Belum" --> C
    J -- "Ya" --> K["Usulkan satu checkpoint"]
    K --> L{"Aktivasi tercatat"}
    L -- "Belum" --> C
    L -- "Ya" --> M["Jalankan checkpoint"]
    M --> E
```

Prioritas usulan berikutnya adalah penutupan antrean lama berdasarkan acceptance outstanding dan dependensi terbukti. Payment hanya dimulai setelah checkpoint antrean disetujui dan kelanjutan payment diizinkan. POS baru diusulkan setelah acceptance checkout ONLINE dan webhook disetujui.

Batas khusus antrean:

- TASK-317 tetap terinterupsi; batas retry telah habis dan tidak boleh direstart otomatis.
- Rantai TASK-283, TASK-288, TASK-292, dan TASK-296 membutuhkan daftar prasyarat dari masing-masing tiket, bukti pemenuhannya, serta reference aktivasi asli. Keberhasilan Node saja tidak cukup.
- TASK-232/TASK-234 tetap HOLD selama tertahan ledger recovery. `stash apply`, `stash pop`, `stash drop`, dan `reset` dilarang dalam pekerjaan ini.
- Hubungan importer/recovery dengan checkout atau POS tetap **perlu dikonfirmasi** jika bukti dependensinya belum tersedia.

### Arsitektur aplikasi yang dipertahankan

Diagram berikut menunjukkan tanggung jawab yang diwajibkan desain, bukan implementasi source yang telah diverifikasi. Path dan batas modul aktual ditetapkan melalui audit read-only.

```mermaid
flowchart LR
    A["Pembeli ONLINE"] --> B["Checkout existing"]
    B --> C["Validasi ongkir server"]
    C --> D["RajaOngkir existing"]
    C --> E["Transaksi order dan stok"]
    E --> F["PostgreSQL melalui Prisma"]
    E --> G["Recovery token"]
    G --> H["Midtrans Sandbox"]
    H --> I["Validasi callback"]
    I --> J["Transaksi webhook"]
    J --> F
    K["Admin POS"] --> L["Otorisasi admin"]
    L --> M["Transaksi cash idempoten"]
    M --> F
```

Invariant yang harus dibuktikan:

- Checkout memverifikasi ongkir di server dan menyimpan total termasuk ongkir. Pembayaran menggunakan total dari DB.
- Pengurangan stok ONLINE dimiliki checkout. Settlement/capture tidak mengurangi stok kembali.
- Webhook memverifikasi autentikasi sebelum pemeriksaan atau perubahan domain order.
- Seluruh perubahan pembayaran, order, history, dan movement yang terkait satu callback dilakukan dalam satu transaksi DB.
- Guard status final berjalan setelah autentikasi dan pemeriksaan identitas, tetapi sebelum pemeriksaan nominal.
- Panggilan jaringan ke Midtrans berada di luar transaksi DB checkout. Kegagalan lintas DB/provider ditangani oleh kontrak recovery yang terdokumentasi.

Lifecycle order, token, retry, expiry, POS, serta mekanisme atomik **belum diverifikasi**. Perubahan yang bergantung padanya HOLD sampai checkpoint 3 menghasilkan SHA, path/bagian source, pemetaan state, dan keputusan manusia yang sah.

### Siklus hasil checkpoint

```mermaid
stateDiagram-v2
    [*] --> Bersyarat
    Bersyarat --> Aktif: Aktivasi tercatat
    Aktif --> MenungguReview: Paket terkonsolidasi
    MenungguReview --> Aktif: Revisi diaktifkan
    MenungguReview --> Ditahan: HOLD
    Ditahan --> Aktif: Prasyarat terpenuhi
    MenungguReview --> Disetujui: Approve manusia
    Disetujui --> MenungguMerge: Perubahan tersedia
    MenungguMerge --> Ditutup: Merge terbukti
    Disetujui --> Ditutup: Tanpa perubahan
```

Status workflow terpisah dari status acceptance. Audit dapat ditutup dengan temuan FAIL yang akurat; hal itu tidak membuat acceptance produk PASS.

Checkpoint tanpa perubahan mencatat merge sebagai tidak relevan beserta alasan. Pekerjaan implementasi tidak disebut Done sebelum acceptance terkait PASS, Approve manusia tercatat, dan merge terbukti.

## Components and Interfaces

### Komponen koordinasi

| Komponen | Input | Output dan batas |
|---|---|---|
| Rekonsiliasi acceptance | Teks acceptance TASK-254/TASK-257, laporan, komentar, TASK-307 | Register per acceptance, approval, merge jika relevan, dan gap |
| Penelusuran antrean | Acceptance anak dan dependensi existing | Satu usulan checkpoint; tanpa dispatch ulang parent atau tiket duplikat |
| Audit payment read-only | Tiket, Git, schema, migration, source, test existing | Pemetaan implementasi, state machine, kontrak recovery, dan gap |
| Pemeriksaan environment | Config tanpa secret dan identitas DB test | PASS/HOLD untuk operasi tertentu |
| Paket review | Acceptance, bukti asli, diff jika ada | Keputusan manusia, catatan tersinkron, satu usulan lanjutan |

### Kontrak antarkomponen aplikasi

Nama fungsi, endpoint, payload, dan status aplikasi diambil dari source. Kontrak target berikut belum menjadi klaim implementasi existing. Perbedaan dengan source harus dibawa ke keputusan audit sebelum perubahan.

| Antarmuka | Kontrak yang harus dibuktikan |
|---|---|
| Checkout ke ongkir | Server memvalidasi pilihan pengiriman; nominal client bukan sumber otoritatif |
| Order ke pembayaran | Nominal berasal dari total DB termasuk ongkir |
| Order/token/retry/expiry | Identitas percobaan checkout stabil, recovery tidak membuat order atau efek stok ganda |
| Midtrans ke webhook | Payload tervalidasi, signature sah, identitas cocok, transisi diizinkan, nominal sesuai, mutasi atomik |
| POS ke otorisasi | Mekanisme admin existing; penolakan tanpa efek DB |
| POS cash ke penyimpanan | Key stabil dan transaksi atomik untuk hasil cash, order, stok, movement, dan history |
| Validasi input | HTML client dan schema server memiliki acceptance set yang sama; relaksasi disengaja didokumentasikan |
| Mutasi data publik | Invalidasi cache mengikuti mutasi yang benar-benar commit |

#### Autentikasi dan urutan webhook

Checkpoint 3 harus mencatat field signature, representasi nilai yang ditandatangani, algoritme, perbandingan signature, dan sumber kontraknya. Jangan mengubah representasi nominal sebelum verifikasi signature jika kontrak provider menandatangani representasi tersebut.

Urutan target:

1. Parse body dan validasi struktur serta field wajib.
2. Verifikasi signature menggunakan konfigurasi environment yang sesuai.
3. Mulai transaksi; temukan dan lock order, lalu periksa keterikatan identitas transaksi.
4. Terapkan guard final, termasuk SHIPPED, sebelum pemeriksaan `gross_amount`.
5. Untuk order nonfinal, validasi nominal DB dan klasifikasi status/fraud.
6. Terapkan hanya transisi yang diizinkan secara atomik; commit sebelum mengirim respons sukses.

Tidak ada mutasi domain pada langkah autentikasi. Signature sah tidak menggantikan pemeriksaan order, transaksi, nominal, atau legalitas transisi.

#### Idempotensi dan konkurensi webhook

Mekanisme target yang harus dicocokkan dengan implementasi:

- `paymentTransactionId` non-null unik secara global melalui constraint DB; banyak order tanpa transaction ID tetap diperbolehkan.
- Transaksi mengambil row lock order sebelum membaca state untuk keputusan transisi.
- Binding awal transaction ID memakai conditional update hanya ketika `paymentTransactionId IS NULL`. ID yang sama boleh dipakai ulang oleh order tersebut; ID berbeda tidak boleh menimpa binding.
- Binding ID dan perubahan status/history/movement berada dalam transaksi yang sama. Callback yang ditolak tidak boleh meninggalkan binding baru.
- Perubahan status memiliki kondisi state asal yang diizinkan dan pemeriksaan jumlah row terdampak. History dan movement hanya ditulis ketika perubahan bisnis benar-benar terjadi.
- Konflik ID yang sudah terikat ke order lain ditolak; kedua order dan seluruh efeknya tetap utuh.
- Unique-constraint conflict harus diklasifikasikan: konflik identitas permanen berbeda dari deadlock, timeout, atau kegagalan koneksi yang membutuhkan retry.

Jika constraint atau lock belum tersedia, catat gap dan kebutuhan perubahan schema secara eksplisit. Tidak ada migrasi otomatis berdasarkan asumsi desain.

Untuk capture dan settlement yang sama-sama berarti pembayaran diterima, efek bisnis dihitung sebagai satu transisi pembayaran diterima. Pengiriman ulang tidak menambah history atau movement bisnis. Log penerimaan callback dapat berulang, tetapi dipisahkan dari history bisnis.

#### State machine checkout dan recovery token

State di bawah adalah keadaan logis untuk audit, bukan enum atau kolom baru.

```mermaid
stateDiagram-v2
    [*] --> BelumTercatat
    BelumTercatat --> Tercatat: Commit checkout
    Tercatat --> MemintaToken: Kirim permintaan
    MemintaToken --> TokenTersedia: Simpan hasil
    MemintaToken --> HasilTidakPasti: Timeout
    HasilTidakPasti --> TokenTersedia: Rekonsiliasi berhasil
    HasilTidakPasti --> GagalDefinitif: Kegagalan terbukti
    TokenTersedia --> Dibayar: Callback sah
    Tercatat --> Ditutup: Expiry sah
    TokenTersedia --> Ditutup: Expiry sah
    GagalDefinitif --> Ditutup: Recovery sah
```

Checkpoint 3 wajib memetakan setiap state dan transisi ke representasi existing, aktor pemicu, batas waktu, serta keputusan recovery:

| Kejadian | Expected state dan recovery target |
|---|---|
| Transaksi checkout DB gagal | Tidak ada order, pengurangan stok, atau movement parsial; provider belum dipanggil |
| Order dan pengurangan stok commit, permintaan token timeout | Order tetap satu; hasil provider dianggap tidak pasti; retry memakai identitas yang sama dan melakukan rekonsiliasi |
| Provider sukses, penyimpanan token gagal | Jangan menganggap pembayaran/token gagal definitif; cari hasil provider melalui identitas existing sebelum permintaan baru |
| Token tersimpan, respons ke client hilang | Retry mengembalikan order dan token existing yang masih valid tanpa pengurangan stok ulang |
| Provider menyatakan kegagalan definitif | Terapkan retry atau penutupan sesuai kontrak yang disahkan; pemulihan stok, jika diperlukan, paling banyak sekali |
| Expiry bersamaan dengan callback | Lock dan aturan transisi memilih satu hasil; expiry tidak memulihkan stok order yang sudah dibayar |
| Hasil provider belum pasti saat expiry | Rekonsiliasi sesuai kontrak sebelum penutupan; jangan menyimpulkan gagal hanya dari timeout |

Audit harus menentukan identitas retry, kemampuan lookup/reuse provider, masa berlaku, pemilik recovery, pemicu recovery, dan respons client saat hasil belum pasti. Jika mekanisme existing tidak dapat memenuhi kontrak ini, checkpoint checkout terkait HOLD sampai keputusan gap tersedia.

#### Kontrak idempotensi POS cash

Kontrak target:

- Satu percobaan penjualan memiliki idempotency key stabil yang dipertahankan saat timeout/retry. Double-click menggunakan key yang sama.
- Key dicakup pada operasi POS cash dan memiliki constraint unik DB. Bentuk field/header serta sumber key harus dipetakan dari existing.
- Payload kanonis diikat ke key. Key sama dengan payload berbeda ditolak tanpa mutasi.
- Otorisasi diperiksa pada setiap request, termasuk retry.
- Pembuatan atau finalisasi order, pencatatan cash, stok, movement, history, dan hasil yang dapat direplay berada dalam satu transaksi DB.
- Crash sebelum commit meninggalkan nol efek; crash setelah commit memungkinkan retry mengembalikan hasil yang sama.
- Request konkuren dengan key sama menghasilkan satu hasil bisnis. Setelah menunggu transaksi pertama, request kedua membaca hasil commit atau menerima respons retryable jika lock timeout.

“Pending” berarti order yang sudah tersimpan tetapi transaksi cash belum selesai. Kontrak default tidak membuat pending persisten baru untuk operasi cash. Jika existing menggunakan draft/pending, audit harus menetapkan owner, expiry, pemicu recovery, dan kondisi akhir terukur. Tanpa pemetaan tersebut, acceptance “tanpa pending yatim” HOLD.

Ketiadaan key atau constraint bukan alasan menambah fitur POS secara diam-diam; perubahan diajukan sebagai gap terhadap acceptance existing.

### Langkah checkpoint dan kriteria review

Setiap checkpoint dan subcheckpoint membutuhkan aktivasi tersendiri. Semua langkah diakhiri konsolidasi wajib, STOP, lalu review manusia.

Approver requirements dan keputusan produk adalah owner proyek atau delegasi yang terbukti. Approver teknis dan merge adalah reviewer manusia yang ditunjuk dalam mandat. Nama/handle aktual **perlu dikonfirmasi** sebelum aktivasi; worker tidak boleh mengapprove pekerjaannya sendiri.

Keputusan sah memuat identitas approver, peran/mandat, timestamp dengan zona waktu, reference komentar atau artefak, cakupan acceptance, versi paket, dan keputusan `Approve`, `Revisi`, atau `HOLD`.

1. **Rekonsiliasi TASK-254/TASK-257 — R1, R2, R9.**  
   **Precondition:** approval requirements, teks acceptance asli, dan kewenangan reviewer tersedia.  
   Cocokkan setiap acceptance dengan laporan/komentar dan bukti TASK-307. Belum menjalankan Git, source audit, atau runtime. Perbedaan notes dengan klaim commit dicatat untuk audit berikutnya.  
   **STOP — Review:** tampilkan seluruh baris acceptance, reference sumber, approval/merge jika tersedia, gap, dan status bukti. Checkpoint dokumenter PASS jika seluruh acceptance terinventarisasi dengan status yang dapat ditelusuri; acceptance produk tanpa bukti tetap UNCHECKED. Jika teks acceptance tidak tersedia, checkpoint HOLD.

2. **Satu checkpoint antrean lama — R3.**  
   **Precondition:** checkpoint 1 ditutup dan satu tiket/irisan diaktifkan.  
   Cantumkan seluruh prasyarat dari tiket, hasil pemeriksaannya, dan reference aktivasi asli. Terapkan pembatasan TASK-317, rantai antrean, serta ledger recovery. Jika membutuhkan implementasi, gunakan siklus diskret di bawah.  
   **STOP — Review:** tampilkan acceptance irisan, bukti setiap prasyarat, hasil, blocker, dan satu usulan berikutnya. Prasyarat yang hilang menghasilkan HOLD; hanya semua acceptance irisan yang terbukti terpenuhi menghasilkan PASS teknis.

3. **Audit payment read-only — R4.**  
   **Precondition:** kelanjutan payment dan lingkup audit diaktifkan.  
   Cocokkan TASK-185, TASK-201, TASK-202, serta tiket terkait dengan Git/source. Hasil wajib: traceability lengkap, kontrak signature, matriks transisi webhook, mekanisme lock/constraint, state machine checkout/recovery, dan kontrak POS. Semua kontrak memuat SHA, path/bagian, test existing, serta keputusan jika source berbeda dari requirement.  
   **STOP — Review:** tampilkan command/output asli `git log`, `git status --short`, `git rev-parse HEAD`, exit code, kutipan source, dan register konflik. Audit dapat ditutup dengan gap tercatat; implementasi yang bergantung pada kontrak belum diputuskan tetap HOLD.

4. **Kesiapan konfigurasi Sandbox dan DB test — R5.**  
   **Precondition:** audit konfigurasi selesai dan pemeriksaan environment diaktifkan.  
   Sebelum instalasi/generate, verifikasi `prisma.config.ts`, config koneksi CLI, keberadaan `DATABASE_URL`/`DIRECT_URL` tanpa menampilkan nilainya, dan adapter PrismaPg di `src/lib/prisma.ts`. Periksa guard test dan identitas DB terisolasi sebelum mutasi.  
   **STOP — Review:** tampilkan command/output asli, exit code, SHA/status, pilihan Sandbox, alias environment, identitas DB tanpa credential, serta bukti DB berbeda dari dev/prod. PASS hanya jika semua gate terpenuhi; tidak ada truncate atau test mutatif saat isolasi HOLD.

5. **Satu irisan gap checkout ONLINE — R6.**  
   **Precondition:** checkpoint 4 PASS, kontrak checkout/recovery disahkan, dan satu gap dipilih dengan scenario ID.  
   Jalankan subcheckpoint T1–T4 secara terpisah. Setiap irisan hanya menangani satu perilaku, misalnya retry setelah respons token hilang.  
   **STOP — Review:** tiap subcheckpoint membawa bukti sesuai T1–T4. Penutupan irisan memerlukan skenario target dan regression checks yang ditetapkan PASS; acceptance R6 lain tetap terlihat sebagai outstanding.

6. **Satu irisan verifikasi atau perbaikan webhook — R7.**  
   **Precondition:** checkpoint 4 PASS, kontrak autentikasi/transisi/atomisitas disahkan, dan skenario W yang diaktifkan disebutkan.  
   Mulai dari verifikasi. Jika perilaku sudah benar, lampirkan bukti dan jangan membuat perubahan buatan. Jika gap terbukti, jalankan T1–T4.  
   **STOP — Review:** tampilkan HTTP, snapshot DB sebelum/sesudah, jumlah order/payment/history/movement, hasil rollback/no-op, serta bukti konkurensi bila relevan. Satu skenario PASS tidak menutup seluruh R7.

7. **Satu irisan POS existing — R8.**  
   **Precondition:** acceptance ONLINE dan webhook disetujui, kontrak POS disahkan, dan satu skenario P diaktifkan.  
   Verifikasi atau perbaiki satu gap menggunakan T1–T4. Metode selain cash hanya dipetakan jika ditemukan.  
   **STOP — Review:** tampilkan otorisasi, key tersanitasi, kesamaan/perbedaan payload, hasil cash/retry, order/payment/history/movement, dan state pending jika existing menggunakannya. Kontrak key atau recovery belum tersedia menghasilkan HOLD.

#### Siklus diskret implementasi untuk checkpoint 2, 5, 6, dan 7

| Subcheckpoint | Precondition | Pekerjaan yang diizinkan | Acceptance checks dan STOP |
|---|---|---|---|
| T1 — Buktikan gap | Kontrak, scenario ID, expected result, dan environment disahkan | Tambah atau jalankan satu test terfokus; belum mengubah implementasi | **STOP:** command/output asli menunjukkan test gagal pada assertion perilaku yang dimaksud. Error setup/import/DB tidak membuktikan gap. Jika test lulus, tandai sebagai verifikasi dan tinjau ulang kebutuhan perubahan |
| T2 — Perubahan minimum | Bukti RED T1 direview dan perubahan diaktifkan | Ubah hanya bagian yang diperlukan untuk memenuhi kontrak; migration harus diaktifkan eksplisit | **STOP:** diff, command/output test yang sama menunjukkan GREEN; assertion tidak dilemahkan, test tidak di-skip |
| T3 — Regression | T2 direview dan gate regression sudah ditetapkan berdasarkan dependensi | Jalankan daftar test bernama dari audit serta typecheck jika gate berlaku; tidak menambah scope | **STOP:** command/output asli, exit code, termasuk `tsc --noEmit` jika diwajibkan. Kegagalan kembali menjadi gap; tidak menutup irisan |
| T4 — Acceptance irisan | Gate T3 PASS dan bukti integrasi yang diwajibkan tersedia | Susun bukti final, keputusan reviewer, dan referensi merge | **STOP:** seluruh acceptance irisan terpetakan, bukti sesuai revisi final, approval manusia tercatat, merge terbukti sebelum Done |

Regression suite harus disebutkan dengan command dan file/test ID sebelum T2. Perubahan daftar setelah kegagalan membutuhkan alasan dan keputusan reviewer; tidak boleh mengurangi gate agar hasil terlihat lulus.

#### Konsolidasi penutup wajib — R9

Konsolidasi merupakan bagian penutup **setiap** checkpoint dan subcheckpoint, bukan langkah serial setelah checkpoint 7.

Sebelum review, worker memperbarui register acceptance, bukti, gap, SHA/status, dan versi paket. Setelah review, keputusan manusia dan status merge ditambahkan sebelum usulan berikutnya.

**STOP — Acceptance penutup Z01:**

- Setiap hasil memiliki acceptance/scenario ID dan reference bukti.
- PASS, FAIL, UNCHECKED, dan HOLD dipisahkan.
- Approval merujuk versi paket yang direview.
- Perubahan setelah approval membatalkan approval untuk bagian terdampak sampai direview kembali.
- Merge memiliki SHA/reference target; pekerjaan tanpa perubahan mencatat alasan tidak relevan.
- Notes dan status tiket konsisten dengan bukti; selisih yang belum terurai dicatat sebagai HOLD.
- Hanya satu usulan checkpoint berikutnya dicatat; tidak ada aktivasi otomatis atau tenggat buatan.

## Data Models

### Model dokumenter acceptance

Model berikut adalah struktur catatan review, bukan tabel aplikasi baru.

| Field | Isi |
|---|---|
| `ticket` | Tiket existing pemilik acceptance |
| `acceptance` | Identitas dan teks asli kriteria |
| `requirementRefs` | Requirement, versi, dan reference sumber |
| `mappingStatus` | Terverifikasi atau perlu dikonfirmasi |
| `existingReferences` | Laporan, komentar, dan keputusan existing |
| `implementationReferences` | SHA, path, bagian source, schema/constraint |
| `checkpointRefs` | Checkpoint dan subcheckpoint |
| `scenarioRefs` | Scenario ID dan lokasi test |
| `evidenceScope` | Administratif, source, mock, runtime lokal, atau Sandbox nyata |
| `finding` | Terbukti atau gap |
| `status` | PASS, FAIL, UNCHECKED, atau HOLD |
| `reason` | Alasan yang ditautkan ke bukti |
| `approvalEvidence` | Identitas, mandat, timestamp, reference, versi paket, keputusan |
| `mergeEvidence` | SHA/reference merge, belum tersedia, atau tidak relevan beserta alasan |
| `gap` | Bukti atau perilaku yang belum memenuhi acceptance |
| `requiredEvidence` | Daftar artefak konkret untuk menutup gap |
| `completionCondition` | Assertion dan gate yang harus terpenuhi |
| `nextCheckpoint` | Satu usulan bersyarat |

PASS berarti acceptance terbukti pada scope yang dicatat. FAIL berarti pelanggaran diamati. UNCHECKED berarti bukti belum cukup. HOLD berarti prasyarat, aktivasi, atau keputusan belum tersedia.

### Model bukti teknis

Setiap bukti teknis mencatat:

- Command persis, output asli yang aman dibagikan, exit code, dan timestamp.
- SHA, Git status, serta identitas diff working tree jika ada.
- Scenario ID, expected result, actual result, dan acceptance terkait.
- Identitas environment tanpa credential dan klasifikasi mock atau Sandbox nyata.
- Snapshot DB sebelum/sesudah untuk order, binding pembayaran, stok, movement, dan history yang diuji.
- Untuk konkurensi: request yang bersaing, mekanisme sinkronisasi test, respons masing-masing, dan hasil akhir setelah seluruh transaksi selesai.
- Untuk TDD: bukti RED dan GREEN dari assertion yang sama beserta revisi yang diuji.

Command harus menghindari pencetakan secret sejak awal. Penyensoran ditandai dan tidak mengganti output dengan hasil rekonstruksi. Laporan historis tidak disebut sebagai hasil command sesi ini.

### Model domain existing

| Konsep | Invariant target |
|---|---|
| Order ONLINE | Total tersimpan mencakup ongkir server; satu percobaan checkout tidak menggandakan order |
| Identitas pembayaran | Satu transaction ID terikat paling banyak ke satu order |
| Token pembayaran | Retry/recovery mempertahankan identitas order dan tidak mengulang efek stok |
| Stok ONLINE | Checkout mengurangi sekali; webhook pembayaran tidak mengurangi kembali |
| Pemulihan stok | Hanya transisi pembatalan/expiry sah yang memulihkan, paling banyak sekali |
| History/movement | Ditulis hanya untuk transisi bisnis yang commit; no-op tidak menambah efek |
| POS cash | Key yang sama dan payload yang sama menghasilkan satu hasil transaksi |
| Status order | Menggunakan status existing yang dipetakan dan transisi yang disahkan |

Nama field selain yang sudah diketahui, precision nominal, representasi key, relasi, dan constraint diambil dari source. Raw SQL, jika diperlukan dan diaktifkan, menggunakan nama tabel fisik PostgreSQL.

## Error Handling

Kode HTTP di bawah adalah **kontrak target untuk disahkan pada checkpoint 3**, bukan klaim respons existing. Perbedaan source harus direkonsiliasi sebelum implementasi. Body respons menggunakan format existing yang diaudit.

| Kondisi | Respons atau penanganan target | Efek DB |
|---|---|---|
| Payload webhook malformed atau field wajib hilang | HTTP 400 | Nol mutasi |
| Signature hilang atau salah | HTTP 403 | Nol mutasi; tidak masuk transisi domain |
| Order tidak dikenal, signature sah | HTTP 404 | Nol mutasi |
| Transaction ID berbeda dari binding order atau terikat ke order lain | HTTP 409 | Nol mutasi pada kedua order |
| Status final SHIPPED dengan identitas sah | HTTP 200 dengan error domain existing, sebelum cek nominal | Nol mutasi, termasuk binding |
| Nominal tidak cocok pada order nonfinal | HTTP 400 | Nol mutasi, termasuk binding |
| Callback identik setelah pembayaran diterima | HTTP 200 no-op | Nol tambahan history, movement, atau efek stok |
| Pending/challenge datang setelah pembayaran diterima | HTTP 200 no-op | Tidak downgrade |
| Capture/settlement datang setelah expire/cancel yang sudah commit | HTTP 200 dengan error domain; catat untuk penanganan manual | Tidak membuka kembali order atau mengurangi stok |
| Expire/cancel/deny datang setelah pembayaran diterima | HTTP 200 no-op | Tidak membatalkan pembayaran atau memulihkan stok |
| Status atau nilai fraud tidak dikenal | HTTP 200 dengan error domain dan log terstruktur | Nol mutasi; tidak dianggap pembayaran sah |
| Capture dengan fraud challenge pada order eligible | HTTP 200; belum dianggap lunas | Hanya perubahan yang secara eksplisit dipetakan di kontrak |
| Capture dengan fraud deny pada order eligible | HTTP 200; pembayaran tidak diterima | Transisi penolakan dan pemulihan stok hanya jika disahkan, atomik, paling banyak sekali |
| Capture accepted atau settlement pada order eligible | HTTP 200 setelah commit | Satu transisi pembayaran diterima; stok tidak dikurangi ulang |
| Callback expire/cancel/deny pada order eligible | HTTP 200 setelah commit | Transisi penutupan dan efek terkait atomik, paling banyak sekali |
| Deadlock, lock timeout, koneksi DB gagal, atau rollback akibat kegagalan internal | HTTP 5xx | Tidak ada efek parsial; retry tetap dapat menerapkan transisi |
| Retry setelah rollback | Evaluasi ulang dari state DB yang commit | Satu efek jika masih eligible, atau no-op jika request lain sudah menerapkan |
| POS key sama, payload berbeda | HTTP 409 | Nol efek tambahan |
| POS retry setelah commit dan respons hilang | Replay hasil sukses existing | Nol efek tambahan |
| POS gagal sebelum commit | Respons gagal sesuai klasifikasi error | Seluruh efek rollback |

Fraud value yang diperbolehkan untuk setiap jenis callback, termasuk kapan field boleh tidak ada, harus menjadi allowlist eksplisit hasil audit. Tidak boleh memperlakukan nilai yang tidak dikenal sebagai accepted.

Aturan non-runtime:

| Kondisi | Penanganan |
|---|---|
| Done tanpa bukti acceptance | UNCHECKED |
| Approval atau identitas approver tidak tersedia | HOLD untuk aktivasi yang bergantung padanya |
| Notes berbeda dari commit/source | Audit ulang selisih; jangan memilih klaim tanpa bukti |
| Command belum dijalankan | UNCHECKED atau HOLD; tanpa output/exit code buatan |
| Readiness hanya berdasarkan keberhasilan Node | HOLD sampai seluruh prasyarat tiket terbukti |
| TASK-317 dipertimbangkan ulang | Tetap terinterupsi; tanpa restart otomatis |
| Ledger recovery belum selesai | TASK-232/TASK-234 HOLD; larangan operasi Git berlaku |
| Isolasi DB belum terbukti | Test mutatif HOLD |
| Prisma config belum valid | Instalasi/generate HOLD |
| Recovery checkout atau key POS belum dipetakan | Implementasi terkait HOLD |
| Test gagal akibat setup | Catat kegagalan environment; bukan bukti RED perilaku |

## Testing Strategy

Pengujian hanya berjalan pada checkpoint yang diaktifkan. Rekonsiliasi awal menggunakan laporan dan komentar; tidak menjalankan Git, audit source, atau transaksi.

### Matriks verifikasi bersyarat

| ID | Skenario | Assertion dan bukti wajib |
|---|---|---|
| A01 | Rekonsiliasi TASK-254 | Semua acceptance asli tercantum, tiap klaim memiliki reference atau gap |
| A02 | TASK-257 dan TASK-307 | Pemetaan per acceptance, approval dan merge terpisah dari status kartu |
| Q01 | TASK-317 | Tidak ada dispatch/retry otomatis; status interupsi tercatat |
| Q02 | Rantai antrean | Setiap prasyarat tiket memiliki bukti dan aktivasi asli dengan identitas/timestamp |
| Q03 | Ledger recovery | HOLD tercatat; tidak ada operasi Git yang dilarang |
| D01 | Notes dibanding Git/source | Output Git, SHA/status, kutipan source, daftar selisih |
| D02 | Kontrak checkout | Semua state recovery dipetakan ke existing dan keputusan |
| D03 | Kontrak webhook | Signature, status/fraud allowlist, respons, lock, constraint, dan efek dipetakan |
| D04 | Kontrak POS | Key, scope, payload binding, transaksi, pending/recovery dipetakan |
| E01 | Sandbox | Config memilih Sandbox tanpa membocorkan secret |
| E02 | Prisma | Config CLI, env presence, adapter, dan singleton diverifikasi |
| E03 | DB test | Identitas terisolasi dan guard salah-target terbukti sebelum mutasi |
| C01 | Ongkir dimanipulasi client | Server menolak atau menghitung ulang sesuai kontrak; total DB tetap otoritatif |
| C02 | Nominal pembayaran | Request provider memakai total DB termasuk ongkir |
| C03 | Checkout konkuren/retry | Satu order per identitas retry; satu pengurangan stok dan movement |
| C04 | Commit DB lalu token timeout | State tidak pasti tersimpan/terwakili; retry tidak menduplikasi efek |
| C05 | Token sukses lalu hasil hilang | Uji penyimpanan token gagal dan respons client hilang secara terpisah; recovery menggunakan order yang sama |
| C06 | Expiry bersamaan dengan pembayaran | Satu hasil sah; tidak ada paid order dengan stok dipulihkan akibat race |
| W01 | Signature sah, hilang, salah | Hanya signature sah mencapai domain; yang lain 403 dan nol mutasi |
| W02 | JSON/field malformed | 400 dan nol mutasi |
| W03 | Order tidak dikenal dan identitas transaksi salah | 404/409 sesuai kasus; tidak ada binding atau perubahan order |
| W04 | Nominal benar/salah dan guard SHIPPED | Nominal salah ditolak; SHIPPED berhenti sebelum cek nominal; semua efek nol |
| W05 | Duplikat berurutan | Satu transisi pembayaran; callback kedua tidak menambah history/movement |
| W06 | Callback konkuren | Capture/capture dan capture/settlement pada koneksi DB berbeda: satu binding, satu transisi pembayaran, nol pengurangan stok tambahan |
| W07 | ID sama untuk dua order | Satu binding maksimum; pihak konflik 409, tanpa efek parsial |
| W08 | Out-of-order dan downgrade | Settlement lalu pending/capture/expire; expire/cancel lalu capture/settlement; hasil sesuai tabel transisi |
| W09 | Status/fraud tidak dikenal | Tidak dianggap lunas; nol mutasi dan respons sesuai kontrak |
| W10 | Rollback dan transient failure | Fault setelah binding, setelah status, dan sebelum history/movement selesai: seluruh perubahan rollback, HTTP 5xx |
| W11 | Retry setelah rollback | Retry berhasil tepat sekali; retry lanjutan no-op; hitung seluruh efek bisnis |
| W12 | Midtrans Sandbox nyata | Callback provider dikorelasikan dengan order, respons, dan DB tanpa secret |
| P01 | Otorisasi POS | Admin diterima; tanpa sesi/non-admin 403 menurut konvensi existing; nol efek untuk penolakan |
| P02 | Cash sukses | Satu order/finalisasi, satu pencatatan cash, stok/movement/history sesuai kontrak |
| P03 | Key sama | Retry serial dan konkuren menghasilkan hasil sama; payload berbeda 409 |
| P04 | Timeout/crash | Sebelum commit nol efek; setelah commit replay tanpa duplikasi |
| P05 | Pending existing | Bila ada, uji owner, expiry, recovery, dan kondisi akhir; bila tidak ada, buktikan rollback tidak menyisakan pending |
| Z01 | Konsolidasi | Register, versi paket, approval, merge, dan gap sinkron sebelum usulan lanjutan |

Test konkurensi menggunakan DB test nyata dan sinkronisasi yang memastikan request saling tumpang tindih; dua request berurutan tidak membuktikan konkurensi. Assertion menghitung delta seluruh efek bisnis, bukan hanya stok. Jumlah history dan movement yang diharapkan harus ditetapkan per transisi pada checkpoint 3.

Untuk test Prisma/PostgreSQL yang membutuhkan pengaturan waktu, gunakan pendekatan yang tidak membekukan driver DB; pola proyek menggunakan spy pada `Date.now`. Test expiry tetap harus membuktikan perilaku waktu dan kondisi race yang dimaksud.

Unit dan integration test existing dipilih berdasarkan gap dan dependensi yang tercatat. Mock membuktikan kondisi simulasi; mock tidak membuktikan integrasi Midtrans Sandbox nyata. Bukti W12 tetap UNCHECKED sampai transaksi provider nyata diuji pada scope yang diaktifkan.

Jika E2E diperlukan, gunakan **hanya E2E Sokudo**. Tidak menambahkan framework browser lain. Bukti historis selalu mencatat waktu, revisi, dan cakupannya.

Command gate diambil dari konfigurasi repo yang telah diaudit. Jika typecheck diwajibkan, tampilkan command/output asli `tsc --noEmit` dan exit code. Klaim “beres” tanpa command/output asli untuk gate teknis tidak diterima.

Setiap paket review memisahkan:

- **PASS:** acceptance terbukti pada scope bukti yang diwajibkan.
- **FAIL:** actual result melanggar assertion yang disahkan.
- **UNCHECKED:** pemeriksaan belum dijalankan atau bukti belum cukup.
- **HOLD:** prasyarat, aktivasi, kontrak, atau keputusan belum tersedia.

PASS teknis tidak menggantikan approval manusia dan merge. Checkpoint berikutnya tetap bersyarat sampai konsolidasi penutup lengkap dan aktivasi tercatat. Tidak ada klaim kesiapan Production.