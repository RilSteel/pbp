# Design Document

## Overview

Design ini mengatur penyusunan rencana Fhreiz Fragrance melalui requirements, design, dan tasks berbasis sumber serta bukti yang dapat ditelusuri. Hasilnya berupa artefak dokumentasi dan keputusan kesiapan per checkpoint. Design ini tidak mengubah arsitektur aplikasi, menetapkan gap implementasi tanpa bukti, atau mengizinkan Build hanya karena task telah dicantumkan.

**Status baseline normatif**

Teks lengkap Requirement 1–16 beserta acceptance criteria dan bukti persetujuannya tidak tersedia dalam bahan revisi ini. Karena itu, **seluruh pemetaan R1–R16, termasuk semua rujukan berbentuk `Rn.ACm` dari versi sebelumnya, berstatus belum terverifikasi**. Dokumen ini tidak mengklaim kepatuhan terhadap baseline tersebut.

Rujukan `R3.AC1` berarti Requirement 3, Acceptance Criterion 1 pada baseline proses yang masih harus dipulihkan. ID tersebut bukan ID requirement website. Pernyataan proses dalam design ini merupakan usulan kontrak untuk review sampai dasar normatif dan pengesahannya dapat ditelusuri.

| Sumber calon baseline | Lokasi yang diketahui | Revisi dan otoritas | Status |
|---|---|---|---|
| Requirements proses R1–R16 | Dilaporkan berada di `.sokudo/specs/pemulihan-progres-fitur-web/requirements.md` | Snapshot aktual dan persetujuan belum diperiksa; hash historis dicatat di Data Models | Belum terverifikasi |
| Requirement website menyeluruh | Belum tersedia dalam bahan | Pemilik sumber perlu memberikan lokasi, revisi, dan pengesahan | Belum tersedia |
| Attachment normatif | Daftar lengkap belum tersedia | Harus direkonsiliasi terhadap sumber induk | Belum tersedia |
| Instruksi repository | Teks AGENTS.md disertakan dalam permintaan | Mengikat penyusunan sesuai instruksi yang diberikan; file aktual belum diaudit | Teks tersedia, keadaan repository belum diverifikasi |
| Design ini | Dokumen revisi dalam permintaan ini | Usulan desain; bukan pengganti requirements yang hilang | Untuk review |

P-01 harus menghasilkan sumber yang dapat diperiksa melalui salah satu cara berikut:

- Menyertakan teks requirement dan acceptance lengkap dalam snapshot dokumentasi; atau
- Merujuk artefak yang dapat diakses reviewer, dengan lokasi, revisi atau commit penuh, bagian atau baris, serta bukti pengesahan.

Hash tanpa isi terbaca dan bukti otoritas tidak cukup. Sampai pemulihan diterima, pemetaan tetap belum terverifikasi dan keputusan siap Build yang bergantung padanya ditahan. Pemilik requirement dapat menetapkan baseline pengganti secara eksplisit; perubahan tersebut harus direkam, bukan diasumsikan.

**Konteks yang dipertahankan**

- Laporan sebelumnya menyebut `requirements.md`, `design.md`, hash historis, serta kegagalan pembacaan `tasks.md`. Informasi tersebut tetap merupakan laporan historis.
- `main`, HEAD pendek `0a735fd`, `files []`, status kartu, hasil tes, serta kandidat importer belum menjadi baseline implementasi terverifikasi.
- Requirement eksternal proyek menyeluruh dan attachment belum tersedia dalam bahan permintaan. Requirement lokal `RD-*`, README, dan spec chatbot tidak menggantikannya.
- Revisi design ini tidak menjalankan ulang audit repository, hash dokumen, atau pengujian aplikasi.
- Tidak ada checkpoint implementasi yang dinyatakan siap melalui dokumen ini.

**Batas fase**

| Fase | Aktivitas | Keluaran |
|---|---|---|
| Penyusunan sekarang | Membaca sumber dan bukti secara read-only; merekonsiliasi; menyusun register, matriks, design, dan tasks | Dokumen dengan batas cakupan, kekurangan, serta keputusan kesiapan |
| Build kemudian | Review test, baseline RED atau pembuktian existing, implementasi minimum bila diperlukan, GREEN, gate, review manusia | Perubahan dan bukti yang terikat pada kandidat |
| Integrasi | Review kandidat terhadap target, Approve owner melalui platform, pemeriksaan hasil merge | Bukti platform dan Git target |

Penyusunan tidak mencakup dispatch worker, implementasi kode, tes baru, mutasi DB, perubahan status platform, atau merge. Hasil RED/GREEN merupakan acceptance Build, bukan acceptance penyusunan dokumen.

**Asumsi dan konfirmasi**

| Asumsi | Status | Cara verifikasi dan pemilik | Pekerjaan terdampak |
|---|---|---|---|
| R1–R16 merupakan baseline yang disetujui | Perlu dikonfirmasi | Pemilik requirement menyediakan teks, revisi, lokasi, dan persetujuan | Seluruh pemetaan dan keputusan kepatuhan |
| Neiru memiliki delegasi koordinasi dan keputusan teknis rutin | Perlu dikonfirmasi | Pemilik proyek menyediakan pesan delegasi dan batas kewenangan | Keputusan atas nama koordinator |
| Shiro sebagai pelaksana dan Sora sebagai reviewer | Perlu dikonfirmasi | Pemilik proyek atau pihak berdelegasi mencatat penugasan | Pembukaan checkpoint Build |
| Sasaran berupa simulasi akademik dengan pembayaran sandbox | Perlu dikonfirmasi | Pemilik requirement mengesahkan sumber dan batas environment | Pembayaran dan klaim simulasi |
| Runtime Python dibutuhkan dan tersedia untuk chatbot | Perlu dikonfirmasi | Pemilik sumber menunjukkan requirement, repo atau endpoint, serta kontrak | Checkpoint chatbot terkait |
| E2E wajib melalui Sokudo dan TASK-179 dibatasi tiga run | Perlu dikonfirmasi | Pemilik akses menyediakan kebijakan dan riwayat run | Penjadwalan E2E terkait |
| Verifikasi akhir dan antislop diinginkan setelah pekerjaan implementasi checkpoint | Perlu dikonfirmasi; atribusi kepada approved requirements belum terbukti | P-05 merekam sumber preferensi dan keputusan penerapan | Urutan review B-01–B-04 |
| Antislop juga berlaku pada test atau materi B-01 | Perlu dikonfirmasi sesuai scope | P-05 merekam pilihan pemilik proyek dan aturan repo | Review test sebelum implementasi |

Usulan urutan verifikasi akhir adalah setelah GREEN di B-03 dan sebelum penutupan B-04. Jika antislop berlaku pada test, pemeriksaannya dilakukan sebelum penerimaan B-01. Pilihan waktu antislop yang diminta aturan repo harus dicatat pada P-05; design ini tidak menganggap pilihan tersebut sudah diberikan.

Tidak ada tenggat baru atau estimasi durasi sebelum scope diketahui. Satu keluaran kecil menjadi satu unit review; kapasitas kuliah menentukan batas sesi.

## Architecture

Arsitektur yang dirancang adalah alur pengelolaan dokumen, bukti, dan keputusan. Register merupakan bagian dokumentasi, bukan layanan atau database baru.

```mermaid
flowchart TD
    S["Sumber dan rujukan"] --> P1["P-01 Register sumber"]
    E["Git kartu dan log"] --> P2["P-02 Bukti terpisah"]
    P1 --> P2
    P1 --> P3["P-03 Inventaris dan matriks"]
    P2 --> P3
    P3 --> P4["P-04 Kontrak checkpoint"]
    P4 --> P5["P-05 Kontrak eksekusi"]
    P5 --> P6["P-06 Review kesiapan"]
    P6 --> G{"Prasyarat lengkap"}
    G -- "Belum" --> H["Gerbang dan handoff"]
    G -- "Ya" --> B["B-01 dapat dimulai"]
```

P-01–P-06 merupakan kelompok task. Unit eksekusinya adalah sublangkah bernomor pada Components and Interfaces. **Setiap sublangkah berakhir dengan STOP dan review keluarannya sendiri.** Penerimaan satu keluaran tidak menerima keluaran berikutnya secara otomatis.

Panah menunjukkan dependensi informasi, bukan dispatch otomatis. Pekerjaan dokumentasi yang tidak bergantung pada kekurangan tertentu dapat dilanjutkan.

**Kelompok kemampuan dan dependensi langsung**

| Kelompok | Tanggung jawab | Dependensi langsung |
|---|---|---|
| Identitas sumber | Otoritas, revisi, inventaris acceptance, lampiran | Sumber terbaca dan pengesahan pemilik |
| Baseline faktual | Menghubungkan Git, file, kartu, kandidat, dan log | Scope audit serta akses bukti |
| Traceability | Memetakan kondisi acceptance ke bukti dan pekerjaan | Inventaris dan baseline terkait |
| Keputusan dan gerbang | Kewenangan, penugasan, akses, kriteria pembukaan | Rekaman keputusan dan dependensi |
| Penyusunan checkpoint | Batas perilaku, file, test-first, dan task kecil | Acceptance lengkap serta kebutuhan terverifikasi |
| Validitas bukti | Binding kandidat dan keputusan reuse | Diff, environment, metode, reviewer |
| Penutupan dan kesiapan | Konsistensi dokumen, review, integrasi, handoff | Artefak checkpoint dan keputusan gerbang |

