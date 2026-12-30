# Register Persetujuan dan Batas Otorisasi TASK-428

## Tujuan, sumber, dan verdict

Register ini merekonsiliasi klaim persetujuan, peran, owner, SLA, dan batas otorisasi untuk TASK-426 subtask 1.2. Dokumen ini tidak mengesahkan requirements atau design, tidak menunjuk owner yang belum terbukti, dan tidak memberi izin runtime baru.

Sumber utama register ini adalah `baseline/source-register.md`, khususnya SR-TASK426, SR-TASK427, SR-S16, SR-S17, dan SR-COV261. Metadata papan yang dibaca untuk run ini mencatat TASK-426 dengan reporter `Fhreiz` dan assignee `Krisna`, sedangkan TASK-427 dan TASK-428 tidak memiliki assignee. TASK-426 dan TASK-428 tidak memiliki attachment atau web link. Metadata tersebut tidak memiliki binding ke kewenangan normatif.

Verdict checkpoint: **HOLD**. Identitas approver requirements dan design, owner sumber, revisi approved, applicability, SLA, serta otorisasi runtime belum lengkap. Status hanya boleh berubah menjadi **APPROVE** setelah semua blocker pada bagian review STOP ditutup dengan keputusan tertulis dan evidence yang terikat.

## Rekonsiliasi klaim “Approved design”

| Objek | Revisi atau identitas yang tersedia | Klaim atau status yang tersedia | Irisan yang berlaku sekarang | Yang tidak boleh disimpulkan | Keputusan tertunda |
|---|---|---|---|---|---|
| S06, label `Approved design` | Objek, revisi, hash, tanggal approval, dan locator asli belum tersedia | SR-COV261 mencatat label, tetapi binding belum terbukti | Label hanya menjadi petunjuk pencarian sumber approval | Label tidak membuktikan bahwa design tertentu disetujui | Identifikasi objek, revisi, approver, tanggal approval, scope, dan hash yang dimaksud S06 |
| SR-S17, `Design Document` | Snapshot SHA-256 `765009c7b940e8dc2b37ebdd74d978f90449e90c6d9c6a4e4aafb71a6dd9f705`; revisi disebut sebagai snapshot TASK-245 pada SR-COV261 | `N0: revisi normatif belum disahkan`; mapping R1-R16 dinyatakan belum terverifikasi | Dapat dipakai sebagai proposal pembanding dan bukti adanya gap; tidak menjadi kontrak implementasi | Kecocokan judul, isi, atau relasi dengan TASK-245 tidak membuktikan bahwa SR-S17 adalah objek S06 | Apakah S06 mengikat SR-S17, revisi lain, sebagian section, atau tidak berlaku |
| Instruksi TASK-426 dan TASK-428 | Revisi platform dan hash tidak diekspor | Berlaku sebagai instruksi operatif untuk membuat register ini | Mengizinkan inspeksi read-only dan edit artefak baseline dalam scope tiket | Tidak mengesahkan requirements produk, design, source owner, atau runtime privileged/eksternal; izin kondisional dev/test berasal terpisah dari permintaan aktif | Tidak ada perluasan scope tanpa otorisasi baru |

Irisan yang dapat dipakai saat ini terbatas pada proses rekonsiliasi: baca sumber yang tersedia, pertahankan status authority-nya, catat gap, dan minta keputusan berwenang. Tidak ada bagian substantif SR-S17 yang berlaku sebagai design produk approved. Jika approval kelak diberikan, applicability harus menyebut section atau criterion yang berlaku; approval parsial tidak mengesahkan seluruh file secara implisit.

## Register peran, owner, dan SLA

`UNKNOWN` berarti bukti penetapan belum tersedia. `N/A` hanya dipakai bila SLA memang tidak relevan; register ini tidak memakai `N/A` untuk menyamarkan SLA yang hilang.

