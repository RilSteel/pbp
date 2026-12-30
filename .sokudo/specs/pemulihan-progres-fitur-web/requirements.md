# Requirements Document

## Introduction

Dokumen ini menetapkan kebutuhan rencana pemulihan progres Fhreiz Fragrance untuk solo developer mahasiswa. Hasil utama adalah TASK-187 direview dan di-merge tanpa kehilangan perubahan lokal, kemudian dilanjutkan tepat satu checkpoint fitur website yang dependensinya siap.

Target proyek adalah rilis akademik pada 1 November 2026 dengan layanan sandbox, bukan pembayaran uang nyata. Integrasi repo chatbot Python berada di luar scope. Kemajuan diukur melalui perilaku fitur yang terbukti dan perubahan yang merged, bukan jumlah audit atau kartu selesai.

Konteks historis berikut bukan verifikasi checkout terkini: importer JSON TASK-187 telah diimplementasikan dan mengalami rework; perluasan scope menjadi dua file importer/sample serta satu endpoint admin invalidasi katalog sudah diizinkan. Error merge terakhir menyebut `e2e/profile-address-ready.yaml` akan tertimpa dan `nothing was merged`. Papan yang diberikan menempatkan TASK-187 dan TASK-179 pada Under Review. SHA historis main adalah `e9d9772d5b6d3150628eb8b72905615af3cb97ea`.

Audit TASK-206/210 dan bukti TASK-196 telah ditinjau pengguna sehingga tidak perlu diulang keseluruhannya. TASK-195 merupakan rekomendasi kartu kanonik dan TASK-194 duplikat, dengan status final mengikuti bukti. TASK-128/129 menunggu diagnostik runner dan tidak menjadi gerbang umum fitur independen.

Sesi chat ini bersifat read-only. Dokumen ini menentukan kebutuhan untuk pelaksanaan berikutnya, tanpa mengubah file, menjalankan worker, atau melakukan merge.

## Assumptions

- Perlu dikonfirmasi melalui bukti read-only saat checkpoint pertama: error merge terakhir belum terselesaikan dan modifikasi lokal flow profil masih ada; riwayat percakapan bukan snapshot Git terkini.
- Default rencana: satu pekerjaan aktif, TASK-187 sebagai prioritas pembuka progres karena sudah memiliki implementasi dan izin perluasan scope; fitur berikutnya dipilih dari scope existing setelah dependensinya terbukti.
- Perlu dikonfirmasi dari hasil worker/reviewer terkini: rework TASK-187 sudah memenuhi acceptance criteria; status worker done belum membuktikan review lulus atau merge berhasil.
- Empat jam dipakai sebagai kapasitas sesi yang diusulkan, bukan klaim masa otorisasi sebelumnya masih aktif maupun jaminan semua task selesai.

### Requirement 1

**User Story:** As a solo developer mahasiswa, I want rencana bertahap yang dapat direview, so that pemulihan progres tetap terarah dan sesuai kapasitas saya.

#### Acceptance Criteria

1. WHEN dokumen plan disusun THEN dokumen SHALL memuat konteks pekerjaan yang sudah selesai, asumsi belum terbukti berlabel “perlu dikonfirmasi”, serta langkah kecil bernomor.
2. WHEN satu langkah rencana berakhir THEN langkah tersebut SHALL diakhiri STOP dengan hasil yang ditinjau, command atau sumber bukti yang diperlukan, dan kriteria review spesifik.
3. WHEN STOP tercapai THEN pelaksana SHALL mencatat hasil dan menyediakan bukti untuk review tanpa otomatis meminta ulang izin rutin.
4. WHILE pekerjaan berlangsung THEN rencana SHALL membatasi pekerjaan aktif menjadi satu dan melarang paralelisasi worker.
5. WHEN kapasitas sesi sampai empat jam habis THEN pelaksana SHALL berhenti pada checkpoint aman dengan catatan kelanjutan, tanpa menjanjikan seluruh backlog selesai.

