# Requirements Document

## Introduction

Dokumen ini menetapkan persyaratan audit kecil pembayaran ONLINE dan POS Fhreiz Fragrance berdasarkan arahan Neiru. Tahap pertama hanya menghasilkan laporan bukti read-only di chat dan rekomendasi prioritas, kemudian berhenti untuk review pengguna.

Audit memverifikasi kondisi repository aktual, bukti pemeriksaan terdahulu, serta alur pembayaran melalui file implementasi dan test existing. Catatan historis dan hasil semantic search merupakan petunjuk penelusuran, bukan bukti kondisi saat ini. Audit tidak mengulang P1/P1b/P2 dan tidak memberikan izin implementasi lanjutan.

## Assumptions

- Permintaan plan berdasarkan masukan Neiru ditafsirkan sebagai rencana audit verifikasi pembayaran terlebih dahulu, bukan izin implementasi fitur atau menjalankan worker.
- Catatan hasil sesi sebelumnya merupakan petunjuk yang wajib diverifikasi, bukan bukti kondisi repo atau database saat ini.
- Perbaikan dan pengembangan lanjutan menunggu review hasil audit; akun/key Midtrans sandbox belum diasumsikan tersedia.

### Requirement 1

**User Story:** As a pengguna, I want audit dibatasi pada pemeriksaan read-only, so that kondisi repository, data, dan lingkungan tetap terjaga.

#### Acceptance Criteria

1. WHEN audit dimulai THEN auditor SHALL membatasi aktivitas pada pembacaan file, metadata Git, bukti pemeriksaan existing, dan query database yang telah dipastikan aman serta read-only apabila akses tersedia.
2. WHILE audit berlangsung THEN auditor SHALL tidak menjalankan implementasi, worker, commit, pembuatan branch/worktree, migrasi, instalasi, pengubahan data, penghapusan cache, dev server, atau browser.
3. WHILE audit berlangsung THEN auditor SHALL tidak membuka isi `.env` atau mencetak secret dari file, konfigurasi, log, maupun output pemeriksaan.
4. IF pemeriksaan baru berpotensi menulis artefak atau memutasi database THEN auditor SHALL mencatatnya sebagai kebutuhan verifikasi tahap berikutnya tanpa menjalankannya.
5. WHEN temuan bersinggungan dengan P1/P1b/P2 THEN auditor SHALL menggunakan bukti terdahulu sebagai referensi dan mencatat perbedaan relevan tanpa mengulang pekerjaan tersebut.

### Requirement 2

**User Story:** As a reviewer, I want baseline repository dicocokkan dengan laporan sebelumnya, so that kesimpulan audit memiliki konteks versi yang jelas.

#### Acceptance Criteria

1. WHEN audit dimulai THEN auditor SHALL merekam HEAD, log relevan, status working tree, dan diff aktual melalui operasi read-only.
2. WHEN laporan sebelumnya tersedia THEN auditor SHALL mencocokkan commit, perubahan file, dan cakupan pemeriksaannya dengan baseline aktual.
3. IF laporan sebelumnya tidak tersedia atau tidak dapat dipetakan ke commit tertentu THEN auditor SHALL mencatat keterbatasan tersebut tanpa mengasumsikan kesetaraan baseline.
4. WHEN perubahan pengguna ditemukan THEN auditor SHALL mencatat path dan relevansinya terhadap audit tanpa mengubah, memulihkan, men-stage, atau membuang perubahan tersebut.
5. WHEN audit berakhir THEN auditor SHALL membandingkan output `git status` sebelum dan sesudah menggunakan perintah yang sama serta melaporkan apakah keduanya identik.
6. IF status sebelum dan sesudah berbeda THEN auditor SHALL melaporkan perbedaan dan keterbatasan atribusinya tanpa melakukan pemulihan otomatis atau mengklaim kondisi identik.

### Requirement 3

**User Story:** As a reviewer, I want petunjuk awal diverifikasi melalui file asli, so that laporan tidak bergantung pada semantic search atau ingatan.

#### Acceptance Criteria