| Fasilitas atau task | Peran operatif yang terbukti | Owner atau assignee yang terbukti | Approver atau change authority yang terbukti | SLA yang terbukti | Status dan batas |
|---|---|---|---|---|---|
| Baseline requirements, termasuk R14 dan alias | TASK-427 meminta pengumpulan dan rekonsiliasi | UNKNOWN | UNKNOWN | UNKNOWN | HOLD; SR-S16 hanya candidate text N0 |
| Baseline design dan applicability | TASK-428 meminta rekonsiliasi approval | UNKNOWN | UNKNOWN | UNKNOWN | HOLD; S06 belum terikat, SR-S17 belum disahkan |
| TASK-426 | Reporter `Fhreiz`; assignee `Krisna` | `Krisna` terbukti sebagai assignee eksekusi tiket, bukan owner normatif | UNKNOWN | UNKNOWN | Penugasan tidak membuktikan hak mengesahkan requirements atau design |
| TASK-427 | Subtask 1.1; assignee papan kosong | UNKNOWN | UNKNOWN | UNKNOWN | Artefak tersedia, verdict sumber tetap HOLD |
| TASK-428 | Subtask 1.2; assignee papan kosong | UNKNOWN | UNKNOWN | UNKNOWN | Artefak ini dapat diajukan review; tidak self-approve |
| Source owner SR-S16 dan SR-S17 | Tidak ada penetapan owner | UNKNOWN | UNKNOWN | UNKNOWN | Git author, lokasi file, dan hash bukan bukti owner |
| Review checkpoint TASK-428 | Kriteria STOP mensyaratkan review persetujuan | UNKNOWN | UNKNOWN | UNKNOWN | Reviewer teknis atau PM dapat mengusulkan koreksi; applicability dan gate role harus ditetapkan approver yang berwenang |
| Evidence capture atau sanitizer TASK-446 | Upstream dinyatakan shipped untuk dependency branch | UNKNOWN | UNKNOWN | UNKNOWN | Tidak dipakai untuk klaim integritas evidence baru pada checkpoint ini; source inspection dan hash tetap dipisahkan dari approval |
| Application/dev-test runtime | Permintaan pengguna aktif mengizinkan dev/test hanya bila relevan | UNKNOWN | UNKNOWN | UNKNOWN | CONDITIONALLY AUTHORIZED; tidak relevan untuk checkpoint dokumentasi ini dan tidak dijalankan |
| Install/build environment | Tidak ada penetapan environment, prasyarat, atau operator | UNKNOWN | UNKNOWN | UNKNOWN | NOT AUTHORIZED untuk checkpoint ini |
| Database dan migrations | Tidak ada target, kredensial, operator, atau izin perubahan | UNKNOWN | UNKNOWN | UNKNOWN | NOT AUTHORIZED; termasuk migration, seed, mutasi data, dan pembacaan secret |
| Browser/E2E | Tidak ada target runtime, flow, akun, atau izin eksekusi | UNKNOWN | UNKNOWN | UNKNOWN | NOT AUTHORIZED untuk checkpoint ini |
| Google/provider-live | Belum ada owner fasilitas, target, akun, atau klasifikasi gate | UNKNOWN | UNKNOWN | UNKNOWN | NOT AUTHORIZED untuk eksekusi; gate role HOLD antara `MERGE_ACCEPTANCE`, `RELEASE_GATE`, `OPERATIONAL_EVIDENCE`, atau klasifikasi eksplisit lain |
| Provider/deployment configuration | Tidak ada target layanan, owner, change authority, atau rollback scope | UNKNOWN | UNKNOWN | UNKNOWN | NOT AUTHORIZED; tidak mengubah konfigurasi atau state eksternal |
| Pilihan mode antislop untuk pekerjaan UI/copy mendatang | Instruksi proyek mewajibkan pilihan pengguna | Pengguna aktif harus memberikan pilihan; identitasnya tidak dipakai sebagai owner requirements tanpa binding | Bukan keputusan reviewer | UNKNOWN | CHECKPOINT REQUIRED sebelum pekerjaan UI/copy: pilih penggunaan selama pekerjaan atau audit setelah selesai |

