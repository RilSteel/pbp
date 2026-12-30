# Design Document

## Overview

Desain ini mengatur penyelesaian antrean audit existing Fhreiz Fragrance melalui checkpoint kecil yang dapat dihentikan dan direview satu per satu. Hasilnya berupa bukti, temuan, dan pilihan scope pada kartu existing atau chat. Desain ini tidak membuat proyek, tiket, fitur, framework, atau berkas laporan baru di workspace.

Konteks yang sudah terverifikasi dalam requirements adalah delapan parent Backlog milik Shiro dengan 25 subtask. Verifikasi struktur antrean tersebut tidak diulang sebagai pekerjaan implementasi. Urutan parent tetap:

**TASK-092 → TASK-096 → TASK-100 → TASK-104 → TASK-108 → TASK-112 → TASK-116 → TASK-120.**

Subtask berfungsi sebagai rincian bukti parent dan tidak didispatch sendiri. Paling banyak satu parent aktif. TASK-092 memuat dua checkpoint terpisah: langkah 0 recovery dan langkah 1 baseline.

Riwayat dua run CLI tanpa output, `FirstResponseTimeout`, instalasi otomatis pada worktree, serta komentar bahwa hook nonaktif dan Shiro enabled hanya menjadi petunjuk pemeriksaan. Riwayat tersebut tidak membuktikan konfigurasi efektif, responsivitas runner, atau izin retry saat ini. Belum ada laporan baseline yang diterima.

Asumsi berikut **perlu dikonfirmasi**:

- Batas dua hari merupakan batas prioritas dan kapasitas. Tanggal/jam penyerahan, zona waktu, jam kerja per hari, alokasi review, dan batas scope belum ditetapkan.
- TASK-092–124 existing tetap digunakan tanpa salinan tiket, persona pengganti, atau reset retry.
- Shiro melaksanakan audit, Sora mereview bukti, dan Neiru mengoordinasikan checkpoint. Yuuki hanya dilibatkan untuk temuan UI relevan.
- Penerimaan dilakukan pengguna pemilik proyek. Delegasi kepada manusia lain memerlukan identitas, cakupan kewenangan, dan masa berlaku yang tercatat.

Saat rencana pertama diserahkan, Neiru meminta konfirmasi: **tanggal/jam penyerahan dan zona waktu; jam kerja tersedia tiap hari; jendela review dan keputusan manusia; serta batas scope hasil yang diinginkan**. Sebelum jawaban tersedia, kelayakan jadwal berstatus `MENUNGGU KONFIRMASI KAPASITAS`, tanpa janji jam atau asumsi lembur.

Penerimaan laporan audit hanya menerima temuan dalam paket tertentu. Penerimaan tersebut tidak membuktikan kesiapan fitur dan tidak mengizinkan implementasi, perubahan konfigurasi/data, Approve, atau merge.

## Architecture

### Struktur koordinasi

Desain memakai alur operasional pada sistem tiket dan chat existing, bukan layanan aplikasi baru.

```mermaid
flowchart TD
    Q["Antrean parent existing"] --> N["Neiru"]
    N --> G{"Prasyarat langkah terpenuhi"}
    G -- "Tidak" --> B["STOP dan catat hambatan"]
    G -- "Ya" --> A["Pelaksana langkah"]
    A --> E["Paket bukti pada parent"]
    E --> S["Review Sora"]
    S -- "changes" --> R["Revisi bukti pada parent sama"]
    R --> E
    S -- "accepted" --> H["STOP menunggu manusia"]
    H --> D{"Keputusan eksplisit"}
    D -- "MINTA PERUBAHAN" --> R
    D -- "TUNDA" --> W["Catat penundaan"]
    D -- "TERIMA" --> V["Periksa baseline dan kapasitas"]
    V --> G
```

Pelaksana langkah 0 adalah Neiru; pelaksana langkah 1–8 adalah Shiro. Review Sora tetap diperlukan pada seluruh checkpoint. Worker atau reviewer paralel hanya dapat digunakan setelah kebutuhan spesifiknya dijelaskan pada parent, tanpa mengaktifkan parent kedua.

Sebelum melanjutkan, Neiru memastikan:

1. Sora memberikan `accepted` untuk paket yang sama.
2. Manusia berwenang memberikan `TERIMA` yang terikat pada paket tersebut.
3. Bukti masih berlaku terhadap source yang akan menjadi dasar langkah berikutnya.
4. Prasyarat teknis dan dependensi langkah terpenuhi.
5. Estimasi serta kapasitas telah diperbarui dan tidak memerlukan keputusan tradeoff yang belum diberikan.

