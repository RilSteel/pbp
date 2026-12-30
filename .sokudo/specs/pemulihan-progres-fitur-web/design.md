# Design Document

## Overview

Desain ini mengatur pemulihan TASK-187 sampai review, merge, dan keutuhan perubahan lokal terbukti, kemudian dilanjutkan tepat satu checkpoint fitur website dari scope existing.

Dokumen ini merupakan satu versi final dengan pengenal requirement lokal `RD-01` sampai `RD-12`. Salinan draft, fragmen terpotong, dan pengenal `D1` sampai `D12` tidak digunakan.

Sesi penyusunan bersifat read-only: tidak mengubah file, membuat stash, menjalankan worker, memperbarui kartu, atau melakukan merge. Command di bawah adalah spesifikasi pemeriksaan, bukan laporan command yang sudah dijalankan. Kondisi checkout dan status pekerjaan terkini **belum terverifikasi**.

Target rilis akademik yang tercatat adalah **1 November 2026**, dengan pembayaran dan layanan terkait menggunakan sandbox. Kapasitas sesi yang diusulkan maksimal empat jam; target tersebut tidak menghapus checkpoint review atau menjamin seluruh backlog selesai. Integrasi repo chatbot Python berada di luar scope.

**Konteks yang tidak perlu dikerjakan ulang:**

- Menurut riwayat, importer JSON TASK-187 telah diimplementasikan dan mengalami rework. Review memeriksa hasil rework, bukan memulai implementasi dari awal.
- Perluasan scope dua file importer/sample dan satu endpoint admin invalidasi katalog sudah diizinkan.
- Audit TASK-206/210 dan bukti TASK-196 sudah ditinjau pengguna. Pemeriksaan ulang hanya menyasar perubahan atau pertentangan baru.
- TASK-195 direkomendasikan sebagai kartu kanonik dan TASK-194 sebagai duplikat; status final tetap mengikuti bukti.
- TASK-128/129 menunggu diagnostik runner dan bukan gerbang umum fitur independen.

Papan historis menempatkan TASK-187 dan TASK-179 pada Under Review. Error historis menyebut `e2e/profile-address-ready.yaml` akan tertimpa dan `nothing was merged`. SHA main historis adalah `e9d9772d5b6d3150628eb8b72905615af3cb97ea`. Ketiganya bukan bukti checkout terkini maupun penetapan branch target.

**Asumsi:**

- **Perlu dikonfirmasi:** kegagalan merge tersebut masih relevan dan perubahan lokal flow profil masih ada.
- **Perlu dikonfirmasi:** commit worker terkini sudah menyelesaikan temuan rework Sora.
- **Perlu dikonfirmasi:** mekanisme Approve tersedia dan identitas commit yang diintegrasikannya dapat diperiksa.
- **Perlu dikonfirmasi:** repository, worktree, dan branch target integrasi dapat diperoleh dari metadata TASK-187 atau konfigurasi integrasinya.
- **Perlu dikonfirmasi:** sumber acceptance criteria TASK-187 dan laporan asli Sora dapat diakses beserta revisinya.
- **Perlu dikonfirmasi:** ada satu alur fitur existing yang dependensinya siap setelah pemulihan.
- Empat jam merupakan usulan kapasitas sesi baru, bukan perpanjangan otomatis otorisasi terdahulu.

Ukuran progres dipisahkan menjadi implementasi tersedia, review lulus, perubahan merged, pemulihan lokal terverifikasi, dan perilaku fitur terbukti. Status worker `done` tidak menggantikan bukti kategori lainnya.

**Requirement yang digunakan dalam dokumen ini**

Dokumen requirement eksternal bernomor 1–12 tidak disertakan. Tabel berikut menetapkan requirement lokal desain; tabel ini bukan kutipan atau bukti cakupan dokumen eksternal.

| ID | Requirement lokal |
|---|---|
| RD-01 | Jalankan satu pekerjaan aktif dalam checkpoint kecil dengan STOP dan review manusia sebelum pekerjaan dependen. |
| RD-02 | Tetapkan keadaan aktual dari Git, isi file, dan sumber platform; audit pertentangan sebelum merencanakan pekerjaan di atasnya. |
| RD-03 | Sebelum menyisihkan perubahan profil, simpan bukti isi serta pemisahan staged/unstaged; backup dibatasi pada path yang diperlukan dan tidak mengganggu stash lama. |
| RD-04 | Review kandidat importer terhadap acceptance criteria dan temuan Sora yang sumbernya ditetapkan, termasuk autentikasi, kredensial, invalidasi, kegagalan parsial, dan retry seluruh skipped. |
| RD-05 | Integrasikan melalui Approve dan buktikan kandidat berada pada branch target yang identitasnya bersumber jelas. |
| RD-06 | Pulihkan isi serta status staged/unstaged tanpa menerapkan backup dua kali; pertahankan backup dan tangani konflik secara eksplisit. |
| RD-07 | Catat hasil setiap checkpoint pada kartu existing atau teks siap diterapkan dalam sesi read-only. |
| RD-08 | Setelah pemulihan terbukti, pilih dan kerjakan tepat satu checkpoint fitur existing dengan dependensi siap. |
| RD-09 | Buktikan perilaku dengan pemeriksaan relevan dan runner yang didukung repo; jangan menambahkan kuota atau kewajiban platform tanpa sumber. |
| RD-10 | Patuhi batas read-only dan prasyarat lingkungan, termasuk konfigurasi Prisma, perlindungan DB test, dan layanan sandbox. |
| RD-11 | Setiap klaim selesai harus ditopang command/output asli atau bukti platform; status yang belum terbukti tetap dinyatakan belum terverifikasi. |
| RD-12 | Patuhi kapasitas sesi dan simpan handoff yang memungkinkan operasi terputus diaudit sebelum dilanjutkan. |

**Sumber otoritatif dan penyelesaian perbedaan**

Sebelum keputusan **layak merge**, setiap acceptance criterion dan temuan review harus memiliki lokasi sumber serta revisi yang dapat diperiksa.