1. WHEN menelusuri guard pembayaran ONLINE THEN auditor SHALL membaca `src/app/api/orders/route.ts`, khususnya petunjuk awal sekitar baris 144–190, dan melaporkan lokasi aktual penolakan metode non-Midtrans, idempotency, serta guard konfigurasi Midtrans.
2. WHEN menelusuri test metode ONLINE THEN auditor SHALL membaca `tests/integration/orders-online-payment-guard.test.ts`, khususnya petunjuk awal sekitar baris 36–64, dan mengidentifikasi assertion aktual untuk `cash`, `bank_transfer`, serta `qris`.
3. WHEN menelusuri CheckoutForm POS THEN auditor SHALL menemukan file aktual dan memetakan pemanggilan helper create-order hingga permintaan token.
4. WHEN menarik kesimpulan alur pembayaran THEN auditor SHALL membaca schema, service, route, helper, dan test relevan yang menjadi dependensi alur tersebut.
5. IF lokasi atau perilaku aktual berbeda dari petunjuk awal THEN auditor SHALL memakai bukti file aktual dan mencatat perbedaannya.

### Requirement 4

**User Story:** As a pengguna, I want inventaris baseline pemeriksaan yang jujur, so that kegagalan TypeScript dan keterbatasan bukti tidak tertutup oleh hasil historis.

#### Acceptance Criteria

1. WHEN menyusun baseline pemeriksaan THEN auditor SHALL menginventarisasi bukti unit, integration, lint, build, dan TypeScript beserta command, output asli yang tersedia, exit code, serta kaitannya dengan commit atau waktu pemeriksaan.
2. IF command, output, exit code, atau konteks versi tidak tersedia THEN auditor SHALL menandai unsur tersebut belum tersedia tanpa merekonstruksi hasil sebagai bukti asli.
3. IF pemeriksaan TypeScript memiliki exit code nonzero THEN auditor SHALL mencantumkan seluruh diagnostik error yang tersedia tanpa menyebut baseline “semua hijau”.
4. WHEN error mengarah ke generated `.next` THEN auditor SHALL menelusuri file generated terkait, konfigurasi `include`/`types`, konfigurasi TypeScript yang diwarisi, dan source yang dirujuk tanpa menghapus cache atau meregenerasi artefak.
5. IF hubungan sebab-akibat error TypeScript belum dapat dibuktikan dari bukti read-only THEN auditor SHALL mencatat hipotesis, bukti pendukung, dan verifikasi lanjutan yang dibutuhkan tanpa menyatakan akar masalah telah terbukti.
6. WHEN melaporkan pemeriksaan historis THEN auditor SHALL membedakannya dari pemeriksaan baru dan tidak menganggapnya bukti keberhasilan source atau runtime saat ini.

### Requirement 5

**User Story:** As a pembeli ONLINE, I want pembuatan order memiliki guard pembayaran dan idempotency yang benar, so that kegagalan konfigurasi atau retry tidak menghasilkan order maupun perubahan stok yang tidak semestinya.

#### Acceptance Criteria

1. WHEN mengaudit pembuatan order ONLINE THEN auditor SHALL memeriksa bahwa hanya metode Midtrans yang diterima dan penolakan metode lain terjadi sebelum mutasi.
2. WHEN konfigurasi key Midtrans kosong THEN auditor SHALL menelusuri bukti respons 503 dan memastikan cakupan bukti mencakup tidak terbentuknya order, perubahan stok, maupun record idempotency yatim.
3. WHEN memeriksa urutan guard THEN auditor SHALL memetakan validasi metode, konfigurasi Midtrans, idempotency, dan mutasi berdasarkan kode aktual.
4. WHEN key idempotency digunakan kembali dengan payload sama THEN auditor SHALL memeriksa kontrak respons dan bukti bahwa order yang sama digunakan tanpa mutasi berulang.
5. WHEN key idempotency digunakan kembali dengan payload berbeda THEN auditor SHALL memeriksa kontrak penolakan dan bukti bahwa order maupun stok tidak berubah.
6. IF test hanya membuktikan respons tanpa memeriksa efek samping THEN auditor SHALL mencatat keterbatasan tersebut sebagai gap bukti.