Reporter, assignee, Git author, reviewer, penyusun artefak, dan approver normatif adalah peran berbeda. `Fhreiz` tidak dinaikkan dari reporter menjadi requirements owner atau approver. `Krisna` tidak dinaikkan dari assignee TASK-426 menjadi approver. Assignee kosong pada TASK-427/TASK-428 tidak diisi dari roster atau konteks percakapan. Izin kondisional dev/test dalam permintaan aktif adalah batas eksekusi run ini, bukan bukti owner fasilitas atau change authority permanen.

## Matriks otorisasi yang berlaku

| Aktivitas | Otorisasi yang ditemukan | Status | Guardrail |
|---|---|---|---|
| Inspeksi read-only terhadap file dan metadata dalam scope TASK-426 | Instruksi tiket dan permintaan kerja aktif | AUTHORIZED | Tidak mengubah sumber normatif atau state eksternal |
| Membuat atau memperbarui artefak di `baseline/` untuk TASK-427/TASK-428 | Instruksi tiket dan permintaan kerja aktif | AUTHORIZED | Artefak adalah register rekonsiliasi, bukan requirements/design pengganti |
| Menetapkan applicability atau gate role requirements/design | Tidak ditemukan | NOT AUTHORIZED | Hanya approver berwenang yang dapat menetapkan; pelaksana menyampaikan proposal berbasis bukti |
| Mengubah requirements atau design normatif | Tidak ditemukan | NOT AUTHORIZED | Memerlukan owner dan approval yang terikat revisi |
| Menjalankan dev server atau test aplikasi | Permintaan pengguna aktif mengizinkan dev/test bila relevan | CONDITIONALLY AUTHORIZED; NOT RELEVANT / NOT RUN | Checkpoint ini hanya mengubah dokumentasi; tidak ada perilaku aplikasi yang perlu diverifikasi saat runtime |
| Menjalankan install atau build | Tidak ada scope environment dan prasyarat yang cukup untuk checkpoint ini | NOT AUTHORIZED FOR THIS CHECKPOINT | Perlu scope, target, environment, dan prasyarat eksplisit |
| Mengakses atau memutasi database, menjalankan migrasi/seed, atau membaca secret | Tidak ditemukan | NOT AUTHORIZED | Perlu target, kredensial, operator, dan izin terpisah |
| Menjalankan browser/E2E atau provider Google nyata | Tidak ditemukan | NOT AUTHORIZED | Perlu target, akun, klasifikasi gate, dan izin runtime terpisah |
| Mengubah konfigurasi provider, deployment, atau layanan eksternal | Tidak ditemukan | NOT AUTHORIZED | Perlu owner fasilitas dan approval perubahan |
| Menggunakan pertanyaan atau komentar reviewer sebagai pilihan mode antislop pengguna | Tidak ditemukan | NOT AUTHORIZED | Hanya jawaban eksplisit pengguna yang menutup checkpoint tersebut |

Dev/test memiliki izin kondisional dari permintaan aktif, tetapi tidak relevan dan tidak dijalankan untuk perubahan dokumentasi ini. Otorisasi runtime lain yang tidak ditemukan dicatat sebagai tidak diotorisasi untuk checkpoint ini, bukan sebagai larangan permanen. Dokumen ini tidak memperluas izin dari pekerjaan dokumentasi menjadi akses environment.

## Batas kewenangan keputusan

| Keputusan | Pihak yang boleh menetapkan | Pihak yang boleh mengusulkan | Evidence minimum untuk penutupan |
|---|---|---|---|
| Requirement atau criterion berlaku/tidak berlaku | Requirements approver yang identitas dan mandatnya terikat | Pelaksana, reviewer, PM, atau subject-matter expert | Sumber, revisi, locator, hash, scope, tanggal approval, dan keputusan tertulis |
| Design berlaku dan irisan applicability-nya | Design approver yang identitas dan mandatnya terikat | Pelaksana atau reviewer berdasarkan perbandingan sumber | Objek design, revisi, hash, section berlaku, konflik yang diselesaikan, dan keputusan tertulis |
| Gate role sebuah criterion, termasuk Google provider-live | Approver produk/release yang mandatnya mencakup gate tersebut | Pelaksana atau QA berdasarkan feasibility dan evidence | Pilihan gate eksplisit, kondisi lulus, owner evidence, target environment, dan waktu berlaku |
| Hasil pemeriksaan teknis | Reviewer yang ditunjuk untuk checkpoint | Pelaksana menyediakan bukti dan self-check | Verdict per criterion, evidence locator, serta temuan dan koreksi |
| Perubahan runtime | Owner fasilitas dan approver perubahan yang berwenang | Engineer atau operator yang ditugaskan | Target, scope, rollback, credential boundary, jadwal, dan approval |
| Mode antislop pada pekerjaan UI/copy | Pengguna melalui jawaban eksplisit | Agent dapat meminta pilihan | Jawaban `selama pekerjaan` atau `setelah selesai`; pertanyaan reviewer bukan approval |