| Jenis informasi | Sumber otoritatif | Identitas yang wajib direkam |
|---|---|---|
| Acceptance criteria TASK-187 | Bagian acceptance criteria kartu TASK-187 pada platform asal, berikut perubahan yang disetujui secara eksplisit oleh pemilik requirement | ID/tautan kartu, bagian atau ID kriteria, revisi kartu atau ID event perubahan, teks kriteria, identitas persetujuan perubahan |
| Spesifikasi eksternal | Dokumen yang secara eksplisit dirujuk sebagai requirement berlaku oleh kartu atau pemilik requirement | Path/tautan, commit atau revisi dokumen, bagian, hubungan dengan kriteria kartu |
| Temuan Sora | Laporan review asli Sora yang terikat pada kandidat, termasuk laporan rework dan tindak lanjutnya | ID/tautan laporan, revisi atau ID event, ID temuan atau lokasi bagian, teks temuan, SHA yang direview |
| Penutupan temuan | Tindak lanjut reviewer yang berwenang, dengan bukti terhadap kandidat terkini | Referensi temuan asal, keputusan, reviewer, kandidat, bukti pemeriksaan |
| Keadaan implementasi | Isi file pada SHA kandidat dan output pemeriksaan yang terikat pada SHA tersebut | SHA penuh, path/baris, command/output dan exit code |
| Target integrasi | Metadata target TASK-187 atau konfigurasi integrasi yang berlaku bagi kartu tersebut | Lokasi konfigurasi, revisi atau snapshot, repository, worktree, full ref target |

Waktu pengambilan saja tidak menggantikan revisi. Jika platform tidak menyediakan revisi permanen, simpan ekspor atau snapshot sumber lengkap dengan ID sumber, waktu pengambilan, dan hash artefak. Catat keterbatasannya dan pastikan reviewer menyetujui snapshot tersebut sebagai baseline.

Ringkasan worker, handoff, label status kartu, dan dokumen desain ini bukan pengganti acceptance criteria atau laporan asli Sora. Commit membuktikan implementasi, bukan persetujuan pengurangan requirement.

Penyelesaian perbedaan mengikuti aturan berikut:

- Perubahan requirement berlaku hanya jika ada keputusan eksplisit yang menyebut kriteria atau revisi yang digantikan. Dokumen yang lebih baru tidak otomatis membatalkan sumber lama.
- Laporan Sora baru tidak otomatis menutup temuan lama yang tidak disebutkan. Semua temuan tetap dilacak sampai ditutup atau dinyatakan digantikan secara eksplisit.
- Jika kartu, spesifikasi, atau laporan berbeda, catat kedua teks, lokasi, revisi, dan dampaknya. Audit Git serta isi file jika pertentangan menyangkut implementasi.
- Perbedaan requirement diputuskan pemilik requirement; perbedaan penilaian atau penutupan temuan diputuskan reviewer yang berwenang. Keputusan harus menyebut sumber yang dipilih, sumber yang digantikan, alasan, dan cakupannya.
- Jika sumber wajib tidak tersedia, minta pemulihan akses atau salinan yang dapat ditelusuri. Jika tidak dapat dipulihkan, pemilik requirement atau reviewer terkait harus menetapkan baseline pengganti secara eksplisit. Jangan merekonstruksi sumber dari ingatan atau ringkasan worker.
- Selama sumber wajib belum tersedia atau pertentangan belum diputuskan, status review adalah **tertahan karena bukti**. Pemeriksaan read-only yang independen boleh berlanjut, tetapi keputusan layak merge dan Approve ditahan.

Jika dokumen requirement eksternal 1–12 ditemukan, petakan setiap bagiannya ke `RD-*` dan acceptance criteria sebelum pekerjaan yang terdampak dilanjutkan. Jika sumber menyatakan dokumen tersebut wajib tetapi dokumennya tidak tersedia, gerbang review tetap tertahan. Tanpa pemetaan, kepatuhan terhadap keseluruhan requirement eksternal tidak boleh diklaim.

## Architecture

Workflow berjalan berurutan dengan satu pekerjaan aktif. Git menyediakan bukti checkout dan integrasi; sumber requirement menetapkan dasar penerimaan; kartu existing menyimpan hasil checkpoint; reviewer manusia menilai bukti sebelum pekerjaan dependen dilanjutkan.

```mermaid
flowchart TD
    A["Periksa checkout dan sumber"] --> B{"Bukti konsisten"}
    B -- "Tidak" --> C["Audit dan rekonsiliasi"]
    C --> D{"Dasar review ditetapkan"}
    D -- "Tidak" --> E["STOP dengan blocker"]
    D -- "Ya" --> F["Verifikasi kebutuhan backup"]
    B -- "Ya" --> F
    F --> G["Amankan perubahan bila perlu"]
    G --> H["Review kandidat"]
    H --> I{"Review lulus"}
    I -- "Tidak" --> J["STOP dengan temuan"]
    I -- "Ya" --> K["Verifikasi atau jalankan Approve"]
    K --> L{"Integrasi target terbukti"}
    L -- "Tidak" --> M["STOP dengan bukti"]
    L -- "Ya" --> N["Periksa pemulihan lokal"]
    N --> O{"Status pemulihan"}
    O -- "Sudah terbukti" --> P["Catat tanpa apply"]
    O -- "Belum diterapkan dan aman" --> Q["Pulihkan isi dan index"]
    O -- "Tidak pasti atau konflik" --> R["STOP untuk audit"]
    Q --> S["Review keutuhan"]
    S --> T{"Keutuhan terbukti"}
    T -- "Tidak" --> R
    T -- "Ya" --> U["Pilih satu fitur existing"]
    P --> U
    U --> V["Dispatch satu checkpoint"]
    V --> W["Demonstrasi dan review"]
```

Setiap pekerjaan memiliki STOP sebagaimana dirinci di bawah. Diagram tidak memberi izin untuk melewati review. Jika merge atau pemulihan sudah dilakukan, checkpoint terkait memeriksa bukti tanpa mengulang mutasi.

Placeholder seperti `WORKER_COMMIT`, `TARGET_REF`, dan `STASH_OBJECT_ID` harus diganti nilai terverifikasi sebelum command dijalankan. Pelaksana mencatat output dan exit code asli.

**Urutan checkpoint**

1. **Tetapkan kondisi aktual, target, dan baseline sumber — RD-02, RD-04, RD-07, RD-11.**

   Kumpulkan output asli:

   ```bash
   git rev-parse --show-toplevel
   git worktree list --porcelain
   git status --short --branch
   git branch --show-current
   git symbolic-ref --quiet HEAD
   git rev-parse HEAD
   git log -n 12 --oneline --decorate
   git diff --binary -- e2e/profile-address-ready.yaml
   git diff --cached --binary -- e2e/profile-address-ready.yaml
   git stash list --format='%H %gd %gs'
   ```

   Ambil SHA penuh kandidat, hasil worker, laporan asli Sora, acceptance criteria TASK-187, dan hasil percobaan merge terakhir. Buat register sumber sesuai aturan Overview. Beri setiap kriteria dan temuan identitas stabil; jika sumber tidak memiliki ID, gunakan ID lokal yang menunjuk lokasi tepat dalam snapshot.

   Tetapkan repository, worktree tujuan, dan full ref target dari metadata kartu atau konfigurasi integrasi. Nama `main`, SHA historis, atau branch aktif saja tidak cukup.

   Jika catatan dan checkout bertentangan, periksa riwayat serta isi file terkait:

   ```bash
   git log --all -- e2e/profile-address-ready.yaml
   ```

   Catat selisih antar sumber dalam daftar pertentangan. Audit implementasi menggunakan commit dan file; keputusan requirement atau penutupan temuan mengikuti kewenangan yang ditetapkan di Overview.

   **STOP —** tampilkan snapshot checkout, kandidat, target beserta sumbernya, register seluruh kriteria dan temuan, revisi baseline, pertentangan serta keputusan penyelesaiannya, dan kebutuhan pemulihan. Sumber yang hilang harus terlihat sebagai blocker. Kegagalan merge saja tidak menjadi alasan memulai ulang worker.