Penerimaan temuan dengan prasyarat `BELUM DICEK` tidak memenuhi prasyarat teknis yang belum terbukti.

### Urutan checkpoint

```mermaid
flowchart TD
    R["Langkah 0 TASK-092 Recovery"] --> B["Langkah 1 TASK-092 Baseline"]
    B --> I["Langkah 2 TASK-096 Inventaris"]
    I --> C{"Kapasitas disetujui"}
    C -- "Belum" --> W["STOP keputusan jadwal"]
    C -- "Ya" --> P["Langkah 3 TASK-100 Pembayaran"]
    P --> T["Langkah 4 TASK-104 Token dan order"]
    T --> H["Langkah 5 TASK-108 Webhook"]
    H --> O["Langkah 6 TASK-112 POS"]
    O --> E["Langkah 7 TASK-116 Coverage"]
    E --> K["Langkah 8 TASK-120 Konsolidasi"]
```

Setiap perpindahan pada diagram melewati review Sora, penerimaan manusia, dan pemeriksaan ulang kondisi kelanjutan. Panah tidak berarti dispatch otomatis.

### Batas audit read-only

Audit mengizinkan pembacaan yang aman atas metadata Git, source relevan, log existing, serta konfigurasi dan diagnostik melalui antarmuka read-only yang tersedia.

Eksplorasi codebase wajib dimulai dengan `codebase_search`. Jika operasi tidak tersedia atau gagal, pelaksana menyimpan respons atau penolakan asli dan menandai pemeriksaan terkait `BELUM DICEK`. Pelaksana tidak mengganti metode eksplorasi secara diam-diam.

Selama audit, dilarang:

- Mengedit source, laporan, atau temp script di workspace.
- Melakukan install, migration, seed, db push, mutasi DB, Docker start, atau cache deletion.
- Menjalankan dev server, browser, sandbox, suite test, build, `tsc`, atau lint.
- Membaca atau mencetak nilai secret.

Hasil disimpan Neiru pada kartu existing atau chat. Jika suatu sumber tidak dapat diperiksa tanpa membuka secret, bagian tersebut tetap `BELUM DICEK`.

### Identitas source dan perubahan baseline

Setiap laporan memiliki baseline dan versi. Referensi source commit menggunakan hash penuh serta path dan baris dari revisi tersebut.

Source tracked yang berubah dan file untracked memakai identitas `WORKTREE`: HEAD dasar, status file, hash konten, waktu pengambilan, dan cuplikan bernomor baris. Isi tersebut tidak boleh dinyatakan sebagai isi commit HEAD. Bukti stash menggunakan object ID stash dan path yang diperiksa.

Perubahan HEAD atau konten yang dirujuk memicu pemeriksaan dampak:

```mermaid
flowchart TD
    C["Perubahan baseline terdeteksi"] --> M["Petakan bukti dan kesimpulan terdampak"]
    M --> R["Periksa ulang source terkait"]
    R --> V["Terbitkan versi laporan baru"]
    V --> S["Review Sora"]
    S --> H["STOP penerimaan ulang manusia"]
```

Penerimaan lama tetap tercatat untuk paket sebelumnya. Hasil eksekusi historis tetap berlaku hanya pada revisi asalnya dan tidak dipindahkan ke revisi baru.

## Components and Interfaces

### Pembagian tanggung jawab

| Komponen operasional | Pemilik | Input | Output dan batas |
|---|---|---|---|
| Pengelola antrean dan checkpoint | Neiru | Parent existing, dependensi, keputusan | Satu parent aktif, catatan STOP, status menunggu, handoff |
| Pemeriksaan recovery | Neiru | TASK-092, riwayat run, konfigurasi aktual | Matriks prasyarat dan bukti runner; tidak mengubah konfigurasi |
| Pengumpulan bukti audit | Shiro | Baseline diterima, source dan log existing | Matriks temuan dan bukti terikat revisi |
| Review bukti | Sora | Paket laporan tertentu | `accepted` atau `changes`, alasan, revisi, keterbatasan |
| Review UI relevan | Yuuki | Temuan UI beserta kewajiban dan bukti | Penilaian terbatas pada temuan; tidak menambah redesign |
| Penerimaan dan keputusan scope | Pengguna atau delegasi sah | Paket keputusan | `TERIMA`, `MINTA PERUBAHAN`, atau `TUNDA` |
| Estimasi kapasitas | Neiru | Baseline, inventaris, progres, ketersediaan | Rentang kerja, review, revisi, waktu tunggu, dan tradeoff |

### Kontrak antarmuka bukti

Nama operasi recovery mengikuti antarmuka yang benar-benar tersedia dan terdokumentasi. Desain tidak mengasumsikan endpoint, kontrol UI, preview dispatch, atau probe tertentu tersedia.