**Register pemetaan normatif sementara**

Tabel ini mempertahankan maksud pemetaan versi sebelumnya untuk diaudit. Tabel ini bukan bukti isi requirements.

| Rujukan | Pemetaan yang pernah diusulkan | Status |
|---|---|---|
| R1 | Otoritas dan kelengkapan sumber | Belum terverifikasi |
| R2 | Traceability acceptance | Belum terverifikasi |
| R3 | Baseline faktual dan batas fase | Belum terverifikasi |
| R4 | Kewenangan dan keputusan | Belum terverifikasi |
| R5 | Checkpoint dan batas Build | Belum terverifikasi |
| R6 | Penyusunan checkpoint | Belum terverifikasi |
| R7 | Penyusunan checkpoint | Belum terverifikasi |
| R8 | Bukti baseline | Belum terverifikasi |
| R9 | Binding dan validitas bukti | Belum terverifikasi |
| R10 | Tidak dijelaskan dalam versi sebelumnya | Belum terverifikasi; jangan mengarang pemetaan |
| R11 | Constraint teknis dan keselamatan Build | Belum terverifikasi |
| R12 | Invariant aplikasi | Belum terverifikasi |
| R13 | Bukti Build dan batas fase | Belum terverifikasi |
| R14 | Gerbang dan dependensi eksternal | Belum terverifikasi |
| R15 | Penutupan dan batas fase | Belum terverifikasi |
| R16 | Kategori kesiapan | Belum terverifikasi |

Setelah sumber dipulihkan, setiap pemetaan harus menyebut acceptance yang benar-benar terbaca, lokasi teks, revisi, dan keputusan reviewer. Nomor acceptance dari versi sebelumnya tidak boleh disalin sebagai fakta tanpa pemeriksaan.

Area akun, profil, alamat, katalog, cart, ongkir, checkout, pembayaran sandbox, pesanan, admin, dan chatbot hanya diinventarisasi sejauh ditemukan pada sumber. Daftar area tersebut tidak otomatis menjadi backlog.

**Batas artefak**

Lokasi kerja yang dirujuk adalah `.sokudo/specs/pemulihan-progres-fitur-web/`. Keberadaan dan revisi aktual diperiksa melalui P-01.

| Artefak | Isi dan batas tanggung jawab |
|---|---|
| `requirements.md` | Calon baseline normatif; hanya menjadi baseline setelah isi, revisi, dan otoritas diverifikasi |
| `design.md` | Kontrak proses, struktur register, dependensi, constraint, strategi bukti |
| `tasks.md` | Sublangkah P-01–P-06, instansiasi B-01–B-04, register, matriks, keputusan, gerbang, handoff |
| Rekaman asli eksternal | Log, kartu, attachment, hasil CI, metadata platform dengan identitas stabil |

Setiap data memiliki satu tempat utama dan dirujuk menggunakan ID. Ringkasan tidak menggantikan bukti asli.

Penyusunan hanya mengubah dokumentasi jika penulisan tersedia dan termasuk scope. Dalam akses read-only, keluaran berupa teks siap diterapkan. File aplikasi, test, migration, konfigurasi runtime, dan lockfile berada di luar batas penyusunan.

Batas file Build wajib berupa path konkret per checkpoint. Direktori luas seperti `src/**` tidak cukup.

**Siklus checkpoint Build**

Diagram berikut hanya menggambarkan field `buildPhase`. Kondisi tertahan, penutupan lokal, status unit, platform, dan integrasi didefinisikan terpisah dalam Data Models.

```mermaid
stateDiagram-v2
    [*] --> Bersyarat
    Bersyarat --> Siap: P06 diterima
    Siap --> RedDiterima: B01 RED diterima
    Siap --> VerifikasiExisting: B01 GREEN diterima
    RedDiterima --> GreenDiterima: B02 diterima
    GreenDiterima --> Terverifikasi: B03 diterima
    VerifikasiExisting --> Terverifikasi: B03 diterima
    Terverifikasi --> Ditutup: B04 diterima
    RedDiterima --> Siap: RED tidak berlaku
    GreenDiterima --> RedDiterima: GREEN tidak berlaku
    VerifikasiExisting --> Siap: Bukti existing tidak berlaku
    Terverifikasi --> GreenDiterima: Ulang gate implementasi
    Terverifikasi --> VerifikasiExisting: Ulang gate existing
    Ditutup --> Terverifikasi: Perbarui penutupan
```

- `Siap` mengizinkan B-01 sesuai kontrak; perubahan perilaku tetap menunggu RED diterima.
- `VerifikasiExisting` membutuhkan keputusan reviewer bahwa seluruh kondisi acceptance tercakup dan tidak ada gap pada scope checkpoint.
- Penahanan tidak menghapus fase terakhir. Field `executionHold` menghentikan langkah dependen sampai gerbang pemulihan diterima.
- Jika bukti fase terakhir tidak berlaku, fase diturunkan ke milestone terakhir yang masih sah melalui `DecisionRecord`. Kontrak yang berubah mengembalikan fase ke `Bersyarat` dan membutuhkan P-04–P-06.
- Diagram tidak merinci setiap kombinasi rework. Tabel status dan aturan dampak menentukan transisi yang sah.
- `Ditutup` berarti paket lokal B-04 diterima untuk kandidat dan scope tertentu. Platform serta integrasi tetap terpisah.
- Satu parent implementasi aktif; tidak ada dispatch paralel.
- STOP adalah titik review, bukan permintaan ulang izin owner untuk tindakan rutin dalam delegasi yang terbukti.
- Perubahan scope, layanan berbayar, arsitektur, penghapusan data, atau perluasan fitur memerlukan keputusan sesuai kewenangan.

## Components and Interfaces

Komponen berikut merupakan tanggung jawab penyusunan dan kontrak serah-terima artefak.

| Komponen | Input | Output | Kontrak |
|---|---|---|---|
| Register sumber | Dokumen, attachment, pengesahan | Snapshot dan inventaris bagian | Sumber tak terbaca tidak dinyatakan lengkap |
| Rekonsiliasi baseline | Git, file, kartu, log | Baseline dan discrepancy | Status administratif terpisah dari bukti implementasi |
| Matriks cakupan | Acceptance dan bukti | Baris per acceptance atau kondisi | Kondisi dengan hasil berbeda tidak dilebur |
| Register tiket | Snapshot dan pencarian existing | Kandidat, reuse, atau penolakan | Reuse memerlukan acceptance dan relasi terbaca |
| Register keputusan | Delegasi dan instruksi | Keputusan berwenang | Penggantian instruksi memiliki dasar |
| Penyusun checkpoint | Satu kebutuhan terverifikasi | Kontrak dan unit B | Tidak mengarang path, command, owner, atau tiket |
| Register validitas bukti | Kandidat, diff, environment | Reuse atau kedaluwarsa | Bukti lama tidak otomatis berlaku |
| Register gerbang dan handoff | Kekurangan dan review | Kesiapan serta langkah aman | Hanya dependensi terdampak ditahan |

**Kontrak sumber dan baseline**

P-01 membaca sumber yang dapat diakses, mengikuti rujukan, dan mencatat pemilik pemulihan untuk sumber hilang. Kelengkapan memerlukan sumber otoritatif yang disahkan, revisi jelas, seluruh bagian wajib terbaca, serta rekonsiliasi lampiran.

P-02 mengumpulkan bukti mentah secara read-only. Command yang direncanakan mencakup:

- `git branch --show-current`
- `git rev-parse HEAD`
- `git status --short`
- `git log` dengan rentang dan path yang ditetapkan setelah scope audit
- `git diff` dan `git diff --cached`
- Pembacaan file relevan dengan command yang dicatat saat digunakan

Command aktual, cwd, output asli, dan exit code wajib dicatat. Tidak ada output yang dianggap sudah tersedia melalui design ini.

Jika dokumentasi menyebut “belum” tetapi commit diduga tersedia, kesimpulan ditahan sampai audit Git, isi file, dan bukti terkait selesai. Log historis hilang tidak diganti tes baru selama penyusunan.

**Pemilihan prioritas dan batas cakupan audit**

Penyusun mengusulkan satu kelompok acceptance. Pemilik proyek atau koordinator dengan delegasi prioritisasi terbukti menetapkan pilihan. Reviewer memeriksa dasarnya; peran reviewer sendiri tidak memberi kewenangan mengubah prioritas.

`DecisionRecord` mencatat ID acceptance, revisi sumber, alasan, kelompok belum dipilih, dan pengambil keputusan. Urutan pertimbangan:

1. Discrepancy yang menghalangi kepercayaan baseline atau keselamatan pemeriksaan.
2. Blocker build/typecheck atau dependensi bersama yang sudah terbukti.
3. Risiko acceptance terhadap integritas data, autentikasi, pembayaran, atau alur utama.
4. Kemampuan menghasilkan satu keluaran audit kecil sesuai kapasitas sesi.

Jika prioritas sama, pilih dependensi paling sedikit dengan alasan tertulis. Dugaan kegagalan `EXPIRE_BATCH_SIZE` hanya memicu pemeriksaan, belum menjadi blocker terverifikasi.

Jika penetap prioritas belum diketahui, bukti umum Git dan usulan kelompok boleh disiapkan. Subset belum diterima sebagai pilihan final.

P-03 memisahkan:

- **Kelengkapan inventaris:** sumber, revisi, bagian, lampiran, dan acceptance sudah direkonsiliasi atau belum.
- **Cakupan audit bukti:** acceptance mana yang sudah diperiksa.

Semua acceptance terbaca tetap memiliki baris, termasuk yang belum diprioritaskan. Gunakan label **cakupan parsial** selama inventaris belum lengkap. Setelah inventaris lengkap, gunakan **audit bukti parsial** sampai seluruh acceptance diperiksa. Jumlah yang diketahui bukan total proyek ketika inventaris masih terbuka.

**Kontrak checkpoint**

Setiap checkpoint memuat:

- Konteks terbukti dan pekerjaan yang tidak perlu diulang.
- Satu deliverable, scope perilaku atau pembuktian, serta alasan penggabungan acceptance.
- Requirement, acceptance, revisi, lokasi teks, dan bagian design.
- Baseline kandidat, bukti gap atau kebutuhan pembuktian, serta dependensi langsung.
- Batas file konkret dan environment nonrahasia.
- Pelaksana, koordinator, reviewer manusia, serta dasar penugasan.
- Tiket terverifikasi atau status kandidat dan hasil pencarian duplikasi.
- Kontrak test, command terverifikasi, RED/GREEN, gate, dan batas run.
- Penerapan antislop, waktu, artefak, reviewer, kriteria, atau alasan tidak berlaku.
- Titik berhenti aman, pemicu rework, dan handoff.
- Field status sebagaimana didefinisikan dalam Data Models.

**Aturan satu checkpoint**

Beberapa acceptance hanya boleh digabung jika **semua** syarat berikut terpenuhi:

1. Mendukung satu hasil teramati yang dapat diterima atau ditolak bersama.
2. Berasal dari baseline yang kompatibel dan dependensinya sudah jelas.
3. Memiliki alasan keterikatan perilaku; bukan sekadar berbagi file, owner, atau library.
4. Batas file berupa daftar konkret yang dapat direview sebagai satu perubahan kecil.
5. Setiap kondisi tetap memiliki pemetaan assertion, bukti baseline, dan hasil tersendiri.
6. Menggunakan jalur penutupan yang sama: perubahan perilaku atau pembuktian existing.
7. Tidak memerlukan keputusan scope, akses, environment, atau pemilik review yang belum terselesaikan.
8. Reviewer menerima ukuran dan keterikatan scope pada P-04.

Acceptance lintas area boleh digabung hanya jika membuktikan satu kontrak end-to-end yang tidak dapat dinilai secara bermakna dengan penutupan terpisah. Alasan tersebut harus tertulis; jumlah area saja bukan pembenaran.

Pisahkan checkpoint jika salah satu bagian dapat selesai dan diterima sendiri, membutuhkan perubahan independen, memiliki blocker berbeda, memerlukan baseline RED berbeda yang tidak saling terkait, atau membuat batas file sulit direview. Acceptance yang sudah GREEN sebagai regresi tidak otomatis menjadi target gap baru; catat sebagai gate pendukung.

Dependency bersama menjadi checkpoint prasyarat atau gate bersama. Berbagi dependency tidak membenarkan penggabungan pekerjaan konsumennya. Penerimaan dependency tidak otomatis menerima acceptance konsumennya.

Satu checkpoint hanya ditutup jika seluruh targetnya diterima. Jika sebagian target ingin ditutup lebih dahulu, pecah scope melalui P-04–P-06, pindahkan pemetaan secara eksplisit, dan pertahankan riwayat.

**Pekerjaan penyusunan aktual**

P-01–P-06 adalah kelompok. Hanya satu sublangkah dikerjakan sampai STOP sebelum pekerjaan dependen diteruskan. Status review keluaran adalah `Diajukan`, `Diterima`, atau `Perlu revisi`. Penerimaan register kekurangan berarti pencatatannya benar, bukan kekurangannya telah teratasi.

Jika command gagal, simpan output dan exit code. Jika akses belum dicoba, jangan mencatatnya sebagai kegagalan aktual. Keluaran dependen tetap tertahan; pekerjaan independen dapat diteruskan dengan alasan tercatat.

### P-01 — Register sumber

Konteks: laporan historis tersedia; teks baseline R1–R16 dan kelengkapan sumber belum terbukti. Owner: penyusun; pemilik sumber menangani pemulihan.

1. **P-01.1 — Daftar sumber dan kekurangan.** Keluaran wajib: `SourceRecord` untuk setiap sumber yang diketahui, termasuk status akses dan lokasi calon baseline. Jika sumber hilang, catat owner pemulihan tanpa mengarang isinya. **STOP — Review:** tunjukkan artefak asal, lokasi, revisi yang diketahui, dan daftar yang belum tersedia.
2. **P-01.2 — Snapshot dan otoritas.** Dependensi: P-01.1 untuk sumber terkait. Keluaran wajib: snapshot terbaca atau rujukan beridentitas stabil, disertai bukti pengesahan. Jika pengesahan belum ada, tandai sumber belum normatif. **STOP — Review:** tunjukkan isi atau akses reviewer, revisi, lokasi bagian, command/output pembacaan atau hash yang dilakukan, serta bukti otoritas.
3. **P-01.3 — Inventaris acceptance dan lampiran.** Dependensi: snapshot terbaca; acceptance dari sumber belum disahkan tetap ditandai sementara. Keluaran wajib: `SourceInventory` dan `AcceptanceRecord` tanpa pemetaan implementasi. **STOP — Review:** tunjukkan teks setiap acceptance, lokasi, jumlah diketahui, lampiran, serta kekosongan inventaris.
4. **P-01.4 — Verifikasi pemetaan R1–R16.** Dependensi: teks dan otoritas baseline tersedia. Keluaran wajib: register pemetaan normatif yang diperiksa per requirement dan acceptance. Jika baseline belum tersedia, keluaran hanya register kekurangan; pemetaan tetap belum terverifikasi. **STOP — Review:** setiap pemetaan memiliki kutipan atau lokasi isi, revisi, dan keputusan; tidak ada nomor AC yang diterka.

### P-02 — Baseline bukti dan kandidat tiket

Konteks: status brief tidak membuktikan implementasi. Owner: penyusun; prioritas ditetapkan pihak berwenang.

1. **P-02.1 — Keputusan kelompok audit.** Dependensi: inventaris acceptance terkait. Keluaran wajib: `DecisionRecord` pilihan kelompok dan bagian di luar scope. Jika kewenangan belum terbukti, pertahankan sebagai usulan. **STOP — Review:** tunjukkan ID, revisi, alasan prioritas, dependensi, serta penetap keputusan.
2. **P-02.2 — Snapshot Git.** Bukti umum boleh dikumpulkan sebelum P-02.1 diterima. Keluaran wajib: identitas branch, SHA penuh, working tree, staged/unstaged, dan log relevan. Jika Git tidak terbaca, audit kandidat tertahan. **STOP — Review:** tunjukkan command/output asli, cwd, exit code, serta identitas snapshot.
3. **P-02.3 — Audit file terhadap klaim.** Dependensi: P-02.1 dan P-02.2 diterima. Keluaran wajib: daftar klaim dengan path, isi relevan, dan hubungan ke commit. Jika file tidak terbaca atau snapshot berubah, perbarui bukti terkait sebelum menyimpulkan. **STOP — Review:** tunjukkan isi file asli, lokasi, kandidat, dan batas kesimpulan tiap klaim.
4. **P-02.4 — Snapshot tiket dan duplikasi.** Dependensi: scope audit diterima. Keluaran wajib: `TicketRecord`, hasil pencarian existing, dan kecocokan acceptance. Jika platform tidak tersedia, tiket tetap kandidat; audit file boleh tetap diterima. **STOP — Review:** tunjukkan snapshot, query atau cara pencarian, relasi, acceptance, serta alasan reuse atau penolakan.
5. **P-02.5 — Inventaris log dan binding.** Dependensi: kandidat atau identitas klaim tersedia. Keluaran wajib: `EvidenceRecord` untuk log yang ditemukan dan daftar log hilang. **STOP — Review:** tunjukkan log asli, hasil, kandidat asal, environment, dan binding yang belum diketahui; ringkasan angka tes saja tidak cukup.
6. **P-02.6 — Rekonsiliasi discrepancy.** Dependensi: keluaran relevan P-02.2–P-02.5 telah direview. Keluaran wajib: register discrepancy dengan kesimpulan berbukti atau gerbang pemulihan. Bukti hilang menghasilkan `Belum diverifikasi`, bukan pilihan sepihak antara dokumen dan commit. **STOP — Review:** setiap discrepancy memiliki sumber yang bertentangan, bukti pemeriksaan, keputusan atau owner pemulihan, dan dampak terhadap scope.

