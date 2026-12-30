# Design Document

## Overview

Desain ini menetapkan prosedur audit read-only pembayaran ONLINE dan POS Fhreiz Fragrance. Hasil tahap pertama berupa laporan bukti di chat dan kandidat pekerjaan berprioritas, lalu berhenti untuk review pengguna. Desain ini tidak memberikan izin implementasi, menjalankan worker, atau mengeksekusi pengujian yang mengubah lingkungan.

Audit mencocokkan baseline repository, implementasi aktual, test existing, dan bukti pemeriksaan terdahulu. Catatan historis, knowledge base, semantic search, dan nomor baris awal hanya digunakan untuk menemukan sumber. Kesimpulan harus merujuk file aktual atau output pemeriksaan yang dapat ditelusuri.

Cakupan meliputi:

- Guard, idempotency, token, otorisasi, total pembayaran, dan UI ONLINE.
- Signature, atomicity, idempotency, status final, dan kepemilikan perubahan stok pada webhook.
- Pembayaran POS, polling, cleanup, retry, dan fasilitas recovery pending existing.
- Bukti unit, integration, lint, build, TypeScript, UI, dan Midtrans sandbox.
- Asumsi cash ONLINE pada E2E lama.

Tidak ada perubahan source, schema, konfigurasi, data, ataupun artefak. P1/P1b/P2 tidak diulang. Cleanup dead code ONLINE manual, template email lama, struk WhatsApp, migrasi, dan fitur baru berada di luar scope.

Dokumen ini merancang audit; tidak menyatakan bahwa kondisi repository, lokasi implementasi selain petunjuk yang diberikan, atau keberhasilan runtime telah diverifikasi.

## Architecture

Audit menggunakan alur pengumpulan bukti, penelusuran implementasi, penilaian cakupan, dan pelaporan. Komponen berikut merupakan pembagian kegiatan auditor, bukan modul aplikasi baru.

```mermaid
flowchart TD
    A["Baseline Git awal"] --> B["Inventaris bukti existing"]
    B --> C["Penelusuran file aktual"]
    C --> D["ONLINE"]
    C --> E["Webhook"]
    C --> F["POS"]
    C --> G["TypeScript dan E2E lama"]
    D --> H["Matriks bukti"]
    E --> H
    F --> H
    G --> H
    H --> I["Baseline Git akhir"]
    I --> J["Laporan dan rekomendasi"]
    J --> K["Berhenti untuk review"]
```

Setiap kesimpulan dipetakan ke acceptance criteria yang relevan. Bukti source menjelaskan perilaku implementasi; bukti eksekusi menjelaskan hasil pada commit, waktu, dan lingkungan tertentu. Keduanya tidak saling menggantikan.

### Batas operasi

| Operasi | Perlakuan |
|---|---|
| Membaca source, schema, test, dan konfigurasi non-secret | Diizinkan |
| Membaca metadata Git, status, dan diff aktual | Diizinkan dengan penyaringan konten sensitif |
| Membaca hasil pemeriksaan existing | Diizinkan jika tidak membuka atau mencetak secret |
| Membaca artefak generated `.next` existing | Diizinkan secara terarah tanpa regenerasi |
| Query database | Bersyarat: akses tersedia dan query telah dipastikan aman serta read-only |
| Semantic search | Petunjuk penelusuran; wajib dikonfirmasi melalui file asli |
| Test, lint, build, atau TypeScript baru yang berpotensi menulis | Dicatat untuk tahap berikutnya; tidak dijalankan |
| Instalasi, migrasi, worker, dev server, browser, transaksi sandbox | Dilarang |
| Edit, commit, branch, worktree, staging, restore, penghapusan cache | Dilarang |
| Membuka isi `.env` atau mencetak secret | Dilarang |

Tidak tersedianya koneksi database yang aman tidak diatasi dengan membuka `.env`. Audit melanjutkan pemeriksaan file dan mencatat keterbatasan data aktual.

### Baseline dan atribusi perubahan

Status awal dan akhir menggunakan perintah yang sama:

```bash
git --no-optional-locks status --porcelain=v1 --untracked-files=all
```

Auditor merekam command, output, dan exit code. HEAD serta log relevan dicatat sebagai konteks versi. Inventaris diff mencakup perubahan staged, unstaged, dan path untracked. Pembacaan isi diff dilakukan hanya pada path yang telah diperiksa aman; hindari pencetakan diff seluruh repository yang dapat memuat secret.