| Antarmuka | Kontrak penggunaan |
|---|---|
| `codebase_search` | Digunakan sebelum pembacaan source relevan; catat parameter nonsecret, respons asli, waktu, dan request ID bila tersedia |
| Pembacaan source dan Git | Read-only; catat command, output asli, exit code, waktu, workspace, dan revisi |
| Detail persona dan konfigurasi efektif | Buktikan identitas, enabled, runner, hubungan dengan TASK-092, serta override yang berlaku |
| Status atau diagnostik runner | Harus terdokumentasi dan read-only; catat koneksi, kemampuan menerima pekerjaan, versi bila tersedia, serta pekerjaan penghalang |
| Probe runner | Hanya digunakan setelah efek sampingnya terbukti aman; bukan run audit percobaan |
| Kartu existing atau chat | Menyimpan laporan, review, keputusan, keterbatasan, dan handoff tanpa berkas workspace baru |

Metadata yang tidak disediakan antarmuka ditulis `tidak tersedia`, bukan diambil dari antarmuka lain atau direka. Jika command tidak menyediakan exit code, kesimpulan yang bergantung pada keberhasilannya tetap `BELUM DICEK`. API yang memang tidak menyediakan exit code menggunakan respons asli dan metadata API sebagai bukti, dengan keterbatasannya dicatat.

### Kontrak langkah operasional

Setiap catatan langkah memuat nomor, parent, pemilik, input, output, konteks yang sudah selesai, asumsi **perlu dikonfirmasi**, baseline, serta STOP. Revisi bukti kembali ke STOP pada langkah dan parent yang sama.

#### 0. Recovery — TASK-092

**Pemilik:** Neiru.  
**Konteks:** Struktur antrean sudah terverifikasi; kegagalan run dan komentar konfigurasi merupakan riwayat.  
**Input:** TASK-092, riwayat run, dokumentasi sesuai versi, dan konfigurasi efektif yang tersedia.  
**Asumsi perlu dikonfirmasi:** Ketersediaan antarmuka read-only dan nilai konfigurasi aktual.  
**Output:** Matriks enam pemeriksaan berikut.

| Pemeriksaan | Bukti yang diperlukan |
|---|---|
| Persona Shiro | ID, enabled, runner terpilih, hubungan dengan TASK-092 |
| Runner | Identitas, versi bila tersedia, koneksi, kemampuan menerima pekerjaan, sesi atau pekerjaan penghalang |
| Intent `investigate` | Dukungan versi runner serta nilai efektif atau preview read-only untuk TASK-092 |
| Worktree | Pembentukan worktree efektif nonaktif dan sumber override |
| Hook install | Registrasi, trigger, aksi, status, scope global/proyek/persona/task yang didukung, dan precedence |
| Retry | Batas efektif, penghitung terpakai, kegagalan yang mengonsumsi batas, cooldown/backoff, kondisi percobaan berikutnya |

Setiap baris memuat kondisi wajib, sumber aktual, operasi baca, waktu pengambilan, indikator, bukti asli, dan hasil `TERVERIFIKASI SESUAI`, `TERVERIFIKASI TIDAK SESUAI`, atau `BELUM DICEK`.

Probe hanya digunakan jika terbukti tidak membuat worktree, menjalankan hook, install, atau memutasi workspace/data. Respons, durasi, dan timeout dicatat. Tanpa probe aman, responsivitas tetap `BELUM DICEK`.

Kontrol recovery harus diverifikasi fungsi serta efek sampingnya sebelum diusulkan. Perubahan konfigurasi, restart runner, atau peluncuran run membutuhkan tindakan recovery terpisah yang disetujui manusia. Setelah perubahan, pemeriksaan terdampak diulang.

**STOP:** Sora mereview matriks dan respons atau penolakan asli; manusia menerima paketnya. Langkah 1 hanya boleh berjalan jika seluruh prasyarat eksekusi terverifikasi sesuai. Penerimaan laporan berisi hambatan tidak membuka blokir.

#### 1. Baseline — TASK-092, subtask 093–095

**Pemilik:** Shiro.  
**Konteks:** Recovery telah diterima dan prasyarat sesuai; verifikasi struktur antrean tidak diulang.  
**Input:** Workspace aktual, laporan historis, dan bukti recovery.  
**Asumsi perlu dikonfirmasi:** Kepemilikan perubahan pengguna yang belum diketahui.  
**Output:** Branch, HEAD penuh, `git status` sebelum/sesudah, `git log`, daftar stash, inventaris tracked/untracked/stash, dan matriks klaim historis dibanding source aktual.