### P-03 — Matriks cakupan

Konteks: gunakan inventaris dan bukti yang masih berlaku. Owner: penyusun.

1. **P-03.1 — Rekonsiliasi identitas acceptance.** Dependensi: P-01.3. Keluaran wajib: daftar ID kanonik, kondisi terpisah, duplikasi, serta pengecualian. Jika identitas ambigu, tahan pemetaan ID tersebut. **STOP — Review:** tunjukkan lokasi sumber untuk setiap ID dan alasan penggabungan atau pemisahan kondisi.
2. **P-03.2 — Baris cakupan.** Dependensi: P-03.1; bukti P-02 hanya untuk subset yang diaudit. Keluaran wajib: satu `CoverageRow` per acceptance diketahui. **STOP — Review:** tiap status memiliki evidence atau alasan belum diverifikasi; gap tidak disimpulkan dari kartu saja.
3. **P-03.3 — Rekap batas cakupan.** Dependensi: P-03.2. Keluaran wajib: jumlah diketahui, dipetakan, diaudit, serta dua status terpisah untuk inventaris dan audit. Jika hitungan tidak cocok, perbaiki P-03.1 atau P-03.2 dahulu. **STOP — Review:** tidak ada ID diketahui yang hilang dan label parsial sesuai keadaan; jumlah diketahui tidak diklaim sebagai total proyek.

### P-04 — Design satu checkpoint

Konteks: hanya kebutuhan pembuktian atau gap terverifikasi yang dipilih. Owner: penyusun.

1. **P-04.1 — Scope dan keputusan penggabungan.** Dependensi: baris P-03 terkait diterima. Keluaran wajib: target acceptance, deliverable, dependency, dan alasan memenuhi aturan satu checkpoint. Jika lintas area tidak dapat dinilai bersama, pecah sebelum melanjutkan. **STOP — Review:** tunjukkan satu hasil teramati, daftar path usulan, serta alasan target dapat ditutup bersama.
2. **P-04.2 — Kontrak pembuktian.** Dependensi: P-04.1. Keluaran wajib: kondisi acceptance, rancangan assertion, batas lapisan, bukti gap atau kebutuhan existing, dan gate. **STOP — Review:** setiap kondisi memiliki cara pembuktian; sumber hilang tidak menentukan kontrak, dan constraint relevan tercatat.

### P-05 — Task konkret checkpoint

Konteks: B-01–B-04 di design ini masih template. Owner: penyusun; pelaksana dan reviewer ditetapkan pihak berwenang.

1. **P-05.1 — Kontrak eksekusi test.** Dependensi: P-04.2. Keluaran wajib: field test konkret yang didefinisikan di bawah, termasuk path, selector, command, fixture, dan cara mengenali assertion sasaran. Tidak menjalankan tes dalam penyusunan. **STOP — Review:** command ditelusuri ke konfigurasi repository aktual dan tidak ada placeholder pada field yang dibutuhkan.
2. **P-05.2 — Penugasan dan prasyarat.** Dependensi: kontrak checkpoint. Keluaran wajib: penugasan, tiket, environment, run budget, keputusan antislop, serta gerbang. Jika prasyarat belum terpenuhi, unit B tetap template bersyarat. **STOP — Review:** tunjukkan dasar kewenangan, hasil pemeriksaan tiket, keputusan waktu antislop, dan bukti atau owner setiap prasyarat.
3. **P-05.3 — Instansiasi B-01–B-04.** Dependensi: P-05.1–P-05.2. Keluaran wajib: task untuk checkpoint bernama dengan keluaran, STOP, urutan, rework, dan field status. **STOP — Review:** tidak ada task siap yang masih memakai ID acceptance, path, command, owner, atau budget rekaan.

### P-06 — Kesiapan dan handoff dokumen

Konteks: kesiapan dinilai per scope; checkpoint lain boleh tertunda.

1. **P-06.1 — Konsistensi artefak.** Owner: penyusun. Dependensi: P-01–P-05 terkait. Keluaran wajib: laporan konsistensi requirements/design/tasks, ID, revisi, dan rujukan balik. Jika mismatch ditemukan, kembalikan hanya ke keluaran sumbernya. **STOP — Review:** tunjukkan mismatch nol untuk scope yang dinilai atau daftar mismatch yang menahan keputusan.
2. **P-06.2 — Keputusan kesiapan.** Owner: reviewer manusia yang ditetapkan. Dependensi: P-06.1 diterima dan gerbang relevan diselesaikan. Keluaran wajib: `DecisionRecord` kategori kesiapan, scope, kandidat, serta alasan menerima atau menahan. **STOP — Review:** setiap syarat kategori memiliki bukti; pemetaan normatif yang belum terverifikasi tidak dilaporkan patuh.
3. **P-06.3 — Handoff penyusunan.** Owner: penyusun. Dependensi: keputusan P-06.2, termasuk keputusan tertahan. Keluaran wajib: `HandoffRecord` dengan operasi terakhir, artefak, gerbang, owner, dan langkah berikutnya. **STOP — Review:** penerus dapat mengenali satu langkah aman berikutnya dan membedakan teks siap diterapkan dari file tersimpan.

Checkpoint berikutnya mengulang P-04–P-06. P-01–P-03 diulang hanya untuk sumber atau bukti yang berubah. Dugaan blocker tetap diaudit sebelum diprioritaskan sebagai blocker terbukti.

**Unit Build bersyarat**

**B-01 di bawah adalah template bersyarat, belum siap dijalankan.** B-02–B-04 juga bukan task aktif. P-04/P-05 harus mengisi kontrak, lalu P-06 menerima kesiapan B-01.

Kontrak test wajib memiliki:

| Field | Isi wajib sebelum B-01 siap |
|---|---|
| Target | `checkpointId`, `acceptanceIds`, kondisi, revisi dan lokasi sumber |
| Kandidat baseline | SHA penuh dan tree atau patch identity; prosedur binding test tambahan |
| Test | Path konkret, nama atau selector test, status existing atau akan dibuat |
| Assertion | Pemetaan per kondisi, hasil diharapkan, observasi aktual yang membedakan lulus dan gagal |
| Command | Command lengkap, cwd, konfigurasi atau script asal, lokasi output |
| Prasyarat | Environment aman, fixture, dependency, isolasi DB, akses, budget |
| Bukti mencapai sasaran | Cara log mengidentifikasi test dan assertion; setup sukses serta jalur sasaran benar-benar dipanggil |
| Review | Pelaksana, reviewer manusia, keputusan antislop, kriteria penerimaan |
| Jalur hasil | RED sah, GREEN existing memadai, atau hasil tidak sah beserta titik STOP |

Bila test akan dibuat, path dan kontrak assertion harus konkret sebelum B-01; isi test direview pada B-01 sebelum implementasi perilaku. Template berisi placeholder tidak dapat diberi `buildPhase = Siap`.

1. **B-01 — Acceptance test dan baseline.** Dependensi: P-06 menerima kesiapan serta prasyarat tetap berlaku. Keluaran pertama: file atau diff test dan matriks assertion. **STOP — Review test:** reviewer manusia menerima relevansi test, fixture, dan antislop jika berlaku sebelum implementasi. Setelah diterima, jalankan command baseline yang disepakati. Keluaran kedua: paket hasil baseline. **STOP — Review hasil:** tunjukkan command/output asli, exit code, kandidat, dan bukti assertion sasaran dievaluasi. Reviewer menetapkan `RedDiterima` atau `ExistingDiterima`; setup gagal, skip, hasil ambigu, dan spesifikasi tanpa eksekusi tidak membuka B-02.
2. **B-02 — Implementasi minimum.** Dependensi: B-01 `RedDiterima` yang masih berlaku dan tidak ada hold. Keluaran wajib: perubahan dalam batas file dan GREEN test acceptance yang sama. **STOP — Review:** tunjukkan diff, command/output, exit code, kandidat baru, serta keputusan bahwa RED tetap relevan. Perubahan assertion, fixture, metode, atau kontrak mengikuti aturan rework.
3. **B-03 — Verifikasi checkpoint.** Dependensi: B-02 diterima atau jalur existing disahkan dengan B-02 tidak berlaku. Keluaran wajib: paket gate dan antislop akhir jika berlaku. **STOP — Review:** tunjukkan command/output asli, keputusan reuse, hasil antislop per path, dan `./node_modules/.bin/tsc --noEmit` jika diwajibkan. Semua bukti berlaku pada kandidat akhir yang sama. Gate gagal menahan penerimaan; gate tidak diturunkan.
4. **B-04 — Penutupan bukti.** Dependensi: B-03 diterima dan bukti masih berlaku. Keluaran wajib: paket lokal tersimpan yang memperbarui plan, matriks, evidence, unit, dan handoff. **STOP — Review:** tunjukkan artefak tersimpan, identitas kandidat, keputusan manusia, serta status platform dan integrasi terpisah. Teks siap diterapkan pada akses read-only belum memenuhi penutupan lokal.