Pelaksana tidak menetapkan applicability atau gate role hanya karena menemukan evidence. Pelaksana mencatat opsi, konsekuensi, dan rekomendasi; keputusan menjadi binding setelah approver berwenang mengikatnya ke objek dan revisi yang jelas.

## Keputusan tertunda dan penanganan review

| ID | Keputusan tertunda | Decision owner yang diperlukan | Kondisi pembukaan | Penanganan sampai keputusan ada |
|---|---|---|---|---|
| PD-01 | Siapa requirements owner dan approver | Otoritas produk yang mandatnya dapat dibuktikan | Identitas, peran, scope mandat, dan rekaman keputusan tersedia | HOLD; jangan gunakan reporter, assignee, atau Git author sebagai pengganti |
| PD-02 | Sumber dan revisi requirements approved, termasuk teks R14 | Requirements approver | Binding judul, revisi, hash, locator, tanggal approval, dan applicability | SR-S16 tetap candidate N0 |
| PD-03 | Apakah S06 mengikat SR-S17 atau objek lain | Design approver | Objek, revisi, hash, section, dan keputusan approval tersedia | Label `Approved design` tetap unbound |
| PD-04 | Irisan design yang berlaku terhadap requirements approved | Requirements dan design approver sesuai mandat | Konflik dan exclusions ditulis per section/criterion | Tidak ada substansi design yang dianggap berlaku |
| PD-05 | Owner tiap fasilitas/task yang masih UNKNOWN | PM atau authority yang berhak menugaskan | Penugasan eksplisit dengan scope dan batas | Jangan infer dari roster atau histori |
| PD-06 | SLA review, recovery sumber, dan keputusan pending | Authority yang menetapkan proses | Durasi, titik mulai, jam kerja/timezone, escalation path, dan konsekuensi lewat SLA ditulis | SLA tetap UNKNOWN; tidak ada approval otomatis karena waktu berlalu |
| PD-07 | Gate role Google provider-live | Approver produk/release | Pilihan tertulis dan acceptance/evidence boundary tersedia | Jangan mensyaratkan seluruh scope Google provider-live untuk merge secara default |
| PD-08 | Mode antislop untuk pekerjaan UI/copy berikutnya | Pengguna aktif | Jawaban eksplisit atas pilihan selama-vs-setelah | Jangan mulai pekerjaan UI/copy yang membutuhkan checkpoint; dokumentasi governance ini tidak mengisi pilihan tersebut |
| PD-09 | Otorisasi install/build, DB, browser, provider-live, deployment, dan mutasi eksternal | Owner fasilitas dan approver perubahan | Target, operator, credential boundary, scope, dan approval tersedia | Tetap di luar scope checkpoint ini; dev/test lokal hanya boleh dijalankan bila relevan sesuai permintaan aktif |

Review yang meminta perubahan tidak mengubah authority sumber. Review yang menyatakan artefak ini benar hanya menerima kualitas register; itu tidak mengesahkan requirements, design, applicability, gate role, atau akses runtime. Keputusan pending tidak menjadi approved karena tidak dijawab atau melewati waktu tertentu.

## Mini-ADR: pisahkan otoritas eksekusi dari persetujuan normatif

### Context

Papan menyediakan label, reporter, assignee, dan instruksi operatif. Sumber lokal menyediakan candidate requirements/design dan hash. Namun, source register menyatakan approval, owner, revisi, dan applicability belum terikat. Menyamakan metadata eksekusi dengan authority normatif akan mengubah proposal menjadi baseline tanpa keputusan pemilik.