2. **Amankan perubahan profil bila perlu — RD-03, RD-06, RD-12.**

   Periksa dahulu apakah backup checkpoint ini sudah ada. Cocokkan object ID, path, patch, dan jurnal operasi; jangan membuat backup kedua untuk perubahan yang sama.

   Kontrak pemulihan mempertahankan **isi perubahan dan pemisahan staged/unstaged**, termasuk mode file serta status tracked/untracked. Sebelum menyisihkan file, simpan:

   - HEAD awal, versi file pada HEAD, dan status seluruh worktree.
   - Patch staged dari HEAD ke index serta patch unstaged dari index ke working tree.
   - Isi/blob index dan working tree profil, hash, dan mode file.
   - Daftar stash awal dan lokasi artefak yang dapat dibaca sesi berikutnya.

   ```bash
   git diff --cached --binary --full-index -- e2e/profile-address-ready.yaml
   git diff --binary --full-index -- e2e/profile-address-ready.yaml
   git ls-files --stage -- e2e/profile-address-ready.yaml
   git hash-object -- e2e/profile-address-ready.yaml
   ```

   Untuk file yang dihapus, catat ketidakberadaannya. Untuk file untracked, simpan isi karena diff tracked tidak mencakupnya. File ignored memerlukan pemeriksaan tersendiri; jangan memperluas backup ke seluruh worktree.

   Sebelum mutasi, simpan jurnal berstatus `akan dimulai`. Untuk file tracked yang perlu disisihkan:

   ```bash
   git stash push -m "TASK-187 profile recovery CHECKPOINT_ID" -- e2e/profile-address-ready.yaml
   ```

   Untuk file yang terbukti untracked, gunakan `--include-untracked` dengan pembatasan path yang sama.

   Sesudah operasi, rekam output, exit code, object ID penuh stash baru, parent, pesan, patch kedua lapisan, serta seluruh path perubahan yang disimpan. Periksa bagian untracked jika ada. Identifikasi stash melalui perbandingan sebelum/sesudah, bukan posisi `stash@{0}`. Pemeriksaan cakupan menilai perubahan yang disimpan terhadap baseline, bukan semua file dalam tree dasar stash.

   Jika file tidak berubah, jangan membuat stash kosong. Telusuri apakah perubahan historis sudah committed, dipindahkan, dipulihkan, atau belum diketahui keberadaannya.

   **STOP —** tampilkan object ID, artefak isi/index, patch pembanding, output operasi, dan status sesudahnya. Buktikan perubahan yang disisihkan terbatas pada profil serta perubahan lain dan stash lama tetap terpelihara. Backup belum terverifikasi menahan integrasi.

3. **Review akhir kandidat TASK-187 — RD-04, RD-10, RD-11.**

   Bekukan baseline sumber dari checkpoint 1 untuk keputusan review. Setiap baris matriks harus memuat ID kriteria atau temuan, lokasi dan revisi sumber, teks yang dinilai, SHA kandidat, file terkait, bukti, serta hasil review.

   Lengkapi kontrak importer dari kandidat, termasuk keputusan desain **tanpa pemeriksaan autentikasi server sebelum mutasi DB** dan konsekuensi keadaan parsial. Jika sumber requirement yang ditetapkan ternyata mewajibkan autentikasi sebelum mutasi, catat pertentangan dan selesaikan sebelum kelulusan; jangan melonggarkan kriteria secara diam-diam.

   Review mencakup proteksi admin, perolehan dan transport kredensial, pemeriksaan lokal, invalidasi setelah mutasi, timeout, respons gagal, exit nonzero, bukti DB yang sudah berubah saat invalidasi gagal, dan retry seluruh skipped.

   Bukti terdahulu dapat digunakan jika relevansinya terhadap kandidat dijelaskan. Perubahan setelah pengujian harus memiliki cakupan pemeriksaan yang jelas. Jika kandidat atau baseline sumber berubah setelah review, tinjau ulang bagian terdampak sebelum integrasi.

   **STOP —** serahkan matriks lengkap, register sumber beserta keputusan pertentangan, kontrak aktual dengan referensi file, command/output dan exit code, SHA yang diuji, serta keputusan reviewer. **Layak merge** hanya tersedia jika seluruh kriteria berlaku terpenuhi, seluruh temuan terselesaikan, dan tidak ada sumber wajib atau pertentangan yang masih terbuka. Bukti kurang menghasilkan status **tertahan karena bukti**; kegagalan perilaku menghasilkan **perlu rework**. Jangan menyertakan nilai kredensial.

4. **Integrasikan melalui Approve — RD-05, RD-11, RD-12.**

   Prasyaratnya review lulus terhadap kandidat dan baseline sumber yang masih berlaku, target terverifikasi, serta perubahan lokal berisiko tertimpa sudah diamankan.

   Cocokkan repository/worktree dan hasil `git symbolic-ref --quiet HEAD` dengan `TARGET_REF`. Detached HEAD atau branch berbeda tidak memenuhi prasyarat. Jangan berpindah branch ketika perubahan lokal belum diaudit.

   Periksa hasil Approve terdahulu dan ancestry kandidat. Jika integrasi sudah terbukti, lewati Approve. Jika operasi pernah dimulai tetapi hasil belum diketahui, rekonsiliasi operasi yang sama terlebih dahulu.

   Sebelum Approve baru, catat kandidat, baseline review, target, HEAD awal, waktu, dan status `akan dimulai`. Setelah dikirim, catat identitas operasi platform bila tersedia.

   Jika tindakan Approve hanya tersedia melalui pengguna, jelaskan tindakan konkret serta batas platform. Discard tidak digunakan sebagai jalan pintas pemulihan.

   Setelah Approve, rekam hasil platform dan jalankan pada worktree target:

   ```bash
   git rev-parse --show-toplevel
   git symbolic-ref --quiet HEAD
   git rev-parse HEAD
   git rev-parse TARGET_REF
   git log -n 12 --oneline --decorate
   git status --short --branch
   git merge-base --is-ancestor WORKER_COMMIT TARGET_REF
   ```

   Catat cakupan integrasi lokal atau remote. Jika platform menjanjikan pembaruan remote, sertakan bukti ref remote yang relevan.

   **STOP —** integrasi terbukti jika platform mengonfirmasi keberhasilan, repository/worktree cocok, branch aktif sama dengan target, HEAD sama dengan tip target, dan ancestry menghasilkan exit code `0`. Jika squash atau rebase mengubah SHA, tahan klaim sampai pemetaan commit serta kesetaraan perubahan diaudit reviewer. Jangan mengulang Approve karena bukti belum lengkap.