**Posisi dan kriteria antislop**

| Lingkup | Posisi | Kriteria diterima |
|---|---|---|
| Test, nama skenario, fixture teks, komentar B-01 | Sebelum review test B-01 diterima, bila berlaku | Temuan ditautkan ke path; assertion dan kondisi tidak dilemahkan |
| UI, copy, komentar, hasil implementasi | Usulan setelah GREEN di B-03, sebelum B-04; waktu harus dikonfirmasi P-05 | Review terikat kandidat; temuan wajib selesai dan dampak diverifikasi |
| Scope tanpa artefak relevan | Alasan dicatat P-05 dan dikonfirmasi saat review | Tidak berlaku dinyatakan eksplisit |

Antislop tidak menggantikan acceptance test. Perubahan test setelah baseline mengharuskan penilaian dampak dan pengulangan baseline bila assertion, fixture, metode, atau perilaku sasaran berubah.

**Kontrak importer bersyarat**

Kontrak berikut hanya berlaku setelah sumber dan acceptance TASK-228 mengonfirmasinya.

| Skenario | Hasil yang harus dibedakan |
|---|---|
| Konfigurasi lokal gagal | Gagal sebelum write DB; ada bukti tidak terjadi write |
| Admin sukses | Sesi admin dan invalidasi route dibuktikan pada lapisan aplikasi |
| Autentikasi atau otorisasi ditolak | Proxy dan route dinilai terpisah; route admin mempertahankan konvensi 403 sesuai instruksi repo |
| Network error, timeout, redirect HTML, body invalid | Kegagalan dikenali, rahasia terlindungi, kepastian invalidasi dilaporkan |
| Invalidasi gagal setelah mutasi | Status DB dan cache terpisah; exit nonzero; tidak mengklaim rollback atau sukses keseluruhan |
| `503` kemudian retry seluruh item skipped | Reuse membutuhkan keputusan berwenang, acceptance, dan log asli |

Fixture HTTP dan cookie dummy tidak membuktikan sesi admin sah atau invalidasi route aplikasi.

**Constraint Build terkait scope**

Dasar langsung di bawah berasal dari instruksi proyek yang diberikan, atau usulan guardrail design ini. Pemetaan historis ke R11/R12 tetap belum terverifikasi.

| Pemicu | Prasyarat atau invariant | Dasar langsung |
|---|---|---|
| Perubahan Next.js | Baca panduan relevan pada `node_modules/next/dist/docs/` terpasang | Instruksi repo |
| Install atau generate | Verifikasi `prisma.config.ts`, konfigurasi koneksi, env yang diperlukan tanpa mencetak rahasia, pola `PrismaPg`, singleton di dalam `??` | Instruksi proyek dan repo |
| Tes mutatif, termasuk RED | Buktikan DB test dan guard; jangan reset, truncate, atau seed pengujian ke DB non-test | Instruksi repo |
| Preservasi perubahan lokal | Rekam staged/unstaged, patch, backup beridentitas, dan batas path sebelum tindakan berisiko | Guardrail design; detail kontrak perlu dikonfirmasi |
| Pembayaran sandbox | Buktikan environment sandbox sebelum transaksi | Asumsi scope yang perlu dikonfirmasi |
| Webhook | Satu transaksi, idempotensi `paymentTransactionId`, transient `5xx`, total termasuk ongkir, stok tidak dikurangi ulang | Instruksi proyek |
| Validasi input | Client/server setara; pelonggaran disengaja didokumentasikan | Instruksi proyek |
| Raw SQL migration | Gunakan tabel PostgreSQL fisik sesuai mapping | Instruksi proyek |
| Mutasi katalog | Pertahankan invalidasi katalog yang diwajibkan | Instruksi repo |
| Pembuatan parfum | Stok awal 10 dan `OPENING_BALANCE` atomik | Instruksi proyek |

Constraint bukan bukti bahwa implementasi existing sudah memenuhinya.

## Data Models

Model berikut berupa record dokumentasi. Tidak ada perubahan schema Prisma atau tabel aplikasi.

Setiap record memiliki ID stabil. `SourceRecord` mewakili satu snapshot; revisi baru menghasilkan record baru. `AcceptanceRecord` mewakili satu acceptance atau kondisi yang dinilai terpisah.

| Record | Field wajib |
|---|---|
| `SourceRecord` | `sourceId`, lokasi, judul, jenis, cakupan, revisi/commit, hash jika tersedia, bagian, waktu, akses, pemilik, bukti otoritas, rujukan keluar |
| `SourceInventory` | `inventoryId`, `sourceId`, bagian, `acceptanceIds`, jumlah diketahui, status inventaris, lampiran, keputusan rekonsiliasi |
| `NormativeMapping` | `mappingId`, rujukan lama, sumber dan lokasi aktual jika tersedia, status verifikasi, keputusan reviewer, kekurangan |
| `AcceptanceRecord` | `acceptanceId`, sumber, inventaris, ID asli atau lokal, kondisi, lokasi dan isi normatif, wajib/opsional, hubungan revisi |
| `CoverageRow` | `coverageId`, acceptance, file jika diketahui, evidence, tiket, gap, dependensi, owner, status, alasan, status audit, keputusan |
| `EvidenceRecord` | `evidenceId`, historis/baru, artefak asli, command/output/exit code/cwd jika relevan, waktu, kandidat, environment nonrahasia, acceptance, batas bukti |
| `CandidateRecord` | `candidateId`, SHA penuh, tree atau patch hash, scope file, baseline requirement, dependensi, environment, metadata platform, kandidat asal, diff |
| `TicketRecord` | ID record dan platform, snapshot, waktu, revisi, acceptance, status platform, relasi, owner, evidence, kecocokan, reuse/penolakan, pencarian duplikasi |
| `DecisionRecord` | `decisionId`, kewenangan, pengambil keputusan, scope, ID terkait, alasan, dampak, instruksi digantikan, kondisi tinjau ulang |
| `GateRecord` | `gateId`, jenis, kekurangan, status, pemeriksaan akses, kegagalan aktual, acceptance, checkpoint, owner, kriteria pemulihan, evidence, pengaruh pada eksekusi |
| `CheckpointRecord` | ID, konteks, deliverable, scope, alasan penggabungan, batas file, acceptance, dependency, environment, penugasan, tiket, kontrak test, antislop, gate, keputusan, run budget, STOP, kandidat, field status |
| `AssertionCoverage` | checkpoint, acceptance dan kondisi, test path/selector, assertion, fixture, lapisan, hasil diharapkan, evidence eksekusi, hasil aktual, keterbatasan |
| `BuildUnitRecord` | checkpoint, ID B, `unitStatus`, `result`, input, keluaran, evidence, review, alasan tidak berlaku atau rework |
| `ReuseDecision` | ID, reviewer, evidence asal, kandidat tujuan, diff, faktor dampak, acceptance, keputusan, alasan, retest |
| `HandoffRecord` | ID, checkpoint, kandidat, operasi terakhir, hasil diketahui/tidak diketahui, backup, gate, status artefak/platform/integrasi, keputusan, langkah aman |

Field belum diketahui ditulis eksplisit dengan owner pemulihan. Nilai kosong tidak berarti nihil perubahan atau lulus. `Tidak berlaku` memerlukan alasan. Task siap tidak boleh memiliki kekosongan pada field eksekusi wajib.

Bukti non-command memakai artefak dan identitas asal. Bukti pengujian wajib memiliki command, output asli, exit code, cwd, dan kandidat.

```mermaid
erDiagram
    SourceRecord ||--o{ SourceInventory : contains
    SourceRecord ||--o{ AcceptanceRecord : defines
    SourceInventory ||--o{ AcceptanceRecord : enumerates
    AcceptanceRecord ||--o| CoverageRow : maps
    CoverageRow }o--o{ EvidenceRecord : cites
    CoverageRow }o--o{ TicketRecord : references
    CheckpointRecord }o--o{ AcceptanceRecord : targets
    CheckpointRecord ||--o{ AssertionCoverage : specifies
    CheckpointRecord ||--o{ BuildUnitRecord : tracks
    CheckpointRecord }o--o{ GateRecord : depends
    CheckpointRecord }o--o{ DecisionRecord : follows
    CandidateRecord |o--o{ EvidenceRecord : binds
    EvidenceRecord ||--o{ ReuseDecision : assessed
    CandidateRecord ||--o{ ReuseDecision : receives
    CheckpointRecord ||--o{ HandoffRecord : records
```