### Options considered

1. Anggap label `Approved design`, reporter, atau assignee sebagai authority yang cukup. Opsi ini cepat, tetapi tidak memiliki binding objek, revisi, mandat, dan scope.
2. Anggap candidate design SR-S17 berlaku pada bagian yang tampak konsisten dengan candidate requirements. Opsi ini menciptakan applicability melalui inferensi pelaksana.
3. Pisahkan authority eksekusi, review teknis, ownership sumber, approval normatif, dan otorisasi runtime; pertahankan HOLD sampai setiap keputusan terikat bukti.

### Decision

Pilih opsi 3. Instruksi subtask mengizinkan rekonsiliasi dan penulisan artefak; permintaan aktif secara terpisah mengizinkan dev/test bila relevan, tetapi tidak memberi izin install/build atau runtime privileged/eksternal. Approver berwenang menetapkan applicability dan gate role; pelaksana hanya mengusulkan berdasarkan evidence. Label, hash, reporter, assignee, komentar reviewer, dan berlalunya SLA tidak dapat menggantikan approval tertulis.

### Trade-offs accepted

- Checkpoint tidak dapat dinyatakan APPROVE pada run ini.
- Sejumlah owner dan SLA tetap `UNKNOWN`, tetapi ketidakpastian terlihat dan tidak ditutup dengan nama rekaan.
- Aktivitas runtime yang privileged atau eksternal tertunda sampai ada otorisasi terpisah; dev/test kondisional tidak dijalankan karena tidak relevan terhadap artefak dokumentasi.
- Review berikutnya dapat menutup blocker secara bertahap tanpa menulis ulang batas authority.

## Review STOP TASK-428

| Kriteria STOP | Hasil | Evidence atau alasan |
|---|---|---|
| Identitas approver dan owner tidak ambigu | **FAIL** | Requirements approver, design approver, source owner, dan beberapa task/facility owner masih UNKNOWN |
| Batas persetujuan tidak ambigu | **PARTIAL** | Batas proses dan larangan inferensi sudah jelas; objek/revisi/applicability yang disetujui belum tersedia |
| Otorisasi existing tidak ambigu | **PASS untuk scope saat ini** | Read-only dan edit baseline diotorisasi; dev/test kondisional diizinkan oleh permintaan aktif tetapi tidak relevan/tidak dijalankan; install/build, DB, browser, provider-live, deployment, dan mutasi eksternal tidak diotorisasi |
| Penanganan review tertunda tidak ambigu | **PASS** | Review artefak dipisahkan dari approval normatif; timeout tidak menghasilkan approval otomatis |
| Owner dan SLA tiap fasilitas/task tersedia | **FAIL** | Owner dan SLA yang tidak bersumber tetap UNKNOWN |
| Mode antislop future UI/copy memiliki pilihan pengguna | **FAIL** | Tidak ada jawaban eksplisit pengguna; pertanyaan atau komentar reviewer tidak diterima sebagai pilihan |

Verdict akhir: **HOLD, bukan APPROVE**.

Blocker yang harus ditutup:

1. Tetapkan requirements owner, requirements approver, design owner, dan design approver beserta scope mandatnya.
2. Ikat S05/S06 ke objek, judul, revisi, SHA-256, locator, tanggal approval, dan applicability yang tepat, atau nyatakan eksplisit bahwa label tersebut tidak berlaku.
3. Putuskan hubungan SR-S17 dengan S06 serta irisan design yang berlaku.
4. Tetapkan owner dan SLA untuk recovery sumber, review, serta keputusan gate; SLA harus memuat timezone dan escalation path.
5. Klasifikasikan Google provider-live secara tertulis.
6. Berikan otorisasi terpisah sebelum install/build, DB/migrations, browser/E2E, provider-live, deployment, atau perubahan eksternal; dev/test lokal hanya dijalankan bila relevan sesuai permintaan aktif.
7. Dapatkan pilihan eksplisit pengguna tentang penggunaan antislop sebelum pekerjaan UI/copy terkait dijalankan.