Perubahan pengguna dicatat beserta relevansinya tanpa disentuh. Status akhir dibandingkan dengan output awal secara persis. Kesamaan status merupakan bukti perbandingan status Git, bukan bukti bahwa seluruh filesystem atau database tidak berubah.

Apabila status berbeda, laporan menyajikan perbedaannya dan keterbatasan atribusi. Auditor tidak melakukan pemulihan otomatis. HEAD akhir juga dicatat apabila diperlukan untuk mendeteksi perubahan baseline selama audit.

### Akses database opsional

Query database hanya digunakan apabila informasi aktual diperlukan, khususnya jumlah dan kondisi agregat order manual lama. Sebelum dijalankan:

1. Identifikasi model, pemetaan tabel, dan predikat order manual lama melalui schema serta implementasi aktual.
2. Pastikan koneksi tersedia tanpa membaca atau mengungkap secret.
3. Gunakan transaksi read-only, query agregat terbatas, dan batas waktu.
4. Hindari fungsi yang berpotensi memiliki efek samping, locking row, atau pengambilan data pribadi yang tidak diperlukan.
5. Catat query non-secret, konteks lingkungan, waktu, output aman, dan hasil eksekusi.

Angka historis “dua order” tidak digunakan sebagai jumlah saat ini. Jika langkah tersebut tidak dapat dipenuhi, jumlah dan kondisi aktual dinyatakan belum diverifikasi.

## Components and Interfaces

### 1. Pencatat baseline dan bukti historis

**Masukan:** metadata Git, diff aman, laporan terdahulu, dan artefak pemeriksaan existing.

**Keluaran:** baseline aktual, daftar perubahan pengguna, serta inventaris pemeriksaan berikut:

| Kolom | Isi |
|---|---|
| Jenis | Unit, integration, lint, build, atau TypeScript |
| Asal | Laporan atau artefak existing; pemeriksaan read-only baru jika ada |
| Command | Command asli, atau belum tersedia |
| Output | Output asli yang tersedia dan aman |
| Exit code | Nilai asli, atau belum tersedia |
| Konteks | Commit, waktu, dan lingkungan yang diketahui |
| Kesesuaian baseline | Cocok, berbeda, atau tidak dapat dipetakan |
| Keterbatasan | Bagian bukti yang hilang atau tidak relevan dengan baseline aktual |

Tidak ada command, output, exit code, atau konteks versi yang direkonstruksi. Bukti historis tidak diberi label keberhasilan source saat ini.

Referensi P1/P1b/P2 dicatat dengan cakupan terdahulu dan perbedaan relevan yang ditemukan, tanpa mengeksekusi ulang pekerjaannya.

### 2. Penelusur pembayaran ONLINE

Titik awal wajib:

- `src/app/api/orders/route.ts`, dengan petunjuk awal sekitar baris 144–190.
- `tests/integration/orders-online-payment-guard.test.ts`, dengan petunjuk awal sekitar baris 36–64.

Auditor membaca file aktual dan mencatat lokasi guard serta assertion saat ini. Nomor baris petunjuk tidak disalin sebagai bukti tanpa verifikasi.

Penelusuran diperluas ke schema, service, helper create-order, route token, akses order, perhitungan ongkir, dan komponen UI yang benar-benar digunakan.

| Skenario | Pemeriksaan |
|---|---|
| Metode non-Midtrans | Penolakan `cash`, `bank_transfer`, dan `qris`; posisi guard sebelum mutasi |
| Key Midtrans kosong | Kontrak 503 dan bukti tidak ada order, perubahan stok, atau record idempotency yatim |
| Key idempotency dan payload sama | Kontrak respons, identitas order yang digunakan ulang, dan pencegahan mutasi berulang |
| Key sama dan payload berbeda | Kontrak penolakan serta bukti order dan stok tidak berubah |
| Token gagal setelah order terbentuk | Identitas order yang dipertahankan dan jalur retry |
| Akses order dan token | Autentikasi, kepemilikan, peran, dan assertion akses tanpa hak |
| Total pembayaran | Perhitungan server-side, ongkir, total tersimpan, dan nilai yang dikirim ke Midtrans |
| UI ONLINE | Loading, sukses, pending, gagal, retry, dan fallback manual lama |
| Order manual lama | Jalur tampilan, akses, tindakan tersedia, dan data aktual jika dapat diverifikasi |

Urutan validasi metode, konfigurasi Midtrans, idempotency, dan mutasi diturunkan dari source. Desain audit tidak menetapkan urutan implementasi yang belum dibaca.