- Satu acceptance milik tepat satu snapshot dan satu bagian inventaris utama. Rujukan silang tidak menggandakannya.
- Acceptance memiliki nol atau satu coverage aktif selama penyusunan; P-03.2 diterima hanya jika semua acceptance diketahui memiliki tepat satu baris.
- Checkpoint dapat memiliki banyak target hanya sesuai aturan penggabungan.
- Evidence pengujian yang diterima terikat tepat satu kandidat asal.
- Reuse ke kandidat baru memerlukan keputusan tersendiri; binding asal tidak ditimpa.
- Checkpoint ditutup wajib memiliki handoff penutupan.
- Rujukan balik diturunkan dari ID utama; jika disimpan dua arah, kesesuaian diperiksa P-06.1 dan B-04.

**Aturan status**

Status dibagi menjadi field dengan fungsi berbeda. Kata `Tertahan` tidak digunakan sebagai enum fase, unit, atau penutupan lokal.

| Field | Nilai | Fungsi |
|---|---|---|
| `buildPhase` | `Bersyarat`, `Siap`, `RedDiterima`, `GreenDiterima`, `VerifikasiExisting`, `Terverifikasi`, `Ditutup` | Milestone Build terakhir yang masih sah |
| `executionHold` | `Tidak`, `Ya` | Larangan melanjutkan langkah dependen karena gate atau bukti bermasalah |
| `holdGateIds` | Daftar gate | Wajib terisi jika `executionHold = Ya` |
| `localClosure` | `Terbuka`, `Ditutup` | Nilai turunan dari `buildPhase`, bukan keputusan independen |
| `unitStatus` | `Template`, `Menunggu`, `Siap`, `Berjalan`, `MenungguReview`, `Diterima`, `PerluRework`, `TidakBerlaku` | Keadaan satu unit B |
| `result` | `BelumAda`, `RedDiterima`, `ExistingDiterima`, `GreenDiterima`, `GateDiterima`, `PenutupanDiterima` | Hasil yang diterima untuk unit terkait |
| `platformSync` | `BelumDitulis`, `Tersinkron`, `TidakBerlaku` | Keadaan penulisan platform |
| `integrationStatus` | `BelumDiajukan`, `MenungguReview`, `MenungguApproveOwner`, `MenungguMerge`, `MergedTerverifikasi`, `TidakBerlaku` | Keadaan integrasi |

**Arti tertahan:** jika dipakai dalam narasi, kata tersebut hanya berarti `executionHold = Ya` atau adanya gate yang menahan unit dependen. Unit dan alasan gate harus disebut; kata itu tidak menggantikan field status.

`localClosure = Ditutup` jika dan hanya jika `buildPhase = Ditutup`; selain itu nilainya `Terbuka`. Gate eksternal yang tidak menentukan acceptance lokal dapat tetap terbuka setelah penutupan, tetapi tidak otomatis menjadi execution hold lokal.

**Pemetaan fase ke unit**

| Fase | Syarat unit dan keputusan |
|---|---|
| `Bersyarat` | Kontrak atau review P-06 belum lengkap; unit B dapat tetap `Template` |
| `Siap` | P-06.2 menerima kontrak konkret; B-01 `Siap`, unit lain `Menunggu` |
| `RedDiterima` | B-01 `Diterima` dengan hasil `RedDiterima`; B-02 boleh `Siap` jika tanpa hold |
| `GreenDiterima` | B-02 `Diterima` dengan hasil `GreenDiterima`; B-03 boleh `Siap` |
| `VerifikasiExisting` | B-01 `Diterima` dengan hasil `ExistingDiterima`; B-02 `TidakBerlaku` dengan keputusan; B-03 boleh `Siap` |
| `Terverifikasi` | B-03 `Diterima` dengan hasil `GateDiterima`; B-04 boleh `Siap` |
| `Ditutup` | B-04 `Diterima` dengan hasil `PenutupanDiterima` dan artefak lokal tersimpan |

Transisi unit normal adalah `Template`, kemudian `Menunggu` atau `Siap`, lalu `Berjalan`, `MenungguReview`, dan `Diterima`. Review ditolak menghasilkan `PerluRework`. Setelah revisi dan prasyarat diterima, unit dapat kembali `Siap`. `TidakBerlaku` memerlukan keputusan; untuk B-02 hanya sah pada jalur existing.

Review test di dalam B-01 dicatat terpisah dari penerimaan hasil B-01. Test yang sudah direview tanpa hasil baseline tidak berarti B-01 diterima.

Saat bukti kedaluwarsa:

1. Aktifkan hold dan catat bukti serta unit terdampak.
2. Reviewer menetapkan milestone terakhir yang masih sah dan titik rework.
3. Ubah unit terdampak menjadi `PerluRework`; penerimaan historis tetap disimpan.
4. Turunkan fase sesuai milestone yang sah. Jika tidak ada kontrak sah, kembali `Bersyarat`.
5. Lepaskan hold setelah kriteria gate terpenuhi; pelepasan hold tidak menerima hasil unit secara otomatis.

Perubahan kandidat setelah penutupan tidak otomatis membatalkan bukti. Penilaian validitas menentukan reuse atau pembukaan kembali. Selama penilaian wajib belum selesai, penutupan kandidat baru tidak boleh diklaim.

**Status cakupan acceptance**

| Status | Makna |
|---|---|
| Selesai terbukti | Bukti berlaku mendukung semua kondisi acceptance dan review tercatat |
| Belum diverifikasi | Bukti belum cukup, tersedia, atau dinilai berlaku |
| Perlu implementasi | Gap perilaku dibuktikan terhadap sumber |
| Tertunda eksternal | Dependency eksternal teridentifikasi dengan owner dan kriteria pemulihan |

Sumber belum terbaca dicatat sebagai kekosongan inventaris, bukan acceptance rekaan. ID lokal hanya untuk isi terbaca tanpa ID stabil. Revisi normatif tidak mewarisi bukti otomatis.

Label `implemented`, `verified`, `reviewed`, dan `merged` adalah ringkasan fakta berbukti, bukan alternatif enum fase. `implemented` tidak berlaku pada pembuktian existing tanpa perubahan; `merged` memerlukan platform dan Git target. Label `blocked` diturunkan dari gate yang menghalangi; `deferred` memerlukan keputusan penundaan berwenang. Kartu Done tidak mengisi fakta tersebut.

Checkpoint boleh ditutup lokal dengan platform belum ditulis dan integrasi menunggu merge. Kewajiban eksternal tetap memiliki gate dan owner; parent yang mensyaratkannya belum dapat ditutup. Jika platform merupakan bukti acceptance lokal, kekurangannya menahan B-03/B-04.

**Record historis awal**

Seluruh nilai berikut merupakan laporan dalam dokumen sebelumnya, bukan isi approved requirements yang telah diverifikasi.

| Klaim historis | Nilai dilaporkan | Perlakuan |
|---|---|---|
| Hash `requirements.md` | `e72639fae90a851c56551c60323014566169ff134c002f65cb58363e031e38fb` | Calon rujukan TASK-222, komentar `63f691d0-7d7c-4310-a54b-fdb4a532f2a3`; belum diperiksa |
| Hash `design.md` | `d16ecf4633110d7e9346b9c376436f52f586b7e5fb3b2723ebdcc4475debcafb` | Belum diperiksa; bukan bukti kelengkapan |
| Pembacaan `tasks.md` | Exit `1`; `sha256sum: .sokudo/specs/pemulihan-progres-fitur-web/tasks.md: No such file or directory` | Hasil historis, bukan keadaan saat ini |
| Baseline | `main`, `0a735fd`, `files []` | Memerlukan SHA penuh dan working tree aktual |
| Kandidat importer | `8c67aa2146851a26e440b72e1e54f862731d591f` | Binding platform belum terbukti |
| Pengujian kandidat | Unit 517 pass, integration 306 pass, build/typecheck gagal terkait `EXPIRE_BATCH_SIZE` | Menunggu log dan source asli |

`PLATFORM_CANDIDATE_ID` dan `PLATFORM_CANDIDATE_SHA` tidak ditebak. Kandidat lokal dan platform dihubungkan melalui metadata asli.

**Inventaris kandidat tiket awal**

Seluruh pemetaan berstatus **kandidat — perlu diverifikasi**.

| Area menurut brief | Kandidat |
|---|---|
| Importer dan invalidasi | TASK-187/222/227/228 |
| Preservasi atau pemulihan | TASK-219/232/234 |
| Profil | TASK-179 |
| Sandbox | TASK-201 |
| Kontrak, corpus, integrasi, bukti katalog | TASK-189/191/192, TASK-194–199 |
| Laporan parent | TASK-207–213 |
| Deliverable berikutnya | TASK-236/237 |
| Penutupan dan handoff | TASK-243/244 |

TASK-125/128/129 juga kandidat. Hubungan TASK-222, TASK-219, dan TASK-229 diperiksa terarah. Laporan TASK-222 Under Review, TASK-223–226 Done, dan TASK-227/228 Under Review tetap status administratif belum terverifikasi.