Jika dokumentasi menyebut “belum” tetapi commit atau source menunjukkan pekerjaan terkait, audit ulang log dan isi file dilakukan sebelum mengambil kesimpulan. Keberadaan commit tidak membuktikan acceptance criteria historis terpenuhi.

Neiru menyertakan estimasi awal berdasarkan baseline yang tersedia.

**STOP:** Tunjukkan command, output asli, exit code, identitas workspace, referensi source terikat revisi, serta perbedaan dokumentasi dan kode. Sora mereview klasifikasi dan keterbatasan; manusia menerima paket baseline sebelum langkah 2.

#### 2. Inventaris pemeriksaan — TASK-096, subtask 097–099

**Pemilik:** Shiro.  
**Konteks:** TASK-092 telah diterima; pemeriksaan runtime baru tetap dilarang.  
**Input:** Baseline dan log pemeriksaan existing.  
**Asumsi perlu dikonfirmasi:** Kelengkapan metadata log dan kondisi worktree saat eksekusi historis.  
**Output:** Inventaris sumber, tanggal, revisi eksekusi, keadaan worktree bila tersedia, command, output asli, exit code, dan seluruh diagnostik TypeScript yang tersedia.

Output terpotong ditandai terbuka; diagnostik tidak dipilih hanya sebagian. Sebab terbukti dipisahkan dari hipotesis dan bukti tambahan yang diperlukan. Log dari revisi lain tidak digunakan sebagai bukti kelulusan baseline saat ini.

**STOP:** Tunjukkan log dan diagnostik asli beserta metadata atau gap-nya. Neiru memperbarui estimasi. Setelah penerimaan inventaris, TASK-100 tetap tertahan sampai keputusan kapasitas dan jadwal diberikan secara terpisah.

#### 3. Guard pembayaran — TASK-100, subtask 101–103

**Pemilik:** Shiro.  
**Konteks:** TASK-096 diterima dan keputusan kapasitas mengizinkan kelanjutan.  
**Input:** Baseline, implementasi pembayaran, source test existing.  
**Asumsi perlu dikonfirmasi:** Kondisi runtime yang tidak didukung bukti existing.  
**Output:** Matriks pembatasan metode `ONLINE`, perilaku konfigurasi Midtrans kosong tanpa membuka secret, serta pengulangan payload sama dan berbeda beserta respons dan pengaruh pada order/stok.

**STOP:** Tunjukkan referensi implementasi dan assertion terikat revisi, klasifikasi temuan, dampak, prioritas, dan perilaku yang belum terbukti runtime. Source assertion tidak dinyatakan sebagai test lulus.

#### 4. Token dan perjalanan order — TASK-104, subtask 105–107

**Pemilik:** Shiro.  
**Konteks:** TASK-100 telah diterima.  
**Input:** Source token, ownership, total order, dan UI existing.  
**Asumsi perlu dikonfirmasi:** Kewajiban UI yang belum memiliki sumber keputusan eksplisit.  
**Output:** Matriks token retry, ownership, total termasuk ongkir, status UI, respons pengubah tampilan, dan order manual lama yang diperiksa terpisah dari order baru.

**STOP:** Tunjukkan source dan assertion terikat revisi serta batas bukti runtime. Yuuki dilibatkan hanya untuk temuan UI relevan. Preferensi tampilan tidak disebut cacat tanpa kewajiban dan bukti penyimpangan.

#### 5. Webhook — TASK-108, subtask 109–111

**Pemilik:** Shiro.  
**Konteks:** TASK-104 telah diterima.  
**Input:** Handler webhook, layanan transisi order, assertion existing.  
**Asumsi perlu dikonfirmasi:** Keamanan concurrency yang belum didukung bukti memadai.  
**Output:** Tabel status awal, notifikasi, guard, mutasi, respons, dan assertion terkait.

Penelusuran mencakup signature; pemetaan `transaction_id` ke `paymentTransactionId`; idempotency; batas transaksi DB; duplicate dan concurrent deliveries; order, histori, dan stok; ownership decrement pada checkout; transient failure menjadi 5xx; final-status guard sebelum gross amount; serta total termasuk ongkir server-side.

**STOP:** Tunjukkan tabel transisi dan bukti atomicity terikat revisi. Pisahkan pelanggaran terbukti, risiko dengan interleaving yang dijelaskan, dan gap eksekusi. Keamanan race tetap `BELUM DICEK` jika bukti tidak memadai.

#### 6. Operasional POS — TASK-112, subtask 113–115