### Requirement 2

**User Story:** As a pemilik proyek, I want kondisi checkout diverifikasi secara terarah, so that tindakan pemulihan mengikuti keadaan aktual.

#### Acceptance Criteria

1. WHEN checkpoint pertama dimulai THEN pelaksana SHALL memeriksa status Git, branch dan HEAD, diff staged maupun unstaged `e2e/profile-address-ready.yaml`, hasil worker/reviewer TASK-187 terkini, serta error merge terakhir.
2. WHEN bukti Git dikumpulkan THEN pelaksana SHALL menyertakan command dan output asli dari pemeriksaan seperti `git status --short --branch`, `git rev-parse HEAD`, `git log`, `git diff -- e2e/profile-address-ready.yaml`, dan `git diff --cached -- e2e/profile-address-ready.yaml`.
3. IF catatan bertentangan dengan commit atau isi checkout THEN pelaksana SHALL melakukan audit terarah `git log` dan isi file terkait sebelum menyimpulkan status atau merencanakan tindakan lanjutan.
4. WHEN SHA historis atau error merge historis digunakan sebagai konteks THEN rencana SHALL membedakannya dari bukti terkini dan tidak menganggap main tetap berada pada SHA historis.
5. WHEN pemeriksaan awal selesai THEN langkah SHALL berakhir STOP dengan bukti kondisi lokal, identitas commit worker, status review, serta kesimpulan apakah pemulihan merge masih diperlukan.
6. IF kegagalan yang terbukti hanya kegagalan merge THEN pelaksana SHALL tidak memulai ulang worker TASK-187 hanya karena kegagalan tersebut.

### Requirement 3

**User Story:** As a developer yang memiliki perubahan lokal, I want backup perubahan profil yang dapat ditelusuri, so that proses merge tidak menghilangkan pekerjaan saya.

#### Acceptance Criteria

1. IF perubahan lokal `e2e/profile-address-ready.yaml` masih ada dan perlu disisihkan untuk merge THEN rencana eksekusi SHALL menyimpan hanya file tersebut melalui stash yang dibatasi path.
2. WHEN backup dibuat THEN pelaksana SHALL mencatat identitas stash yang stabil berupa object ID, pesan pengenal, patch tersimpan, dan hash pembanding isi atau patch sebelum merge.
3. WHEN stash baru dibuat THEN pelaksana SHALL mempertahankan stash lama tanpa apply, pop, drop, atau clear terhadap stash tersebut.
4. IF file profil sudah tidak memiliki perubahan lokal THEN pelaksana SHALL mencatat bukti kondisi tersebut tanpa membuat stash kosong atau menganggap perubahan historis sudah aman tanpa penelusuran.
5. WHEN backup selesai THEN langkah SHALL berakhir STOP dengan command dan output asli yang menunjukkan file tercakup, identitas stash, bukti patch/hash, serta kondisi working tree sesudah backup.

### Requirement 4

**User Story:** As a reviewer TASK-187, I want review akhir berfokus pada hasil rework dan perilaku importer, so that kelayakan merge terbukti.

#### Acceptance Criteria