Untuk setiap jalur gagal, auditor menelusuri seluruh operasi sebelumnya yang mungkin menulis database. Assertion status HTTP saja tidak cukup membuktikan tidak adanya efek samping.

Pemetaan UI membedakan status lokal komponen, status order tersimpan, dan status pembayaran eksternal. Callback UI sukses tidak otomatis dianggap bukti penyelesaian pembayaran di server.

### 3. Penelusur webhook

**Masukan:** route webhook aktual, helper signature, service transisi order, operasi stok, schema, dan test existing.

**Keluaran:** peta kontrak webhook dan cakupan bukti:

- Validasi signature dan penanganan payload tidak valid.
- Pemetaan transaction ID ke identitas transaksi pembayaran.
- Batas transaksi database dan seluruh write dalam capture atau settlement.
- Perilaku duplicate delivery, transaction ID berbeda, dan concurrent delivery.
- Pengurangan stok oleh checkout serta tidak adanya pengurangan ulang oleh webhook.
- Penanganan kegagalan transient dengan respons 5xx.
- Status yang diperlakukan final oleh implementasi aktual.
- Posisi guard status final sebelum validasi `gross_amount`, kontrak respons, dan tidak adanya mutasi.
- Pembandingan `gross_amount` dengan total database termasuk ongkir server-side.

Test duplicate berurutan tidak dilabeli sebagai bukti concurrency. Keberadaan transaksi pada source juga tidak otomatis membuktikan atomicity semua write; auditor harus menelusuri pemanggilan dan penggunaan client transaksi.

Setiap transisi yang ditemukan dicatat sebagai:

| Status asal | Notifikasi | Guard | Status tujuan | Write dalam transaksi | Respons | Bukti |
|---|---|---|---|---|---|---|

Nilai tabel diisi dari source aktual, bukan dari asumsi daftar status.

### 4. Penelusur POS dan recovery pending

Auditor menemukan lokasi aktual CheckoutForm POS, lalu mengikuti helper create-order sampai permintaan token. Alur cash, transfer manual, dan Midtrans dipetakan secara terpisah.

Pemeriksaan meliputi:

- Status order dan pembayaran setelah setiap metode diproses.
- Tombol **Tandai Lunas**, endpoint admin yang dipanggil, otorisasi, status asal yang diterima, dan perubahan yang dihasilkan.
- Guard route sensitif sesuai pola existing, termasuk autentikasi, same-origin, dan rate limit apabila relevan.
- Jumlah percobaan polling, interval, kondisi penghentian, dan cleanup timer.
- Petunjuk 24 percobaan dengan interval 5 detik serta expiry server 2 jam, masing-masing diverifikasi pada file aktual.
- Pembatalan, kegagalan token, retry, dan kemungkinan penggunaan ulang order pending.
- Perilaku setelah refresh atau tab ditutup.
- Kemampuan menemukan dan melanjutkan order melalui fasilitas existing, termasuk `admin/orders`.

Polling berhenti tidak disamakan dengan order kedaluwarsa. Durasi aktual dapat dipengaruhi waktu permintaan, percobaan awal, dan kondisi penghentian; angka nominal hanya disimpulkan setelah pola polling dibaca.

Rekomendasi recovery baru harus menyebut kemampuan existing terlebih dahulu dan menunjukkan gap yang terbukti.

### 5. Penelusur TypeScript dan E2E lama

Jika bukti TypeScript menunjukkan exit code nonzero, seluruh diagnostik error yang tersedia dicantumkan. Jika output tidak lengkap, ketidaklengkapannya disebutkan.

Untuk error terkait generated `.next`, auditor membaca:

- File generated yang disebut diagnostik, jika masih tersedia.
- `tsconfig` aktual, `include`, `types`, dan konfigurasi yang diwarisi.
- Source yang dirujuk generated file.
- Hubungan commit dan waktu artefak dengan baseline saat ini.

Tidak ada penghapusan cache, regenerasi tipe, ataupun eksekusi TypeScript yang berpotensi menulis artefak. Jika bukti hanya mendukung kemungkinan artefak usang, hal itu dilabeli dugaan.

Inventaris E2E lama mencatat `path:baris`, asumsi cash ONLINE, skenario terdampak, dan bukti eksekusi existing. Test browser tidak dijalankan atau diubah.

Pengujian UI lanjutan direkomendasikan melalui **Sokudo e2e**. Tidak ada usulan pembuatan atau eksekusi Playwright, Puppeteer, Cypress, maupun Selenium.