Tiket baru hanya diusulkan setelah gap terbukti dan pencarian existing dicatat. Penyusunan tidak membuat tiket platform.

## Error Handling

Register membedakan akses belum diperiksa, akses gagal dengan bukti, sumber belum tersedia, dan sumber berhasil dibaca.

| Kondisi | Respons | Kriteria kelanjutan |
|---|---|---|
| Baseline R1–R16 belum terbaca atau disahkan | Pertahankan seluruh pemetaan belum terverifikasi | P-01.4 diterima atau baseline pengganti ditetapkan eksplisit |
| Dokumen bertentangan dengan commit | Tahan kesimpulan terkait; audit Git, file, artefak | Discrepancy dijelaskan dengan bukti |
| Lampiran hilang | Catat rujukan, owner, dampak | Dipulihkan atau diganti/dinyatakan nonnormatif oleh pemilik berwenang |
| Dampak lampiran belum diketahui | Jangan mengklaim checkpoint independen | Reviewer membuktikan lampiran tidak menentukan kontrak atau dependency |
| Prioritas belum ditetapkan | Siapkan usulan dan bukti umum | Keputusan pihak berwenang tersedia |
| Log historis hilang | Status belum diverifikasi; siapkan pembuktian bersyarat | Bukti pulih atau task Build konkret siap |
| Metadata platform tidak tersedia | Pertahankan kandidat | Snapshot dan acceptance tersedia |
| Delegasi atau penugasan belum terbukti | Tahan tindakan yang memakai kewenangan itu | Rekaman eksplisit tersedia |
| Runtime Python wajib belum tersedia | Gate eksternal pada acceptance terkait | Repo/endpoint dan kontrak tersedia |
| B-01 masih template | Jangan menjalankan atau mengklaim siap | P-04/P-05 lengkap dan P-06.2 menerima |
| Test belum dijalankan | Catat review spesifikasi saja; hasil B-01 `BelumAda` | Baseline sah diterima |
| Test gagal setup | Hold pada eksekusi terkait; B-02 tetap menunggu | Assertion sasaran dievaluasi dan penyebab jelas |
| Baseline GREEN | Periksa matriks assertion seluruh target | Paket existing diterima atau test direvisi |
| Antislop belum diputuskan | Selesaikan scope dan waktu pada P-05 | Kriteria B-01/B-03 tidak melingkar |
| Kandidat atau environment berubah | Nilai validitas | Reuse atau retest tercatat |
| Perbaikan melintasi batas checkpoint | Kembali P-04 atau pisahkan | Scope, acceptance, file, dan keputusan diterima |
| Gate atau antislop gagal | Hold dan klasifikasikan dampak | Unit rework diterima; gate tidak diturunkan |
| Budget E2E belum cukup atau diketahui | Tahan run, termasuk RED | Kebijakan dan budget terbukti atau strategi disahkan ulang |
| Platform belum diperbarui | Gate sinkronisasi dan payload siap | Snapshot membuktikan penulisan |
| Merge belum terjadi | Gate integrasi terbuka | Review, Approve owner, dan Git target terbukti |
| Riwayat apply patch tidak diketahui | Audit jurnal, Git, file, index | Keadaan dijelaskan sebelum apply ulang |
| Sesi terputus | Rekam operasi terakhir dan hasil belum diketahui | Kelanjutan dimulai dari keadaan teridentifikasi |

Satu putaran rework menangani satu penyebab atau perubahan yang dapat direview. Catat path, acceptance terdampak, evidence kedaluwarsa, dan titik masuk unit. Perluasan scope kembali ke P-04–P-06; tidak dilakukan diam-diam agar gate hijau.

**Kepemilikan pemulihan bukti**

| Bukti | Pemilik |
|---|---|
| Git, diff, source lokal | Penyusun; pemilik repo menyediakan ekspor bila perlu |
| Dokumen dan attachment | Pemilik sumber |
| Kartu, relasi, metadata kandidat | Pemilik akses platform |
| Log historis | Pembuat bukti atau pemilik artefak CI |
| Pengujian baru | Pelaksana Build melalui task terpisah |
| Validitas dan reuse | Reviewer manusia yang ditetapkan |
| Owner belum diketahui | Pemilik proyek |

Merge dan pemulihan perubahan lokal dinilai terpisah. Backup dipertahankan sampai keutuhan perubahan terbukti.

Paket kebutuhan manusia memuat artefak, bukti, dampak, pilihan keputusan, dan checkpoint yang tertahan. Ketiadaan capability platform tidak mengizinkan bypass review atau Approve owner.

## Testing Strategy

Review dokumen dilakukan sekarang; pengujian aplikasi dilakukan pada Build. Tidak ada tes aplikasi baru sebagai syarat penyusunan design ini.

**Review penyusunan**

| Pemeriksaan | Artefak | Kriteria diterima |
|---|---|---|
| Baseline normatif | Snapshot dan register pemetaan | Teks, revisi, lokasi, otoritas terbaca; selain itu seluruh pemetaan terkait tetap belum terverifikasi |
| Sumber | Register dan inventaris | Kelengkapan didukung sumber wajib serta rekonsiliasi lampiran |
| Prioritas | Keputusan kelompok | Kewenangan, ID, alasan, dependency, bagian belum dipilih eksplisit |
| Cakupan | Matriks per kondisi | Semua acceptance diketahui terpetakan; batas parsial benar |
| Baseline faktual | Git, file, kartu, log | Kesimpulan berasal dari bukti, bukan status administratif |
| Batas checkpoint | P-04 | Satu hasil teramati, file konkret, penggabungan memenuhi aturan |
| Kontrak test | P-05.1 | ID, path, selector, command, assertion, fixture, observasi sasaran lengkap |
| Test-first | Instansiasi B | Review test dan RED sah sebelum perubahan perilaku |
| Existing | Matriks assertion dan keputusan | Seluruh kondisi target terbukti tanpa gap |
| Antislop | P-05 dan unit B | Scope, waktu, kriteria, reviewer jelas |
| Status | Checkpoint dan unit | Fase, hold, hasil unit, lokal, platform, integrasi sesuai pemetaan |
| Handoff | P-06.3 | Kesiapan, kekurangan, dan langkah aman konsisten |

Klaim “seluruh requirement terpetakan” membutuhkan inventaris baseline yang disahkan, jumlah per sumber/revisi, serta tidak ada ID wajib hilang. Hal itu belum berarti semuanya diaudit atau lulus.

**Urutan pembuktian Build**

```mermaid
sequenceDiagram
    participant P as Pelaksana
    participant E as Environment test
    participant R as Reviewer manusia
    participant D as Dokumen bukti
    P->>E: Periksa prasyarat
    P->>R: Serahkan test dan matriks assertion
    R-->>P: Terima test
    P->>E: Jalankan baseline
    E-->>P: Hasil dan log asli
    alt RED sah
        P->>R: Serahkan bukti RED
        R-->>P: Terima B01
        P->>E: Implementasi dan test
        E-->>P: GREEN dan log asli
        P->>R: Serahkan B02
        R-->>P: Terima B02
    else GREEN lengkap
        P->>R: Serahkan paket existing
        R-->>P: Terima existing dan lewati B02
    end
    P->>E: Jalankan gate
    E-->>P: Hasil gate
    P->>R: Serahkan B03
    R-->>P: Terima kandidat akhir
    P->>D: Simpan paket penutupan
    P->>R: Serahkan B04
    R-->>P: Terima penutupan lokal
```

Diagram menunjukkan hasil yang diterima. Setup gagal, cakupan tidak lengkap, atau review ditolak menghentikan pekerjaan dependen dan menghasilkan rework.

**Bukti minimum RED dan hasil B-01**

RED sah memenuhi seluruh ketentuan berikut:

- Acceptance, kondisi, revisi, dan lokasi sumber jelas.
- Test direview sebelum implementasi perilaku.
- Test berjalan pada baseline sebelum perbaikan, dengan identitas source, test, tree atau patch, dan environment.
- Command, output asli, exit code, waktu, dan cwd tersedia.
- Output mengidentifikasi test dan assertion sasaran yang gagal; setup selesai dan jalur sasaran benar-benar dievaluasi.
- Penyebab gagal sesuai gap, bukan import, konfigurasi, DB, timeout setup, atau skip.
- Fixture valid, isolasi DB terbukti, dan budget tersedia bila berlaku.
- Reviewer menerima hubungan kegagalan dengan acceptance.

Exit nonzero saja tidak membuktikan RED. Kegagalan lain dalam suite dicatat terpisah.