1. WHEN review akhir TASK-187 dilakukan THEN reviewer SHALL memeriksa penyelesaian temuan rework Sora terhadap commit kandidat merge.
2. WHEN scope TASK-187 dinilai THEN reviewer SHALL menggunakan izin yang sudah ada untuk dua file importer/sample dan satu endpoint admin invalidasi katalog tanpa meminta ulang izin perluasan tersebut.
3. WHEN endpoint invalidasi ditinjau THEN reviewer SHALL memeriksa proteksi admin sesuai konvensi repo, termasuk penolakan akses tanpa sesi atau tanpa hak admin dengan respons yang sesuai.
4. WHEN perilaku importer ditinjau THEN reviewer SHALL memeriksa invalidasi katalog setelah mutasi, exit nonzero jika invalidasi gagal, dan percobaan invalidasi tetap terjadi pada retry ketika seluruh entri berstatus skipped.
5. WHEN bukti pemeriksaan sebelumnya digunakan THEN reviewer SHALL memastikan bukti masih relevan terhadap commit kandidat dan mengidentifikasi perubahan yang belum tercakup.
6. WHEN pemeriksaan yang membutuhkan eksekusi diperlukan THEN rencana SHALL menempatkannya pada checkpoint akhir fitur, bukan mengulang suite pada setiap langkah kecil.
7. WHEN review akhir selesai THEN langkah SHALL berakhir STOP dengan pemetaan temuan Sora dan acceptance criteria ke bukti aktual, command beserta output pemeriksaan, dan kesimpulan kelayakan merge.

### Requirement 5

**User Story:** As a pemilik TASK-187, I want merge melalui mekanisme kartu yang tersedia dengan bukti Git, so that status kartu mencerminkan integrasi sebenarnya.

#### Acceptance Criteria

1. WHEN review akhir lulus dan perubahan lokal telah diamankan THEN rencana SHALL mengarahkan merge melalui mekanisme Approve yang tersedia.
2. IF Approve atau Discard memerlukan tindakan pengguna THEN pelaksana SHALL menjelaskan tindakan tersebut sebagai batas platform, bukan permintaan ulang persetujuan scope.
3. WHEN hasil merge diverifikasi THEN pelaksana SHALL merekam identitas commit worker, HEAD sesudah merge, output Git asli, serta hasil `git merge-base --is-ancestor <worker-commit> HEAD` berikut exit code.
4. IF ancestry commit worker terhadap HEAD belum terbukti atau mekanisme Approve melaporkan kegagalan THEN pelaksana SHALL tidak mengklaim merge berhasil atau menandai TASK-187 Done.
5. WHEN pemeriksaan merge selesai THEN langkah SHALL berakhir STOP dengan hasil Approve, bukti ancestry, status Git, dan tindakan berikutnya.

### Requirement 6

**User Story:** As a developer, I want perubahan profil dipulihkan dari backup yang tepat, so that pekerjaan lokal tetap utuh setelah merge.

#### Acceptance Criteria

1. WHEN merge berhasil dan stash pemulihan tersedia THEN pelaksana SHALL memulihkan menggunakan `git stash apply <stash-object-id>` dengan identitas yang dicatat, bukan `pop` tanpa identitas.
2. WHEN apply selesai THEN pelaksana SHALL membandingkan diff dan isi file dengan patch/hash sebelum merge serta memeriksa perubahan staged dan unstaged.
3. IF apply menghasilkan konflik yang memerlukan keputusan THEN pelaksana SHALL berhenti, mempertahankan backup, dan menyajikan konflik beserta pilihan penyelesaian kepada pengguna.
4. WHEN stash digunakan THEN rencana SHALL tidak menganggap penyimpanan ke stash menjamin pemulihan bebas konflik.
5. WHILE keutuhan perubahan lokal belum terverifikasi THEN pelaksana SHALL mempertahankan backup dan tidak menghapus stash pemulihan.
6. WHEN verifikasi pemulihan selesai THEN langkah SHALL berakhir STOP dengan command dan output asli, perbandingan patch/isi, serta bukti seluruh perubahan lokal tetap terpelihara.
7. IF TASK-187 sudah merged tetapi pemulihan lokal belum terbukti THEN pelaksana SHALL membedakan status merge dari status pemulihan dan tidak menyatakan hasil utama pemulihan selesai.

### Requirement 7

**User Story:** As a solo developer, I want menggunakan kartu existing sebagai catatan kerja, so that pemulihan tidak menambah backlog audit duplikat.

#### Acceptance Criteria