**Pemilik:** Shiro.  
**Konteks:** TASK-108 telah diterima.  
**Input:** Source POS, Tandai Lunas, polling, expiry, cleanup.  
**Asumsi perlu dikonfirmasi:** Kewajiban recovery yang belum bersumber pada scope diterima.  
**Output:** Matriks kemampuan, mutasi status/data, penyimpanan state, dan pemulihan setelah refresh atau tab ditutup berdasarkan source.

**STOP:** Tunjukkan jalur yang ditelusuri dan referensi terikat revisi. Recovery yang tidak ditemukan harus disertai batas penelusuran dan sumber kebutuhan sebelum diklasifikasikan sebagai gap kemampuan. Satu pencarian kosong bukan bukti bug.

#### 7. Coverage E2E — TASK-116, subtask 117–119

**Pemilik:** Shiro.  
**Konteks:** TASK-112 telah diterima; tidak ada izin menjalankan browser atau sandbox.  
**Input:** Inventaris test, konfigurasi nonsecret, log existing.  
**Asumsi perlu dikonfirmasi:** Prasyarat pembuktian UI berikutnya yang belum tersedia.  
**Output:** Coverage map yang membedakan mock, integration, UI, dan sandbox nyata; alur, assertion, batas mock, dependensi eksternal, source, dan revisi hasil eksekusi.

Rencana pembuktian UI berikutnya hanya menggunakan Sokudo E2E, tanpa menambah framework atau menjalankannya dalam audit.

**STOP:** Tunjukkan sumber setiap klaim coverage. Bedakan skenario tersedia, eksekusi terbukti pada revisi tertentu, dan `BELUM DICEK`. Ketiadaan test atau log diklasifikasikan sebagai gap bukti kecuali ada bukti terpisah tentang cacat atau gap kemampuan.

#### 8. Konsolidasi — TASK-120, subtask 121–124

**Pemilik:** Shiro; Neiru mencatat keputusan dan handoff.  
**Konteks:** TASK-116 dan hasil parent terdahulu telah diterima.  
**Input:** Paket hasil yang diterima, baseline awal, source aktual.  
**Asumsi perlu dikonfirmasi:** Scope implementasi dan kapasitas berikutnya.  
**Output:** Matriks bukti, baseline akhir, perbedaan baseline, gap, kandidat verifikasi, dan kandidat implementasi.

Baseline akhir mencakup branch, HEAD penuh, status workspace, identitas konten worktree, command, output, dan exit code asli. Perubahan baseline menghasilkan pemetaan bukti lama/baru, pemeriksaan ulang kesimpulan terdampak, serta penerimaan ulang yang diperlukan.

Kandidat mencantumkan kewajiban, bukti, pemicu, dampak, keterpaparan, workaround, prioritas, hasil yang diinginkan, dan kebutuhan verifikasi. Kosmetik/refactor tetap kandidat tertunda.

**STOP:** Sora mereview konsolidasi dan alasan prioritas. Manusia menerima paket serta menentukan scope berikutnya secara eksplisit. Audit selesai tidak berarti fitur siap rilis; seluruh `BELUM DICEK` dan coverage tertunda tetap tercantum.

### Mekanisme keputusan manusia

Paket keputusan berisi parent, nomor langkah, versi laporan, revisi source atau baseline, review Sora, keterbatasan, dan tindakan berikutnya.

Penerimaan sah menyebut paket atau membalasnya secara eksplisit, misalnya `TERIMA TASK-092 langkah 1, laporan v2, baseline HASH_PENUH`.

Neiru mencatat identitas pemberi keputusan, waktu dan zona waktu, tautan atau kutipan pesan asli, kewenangan, serta keputusan. Respons ambigu, reaksi, pihak tanpa kewenangan, atau ketiadaan respons menghasilkan `MENUNGGU KEPUTUSAN MANUSIA`.

Catatan menunggu memuat sejak kapan, pemilik keputusan, tindakan tertahan, dan waktu tindak lanjut yang disepakati. Jika belum ada, waktu tindak lanjut ditulis **perlu dikonfirmasi**. Saat tindak lanjut terlewati atau kapasitas terancam, Neiru mengajukan kembali tiga pilihan keputusan melalui parent atau chat yang sama beserta dampaknya. Tidak ada persetujuan otomatis.

### Perhitungan kapasitas

Estimasi dibuat setelah baseline pertama, diperbarui saat TASK-096 STOP, dan ditinjau pada setiap penerimaan checkpoint, perubahan baseline, temuan besar, kegagalan recovery, atau revisi bukti.