### 6. Penyusun laporan

Laporan tahap pertama disampaikan di chat dengan urutan:

1. Baseline Git dan perbandingan status awal/akhir.
2. Inventaris pemeriksaan historis dan pemeriksaan read-only baru.
3. Diagnostik TypeScript yang tersedia.
4. Matriks skenario ONLINE, webhook, POS, dan E2E lama.
5. Keterbatasan bukti dan blocker lingkungan.
6. Kandidat pekerjaan berprioritas.
7. Status kelengkapan dan titik berhenti untuk review.

## Data Models

Tidak ada model database baru atau perubahan schema. Model berikut merupakan struktur informasi laporan.

### EvidenceRecord

| Field | Makna |
|---|---|
| `id` | Identitas bukti dalam laporan |
| `requirementRefs` | Acceptance criteria yang didukung |
| `origin` | File aktual, pemeriksaan read-only baru, atau bukti historis |
| `category` | Source assertion, helper, integration, UI, atau sandbox |
| `locator` | `path:baris` aktual atau lokasi artefak |
| `versionContext` | Commit, waktu, dan lingkungan yang diketahui |
| `command`, `output`, `exitCode` | Nilai asli jika tersedia; selain itu belum tersedia |
| `executionStatus` | Tidak dijalankan, bukti eksekusi tersedia, atau belum diketahui |
| `integrationMode` | Mock, sandbox sungguhan, tidak relevan, atau belum diketahui |
| `limitations` | Batas cakupan, output terpotong, baseline berbeda, atau redaksi |

Kategori bukti tidak menunjukkan keberhasilan dengan sendirinya. Bukti integration dengan mock tetap merupakan verifikasi aplikasi dengan mock, bukan sandbox sungguhan.

### ScenarioAssessment

| Field | Makna |
|---|---|
| `scenario` | Perilaku yang diperiksa |
| `implementationRefs` | File implementasi dan baris aktual |
| `existingTests` | Lokasi test, assertion, dan bukti eksekusi secara terpisah |
| `evidenceIds` | Bukti pendukung |
| `findingStatus` | Terbukti, dugaan, atau belum diperiksa |
| `verificationGap` | Bagian yang belum diverifikasi dan alasannya |
| `issueType` | Bug produk, blocker lingkungan, gap bukti, atau belum ditentukan |
| `impactPriority` | Dampak dan alasan urutan rekomendasi |

Matriks laporan memakai kolom wajib:

| Skenario | File implementasi `path:baris` | Test existing | Kualitas bukti | Gap | Dampak/prioritas |
|---|---|---|---|---|---|

“Terbukti” selalu dibatasi oleh objek klaim. Contohnya, keberadaan guard dapat terbukti melalui source, sedangkan keberhasilan guard saat runtime tetap belum diverifikasi.

### FollowUpCandidate

Setiap kandidat mencatat temuan pemicu, dampak, verifikasi yang dibutuhkan, prasyarat lingkungan, dependensi, dan status **menunggu kesepakatan pengguna**.

Urutan rekomendasi:

1. Penyelesaian penyebab error TypeScript dan celah uji penting dalam scope baru.
2. Pembuktian perjalanan ONLINE melalui Sokudo e2e, termasuk retry tanpa order ganda, key belum tersedia, dan order lama.
3. Recovery pending POS setelah verifikasi ONLINE, hanya jika gap terbukti.
4. Pekerjaan di luar scope dicatat terpisah tanpa dimasukkan sebagai kelanjutan otomatis.

## Error Handling

| Kondisi | Penanganan audit |
|---|---|
| File atau lokasi petunjuk tidak sesuai | Cari lokasi aktual melalui pembacaan repository dan catat perbedaannya |
| Laporan lama tidak tersedia | Nyatakan keterbatasan; jangan menyamakan baseline |
| Command, output, atau exit code hilang | Tandai unsur yang tidak tersedia tanpa rekonstruksi |
| TypeScript nonzero | Cantumkan seluruh diagnostik tersedia; jangan menyebut semua hijau |
| Generated file hilang atau berbeda | Catat keterbatasan penelusuran sebab-akibat |
| Pemeriksaan berpotensi menulis | Jangan jalankan; catat alasan, dampak, dan verifikasi berikutnya |
| Database tidak tersedia | Jumlah dan kondisi data aktual tetap belum diverifikasi |
| Akun atau key sandbox belum dikonfirmasi | Catat blocker lingkungan, bukan bug produk |
| Test hanya memakai mock | Batasi klaim pada verifikasi aplikasi dengan mock |
| Test hanya memeriksa respons | Catat gap assertion efek samping |
| Status Git berubah | Laporkan perbedaan dan keterbatasan atribusi tanpa restore |
| Sumber bukti berpotensi memuat secret | Hindari pembacaan luas; gunakan bagian aman atau tandai bukti tidak dapat ditampilkan |