5. **Verifikasi atau pulihkan perubahan lokal — RD-06, RD-11, RD-12.**

   Setelah integrasi terbukti, **periksa status pemulihan sebelum apply**. Baca jurnal, hasil operasi terdahulu, backup berdasarkan object ID penuh, HEAD, status Git, isi/index, dan kedua diff.

   | Keadaan | Tindakan |
   |---|---|
   | Isi dan pemisahan staged/unstaged sudah terbukti pulih | Lewati apply; rekam hasil pembandingan aktual. |
   | Pemulihan tidak diperlukan dan keberadaan perubahan historis sudah dijelaskan | Catat bukti dan alasan tanpa menerapkan stash. |
   | Backup belum diterapkan, keadaan diketahui, dan tidak ada operasi atau perubahan baru yang bertentangan | Catat prasyarat lalu lakukan pemulihan satu kali. |
   | Apply pernah dimulai, hasil tidak diketahui, atau perubahan tampak parsial | Audit proses dan isi/index; jangan apply ulang. |
   | Ada konflik atau perubahan baru yang bertabrakan pada profil | Tahan pemulihan otomatis dan review penggabungan. |

   Keberadaan stash bukan bukti bahwa stash belum diterapkan. Jangan menggunakan percobaan apply untuk mendeteksi status pemulihan.

   Jika pemulihan diperlukan dan aman, simpan snapshot pra-apply serta jurnal, lalu jalankan:

   ```bash
   git stash apply --index STASH_OBJECT_ID
   ```

   Jangan menggunakan `pop`, menerapkan stash lama, menghapus backup, atau mencoba ulang tanpa `--index` ketika pemulihan index gagal.

   Rekam output/exit code, kemudian periksa:

   ```bash
   git status --short --branch
   git ls-files --unmerged
   git ls-files --stage -- e2e/profile-address-ready.yaml
   git diff --cached --binary --full-index -- e2e/profile-address-ready.yaml
   git diff --binary --full-index -- e2e/profile-address-ready.yaml
   ```

   Bandingkan perubahan HEAD ke index dan index ke working tree secara terpisah. Jika baseline tidak berubah, bandingkan isi langsung dengan backup. Jika baseline berubah karena merge, petakan setiap perubahan lokal pada baseline baru. Perubahan hash saja tidak membuktikan kehilangan data. File semula untracked harus tetap untracked; benturan dengan file yang kini tracked memerlukan keputusan reviewer.

   Jika konflik terjadi, pertahankan backup dan hasil parsial. Review rekonstruksi index dari baseline baru ditambah perubahan staged awal, kemudian working tree dari index tersebut ditambah perubahan unstaged awal. Jangan staging seluruh file jika awalnya hanya sebagian staged. Jangan menjalankan reset seluruh repo.

   **STOP —** tampilkan klasifikasi sebelum apply, alasan menjalankan atau melewati mutasi, output apply bila ada, kedua diff, status konflik, pembandingan isi/index, serta keputusan keutuhan. Merge dapat terbukti sementara pemulihan lokal belum terverifikasi; keadaan tersebut menahan checkpoint fitur.

6. **Pilih tepat satu alur fitur existing — RD-08, RD-09.**

   Langkah ini hanya dibuka setelah merge dan pemulihan lokal terbukti. Bandingkan kandidat berdasarkan dependensi langsung, manfaat pengguna, dan kapasitas tersisa.

   Untuk profil atau checkout, periksa bukti terkini TASK-179. TASK-128/129 tetap diparkir kecuali runner tersebut terbukti menjadi dependensi langsung.

   **STOP —** tampilkan satu kartu terpilih, sumber acceptance criteria beserta revisinya, bukti kesiapan dependensi, tindakan pengguna dan hasil teramati, serta pemeriksaan akhir yang direncanakan. Jika tidak ada kandidat siap, catat satu blocker produk dan pilihan keputusan konkret.

7. **Dispatch satu checkpoint pengembangan — RD-01, RD-08, RD-10, RD-12.**

   Brief berisi satu kartu, satu deliverable, scope file/perilaku, dependensi terbukti, acceptance criteria bersumber jelas, dan titik berhenti. Pastikan tidak ada worker lain aktif.

   Dispatch hanya dilakukan pada sesi eksekusi yang mendukungnya dan memiliki waktu untuk memeriksa hasil. Worker membaca aturan repo dan panduan Next.js relevan di `node_modules/next/dist/docs/` sebelum menulis kode. Perubahan di luar brief dikembalikan untuk keputusan scope.

   Catat identitas worker, brief, waktu mulai, dan lokasi hasil agar sesi berikutnya tidak dispatch duplikat.

   **STOP —** serahkan hasil worker, commit kandidat, diff scope, catatan implementasi, dan blocker. Implementasi tersedia belum berarti review lulus atau merged.

8. **Buktikan hasil checkpoint fitur — RD-07, RD-08, RD-09, RD-11.**

   Jalankan pemeriksaan akhir yang relevan, demonstrasikan tindakan pengguna dan hasilnya, lalu lakukan review manusia. Jika integrasi dilakukan, gunakan verifikasi target dan kandidat sebagaimana checkpoint 4.

   **STOP —** tampilkan demonstrasi, command/output dan exit code, SHA yang diuji, matriks acceptance criteria, status review, status merge, dan pembaruan kartu. Jangan otomatis memulai checkpoint fitur kedua.

Pada setiap STOP, catatan kartu memuat hasil, referensi bukti, blocker, dan tindakan berikutnya. Dalam sesi read-only, keluaran berupa teks siap diterapkan dengan penanda **“belum ditulis ke platform”**.

**Sesi habis atau terputus di tengah operasi**

Jangan memulai stash, Approve, apply, atau dispatch ketika waktu untuk memeriksa hasil tidak memadai. Jurnal yang mencatat operasi dimulai tanpa hasil berarti **hasil belum diketahui**.