1. WHEN temuan atau tindakan pemulihan dicatat THEN rencana SHALL mereferensikan dan memperkaya kartu existing yang relevan tanpa membuat tiket audit duplikat.
2. WHEN audit TASK-206/210 atau bukti TASK-196 relevan THEN pelaksana SHALL menggunakan hasil yang telah ditinjau pengguna dan hanya memeriksa bagian yang berubah atau bertentangan dengan bukti baru.
3. WHEN hubungan TASK-195 dan TASK-194 dicatat THEN pelaksana SHALL menyebut TASK-195 sebagai rekomendasi kartu kanonik dan TASK-194 sebagai duplikat, serta menetapkan status final berdasarkan bukti.
4. WHEN setiap checkpoint berakhir THEN pelaksana SHALL memperbarui catatan kartu dengan hasil, referensi bukti, blocker, dan tindakan berikutnya.
5. WHERE akses sesi hanya read-only THEN keluaran checkpoint SHALL menyediakan teks pembaruan kartu yang siap diterapkan serta menyatakan bahwa pembaruan belum ditulis ke platform.

### Requirement 8

**User Story:** As a pengguna website, I want satu alur fitur siap dikembangkan setelah importer merged, so that progres berikutnya menghasilkan manfaat yang konkret.

#### Acceptance Criteria

1. WHEN TASK-187 sudah merged dan pemulihan lokal terverifikasi THEN pelaksana SHALL memilih tepat satu alur fitur website dari scope yang telah disetujui berdasarkan dependensi aktual.
2. WHEN kandidat alur dibandingkan THEN pelaksana SHALL memeriksa hanya dependensi relevan dan tidak menjadikan seluruh 14 kartu Under Review sebagai prasyarat.
3. WHEN alur dipilih THEN rencana SHALL menyebut kartu existing, bukti kesiapan dependensi, serta deliverable pengguna berupa tindakan dan hasil yang dapat diamati.
4. WHEN deliverable dan checkpoint review telah konkret THEN rencana SHALL menetapkan dispatch satu worker untuk satu checkpoint pengembangan.
5. IF tidak ada alur yang siap THEN pelaksana SHALL mengidentifikasi satu blocker produk yang membutuhkan keputusan pengguna tanpa mengarang fitur baru atau membuat backlog audit tambahan.
6. WHEN checkpoint fitur selesai THEN langkah SHALL berakhir STOP dengan demonstrasi perilaku pengguna, bukti pemeriksaan akhir, status review dan merge, serta pembaruan kartu.

### Requirement 9

**User Story:** As a pemilik alur profil dan checkout, I want batas dependensi dan E2E dipatuhi, so that validasi tidak menghabiskan kapasitas melalui pengulangan yang tidak diizinkan.

#### Acceptance Criteria

1. IF alur berikutnya menyentuh profil atau checkout THEN rencana SHALL memeriksa keterkaitannya dengan TASK-179 dan menggunakan status serta bukti terkini kartu tersebut.
2. WHEN E2E direncanakan THEN pelaksana SHALL memverifikasi jumlah run yang sudah digunakan terhadap batas tiga run sebelum menjadwalkan run tambahan.
3. WHEN E2E dijalankan THEN pelaksana SHALL menggunakan tool Sokudo saja tanpa framework pengganti.
4. IF batas tiga run telah tercapai atau sisa run belum terbukti THEN pelaksana SHALL tidak menjalankan E2E tambahan maupun melakukan rerun atau rename untuk mengelak.
5. WHILE fitur independen tidak memerlukan recovery runner THEN rencana SHALL memarkir TASK-128/129 dan tidak menjadikannya gerbang umum.
6. WHEN kebutuhan runner benar-benar menghalangi alur terpilih THEN rencana SHALL mencatat dependensi spesifik dan blocker pada kartu existing.

### Requirement 10

**User Story:** As a pemilik lingkungan pengembangan, I want rencana mengikuti aturan repo dan batas sandbox, so that verifikasi tidak merusak data atau membocorkan rahasia.

#### Acceptance Criteria