### Requirement 6

**User Story:** As a pembeli ONLINE, I want alur token, akses order, total pembayaran, dan status UI diperiksa, so that perjalanan pembayaran dapat dinilai secara menyeluruh.

#### Acceptance Criteria

1. WHEN order berhasil dibuat tetapi permintaan token gagal THEN auditor SHALL menelusuri mekanisme retry dan bukti bahwa retry menggunakan order yang sama.
2. WHEN memeriksa akses order dan token THEN auditor SHALL memetakan autentikasi, otorisasi kepemilikan atau peran, serta test akses tanpa hak.
3. WHEN memeriksa total pembayaran THEN auditor SHALL menelusuri perhitungan server-side termasuk ongkir dan memastikan nilai kalkulasi dari client tidak menjadi dasar tepercaya untuk commit atau pembayaran.
4. WHEN menelusuri UI ONLINE THEN auditor SHALL memetakan status loading, sukses, pending, gagal, retry, dan fallback order manual lama berdasarkan source serta hasil UI existing yang tersedia.
5. WHEN menilai fallback order manual lama THEN auditor SHALL memeriksa jalur tampilan, akses, dan tindakan yang tersedia tanpa mengubah order tersebut.
6. IF jumlah order manual lama perlu dinyatakan THEN auditor SHALL menggunakan query baru yang aman dan read-only, bukan mengulang klaim bahwa jumlahnya masih dua.
7. IF akses database tidak tersedia THEN auditor SHALL menandai jumlah dan kondisi aktual order lama sebagai belum diverifikasi.

### Requirement 7

**User Story:** As a pengelola pembayaran, I want kontrak webhook diverifikasi melalui kode dan test existing, so that risiko perubahan status maupun stok yang salah dapat diidentifikasi.

#### Acceptance Criteria

1. WHEN mengaudit webhook THEN auditor SHALL memetakan validasi signature dan penggunaan transaction ID sebagai identitas transaksi pembayaran.
2. WHEN menelusuri capture atau settlement THEN auditor SHALL memeriksa atomicity perubahan database dan idempotency terhadap duplicate maupun concurrent delivery.
3. WHEN menelusuri perubahan stok THEN auditor SHALL memeriksa bahwa pengurangan stok dimiliki checkout dan webhook tidak menguranginya kembali.
4. WHEN terjadi kegagalan transient dalam alur webhook THEN auditor SHALL memeriksa kontrak respons 5xx agar kegagalan tidak tertelan sebagai respons 200.
5. WHEN order berada pada status final THEN auditor SHALL memeriksa guard sebelum validasi `gross_amount`, respons yang ditetapkan, serta tidak adanya mutasi status atau stok.
6. WHEN memeriksa `gross_amount` THEN auditor SHALL mencocokkannya dengan total order database termasuk ongkir server-side.
7. WHEN melaporkan kontrak webhook THEN auditor SHALL membedakan assertion source, test helper, test integration, dan bukti concurrency yang benar-benar tersedia.

### Requirement 8

**User Story:** As a kasir atau admin, I want alur pembayaran POS dan recovery pending diperiksa, so that kebutuhan perbaikan didasarkan pada gap yang terbukti.

#### Acceptance Criteria