| Keadaan antara | Bukti minimum | Kelanjutan |
|---|---|---|
| Stash dibuat, belum diverifikasi | Command, output tersedia, snapshot awal, daftar stash sebelum/sesudah, kandidat object ID | Audit stash dan path perubahan; jangan membuat stash kedua atau menjalankan Approve. |
| Approve dimulai, hasil belum pasti | Kartu, kandidat, target, baseline review, HEAD awal, waktu, ID operasi, respons terakhir | Periksa operasi yang sama lalu Git target; jangan Approve ulang atau apply. |
| Apply masih berjalan atau hasil hilang | Object ID backup, command dengan `--index`, snapshot pra-apply, waktu, identitas proses, output tersedia | Pastikan proses selesai sebelum audit; jangan menjalankan mutasi Git bersamaan atau apply ulang. |
| Apply selesai tetapi belum diperiksa | Output tersedia, status Git, konflik, kedua diff, backup | Masuk melalui klasifikasi checkpoint 5. |
| Konflik belum selesai | Snapshot hasil parsial, entri unmerged, patch awal, backup, hunk bermasalah | Lanjutkan resolusi terbatas setelah review. |
| Worker masih berjalan | Identitas worker, brief, status terakhir, lokasi hasil | Periksa worker yang sama; jangan dispatch pengganti. |

Titik berhenti aman berarti tidak ada mutasi dependen baru, backup tetap tersedia, dan ketidakpastian tercatat. Jangan menghentikan proses secara paksa hanya untuk memenuhi batas sesi. Jika bukti akhir tidak tersedia, jadikan audit read-only tindakan pertama sesi berikutnya; jangan mengarang output atau exit code.

## Components and Interfaces

| Komponen | Tanggung jawab | Masukan dan keluaran |
|---|---|---|
| Register sumber | Menetapkan baseline penerimaan dan melacak pertentangan | Kartu, spesifikasi, laporan asli; menghasilkan sumber per kriteria/temuan dan keputusan rekonsiliasi |
| Pemeriksaan checkout | Menetapkan keadaan aktual dan target | Git, isi file, metadata platform; menghasilkan snapshot dan identitas target |
| Backup profil | Menyimpan isi serta pemisahan index | Path dan keadaan awal; menghasilkan object ID serta artefak pembanding |
| Review TASK-187 | Menilai kandidat terhadap baseline sumber | Kandidat, kontrak, matriks bukti; menghasilkan keputusan review |
| Mekanisme Approve | Mengintegrasikan kandidat | Kandidat lulus dan target terverifikasi; menghasilkan bukti platform dan Git |
| Pemulihan lokal | Memeriksa pemulihan terdahulu atau memulihkan sekali | Backup dan snapshot; menghasilkan bukti isi serta staged/unstaged |
| Pemilihan fitur | Memilih satu checkpoint siap | Dependensi dan kapasitas; menghasilkan satu brief |
| Catatan kartu dan jurnal | Menjaga keterlacakan hasil serta operasi | Bukti STOP dan keadaan antara; menghasilkan handoff |

Komponen tersebut merupakan tanggung jawab pelaksanaan, bukan modul aplikasi baru.

**Kontrak importer dan endpoint invalidasi**

Desain ini menetapkan **tidak ada request pemeriksaan autentikasi ke server sebelum mutasi DB**. Pemeriksaan awal hanya memvalidasi konfigurasi lokal: keberadaan kredensial, format yang memang dapat diperiksa secara lokal, serta konfigurasi tujuan request.

Kredensial yang tersedia dan lolos pemeriksaan lokal **belum membuktikan sesi sah atau role admin**. Sesi kedaluwarsa, token yang ditolak, atau pengguna non-admin baru diketahui saat endpoint invalidasi memeriksa request setelah pemrosesan DB. Karena itu, **DB dapat berubah sebelum autentikasi invalidasi gagal**.

Keputusan ini adalah kontrak desain, bukan klaim tentang implementasi kandidat. Kesesuaian kandidat dibuktikan pada checkpoint 3. Penambahan pemeriksaan autentikasi sebelum mutasi memerlukan revisi kontrak dan review; jangan menganggapnya sudah tersedia.

Path, metode HTTP, payload, timeout, dan mekanisme kredensial aktual harus diisi dari kandidat dengan referensi file/baris serta SHA. Desain tidak menambahkan endpoint di luar scope yang sudah diizinkan.

| Detail kontrak | Perilaku dan bukti wajib |
|---|---|
| Tujuan request | Catat endpoint, metode, sumber base URL, environment, content type, dan payload atau ketiadaan body. Buktikan tujuan sesuai environment yang dimaksud. |
| Perolehan kredensial | Catat mekanisme yang didukung untuk memperoleh kredensial admin, cara operator memasoknya, nama konfigurasi, dan lokasi kode pembacanya. Jangan mengasumsikan sesi browser otomatis tersedia. |
| Transport kredensial | Catat header atau cookie yang digunakan dan pembatasan host. Redirect tidak boleh meneruskan kredensial ke host lain atau dianggap sebagai sukses invalidasi. |
| Pemeriksaan lokal sebelum mutasi | Kredensial wajib yang tidak ada atau kosong, serta konfigurasi yang gagal aturan lokal terdokumentasi, menghasilkan exit nonzero sebelum penulisan DB. Daftar aturan lokal harus eksplisit. |
| Validitas sesi dan role | Tidak diperiksa melalui request server sebelum mutasi. Nilai yang lolos pemeriksaan lokal tetap dapat ditolak saat invalidasi; jangan menyebutnya sudah terautentikasi. |
| Otorisasi endpoint | Tanpa sesi sah atau tanpa role admin menghasilkan `403`, tanpa memanggil invalidasi. |
| Urutan | Setelah pemrosesan entri berhasil, termasuk ketika seluruh entri skipped, importer meminta invalidasi dengan kredensial yang dikonfigurasi. |
| Batas tunggu | Catat nilai timeout terbatas, satuan, sumber default/config, dan perilaku pembatalan. |
| Respons sukses | Wajib memenuhi status 2xx dan bentuk respons sukses yang ditetapkan kandidat. Redirect login atau HTML tidak memenuhi kontrak sukses. |
| Respons gagal | Non-2xx, kegagalan jaringan, timeout, atau respons tidak sesuai kontrak menghasilkan exit nonzero. |
| Pelaporan parsial | Laporkan status DB dan invalidasi secara terpisah. Mutasi yang sudah committed tetap ada; exit nonzero tidak berarti rollback. Sukses keseluruhan hanya setelah invalidasi dikonfirmasi. |
| Pemulihan | Operator memperbaiki kredensial atau konfigurasi lalu menjalankan ulang input yang sama. Seluruh skipped tetap memicu invalidasi, tanpa menggandakan mutasi yang sudah tersimpan. |
| Retry otomatis | Tidak diwajibkan desain ini. Jika kandidat memilikinya, catat batas, pemicu, timeout, dan bukti bahwa retry tidak menggandakan mutasi. |
| Rahasia | Nilai cookie, token, password, connection string, serta header otorisasi tidak masuk log, fixture, command bukti, atau artefak. |