| Unsur estimasi | Isi wajib |
|---|---|
| Audit tersisa | Identitas langkah, jumlah, dependensi, rentang kerja aktif per langkah, dasar estimasi |
| Checkpoint | Jumlah checkpoint tersisa, waktu review Sora, review dan keputusan manusia |
| Revisi bukti | Rentang putaran dan waktu kerja per putaran |
| Perbaikan terbatas | Kandidat berbukti, rentang langkah, waktu implementasi, tes, perbaikan hasil tes, review |
| Waktu tunggu | Hambatan eksternal dan penantian keputusan, terpisah dari kerja aktif |
| Total | Rentang yang memperhitungkan urutan dependensi dan kapasitas setiap pemilik |
| Ketidakpastian | Asumsi, data hilang, skenario bersyarat |

Scope yang belum diketahui ditulis **belum dapat diestimasi**, bukan nol. Kapasitas menyisakan alokasi eksplisit dalam satuan waktu untuk review manusia, keputusan scope, revisi bukti, dan perbaikan terbatas bila disetujui.

Scope realistis hanya jika batas atas estimasi muat pada jam tersedia dan jendela review. Jika hanya batas bawah muat, kelayakan bersyarat memerlukan tradeoff manusia. Pilihannya berupa pengurangan hasil yang dijanjikan, penundaan, checkpoint estimasi tambahan, atau penyesuaian tenggat. Coverage yang tertunda tetap dicatat dan dependensi tidak dilewati.

## Data Models

Model berikut adalah struktur catatan pada kartu existing atau chat, bukan tabel database baru.

### Paket laporan dan baseline

| Model | Field utama |
|---|---|
| `Checkpoint` | Parent, nomor langkah, pemilik, input, output, konteks selesai, asumsi, dependensi, baseline, versi laporan, status, kriteria STOP |
| `Baseline` | ID, branch, HEAD penuh, workspace, waktu, bukti status sebelum/sesudah, perubahan tracked/untracked, stash, kepemilikan, identitas konten |
| `Report` | Parent, langkah, versi, baseline, daftar ID bukti, temuan, keterbatasan, perubahan dari versi sebelumnya |
| `Evidence` | ID, jenis, klaim yang didukung, operasi/command, parameter nonsecret, output atau respons asli, exit code atau `tidak tersedia`, waktu, workspace, revisi, request/run ID, keterbatasan |
| `SourceReference` | Jenis `COMMIT`, `WORKTREE`, atau `STASH`; hash/object ID; path; baris; metadata konten yang relevan |

Contoh bentuk referensi commit adalah `HASH_PENUH:src/lib/example.ts:20–35`. Referensi log historis menyimpan revisi eksekusinya sendiri, terpisah dari revisi source laporan saat ini.

### Temuan dan pembuktian

Setiap baris matriks temuan memuat:

| Field | Makna |
|---|---|
| ID temuan | Identitas stabil untuk ditelusuri lintas versi laporan |
| Skenario dan pemicu | Kondisi yang sedang dinilai |
| Perilaku diharapkan | Hasil menurut kewajiban atau keputusan eksplisit |
| Sumber kewajiban/desain | Dasar penilaian dan tradeoff yang berlaku |
| Perilaku ditemukan | Hasil penelusuran dengan batas kesimpulan |
| ID bukti dan revisi | Hubungan ke bukti individual serta baseline |
| Status pembuktian | Dasar source, eksekusi existing, atau `BELUM DICEK`; menyebut batasnya |
| Klasifikasi | Salah satu kategori di bawah |
| Dampak dan keterpaparan | Dampak terbukti/potensial, pemicu, ketidakpastian |
| Prioritas dan alasan | Prioritas implementasi atau verifikasi yang dibedakan |
| Kebutuhan tambahan | Bukti atau keputusan yang belum tersedia |

| Klasifikasi | Syarat |
|---|---|
| `CACAT` | Kewajiban eksplisit berlaku dan penyimpangan terbukti; dasar source atau runtime dinyatakan |
| `GAP KEMAMPUAN` | Kemampuan wajib dalam scope diterima tidak tersedia pada jalur yang ditelusuri; batas penelusuran dijelaskan |
| `GAP BUKTI` | Bukti perilaku atau gate belum tersedia; tidak menyatakan implementasi gagal |
| `RISIKO` | Jalur kegagalan masuk akal berdasarkan source/konfigurasi; kejadian atau pelanggaran belum terbukti |
| `KEPUTUSAN DESAIN` | Sesuai keputusan eksplisit yang berlaku dan tidak bertentangan dengan kewajiban lain |
| `BELUM DICEK` | Bukti belum cukup untuk menentukan perilaku atau klasifikasi |

Tanpa sumber kewajiban, atau jika keputusan bertentangan dan klasifikasi diperdebatkan, bagian terkait ditandai **perlu dikonfirmasi**.