| Hasil baseline | Status dan hasil B-01 setelah review | Dampak |
|---|---|---|
| Test baru atau existing gagal sah pada sasaran | `Diterima`; `RedDiterima` | B-02 dapat siap |
| Log RED historis lengkap dan reuse diterima | `Diterima`; `RedDiterima` | B-02 dapat siap jika binding masih sah |
| Test belum dijalankan | Belum `Diterima`; `BelumAda` | B-02 menunggu |
| Setup atau dependency gagal | `PerluRework`; `BelumAda`; hold terkait | Pulihkan lalu ulang baseline |
| GREEN tetapi kondisi belum tercakup | `PerluRework`; `BelumAda` | Perbaiki test tanpa mengubah perilaku |
| GREEN memenuhi seluruh paket existing | `Diterima`; `ExistingDiterima` | B-02 `TidakBerlaku`; B-03 dapat siap |

**Bukti minimum baseline GREEN untuk jalur existing**

GREEN cukup untuk melewati B-02 hanya jika seluruh syarat berikut dipenuhi:

1. **Scope lengkap:** daftar target dan semua kondisi wajibnya berasal dari sumber terbaca dan disahkan. Kondisi positif, negatif, batas, otorisasi, atau efek samping dicakup sejauh diwajibkan kontrak.
2. **Pemetaan assertion per kondisi:** setiap kondisi memiliki `AssertionCoverage` yang menyebut path/selector, assertion, fixture, hasil diharapkan, dan hasil aktual. Tidak ada kondisi target tanpa bukti.
3. **Eksekusi nyata:** log asli menunjukkan test yang dipetakan berjalan dan lulus. Skip, todo, test tidak terpilih, atau suite hijau tanpa identitas test tidak cukup.
4. **Lapisan sesuai klaim:** mock atau fixture tidak menggantikan dependency yang justru menjadi objek acceptance. Klaim DB, sesi admin, route invalidation, atau integrasi harus dibuktikan pada lapisan yang sesuai.
5. **Binding sah:** kandidat, test, fixture, environment, command, output, dan exit code lengkap. Bukti historis memerlukan keputusan reuse.
6. **Tidak ada perubahan perbaikan perilaku:** baseline merepresentasikan implementasi existing sebelum perbaikan target. Penambahan test boleh dilakukan dan diikat sebagai patch test.
7. **Discrepancy selesai:** dugaan gap sebelumnya dijelaskan dan matriks diperbarui; tidak ada bukti gagal yang relevan diabaikan.
8. **Keputusan reviewer:** reviewer manusia yang ditetapkan menerima cakupan seluruh kondisi, menyatakan tidak ditemukan gap dalam scope dan kandidat tersebut, serta menetapkan B-02 tidak berlaku.

Pelaksana menyiapkan paket; reviewer manusia berwenang menerima kecukupan bukti berdasarkan penugasan yang tercatat. Reviewer tidak boleh mengurangi acceptance. Ambiguitas atau perubahan makna harus diputuskan pemilik requirement sebelum jalur existing diterima.

Keputusan existing hanya menerima baseline acceptance. Gate B-03, antislop yang berlaku, dan penutupan B-04 tetap wajib. Jika sebagian kondisi belum terbukti, seluruh jalur existing checkpoint belum diterima; scope dapat dipecah melalui P-04–P-06 tanpa menghapus kewajiban yang tersisa.

**Paket bukti wajib**

Setiap klaim beres atau lulus pengujian menyertakan:

- Command/output asli, exit code, cwd, dan waktu.
- SHA penuh serta tree atau patch hash.
- Environment nonrahasia, konfigurasi relevan, fixture, dan metode.
- Acceptance serta kondisi yang didukung, batas cakupan, lokasi artefak.
- Reviewer dan keputusan validitas atau reuse.

Klaim penyimpanan atau audit dokumentasi menyertakan command/output pembacaan atau pemeriksaan aktual yang mendukungnya. Keputusan manusia menggunakan rekaman keputusan asli, bukan command rekaan.

Jika typecheck diwajibkan, gunakan executable repository seperti `./node_modules/.bin/tsc --noEmit` setelah keberadaannya diverifikasi. Command tes, lint, dan build ditentukan dari konfigurasi aktual pada P-05. Contoh command dalam design bukan bukti eksekusi.

Rahasia tidak dicetak untuk membuktikan environment.

**Gate, run, dan reuse**

Gate berasal dari acceptance, kontrak bersama, risiko, dan kewajiban repo. Gate bersama dapat mendukung beberapa checkpoint, tetapi setiap checkpoint memiliki keputusan binding dan penutupan sendiri.

Bukti terkait dinilai ulang bila perubahan memengaruhi perilaku, schema, migration, dependency, lockfile, runtime, toolchain, konfigurasi, environment, test, fixture, acceptance, atau metode.

RED historis tetap merekam baseline sebelum perbaikan. GREEN wajib berlaku pada kandidat akhir. Perubahan SHA saja tidak memaksa seluruh suite diulang.

**Aturan rework dan retest berdasarkan dampak**

| Dampak | Titik masuk | Bukti diperbarui |
|---|---|---|
| Gangguan runner terbukti tanpa perubahan kandidat | B-03 | Gate gagal dan alasan acceptance tetap berlaku |
| Dokumentasi atau format tanpa dampak perilaku/test/environment | B-03, atau B-04 jika hanya paket penutupan | Gate terdampak, reuse, dan artefak penutupan |
| Implementasi target berubah; RED dan kontrak tetap relevan | B-02 | GREEN dan gate terdampak |
| Acceptance, assertion, fixture bermakna, metode, atau target berubah | P-04–P-06 bila kontrak berubah, lalu B-01 | Baseline sesuai kontrak; RED sebelum perbaikan jika gap ada |
| Gate mengungkap gap lain | P-04 untuk batas scope, lalu B-01 terkait | Test gap baru, RED, implementasi, GREEN |
| Schema, dependency, runtime, toolchain, environment berubah | Penilaian dampak dahulu | GREEN/gate terdampak; RED jika relevansinya berubah |
| Dampak belum pasti | Hold pada langkah dependen | Audit sampai reviewer menetapkan jalur |

Perubahan antislop mengikuti aturan yang sama. Copy yang merupakan acceptance UI bukan otomatis perubahan kosmetik.

Pada jalur existing, kebutuhan memperbaiki perilaku mengakhiri jalur tanpa implementasi. Gap harus dibuktikan melalui B-01 sebelum B-02 dibuka.

Untuk TASK-179, kebijakan tiga run dan sisa penggunaan harus dibuktikan sebelum E2E, termasuk RED dan retest. Sampai direkonsiliasi, tidak ada run tambahan dijadwalkan. Budget tidak direset dan acceptance tidak dikurangi.

Setelah gate lulus dengan bukti berlaku, pengujian tidak diulang tanpa pemicu tercatat.

**Skenario simulasi**

Setiap skenario website memiliki acceptance ID, environment, data awal, langkah berulang, hasil teramati, bukti, dan penanganan keadaan akhir. Cakupan nonfungsional, sandbox, layanan eksternal, dan runtime chatbot dicatat. Design ini tidak mengarang skenario sebelum sumber tersedia.

**Keputusan kesiapan**

Kategori berikut adalah kategori operasional usulan design. Pemetaan kepada R16 tetap belum terverifikasi sampai P-01.4 diterima.

| Kategori | Kondisi minimum |
|---|---|
| Penyusunan parsial siap direview | Sumber dan kekurangan tercatat; scope serta keluaran per sublangkah jelas |
| Checkpoint tertentu siap Build | Baseline berwenang tersedia; acceptance lengkap; P-04/P-05 konkret; P-06.2 menerima; penugasan, environment, run, antislop, dependency siap |
| Plan menyeluruh siap Build | Baseline proses dan website disahkan, inventaris lengkap, seluruh acceptance terpetakan, pekerjaan tercakup, checkpoint awal siap, dependency eksternal memiliki gate |
| Checkpoint ditutup lokal | B-03 dan B-04 diterima, paket tersimpan, bukti berlaku pada kandidat akhir, kewajiban eksternal tercatat |
| Checkpoint terintegrasi | Penutupan lokal, sinkronisasi wajib, review, Approve owner, dan Git target terbukti |
| Simulasi website lulus | Seluruh acceptance skenario yang diklaim memiliki bukti berlaku dan review, dengan batas environment |
| Seluruh requirement proyek terpenuhi | Semua acceptance wajib baseline disahkan terbukti, review dan kewajiban integrasi terpenuhi, tidak ada requirement wajib tertunda |

Bahan saat ini tidak mendukung checkpoint siap Build atau plan menyeluruh siap Build. B-01–B-04 tetap template bersyarat. Revisi ini merupakan rancangan untuk review; P-01–P-06 tetap membutuhkan artefak pelaksanaan masing-masing.

Final gate dan handoff memuat matriks akhir, batas cakupan, evidence berlaku, keputusan review, fase, hold, penutupan lokal, platform, integrasi, dan langkah berikutnya. Squash atau rebase memerlukan pemetaan perubahan yang direview serta penilaian validitas bukti. TASK-243/244 hanya digunakan setelah tiket diverifikasi.

Kelulusan simulasi dibatasi pada skenario dan environment yang dibuktikan. Kelulusan tersebut tidak menyatakan production-ready atau pemenuhan seluruh proyek ketika kewajiban wajib masih tertunda.