Output asli tidak dicetak apabila mengandung secret. Jika kutipan aman dapat disediakan, bagian yang dihilangkan diberi penanda redaksi tanpa menampilkan nilainya. Laporan menyatakan bahwa kutipan tersebut tidak utuh; redaksi tidak boleh mengubah makna diagnostik.

Ketidaktersediaan bukti tidak disimpulkan sebagai keberhasilan maupun kegagalan produk.

## Testing Strategy

Tahap ini menguji kelengkapan dan ketepatan laporan melalui pemeriksaan read-only, bukan menjalankan suite aplikasi.

### Verifikasi cakupan

Untuk setiap skenario, auditor memisahkan:

1. Keberadaan implementasi.
2. Perilaku yang dapat disimpulkan dari source.
3. Keberadaan test.
4. Assertion yang benar-benar diperiksa test.
5. Bukti eksekusi dan konteks baseline.
6. Hal yang masih memerlukan verifikasi runtime.

Cakupan minimum:

| Area | Skenario wajib |
|---|---|
| ONLINE | Metode ditolak, key kosong, idempotency sama/berbeda, retry token, otorisasi, total termasuk ongkir, status UI, order manual lama |
| Webhook | Signature, transaction ID, atomicity, duplicate, concurrency, stok, transient 5xx, status final, gross amount |
| POS | Cash, transfer manual, Midtrans, Tandai Lunas, polling, expiry, cleanup, retry, refresh, tutup tab, recovery existing |
| TypeScript | Bukti eksekusi, seluruh diagnostik tersedia, generated file, konfigurasi diwarisi, batas kesimpulan sebab-akibat |
| E2E lama | Asumsi cash ONLINE, lokasi, skenario terdampak, bukti historis |
| Integrasi | Pemisahan mock dan sandbox sungguhan beserta prasyarat yang belum tersedia |

Bukti sandbox existing harus menyertakan asal dan konteks aman. Transaksi sandbox baru memerlukan akun, key, dan izin jaringan pada scope berikutnya; tahap audit tidak membuat transaksi tersebut.

### Pemeriksaan konsistensi laporan

Sebelum disampaikan, laporan diperiksa terhadap aturan berikut:

- Semua klaim berbasis file memiliki `path:baris` aktual.
- Pemeriksaan yang dijalankan memiliki command, output aman, dan exit code.
- Bukti historis tidak dipresentasikan sebagai pemeriksaan baru.
- Keberadaan test tidak dipresentasikan sebagai hasil lulus.
- Dugaan akar masalah dibedakan dari sebab yang terbukti.
- Blocker lingkungan dibedakan dari bug produk.
- Semua rekomendasi terhubung dengan temuan atau gap bukti.
- Tidak ada pekerjaan P1/P1b/P2 yang diulang.
- Tidak ada tindakan terlarang yang dijalankan.

### Kriteria selesai dan titik berhenti

```mermaid
flowchart TD
    A["Laporan diperiksa"] --> B{"Semua skenario tercatat"}
    B -- "Belum" --> C["Lengkapi bukti atau alasan"]
    C --> B
    B -- "Ya" --> D{"Bukti wajib tersedia dan status identik"}
    D -- "Ya" --> E["Laporkan pemenuhan kriteria"]
    D -- "Tidak" --> F["Laporkan keterbatasan penyelesaian"]
    E --> G["Sampaikan kandidat prioritas"]
    F --> G
    G --> H["Berhenti untuk review"]
```

Setiap skenario harus memiliki bukti atau status belum diverifikasi beserta alasannya. Kepatuhan read-only dilaporkan berdasarkan tindakan yang dilakukan dan perbandingan output status Git.

Jika bukti wajib tidak tersedia atau status Git berbeda, laporan tetap disampaikan dengan keterbatasan eksplisit, tetapi tidak mengklaim seluruh kriteria selesai terpenuhi.

Setelah laporan dan rekomendasi disampaikan, auditor berhenti. Implementasi, worker, pengujian mutatif, dan kandidat pekerjaan berikutnya hanya dapat dimulai setelah scope lanjutan disepakati pengguna.