Jika kandidat tidak memiliki cara operasional memperoleh dan mengirim kredensial yang diterima endpoint, review menghasilkan temuan implementasi.

```mermaid
sequenceDiagram
    participant O as Operator
    participant I as Importer
    participant D as Database
    participant A as Admin API
    participant C as Catalog Cache
    O->>I: Jalankan import
    I->>I: Periksa konfigurasi lokal
    alt Pemeriksaan lokal gagal
        I-->>O: Exit nonzero tanpa penulisan DB
    else Pemeriksaan lokal lulus
        I->>D: Proses entri
        D-->>I: Hasil mutasi atau skipped
        I->>A: Minta invalidasi dengan kredensial
        alt Jaringan gagal atau timeout
            I-->>O: Laporkan status DB dan cache belum terkonfirmasi
            I-->>O: Exit nonzero
        else Request diproses server
            A->>A: Verifikasi sesi dan role
            alt Akses ditolak
                A-->>I: Respons 403
                I-->>O: Laporkan status DB dan invalidasi ditolak
                I-->>O: Exit nonzero
            else Akses diterima
                A->>C: Jalankan revalidateCatalog
                alt Invalidasi berhasil
                    C-->>A: Selesai
                    A-->>I: Respons sukses
                    I-->>O: Sukses setelah validasi respons
                else Invalidasi gagal
                    C-->>A: Error
                    A-->>I: Respons gagal
                    I-->>O: Laporkan status DB dan kegagalan invalidasi
                    I-->>O: Exit nonzero
                end
            end
        end
    end
```

Diagram menunjukkan jalur pemrosesan DB yang berhasil. Kegagalan pemrosesan DB juga tidak boleh menghasilkan klaim sukses keseluruhan; batas transaksi dan kemungkinan mutasi parsial DB harus dicatat dari kandidat, tanpa mengasumsikan seluruh import atomik.

Untuk keadaan **DB sudah berubah tetapi invalidasi gagal**, bukti minimum adalah:

- SHA kandidat, identitas input atau hash fixture, environment test, dan command yang aman.
- Snapshot atau query sebelum/sesudah yang membuktikan perubahan DB sudah committed, beserta jumlah entri dimutasi dan skipped.
- Tahap kegagalan, status HTTP atau kategori error, output importer, serta exit code nonzero.
- Status invalidasi: ditolak, gagal, atau belum diketahui. Timeout atau respons hilang berarti server mungkin telah memproses invalidasi.
- Tidak ada laporan sukses keseluruhan atau klaim rollback otomatis.
- Run ulang dengan input sama dan kredensial sah: entri skipped, tidak ada mutasi duplikat, invalidasi tetap dipanggil, dan sukses baru dilaporkan setelah respons tervalidasi.

Kegagalan invalidasi tidak memicu rollback DB otomatis. Untuk input yang tidak seluruhnya skipped pada retry, operator harus merekonsiliasi identitas input dan keadaan DB sebelum menyimpulkan pemulihan berhasil.

## Data Models

Tidak ada perubahan schema database yang ditetapkan. Model berikut merupakan catatan pada kartu existing atau artefak bukti.

| Model | Data wajib |
|---|---|
| `CheckpointEvidence` | Kartu, checkpoint, waktu, repository/worktree, branch, SHA, command atau sumber platform, output asli, exit code, kesimpulan, keterbatasan |
| `RequirementSource` | ID kriteria/temuan, jenis, teks, lokasi dan bagian sumber, revisi atau ID event, snapshot/hash bila diperlukan, waktu pengambilan, otoritas sumber, status akses |
| `SourceResolution` | Sumber yang bertentangan, revisi masing-masing, perbedaan, dampak, pemutus dan kewenangannya, keputusan, alasan, sumber yang digantikan, referensi keputusan |
| `ReviewBaseline` | Daftar sumber dan revisi yang berlaku, cakupan acceptance criteria, daftar seluruh temuan, keputusan rekonsiliasi, status kelengkapan |
| `AcceptanceTrace` | ID kriteria/temuan, referensi baseline, SHA kandidat, file/baris, pemeriksaan dan bukti, hasil, keputusan reviewer |
| `TargetIdentity` | Repository, worktree, nama branch, full ref, sumber dan revisi penetapan, cakupan lokal/remote |
| `CheckoutSnapshot` | HEAD, branch, status Git, baseline profil, diff staged/unstaged, isi/blob index dan working tree, mode, status tracked, daftar stash |
| `RecoveryBackup` | Checkpoint, path, HEAD awal, object ID stash, parent, pesan, patch kedua lapisan, hash/isi, lokasi artefak, hasil audit cakupan |
| `RecoveryVerification` | Klasifikasi pra-apply, alasan apply atau skip, HEAD setelah merge, hasil apply, perbandingan isi/index, konflik, keputusan review |
| `OperationJournal` | Checkpoint, operasi, status, waktu, identitas proses/platform, snapshot awal, output tersedia, tindakan kelanjutan |
| `ImportRunEvidence` | SHA, identitas input, environment test, aturan pemeriksaan lokal, hasil DB sebelum/sesudah, jumlah mutasi/skipped, hasil invalidasi, exit code, referensi retry; tanpa nilai rahasia |
| `ReviewDecision` | Kandidat, baseline sumber, matriks bukti, kontrak importer, temuan terbuka, reviewer, keputusan |
| `MergeEvidence` | Kandidat, baseline review, target dan sumbernya, hasil Approve, HEAD awal/akhir, branch aktif, tip target, ancestry dan exit code |
| `FeatureCheckpoint` | Kartu, tindakan pengguna, hasil teramati, sumber acceptance criteria, dependensi, scope, pemeriksaan, status worker/review/merge |
| `TestRunEvidence` | Runner, konfigurasi, command, SHA, skenario, waktu, hasil, exit code, artefak |

Status dicatat pada dimensi terpisah:

| Dimensi | Nilai yang dibedakan |
|---|---|
| Dasar review | Belum lengkap, bertentangan, ditetapkan dengan revisi |
| Implementasi | Belum terverifikasi, tersedia pada commit |
| Review | Belum direview, tertahan karena bukti, perlu rework, lulus |
| Merge | Belum terverifikasi, sedang berjalan, gagal, terbukti |
| Pemulihan lokal | Belum ditelusuri, backup tersedia, hasil belum diketahui, konflik, terverifikasi, tidak diperlukan dengan bukti |
| Perilaku fitur | Belum diuji, gagal, terbukti |

Pemetaan requirement lokal:

| Requirement | Bagian desain dan bukti penerimaan |
|---|---|
| RD-01 | Checkpoint 1–8; satu pekerjaan aktif dan review setiap STOP |
| RD-02 | Checkpoint 1; snapshot, register sumber, dan audit pertentangan |
| RD-03 | Checkpoint 2; backup terbatas path dan bukti kedua lapisan |
| RD-04 | Checkpoint 3; baseline sumber, matriks acceptance, kontrak importer, bukti keadaan parsial |
| RD-05 | Checkpoint 4; target, hasil platform, SHA, ancestry |
| RD-06 | Checkpoint 5; keputusan apply atau skip dan pembandingan isi/index |
| RD-07 | Catatan setiap STOP serta penanda belum ditulis ke platform |
| RD-08 | Checkpoint 6–8; satu kartu dan deliverable |
| RD-09 | Testing Strategy; pemeriksaan relevan dan runner terverifikasi |
| RD-10 | Prasyarat lingkungan serta batas read-only |
| RD-11 | Command/output asli, exit code, sumber platform, dan status terpisah |
| RD-12 | Jurnal serta prosedur kelanjutan operasi terputus |

## Error Handling

| Kondisi | Respons |
|---|---|
| Catatan berbeda dengan commit atau isi file | Audit Git dan file terkait sebelum planning atau tindakan dependen. |
| Acceptance criteria atau laporan asli Sora tidak tersedia | Tahan kelulusan review; pulihkan sumber atau dapatkan baseline pengganti eksplisit dari pihak berwenang. |
| Sumber memiliki kriteria atau keputusan berbeda | Catat kedua lokasi/revisi, dampak, dan keputusan berwenang; timestamp terbaru saja tidak menyelesaikan perbedaan. |
| Laporan baru tidak menyebut temuan lama | Pertahankan temuan lama sebagai terbuka sampai ada penutupan atau penggantian eksplisit. |
| Sumber atau kandidat berubah setelah review | Tinjau ulang bagian terdampak dan perbarui keputusan sebelum Approve. |
| Requirement eksternal belum tersedia | Jangan mengklaim cakupannya; jika dinyatakan wajib oleh baseline, tahan review sampai direkonsiliasi. |
| Target tidak diketahui atau branch aktif berbeda | Tahan Approve dan klaim integrasi; verifikasi metadata serta worktree. |
| Profil tidak memiliki perubahan lokal | Jangan stash kosong; telusuri keberadaan perubahan historis. |
| Backup tidak lengkap | Tahan integrasi; audit artefak dan stash tanpa menyentuh stash lama. |
| Scope kandidat berbeda dari izin | Tampilkan diff tambahan dan keputusan scope yang diperlukan. |
| Review memiliki temuan perilaku | Tahan merge dan susun rework terbatas. |
| Approve gagal atau hasil belum diketahui | Periksa operasi yang sama melalui platform dan Git; jangan mengulang otomatis. |
| Ancestry lulus pada branch salah | Integrasi target belum terbukti. |
| Pemulihan sudah terbukti | Lewati apply dengan bukti aktual. |
| Apply pernah dimulai tetapi belum diperiksa | Audit proses, working tree, dan index; jangan apply ulang. |
| Pemulihan isi atau index berkonflik | Simpan hasil parsial serta backup; review rekonstruksi dua lapisan. |
| Apply sukses tetapi pemisahan staged berbeda | Keutuhan belum terbukti; audit baseline dan setiap perubahan lokal. |
| Kredensial wajib hilang atau gagal aturan lokal | Exit nonzero sebelum penulisan DB; buktikan tidak ada mutasi. |
| Kredensial lolos pemeriksaan lokal tetapi sesi ditolak | DB mungkin sudah berubah. Endpoint menolak dengan `403`; importer exit nonzero dan melaporkan hasil parsial dengan bukti DB. |
| Non-2xx, jaringan gagal, timeout, atau respons tidak sesuai | Exit nonzero; pisahkan hasil DB dan invalidasi. Timeout tidak membuktikan invalidasi tidak terjadi. |
| Retry setelah kegagalan invalidasi | Perbaiki penyebab lalu gunakan input sama; buktikan tidak ada duplikasi dan seluruh skipped tetap memicu invalidasi. |
| Runner E2E wajib tidak tersedia | Catat dampak pada kriteria; perilaku terkait belum terbukti. |
| Tidak ada fitur siap | Catat satu blocker produk dan pilihan keputusan pada kartu existing. |
| Kapasitas habis | Simpan jurnal dan tahan operasi dependen. |

Backup dipertahankan selama keutuhan belum terbukti. Penghapusan stash bukan syarat hasil utama.

## Testing Strategy

Pemeriksaan Git dilakukan pada checkpoint terkait. Pemeriksaan perilaku dan suite eksekusi ditempatkan pada akhir TASK-187 serta akhir satu checkpoint fitur berikutnya. Bukti lama dapat digunakan jika masih relevan terhadap kandidat; perubahan, kegagalan, atau pertentangan menjadi alasan pemeriksaan tambahan.

**Prasyarat lingkungan**

- Sebelum install atau generate, verifikasi `prisma.config.ts`, ekspor konfigurasi yang valid, konfigurasi koneksi, serta ketersediaan `DATABASE_URL` dan `DIRECT_URL`, tanpa menampilkan nilainya.
- Periksa `src/lib/prisma.ts`: penggunaan `PrismaPg`, koneksi dari environment, dan konstruktor singleton di dalam ekspresi `??`.
- Sebelum pengujian DB, buktikan target adalah DB test dan guard test berlaku. Migrasi, seed, truncate, serta mutasi pengujian tidak boleh diarahkan ke DB non-test.
- Pembayaran dan integrasi terkait menggunakan sandbox.
- Sesi penyusunan ini tidak menjalankan install, generate, pengujian mutatif, atau worker.

**Matriks pemeriksaan**