1. BEFORE kegiatan install atau generate dijadwalkan THEN rencana SHALL mensyaratkan verifikasi keberadaan dan validitas `prisma.config.ts`, konfigurasi koneksi, serta ketersediaan `DATABASE_URL` dan `DIRECT_URL` tanpa menampilkan nilainya.
2. BEFORE kegiatan install atau generate dijalankan THEN pelaksana SHALL memverifikasi pola adapter `PrismaPg` pada `src/lib/prisma.ts` dan penempatan konstruktor singleton sesuai aturan repo.
3. WHEN pemeriksaan membutuhkan database THEN pelaksana SHALL membuktikan target merupakan DB test yang sesuai dan melindungi DB non-test dari migrasi, seed, truncate, atau mutasi pengujian.
4. WHEN integrasi layanan direncanakan THEN rencana SHALL membatasi pembayaran dan layanan terkait pada sandbox untuk rilis akademik.
5. WHILE sesi chat bersifat read-only THEN pelaksana SHALL tidak mengubah file, membuat stash, menjalankan worker, memperbarui kartu, atau melakukan merge.
6. WHEN scope dirinci THEN rencana SHALL tetap mengecualikan integrasi repo chatbot Python.

### Requirement 11

**User Story:** As a reviewer manusia, I want klaim progres ditopang bukti yang dapat diperiksa, so that status pekerjaan dapat dipercaya.

#### Acceptance Criteria

1. WHEN pelaksana menyatakan pekerjaan “beres”, lulus, atau merged THEN klaim SHALL disertai command dan output asli yang mendukungnya, beserta identitas commit terkait.
2. IF command belum dijalankan atau output tidak tersedia THEN laporan SHALL menyatakan hasil belum terverifikasi tanpa membuat output perkiraan.
3. WHEN kemajuan dilaporkan THEN laporan SHALL membedakan implementasi tersedia, review lulus, perubahan merged, dan perilaku fitur terbukti.
4. IF status worker adalah done THEN pelaksana SHALL tidak mengartikannya sebagai review lulus atau merge berhasil.
5. WHEN bukti saling bertentangan dan audit terarah belum menyelesaikannya THEN pelaksana SHALL menyajikan pertentangan untuk keputusan pengguna sebelum melanjutkan pekerjaan yang bergantung padanya.

### Requirement 12

**User Story:** As a pemilik proyek, I want alur requirements → design → tasks menghasilkan bahan review konkret, so that eksekusi dapat dilanjutkan tanpa perluasan scope diam-diam.

#### Acceptance Criteria

1. WHEN requirements selesai THEN dokumen SHALL menyediakan kebutuhan dan acceptance criteria yang dapat ditelusuri ke design serta kartu existing.
2. WHEN design disusun THEN design SHALL menjelaskan urutan pemulihan, identitas backup, bukti merge dan pemulihan, penanganan konflik, serta dasar pemilihan satu alur fitur berikutnya.
3. WHEN tasks disusun THEN tasks SHALL memecah design menjadi langkah kecil bernomor, masing-masing berakhir STOP dengan bukti review konkret, tanpa menduplikasi tiket existing.
4. WHEN draft tersedia THEN pemeriksaan antislop SHALL diterapkan setelah draft sesuai keputusan pengguna.
5. IF muncul kebutuhan scope baru atau konflik yang membutuhkan keputusan THEN pelaksana SHALL menyajikan hasil pemeriksaan dan pilihan konkret untuk dirundingkan.
6. WHEN izin rutin yang sudah diberikan masih mencakup tindakan yang direncanakan THEN pelaksana SHALL menggunakan izin tersebut tanpa meminta ulang, serta tidak menganggap durasi izin lama otomatis masih berjalan.
7. WHEN target 1 November 2026 digunakan untuk menentukan prioritas THEN rencana SHALL mempertahankan batas kapasitas sesi dan checkpoint review tanpa menjadikannya jaminan seluruh backlog selesai.