`P0` berlaku untuk cacat/gap kemampuan terbukti yang memungkinkan pelanggaran integritas pembayaran/data, akses tanpa hak, atau blokir perjalanan pembeli kritis tanpa workaround. `P1` berlaku untuk cacat/gap kemampuan wajib dengan dampak terbatas atau workaround. `P2` mencakup peningkatan opsional, kosmetik, atau refactor.

Risiko dan gap bukti memiliki prioritas verifikasi tersendiri berdasarkan dampak potensial dan keterpaparan yang didukung bukti. Keduanya tidak diberi label cacat P0. Frekuensi dan jumlah pengguna terdampak tidak diisi dengan perkiraan tanpa dasar.

### Review, keputusan, dan penantian

| Model | Field utama |
|---|---|
| `Review` | Reviewer, parent, langkah, versi laporan, revisi source, `accepted`/`changes`, alasan, keterbatasan yang dinilai |
| `DecisionPackage` | Identitas paket, parent, langkah, versi laporan, baseline, review Sora, keterbatasan, tindakan berikutnya |
| `HumanDecision` | Paket, identitas manusia, kewenangan/delegasi, waktu beserta zona waktu, pesan asli, keputusan |
| `Delegation` | Pemberi delegasi, penerima, cakupan, masa berlaku, pesan otorisasi |
| `WaitRecord` | Status menunggu, sejak kapan, pemilik keputusan, tindakan tertahan, tindak lanjut, dampak kapasitas |
| `RecoveryCheck` | Kondisi wajib, sumber aktual, operasi, indikator, bukti, waktu, hasil pemeriksaan |
| `CapacityEstimate` | Versi estimasi, kapasitas terkonfirmasi, rentang per langkah/pemilik, review, revisi, tunggu, ketidakpastian, keputusan tradeoff |

Status checkpoint dipisahkan dari kelayakan kelanjutan. Laporan dapat diterima sebagai temuan sementara kelanjutan tetap terblokir. Status tiket sendiri bukan bukti penerimaan.

## Error Handling

| Kondisi | Penanganan dan konsekuensi |
|---|---|
| `codebase_search` tidak tersedia/gagal | Simpan penolakan asli; pemeriksaan terkait `BELUM DICEK`; tidak mengganti eksplorasi diam-diam |
| Sumber mengandung secret yang tidak dapat dipisahkan | Jangan buka atau cetak; catat keterbatasan |
| Metadata bukti wajib hilang | Catat field yang hilang; kesimpulan bergantung padanya `BELUM DICEK` |
| Log terpotong atau diagnostik tidak lengkap | Pertahankan seluruh bagian tersedia dan nyatakan batasnya; tidak mengklaim inventaris lengkap |
| Dokumentasi berbeda dengan commit/source | Audit ulang log dan file sebelum memakai salah satu klaim |
| Runner gagal, menolak, timeout, atau tanpa output | Catat request/run ID, waktu mulai/akhir atau durasi, timeout efektif, output parsial, dan alasan recovery berikutnya |
| Retry efektif atau penghitung tidak diketahui | Tahan percobaan tambahan; tidak memakai tiket/persona pengganti |
| Scope override hook tidak dapat diperiksa | Klaim install otomatis nonaktif tetap `BELUM DICEK` |
| Recovery membutuhkan mutasi | Ajukan tindakan terpisah dengan efek samping; setelah disetujui dan dilakukan, ulangi pemeriksaan terdampak |
| Sora meminta perubahan | Revisi bukti pada parent sama dan kembali ke STOP |
| Respons manusia ambigu/tidak berwenang | `MENUNGGU KEPUTUSAN MANUSIA`; tidak lanjut |
| Laporan/source berubah setelah diterima | Pertahankan penerimaan lama untuk paket lama; review dan penerimaan ulang kesimpulan terdampak |
| Menunggu melewati tindak lanjut | Ajukan kembali pilihan keputusan pada kanal sama dengan dampak kapasitas; tidak melewati gate |
| Kapasitas tidak cukup atau terlalu tidak pasti | Tahan langkah berikutnya untuk keputusan tradeoff |
| Scope implementasi dipilih sebelum audit selesai | Catat checkpoint penghentian, parent tertunda, baseline terakhir diterima, dan batas bukti |
| Hasil masih menunggu penerimaan, Approve, atau merge wajib | Catat status menunggu; jangan nyatakan Done |

Tidak ada retry buta, perpindahan kewenangan otomatis, atau penghilangan coverage untuk memenuhi tenggat.

## Testing Strategy

### Validasi desain operasional

Validasi selama audit berupa pemeriksaan dokumen, source, metadata, dan bukti existing. Tidak ada suite test, build, `tsc`, lint, browser, sandbox, atau pemeriksaan runtime baru yang dijalankan.