| Sasaran | Skenario | Bukti review |
|---|---|---|
| Kelengkapan sumber | Setiap kriteria dan temuan memiliki dasar | Lokasi, revisi atau snapshot/hash, teks, otoritas, dan pemetaan bukti |
| Sumber hilang | Acceptance criteria atau laporan Sora tidak tersedia | Status tertahan karena bukti; tidak ada keputusan layak merge |
| Sumber bertentangan | Kartu berbeda dengan spesifikasi atau laporan | Catatan kedua revisi dan keputusan berwenang sebelum kelulusan |
| Temuan lama | Review baru tidak menyebut temuan terdahulu | Temuan tetap terbuka sampai penutupan eksplisit |
| Pemeriksaan lokal importer | Kredensial wajib hilang/kosong atau konfigurasi gagal aturan lokal | Exit nonzero dan bukti tidak ada penulisan DB |
| Batas pemeriksaan awal | Kredensial ada dan berformat diterima tetapi sesi tidak sah | Bukti tidak ada request autentikasi sebelum mutasi; penolakan terjadi pada invalidasi |
| Perolehan kredensial | Operator mengikuti mekanisme yang didukung | Referensi operasional dan request sah tanpa nilai rahasia |
| Proteksi endpoint | Tanpa sesi sah atau non-admin | `403` dan invalidasi tidak dipanggil |
| Akses admin | Admin sah meminta invalidasi | Respons sesuai kontrak dan pemanggilan `revalidateCatalog()` |
| Importer setelah mutasi | Minimal satu entri baru diproses | Bukti DB committed dan invalidasi sesudah pemrosesan |
| Kegagalan autentikasi parsial | Input baru, kredensial lolos lokal tetapi kedaluwarsa atau non-admin | DB sebelum/sesudah, respons `403`, invalidasi tidak dipanggil, laporan parsial, exit nonzero |
| Error server | DB berhasil lalu invalidasi non-2xx | Bukti mutasi tetap tersimpan dan tidak ada sukses keseluruhan |
| Jaringan gagal | Endpoint tidak dapat dijangkau setelah DB diproses | Status DB terpisah, invalidasi belum terkonfirmasi, exit nonzero |
| Timeout | Respons melewati batas | Nilai timeout, bukti pembatalan/berakhirnya request dalam batas yang dijelaskan, hasil invalidasi tidak diketahui, exit nonzero |
| Respons salah | Redirect login, HTML, atau body tidak sesuai kontrak | Tidak dianggap sukses; kredensial tidak diteruskan ke host lain |
| Retry seluruh skipped | Run awal DB berhasil dan invalidasi gagal; run berikutnya memakai input sama dan kredensial sah | Tidak ada mutasi duplikat, seluruh skipped, invalidasi tetap diminta, sukses hanya setelah konfirmasi |
| Temuan Sora | Setiap temuan pada kandidat terkini | Pemetaan sumber, perubahan, pemeriksaan, dan keputusan reviewer |
| Target salah | Ancestry lulus tetapi branch aktif berbeda | Klaim integrasi tetap ditahan |
| Merge | Kandidat berada pada target | Hasil platform, identitas target, SHA, ancestry exit `0` |
| Pemulihan pertama | Backup belum diterapkan | Output `apply --index`, kedua diff, pembandingan isi/index |
| Pemulihan terdahulu | Isi dan index sudah sesuai | Bukti aktual dan apply dilewati |
| Konflik index | Pemulihan otomatis gagal | Output, snapshot parsial, backup, tanpa fallback yang membuang pemisahan index |
| Operasi terputus | Hasil stash, Approve, atau apply tidak diketahui | Jurnal dan audit sebelum operasi dependen |
| Fitur berikutnya | Tindakan pengguna sesuai brief | Demonstrasi, acceptance criteria bersumber, pemeriksaan, review, status merge |

Pengujian keadaan parsial harus menggunakan DB test dan fixture yang membuat perubahan teramati. Mock request dapat membuktikan cabang error, tetapi klaim bahwa mutasi tetap committed memerlukan bukti DB sebelum/sesudah. Bedakan cakupan unit, integrasi, dan demonstrasi manual dalam artefak.

Skenario kegagalan Git atau sesi terputus dapat dinilai melalui simulasi pada repository sementara atau audit prosedur. Jangan sengaja menciptakan konflik pada checkout kerja. Bukti simulasi harus dibedakan dari pemulihan aktual.

Command akhir ditentukan dari script repo dan perubahan aktual. Jika typecheck diperlukan, tampilkan command `tsc --noEmit` melalui executable repo, output asli, dan exit code. Lint, test, serta build yang diwajibkan repo tetap dijalankan pada checkpoint relevan; jangan menganggapnya lulus tanpa output.

**Pelaksanaan E2E**

Desain ini tidak menetapkan kuota tiga run atau kewajiban eksklusif menggunakan Sokudo karena sumber kebijakannya tidak tersedia.

Panduan repo yang diberikan mencantumkan `npm run test:e2e` dengan Playwright. Verifikasi script, konfigurasi, dan prasyarat dari checkout aktual sebelum menjalankan. Sokudo dapat digunakan jika tersedia dan sesuai kebutuhan.

Setiap run mencatat runner, command atau identitas operasi, SHA, skenario, hasil, exit code jika tersedia, serta artefak. Ulangi hanya jika perubahan, kegagalan, atau ketidakpastian memerlukannya.

Jika kebijakan kuota ditemukan, masukkan ke register sumber beserta revisi, cakupan, definisi run, dan catatan pemakaiannya. Kebijakan baru tidak menjadi gerbang sebelum dasar serta keberlakuannya direkonsiliasi.

Untuk profil atau checkout, sertakan bukti TASK-179. TASK-128/129 menjadi blocker hanya jika runner spesifik merupakan dependensi langsung. Jika E2E wajib tidak dapat dijalankan, perilaku terkait tetap belum terbukti.

**Review dokumen dan pelaporan**

Review dokumen memastikan hanya ada satu judul utama, satu rangkaian bagian, satu skema ID `RD-*`, dan satu alur pemulihan. Semua referensi requirement harus konsisten; tidak boleh ada fragmen draft atau tabel terpotong.

Review juga memeriksa keselarasan tabel kontrak, diagram, penanganan error, dan matriks pengujian: tidak ada pemeriksaan autentikasi server sebelum mutasi, penolakan kredensial dapat terjadi setelah DB berubah, dan bukti keadaan parsial wajib tersedia sebelum kelulusan.

Waktu penerapan antislop mengikuti aturan repo dan pilihan pengguna yang tercatat. Keputusan terdahulu yang hanya dirujuk sebagai “Requirement 12” tidak diasumsikan tersedia.

Setiap laporan checkpoint menyediakan:

- Kartu, checkpoint, SHA kandidat, dan baseline sumber beserta revisinya.
- Status implementasi, review, merge, pemulihan, serta perilaku.
- Command/output asli, exit code, atau referensi bukti platform.
- Identitas target, backup, dan hasil importer parsial bila relevan.
- Operasi yang dilewati karena sudah terbukti selesai.
- Sumber hilang, pertentangan, temuan terbuka, atau hasil operasi yang belum diketahui.
- Tindakan berikutnya.
- Penanda **“belum ditulis ke platform”** untuk sesi read-only.

Pemulihan dinyatakan selesai setelah review TASK-187 lulus terhadap baseline sumber yang lengkap dan direkonsiliasi, integrasi target terbukti, serta isi dan pemisahan staged/unstaged perubahan lokal terpelihara. Progres satu checkpoint fitur berikutnya dilaporkan terpisah berdasarkan buktinya.