1. WHEN mengaudit POS THEN auditor SHALL memetakan alur cash, transfer manual, dan Midtrans dari pembuatan order hingga status pembayaran.
2. WHEN memeriksa tombol Tandai Lunas THEN auditor SHALL menelusuri endpoint admin yang dipanggil, otorisasi, status asal yang diizinkan, dan perubahan status yang dihasilkan.
3. WHEN memeriksa polling THEN auditor SHALL memverifikasi petunjuk 24 percobaan dengan interval 5 detik serta expiry server 2 jam melalui kode aktual.
4. WHEN durasi polling berbeda dari expiry server THEN auditor SHALL menjelaskan dampaknya terhadap status UI dan tindakan kasir tanpa mengasumsikan polling berhenti berarti order kedaluwarsa.
5. WHEN menelusuri kegagalan, pembatalan, atau retry POS THEN auditor SHALL memeriksa cleanup dan kemungkinan penggunaan ulang order pending.
6. WHEN pengguna melakukan refresh atau menutup tab THEN auditor SHALL menelusuri kemampuan menemukan dan melanjutkan order pending melalui fasilitas existing, termasuk admin/orders.
7. IF fasilitas existing sudah memenuhi kebutuhan recovery THEN auditor SHALL mencatat fasilitas tersebut sebelum mempertimbangkan rekomendasi fitur baru.
8. IF gap recovery pending belum terbukti THEN auditor SHALL tidak menyajikan pengembangan recovery sebagai pekerjaan wajib.

### Requirement 9

**User Story:** As a reviewer, I want matriks bukti per skenario, so that kekuatan bukti, gap, dan prioritas dapat dibandingkan.

#### Acceptance Criteria

1. WHEN menyusun laporan THEN auditor SHALL menyediakan matriks dengan kolom skenario, file implementasi `path:baris`, test existing, kualitas bukti, gap, serta dampak/prioritas.
2. WHEN mengklasifikasikan kualitas bukti THEN auditor SHALL menggunakan kategori source assertion, helper, integration, UI, atau sandbox sesuai bukti yang tersedia.
3. WHEN mencantumkan test existing THEN auditor SHALL membedakan keberadaan test, cakupan assertion, dan bukti eksekusinya.
4. IF sebuah skenario tidak memiliki test atau bukti eksekusi THEN auditor SHALL menandainya secara eksplisit tanpa menganggap pembacaan source setara dengan keberhasilan runtime.
5. WHEN menetapkan prioritas THEN auditor SHALL menjelaskan dampak terhadap pembayaran, konsistensi order/stok, akses data, atau kemampuan pengguna menyelesaikan transaksi.

### Requirement 10

**User Story:** As a pengelola pengujian, I want asumsi E2E lama dan kebutuhan UI lanjutan dipetakan, so that validasi berikutnya menggunakan alur serta alat yang disepakati.

#### Acceptance Criteria

1. WHEN mengaudit E2E lama THEN auditor SHALL menginventarisasi asumsi cash ONLINE yang masih tersisa beserta `path:baris` dan skenario yang terdampak.
2. WHILE menginventarisasi E2E THEN auditor SHALL tidak menghapus, mengubah, atau menjalankan test browser maupun memasang framework browser.
3. WHEN menilai bukti UI pada tahap audit THEN auditor SHALL hanya memetakan flow dan hasil pemeriksaan yang sudah tersedia.
4. WHEN merekomendasikan pengujian UI lanjutan THEN auditor SHALL menetapkan Sokudo e2e sebagai alat yang digunakan.
5. WHEN menyusun pekerjaan UI lanjutan THEN auditor SHALL tidak mengusulkan pembuatan atau eksekusi Playwright, Puppeteer, Cypress, maupun Selenium.

### Requirement 11

**User Story:** As a pengguna, I want verifikasi mock dipisahkan dari Midtrans sandbox sungguhan, so that kesiapan integrasi tidak diklaim melebihi bukti.

#### Acceptance Criteria

1. WHEN bukti memakai mock Midtrans THEN auditor SHALL melabelinya sebagai verifikasi aplikasi dengan mock dan menjelaskan batas cakupannya.
2. WHEN bukti berasal dari Midtrans sandbox sungguhan THEN auditor SHALL mencantumkan asal serta konteks bukti yang tersedia tanpa mengungkap secret.
3. IF verifikasi sandbox baru diperlukan THEN auditor SHALL mencatat kebutuhan akun, key, dan izin akses jaringan sebagai prasyarat tahap berikutnya.
4. IF prasyarat sandbox belum tersedia atau belum dikonfirmasi THEN auditor SHALL menandai verifikasi tersebut sebagai blocker lingkungan tanpa menyimpulkan adanya bug produk.
5. WHILE audit read-only berlangsung THEN auditor SHALL tidak membuat transaksi sandbox atau menganggap akun/key tersedia.