Sora memeriksa skenario berikut terhadap catatan checkpoint:

| Skenario | Hasil yang wajib terlihat |
|---|---|
| Sora `accepted`, manusia belum menjawab | STOP tetap berlaku; catatan menunggu lengkap |
| Manusia menerima laporan recovery dengan prasyarat belum terbukti | Temuan diterima, eksekusi tetap terblokir |
| Paket v2 diterbitkan setelah v1 diterima | Penerimaan v1 tidak digunakan untuk v2 |
| Source worktree berbeda dari HEAD | Label `WORKTREE`, hash konten, status, waktu, dan cuplikan tersedia |
| Source test berisi assertion tanpa log | Hanya keberadaan assertion yang dinyatakan terbukti |
| Log lulus berasal dari revisi lain | Revisi asal dicatat; tidak menjadi kelulusan baseline baru |
| Retry counter tidak tersedia | Tidak ada dispatch tambahan |
| TASK-096 diterima, kapasitas belum dikonfirmasi | TASK-100 tetap tertahan pada keputusan jadwal |
| Tidak ada test untuk suatu fitur | Gap bukti; tidak otomatis diklasifikasikan cacat |
| Temuan berprioritas P0 | Ada kewajiban, penyimpangan/ketidaktersediaan terbukti, dampak, dan alasan tanpa workaround |
| Scope dikurangi | Parent dan coverage tertunda tetap terlihat |
| Baseline akhir berubah | Ada pemetaan bukti terdampak, pemeriksaan ulang, dan kebutuhan penerimaan ulang |

Klaim “beres”, “lulus”, “pulih”, atau “siap” harus memiliki bukti asli yang sesuai. Klaim berbasis command wajib menyertakan command, output asli, dan exit code. Penerimaan manusia tidak menggantikan bukti teknis.

### Rencana verifikasi implementasi terpisah

Implementasi hanya direncanakan dari hasil audit yang diterima dan scope terpisah yang disetujui. Gap bukti menghasilkan kandidat verifikasi. Mitigasi risiko membutuhkan penerimaan eksplisit terhadap risiko dan asumsi dasarnya.

Setiap langkah implementasi wajib memiliki nomor, pemilik, input/output, baseline, batas file atau perilaku yang boleh berubah, dependensi, serta STOP. Sebelum dimulai, Sora mereview acceptance criteria dan rencana tes; manusia menerima paketnya.

Matriks tes setiap langkah memuat:

| Field | Isi wajib |
|---|---|
| Acceptance criterion | Perilaku terukur yang harus dibuktikan |
| Kasus | Positif serta negatif, retry, concurrency, atau regresi bila relevan |
| Kondisi awal | State aplikasi/data, revisi, dan isolasi lingkungan |
| Input atau tindakan | Operasi yang diuji |
| Hasil diharapkan | Respons, perubahan state, serta mutasi yang boleh atau tidak boleh terjadi |
| Metode verifikasi | Command atau prosedur nyata yang dipilih setelah scope diketahui |
| Lingkungan dan prasyarat | DB test, layanan eksternal, konfigurasi, install, dan efek samping |
| Hasil aktual | Output asli, exit code, revisi diuji, dan bukti tiap kasus |

Prasyarat install dan `prisma generate` mencakup pemeriksaan konfigurasi Prisma serta adapter runtime yang berlaku, tanpa membuka secret. Penggunaan DB harus menjelaskan isolasi data test. Tindakan tersebut hanya dilakukan dalam scope implementasi yang mengizinkannya, bukan perluasan audit read-only.

Verifikasi UI menggunakan Sokudo E2E dengan bukti terikat build atau revisi yang diuji. Keberadaan test baru tidak membuktikan kelulusan.

**STOP sebelum implementasi:** Scope, acceptance criteria, hasil yang diharapkan, lingkungan, dan rencana tes telah direview Sora serta diterima manusia. Jika hasil atau lingkungan belum dapat ditentukan, langkah tetap menunggu.

**STOP setelah implementasi:** Tunjukkan diff terikat revisi, hasil setiap kasus, command, output asli, exit code, dan revisi yang diuji. Kasus wajib yang gagal, belum dijalankan, atau hanya terbukti pada revisi sebelum perubahan relevan membuat langkah tetap belum selesai. Acceptance criteria dan tes tidak boleh dilonggarkan diam-diam.

Setelah semua kriteria didukung bukti, Sora mereview hasil dan manusia memberikan penerimaan eksplisit. Neiru memperbarui parent atau handoff pada checkpoint yang sama agar status, revisi, bukti tes, dan pekerjaan tersisa tetap selaras.