### Requirement 12

**User Story:** As a pengguna, I want laporan membedakan fakta dan ketidakpastian, so that keputusan review dapat dibuat berdasarkan bukti yang dapat ditelusuri.

#### Acceptance Criteria

1. WHEN menyampaikan setiap temuan THEN auditor SHALL membedakan status terbukti, dugaan, dan belum diperiksa.
2. WHEN mengidentifikasi hambatan atau kegagalan THEN auditor SHALL membedakan blocker lingkungan dari bug produk.
3. WHEN menyatakan temuan terbukti THEN auditor SHALL menyertakan output asli dan exit code untuk pemeriksaan yang dijalankan, atau `path:baris` untuk kesimpulan berbasis file.
4. IF bukti hanya menunjukkan perilaku source THEN auditor SHALL membatasi klaim pada perilaku yang dapat disimpulkan dari source tersebut.
5. WHEN menyampaikan laporan tahap pertama THEN auditor SHALL menyertakan baseline Git, inventaris pemeriksaan, diagnostik TypeScript, matriks skenario, keterbatasan bukti, dan rekomendasi prioritas di chat.
6. WHEN suatu pemeriksaan tidak dapat diselesaikan dalam batas read-only THEN auditor SHALL mencatat alasan, dampak terhadap kesimpulan, dan pemeriksaan lanjutan yang diperlukan.

### Requirement 13

**User Story:** As a pengguna, I want rekomendasi lanjutan memiliki urutan dan batas persetujuan yang jelas, so that audit tidak otomatis berkembang menjadi implementasi.

#### Acceptance Criteria

1. WHEN menyusun rekomendasi setelah audit THEN auditor SHALL memprioritaskan penyelesaian penyebab error TypeScript dan celah uji penting dalam scope baru yang menunggu kesepakatan pengguna.
2. WHEN menyusun prioritas berikutnya THEN auditor SHALL merekomendasikan pembuktian perjalanan pembeli ONLINE end-to-end memakai Sokudo, termasuk retry tanpa order ganda, key belum tersedia, dan order lama.
3. WHEN mempertimbangkan pekerjaan POS lanjutan THEN auditor SHALL menempatkan recovery pending setelah verifikasi ONLINE dan hanya apabila gap recovery terbukti.
4. WHEN mencatat cleanup dead code ONLINE manual, template email lama, struk WhatsApp, schema/migrasi, atau fitur baru THEN auditor SHALL menempatkannya di luar scope audit.
5. WHEN rekomendasi selesai disusun THEN auditor SHALL menyajikannya sebagai kandidat pekerjaan untuk review, bukan rangkaian implementasi yang otomatis diotorisasi.

### Requirement 14

**User Story:** As a pengguna, I want kriteria selesai dan titik berhenti yang objektif, so that saya dapat meninjau hasil sebelum pekerjaan berikutnya dimulai.

#### Acceptance Criteria

1. WHEN menilai kelengkapan audit THEN auditor SHALL memastikan seluruh skenario ONLINE, webhook, POS, TypeScript, dan E2E lama memiliki bukti atau status belum diverifikasi beserta alasannya.
2. WHEN menilai kepatuhan read-only THEN auditor SHALL memastikan tidak ada tindakan terlarang yang dijalankan dan output `git status` sebelum/sesudah identik.
3. IF bukti wajib tidak tersedia atau status Git berubah THEN auditor SHALL menyatakan keterbatasan tersebut dan tidak mengklaim seluruh kriteria selesai terpenuhi.
4. WHEN laporan bukti dan rekomendasi prioritas telah disampaikan THEN auditor SHALL berhenti untuk review pengguna.
5. WHILE review pengguna belum menghasilkan scope lanjutan yang disepakati THEN auditor SHALL tidak menjalankan implementasi, worker, pengujian mutatif, atau kandidat pekerjaan berikutnya.