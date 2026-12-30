# Requirements Document

## Introduction

Dokumen ini menetapkan persyaratan rencana operasional untuk menyelesaikan antrean audit existing Fhreiz Fragrance secara bertahap. Rencana memperkaya tiket existing, bukan membuat proyek, fitur, atau tiket duplikat.

Konteks yang telah terverifikasi melalui `kanban_get_task` adalah delapan parent Backlog yang ditugaskan kepada Shiro dengan 25 subtask. Urutan dependensinya adalah TASK-092 → TASK-096 → TASK-100 → TASK-104 → TASK-108 → TASK-112 → TASK-116 → TASK-120. Subtask merupakan rincian bukti pada parent dan tidak didispatch sendiri.

Riwayat TASK-092 mencatat dua run CLI tanpa output, `FirstResponseTimeout`, serta instalasi otomatis pada worktree. Komentar lebih baru menyebut hook telah nonaktif dan Shiro enabled. Semua catatan tersebut merupakan bukti historis, bukan konfirmasi konfigurasi atau kesiapan runner saat ini. Belum ada laporan baseline yang diterima.

Pekerjaan verifikasi antrean yang telah dilakukan tidak perlu diulang sebagai implementasi. Status kode, penyelesaian implementasi historis, dan kelayakan fitur harus ditentukan dari bukti aktual, bukan percakapan. Delapan parent tersebut mencakup audit; scope implementasi berikutnya belum diketahui.

Penerimaan hasil merupakan keputusan manusia pemilik proyek, yaitu pengguna solo developer Fhreiz Fragrance. Penilaian Sora merupakan review bukti dan tidak menggantikan keputusan tersebut. Setiap keputusan terikat pada langkah, versi laporan, serta revisi source yang diperiksa.

## Assumptions

Ketiga asumsi berikut **perlu dikonfirmasi**:

- Tenggat dua hari digunakan sebagai batas prioritas dan kapasitas, bukan jaminan seluruh audit dan implementasi selesai; tanggal/jam penyerahan, zona waktu, kapasitas kerja pengguna, serta ketersediaan review perlu dikonfirmasi sebelum membuat jadwal jam.
- Rencana memakai TASK-092–124 existing, tidak membuat salinan tiket atau mereset batas retry melalui tiket/persona baru.
- Shiro pelaksana audit, Sora reviewer bukti, Neiru koordinator; Yuuki dilibatkan hanya jika ada temuan UI relevan. Review manusia tetap wajib. Delegasi keputusan penerimaan kepada manusia lain hanya berlaku setelah pengguna mencatat identitas penerima delegasi, cakupan kewenangan, dan masa berlakunya.

### Requirement 1 — Pengelolaan Antrean dan Checkpoint

**User Story:** As a solo developer mahasiswa, I want audit dijalankan satu parent per checkpoint, so that saya dapat meninjau bukti dan menghentikan pekerjaan tanpa kehilangan konteks.

#### Acceptance Criteria

1. WHEN rencana eksekusi disusun, THEN Neiru SHALL menggunakan delapan parent existing beserta 25 subtask sebagai rincian bukti, tanpa membuat tiket duplikat atau mendispatch subtask sendiri.
2. WHEN parent berikutnya dipilih, THEN Neiru SHALL mengikuti urutan TASK-092 → TASK-096 → TASK-100 → TASK-104 → TASK-108 → TASK-112 → TASK-116 → TASK-120 dan menjaga paling banyak satu parent aktif.
3. WHEN langkah dicatat pada parent, THEN Neiru SHALL mencantumkan nomor langkah, pemilik, input, output, konteks pekerjaan yang telah selesai agar tidak diulang, asumsi yang belum pasti bertanda “perlu dikonfirmasi”, serta STOP dengan kriteria review konkret.
4. WHEN Shiro menyerahkan hasil suatu langkah, THEN Sora SHALL menilai bukti sebagai `accepted` atau `changes` disertai alasan, versi laporan, revisi source, dan keterbatasan yang dinilai; Neiru SHALL mencatat penilaian tersebut pada parent.
5. IF Sora meminta perubahan, THEN Shiro SHALL merevisi bukti pada parent yang sama dan kembali ke STOP tanpa melanjutkan dependensi berikutnya.
6. WHEN Sora menyatakan `accepted`, THEN Neiru SHALL mempertahankan STOP sampai pengguna pemilik proyek atau delegasi manusia yang sah memberikan keputusan penerimaan eksplisit sebelum langkah atau parent berikutnya dijalankan.
7. WHEN penerimaan manusia diminta, THEN Neiru SHALL menyajikan paket keputusan berisi ID parent, nomor langkah, versi laporan, revisi source, hasil review Sora, keterbatasan bukti, dan tindakan berikutnya yang diusulkan.
8. WHEN manusia memberi keputusan, THEN Neiru SHALL mencatat identitas pemberi keputusan, waktu beserta zona waktu, tautan atau kutipan pesan asli, dan keputusan `TERIMA`, `MINTA PERUBAHAN`, atau `TUNDA` pada parent. Sinyal penerimaan yang sah SHALL menyebut paket keputusan atau secara eksplisit membalas paket tersebut, misalnya `TERIMA TASK-092 langkah 1, laporan v2, baseline <hash>`.
9. IF respons ambigu, berasal dari pihak tanpa kewenangan, berupa reaksi tanpa keputusan eksplisit, atau belum ada respons, THEN Neiru SHALL mencatat `MENUNGGU KEPUTUSAN MANUSIA` dan mempertahankan STOP; diam, lewatnya waktu, status tiket, atau `accepted` dari Sora SHALL NOT dianggap sebagai persetujuan.
10. WHEN checkpoint menunggu keputusan, THEN Neiru SHALL mencatat sejak kapan menunggu, pemilik keputusan, tindakan yang tertahan, dan waktu tindak lanjut yang disepakati. IF waktu tindak lanjut belum disepakati, THEN status SHALL tetap menunggu dengan waktu tindak lanjut “perlu dikonfirmasi”, tanpa tenggat persetujuan otomatis.
11. IF waktu tindak lanjut yang disepakati terlewati atau penantian mengancam jadwal yang telah disepakati, THEN Neiru SHALL mengajukan kembali pilihan `TERIMA`, `MINTA PERUBAHAN`, atau `TUNDA` kepada pemilik keputusan melalui parent atau chat yang sama, disertai dampak kapasitas; eskalasi SHALL NOT melewati gate atau memindahkan kewenangan tanpa delegasi eksplisit.
12. WHILE hasil masih menunggu penerimaan, Approve, atau merge yang dipersyaratkan, THEN Neiru SHALL mencatat status menunggu dan tidak menyatakannya Done. Penerimaan laporan audit SHALL NOT dianggap sebagai izin implementasi, merge, atau perubahan data.
13. IF laporan atau revisi source berubah setelah diterima, THEN Neiru SHALL menandai penerimaan terdahulu sebagai berlaku hanya untuk paket sebelumnya; kesimpulan terdampak SHALL diperiksa ulang dan diterima kembali sebelum digunakan untuk melanjutkan pekerjaan.
14. WHEN checkpoint membutuhkan penilaian UI, THEN Neiru SHALL melibatkan Yuuki hanya untuk temuan UI yang relevan tanpa menambah redesign; worker atau reviewer paralel SHALL hanya digunakan apabila kebutuhannya dijelaskan pada parent.

### Requirement 2 — Batas Read-Only dan Standar Bukti

**User Story:** As a pemilik proyek, I want audit menjaga kondisi workspace dan data, so that hasil pemeriksaan dapat dipercaya tanpa menimbulkan perubahan tersembunyi.

#### Acceptance Criteria

1. WHEN eksplorasi codebase dimulai, THEN Shiro SHALL menggunakan `codebase_search` terlebih dahulu sebelum membaca source yang relevan.
2. IF `codebase_search` tidak tersedia atau gagal, THEN Shiro SHALL mencatat penolakan atau keterbatasan asli dan menandai pemeriksaan terkait BELUM DICEK tanpa diam-diam mengganti metode eksplorasi.
3. WHILE audit berlangsung, THEN seluruh pelaksana SHALL menjaga operasi read-only tanpa edit source, laporan, atau temp script; install; migration, seed, atau db push; mutasi DB; Docker start; cache deletion; dev server; browser atau sandbox; maupun suite test, build, tsc, atau lint.
4. WHEN hasil audit perlu disimpan, THEN Neiru SHALL mencatatnya pada kartu existing atau chat tanpa menulis berkas laporan di workspace.
5. WHEN konfigurasi diperiksa, THEN Shiro SHALL menggunakan bukti yang tidak mengandung secret tanpa membaca atau mencetak nilai secret. IF sumber tidak dapat diperiksa tanpa membuka secret, THEN bagian tersebut SHALL ditandai BELUM DICEK.
6. WHEN hasil command dipakai untuk mendukung klaim, THEN Shiro SHALL menyertakan command, output asli, exit code, waktu pengambilan, direktori atau workspace, dan revisi eksekusinya. Hasil API atau runner SHALL menyertakan nama operasi, parameter nonsecret, respons atau penolakan asli, serta ID request/run jika tersedia; exit code yang tidak disediakan antarmuka SHALL dicatat “tidak tersedia”, bukan dibuat-buat.
7. WHEN source dipakai untuk mendukung klaim pada parent mana pun, THEN Shiro SHALL menyertakan hash commit lengkap dan `path:baris` dari revisi tersebut, misalnya `<commit>:src/lib/example.ts:20–35`, serta membatasi kesimpulan pada hal yang dibuktikan source tersebut. Branch, tanggal, atau `path:baris` tanpa revisi SHALL NOT dianggap sebagai referensi source yang memadai.
8. IF source berasal dari perubahan tracked yang belum di-commit atau file untracked, THEN Shiro SHALL mencatat HEAD dasar, status file, hash konten file, waktu pengambilan, dan cuplikan relevan bernomor baris. Bukti SHALL diberi label `WORKTREE`, bukan diklaim sebagai isi commit HEAD; referensi stash SHALL memakai object ID stash dan path yang diperiksa.
9. WHEN suatu laporan memakai beberapa bukti, THEN Shiro SHALL memberi setiap bukti ID dan mencatat keterkaitannya dengan baseline laporan. Setiap baris matriks SHALL merujuk ID bukti yang memuat revisi masing-masing; revisi log historis SHALL dibedakan dari revisi source saat ini.
10. IF bukti tidak tersedia, metadata wajib tidak lengkap, exit code command tidak tersedia, atau bukti tidak dapat dikaitkan dengan revisi yang diperiksa, THEN Shiro SHALL menyebut keterbatasan tersebut dan menandai kesimpulan yang bergantung padanya BELUM DICEK. Metadata yang tidak disediakan suatu antarmuka SHALL NOT disimpulkan dari riwayat atau antarmuka lain.
11. WHEN assertion test ditemukan dalam source, THEN Shiro SHALL membedakan keberadaan assertion dari bukti test lulus dan tidak menyimpulkan keberhasilan runtime dari source saja.
12. WHEN HEAD atau konten worktree yang dirujuk berubah, THEN Shiro SHALL mencatat bukti yang terdampak dan memeriksa ulang kesimpulannya sebelum digunakan pada checkpoint baru. Hasil eksekusi historis SHALL tetap terikat pada revisi asalnya dan tidak otomatis berlaku pada revisi baru.
13. WHEN hasil disebut “beres”, “lulus”, “pulih”, atau “siap”, THEN pelaksana SHALL menyertakan bukti asli yang sesuai dengan klaim tersebut. Klaim berbasis command SHALL memiliki command, output asli, dan exit code; penerimaan manusia SHALL NOT menggantikan bukti teknis yang belum tersedia.

### Requirement 3 — Langkah 0: Recovery Jalur TASK-092

**User Story:** As a koordinator, I want jalur eksekusi TASK-092 diperiksa secara aktual, so that audit dapat dimulai tanpa mengulangi kegagalan atau melewati kontrol recovery.

#### Acceptance Criteria

1. WHEN langkah 0 dimulai, THEN Neiru sebagai pemilik koordinasi recovery SHALL menggunakan TASK-092 dan riwayat run sebagai input, dengan output berupa matriks pemeriksaan konfigurasi aktual serta bukti runner pada parent yang sama.
2. WHEN kesiapan eksekusi diperiksa, THEN Neiru SHALL membuat satu baris pemeriksaan untuk persona Shiro, runner, intent `investigate`, pembuatan worktree, hook install, dan aturan retry. Setiap baris SHALL memuat kondisi yang diwajibkan, sumber aktual, operasi baca yang digunakan, waktu pengambilan, indikator yang ditemukan, bukti asli, dan hasil `TERVERIFIKASI SESUAI`, `TERVERIFIKASI TIDAK SESUAI`, atau `BELUM DICEK`.
3. WHEN persona Shiro diperiksa, THEN Neiru SHALL membaca detail persona atau konfigurasi efektif melalui antarmuka read-only yang tersedia dan mencatat ID persona, status enabled, runner yang dipilih, serta keterkaitannya dengan TASK-092. Komentar “Shiro enabled” SHALL NOT memenuhi pemeriksaan ini.
4. WHEN kesiapan runner diperiksa, THEN Neiru SHALL menggunakan endpoint status, health, atau diagnostik read-only yang terdokumentasi dan tersedia, serta mencatat identitas runner, versi bila tersedia, status koneksi, kemampuan menerima pekerjaan, dan sesi atau pekerjaan aktif yang dapat menghalangi eksekusi. Status enabled persona SHALL NOT dianggap sebagai bukti runner responsif.
5. IF probe runner tersedia, THEN Neiru SHALL menggunakannya hanya setelah sumber konfigurasi atau dokumentasi membuktikan probe tidak membuat worktree, menjalankan hook, menginstal dependensi, atau memutasi workspace/data. Respons aktual, waktu respons, dan batas timeout yang digunakan SHALL dicatat; IF probe aman tidak tersedia, THEN responsivitas runner SHALL ditandai BELUM DICEK tanpa meluncurkan run audit sebagai percobaan.
6. WHEN intent `investigate` dan mode tanpa worktree diperiksa, THEN Neiru SHALL membaca skema atau dokumentasi yang sesuai dengan versi runner serta konfigurasi efektif atau preview dispatch read-only untuk TASK-092. Bukti SHALL menunjukkan intent yang dikenali, nilai efektif pembentukan worktree yang nonaktif, dan sumber override yang berlaku; dukungan intent dalam dokumentasi saja SHALL NOT membuktikan konfigurasi efektif.
7. WHEN hook install diperiksa, THEN Neiru SHALL membaca registrasi hook dan konfigurasi efektif pada scope yang berlaku, termasuk global, proyek, persona, dan task bila didukung. Bukti SHALL menunjukkan trigger, status aktif/nonaktif, aksi yang dijalankan, dan precedence override; IF salah satu sumber override yang berlaku tidak dapat diperiksa, THEN kesimpulan “install otomatis nonaktif” SHALL tetap BELUM DICEK.
8. WHEN aturan retry diperiksa, THEN Neiru SHALL membaca kebijakan atau konfigurasi retry aktual dan riwayat run TASK-092 untuk mencatat batas percobaan, penghitung yang terpakai, jenis kegagalan yang mengonsumsi batas, cooldown atau backoff, serta kondisi retry berikutnya yang diperbolehkan. IF nilai efektif atau penghitung tidak tersedia, THEN izin retry berikutnya SHALL ditandai BELUM DICEK dan percobaan tambahan SHALL ditahan.
9. WHEN komentar historis menyebut hook nonaktif, Shiro enabled, atau batas retry, THEN Neiru SHALL memperlakukannya sebagai petunjuk pemeriksaan dan tidak menganggapnya bukti runtime aktual atau pembatas permanen.
10. IF kontrol recovery tersedia, THEN Neiru SHALL memverifikasi keberadaan, fungsi, dan efek sampingnya melalui sumber read-only sebelum mencatat tindakan berikutnya. Kontrol yang mengubah konfigurasi, me-restart runner, atau meluncurkan run SHALL memerlukan tindakan recovery terpisah yang disetujui manusia; persetujuan tersebut SHALL NOT memperluas izin audit source menjadi izin perubahan kode atau data.
11. IF sumber pemeriksaan, status aktual, atau kontrol tidak tersedia, THEN Neiru SHALL mencatat respons atau penolakan asli dan menandai bagian terkait BELUM DICEK. Tindakan UI SHALL hanya disebut tersedia apabila keberadaannya telah terverifikasi.
12. IF runner gagal, menolak, atau kembali tidak memberikan output, THEN Neiru SHALL mencatat ID run/request, waktu mulai dan berakhir atau durasi tunggu, timeout efektif, output parsial jika ada, serta alasan langkah recovery berikutnya sebelum percobaan tambahan, tanpa retry buta, pergantian persona untuk bypass, atau tiket pengganti.
13. WHEN bukti recovery diserahkan, THEN Neiru SHALL menetapkan STOP untuk review Sora dan penerimaan manusia atas matriks serta hasil atau penolakan runner asli. Jalur audit SHALL hanya dinyatakan siap apabila seluruh prasyarat eksekusi terverifikasi sesuai; penerimaan laporan yang berisi prasyarat BELUM DICEK atau tidak sesuai SHALL hanya menerima temuan dan mempertahankan blokir eksekusi.
14. IF tindakan recovery terpisah mengubah konfigurasi, THEN Neiru SHALL mengulang pemeriksaan read-only yang terdampak dan menyerahkan bukti aktual pada STOP sebelum langkah 1 dapat dijalankan.

### Requirement 4 — Langkah 1: Baseline TASK-092, Subtask 093–095

**User Story:** As a reviewer, I want baseline workspace dan riwayat dicocokkan dengan source aktual, so that audit berikutnya tidak dibangun di atas dokumentasi yang tertinggal.

#### Acceptance Criteria

1. WHEN langkah 0 diterima dan seluruh prasyarat eksekusi terverifikasi sesuai, THEN Shiro sebagai pemilik langkah 1 SHALL menggunakan workspace aktual dan laporan historis TASK-092 sebagai input untuk menghasilkan baseline pada parent TASK-092.
2. WHEN baseline dikumpulkan, THEN Shiro SHALL mencatat branch, hash HEAD lengkap, `git status` sebelum dan sesudah pemeriksaan, `git log`, daftar stash, serta inventaris perubahan pengguna tanpa mengubah, memulihkan, atau membuang perubahan tersebut.
3. WHEN inventaris perubahan dibuat, THEN Shiro SHALL membedakan perubahan tracked, untracked, dan stash yang relevan serta menandai kepemilikan yang belum diketahui sebagai perlu dikonfirmasi.
4. WHEN laporan historis dibandingkan dengan source, THEN Shiro SHALL menghasilkan matriks berisi klaim historis, sumber dan tanggal klaim, revisi yang diklaim bila tersedia, bukti source aktual terikat revisi sesuai Requirement 2, dan kesimpulan yang dibatasi bukti.
5. IF dokumentasi menyebut pekerjaan belum selesai tetapi commit atau source menunjukkan pekerjaan terkait, THEN Shiro SHALL mengaudit ulang `git log` dan isi file sebelum menggunakan salah satu klaim sebagai dasar perencanaan. Keberadaan commit SHALL NOT dengan sendirinya membuktikan acceptance criteria historis telah terpenuhi.
6. WHEN baseline diserahkan, THEN Shiro SHALL menetapkan STOP dengan command, output asli, exit code, dan referensi source terikat revisi agar Sora serta manusia dapat menilai perbedaan dokumentasi, kode, dan workspace.
7. WHEN matriks audit dibuat pada langkah ini atau langkah berikutnya, THEN Shiro SHALL memakai kolom minimum: ID temuan, skenario dan pemicu, perilaku yang diharapkan, sumber kewajiban atau keputusan desain, perilaku yang ditemukan, ID bukti beserta revisi, status pembuktian, klasifikasi, dampak, kondisi keterpaparan, prioritas beserta alasan, dan bukti atau keputusan tambahan yang diperlukan.
8. WHEN temuan diklasifikasikan, THEN Shiro SHALL menggunakan kriteria berikut:
   - `CACAT`: terdapat kewajiban eksplisit yang berlaku dan bukti bahwa implementasi menyimpang darinya; dasar pembuktian source atau runtime SHALL disebutkan.
   - `GAP KEMAMPUAN`: kemampuan yang diwajibkan oleh scope yang diterima belum tersedia pada jalur yang telah ditelusuri, dengan batas penelusuran dan bukti ketidaktersediaan yang dijelaskan.
   - `GAP BUKTI`: bukti yang diperlukan untuk menilai perilaku atau memenuhi gate belum tersedia; klasifikasi ini SHALL NOT menyatakan implementasi gagal.
   - `RISIKO`: terdapat jalur kegagalan yang masuk akal berdasarkan source atau konfigurasi, tetapi pelanggaran atau kejadiannya belum terbukti; pemicu, asumsi, dan dampak potensial SHALL dicatat.
   - `KEPUTUSAN DESAIN`: perilaku sesuai keputusan eksplisit yang berlaku dan tidak bertentangan dengan kewajiban lain; sumber keputusan dan tradeoff SHALL dicatat.
   - `BELUM DICEK`: bukti belum cukup untuk menentukan perilaku atau klasifikasinya; pertanyaan yang belum terjawab SHALL dicatat.
9. IF perilaku yang diharapkan belum memiliki sumber kewajiban, keputusan desain saling bertentangan, atau klasifikasi masih diperdebatkan, THEN Shiro SHALL menandai bagian tersebut “perlu dikonfirmasi” dan SHALL NOT menyebutnya cacat atau gap kemampuan terbukti sebelum diselesaikan oleh pemilik keputusan.
10. WHEN kandidat implementasi diajukan, THEN Shiro SHALL menyertakan bukti terikat revisi, kewajiban atau keputusan scope yang mendasarinya, pemicu, dampak terhadap pengguna/data, dan hasil perubahan yang diinginkan. Temuan yang hanya berupa gap bukti SHALL menjadi kandidat verifikasi; implementasi mitigasi risiko SHALL memerlukan penerimaan eksplisit atas risiko dan asumsi yang mendasarinya.
11. WHEN prioritas ditetapkan, THEN Shiro SHALL membedakan dampak dan kekuatan bukti: `P0` untuk cacat atau gap kemampuan terbukti yang memungkinkan pelanggaran integritas pembayaran/data, akses tanpa hak, atau terblokirnya perjalanan pembeli kritis tanpa workaround; `P1` untuk cacat atau gap kemampuan wajib dengan dampak terbatas atau workaround yang dijelaskan; `P2` untuk peningkatan opsional, kosmetik, atau refactor. Risiko dan gap bukti SHALL memiliki prioritas verifikasi terpisah berdasarkan dampak potensial dan keterpaparan yang didukung bukti, bukan diberi label cacat P0.
12. WHEN kondisi keterpaparan atau dampak belum diketahui, THEN Shiro SHALL mencatat ketidakpastian tersebut tanpa mengarang frekuensi atau jumlah pengguna terdampak; Sora SHALL memeriksa kesesuaian klasifikasi dan prioritas dengan kriteria sebelum memberi `accepted`.

### Requirement 5 — Langkah 2: Inventaris Pemeriksaan TASK-096, Subtask 097–099

**User Story:** As a reviewer, I want log pemeriksaan existing dipetakan ke revisinya, so that kegagalan terbukti dapat dibedakan dari dugaan tanpa menjalankan ulang pemeriksaan.

#### Acceptance Criteria

1. WHEN TASK-092 telah diterima manusia, THEN Shiro sebagai pemilik langkah 2 SHALL menggunakan baseline dan log pemeriksaan existing sebagai input untuk menghasilkan inventaris bukti pada TASK-096.
2. WHEN log diinventarisasi, THEN Shiro SHALL mencatat sumber, tanggal, hash commit eksekusi, keadaan worktree bila tersedia, command, output asli, serta exit code dan menandai metadata yang hilang BELUM DICEK.
3. WHEN diagnostik TypeScript tersedia, THEN Shiro SHALL mencatat seluruh diagnostik yang tersedia beserta sumbernya, tanpa memilih hanya sebagian error atau menyembunyikan output yang terpotong.
4. WHEN penyebab kegagalan dibahas, THEN Shiro SHALL memisahkan sebab yang telah dibuktikan, hipotesis, dan bukti tambahan yang diperlukan serta memakai klasifikasi Requirement 4.
5. WHEN bukti pemeriksaan tidak tersedia, berbeda HEAD, atau tidak mencakup perubahan worktree yang sedang diperiksa, THEN Shiro SHALL menyatakan keterbatasannya tanpa menjalankan ulang test, tsc, lint, atau build.
6. WHEN inventaris diserahkan, THEN Shiro SHALL menetapkan STOP dengan sumber log dan diagnostik asli; Neiru SHALL menyertakan estimasi kapasitas sesuai Requirement 12 sebelum parent berikutnya dipilih.

### Requirement 6 — Langkah 3: Guard Pembayaran TASK-100, Subtask 101–103

**User Story:** As a pemilik toko, I want guard pembayaran dan idempotency existing diaudit, so that potensi perubahan order atau stok yang tidak semestinya dapat diidentifikasi.

#### Acceptance Criteria

1. WHEN TASK-096 telah diterima manusia dan keputusan kapasitas mengizinkan kelanjutan, THEN Shiro sebagai pemilik langkah 3 SHALL menggunakan baseline, implementasi pembayaran, dan source test existing sebagai input untuk menghasilkan matriks perilaku pada TASK-100.
2. WHEN guard pembayaran diperiksa, THEN Shiro SHALL memetakan pembatasan metode `ONLINE` dan perilaku saat konfigurasi Midtrans kosong berdasarkan source tanpa membuka nilai secret.
3. WHEN idempotency diperiksa, THEN Shiro SHALL membedakan pengulangan dengan payload sama dan payload berbeda serta memetakan respons dan pengaruh masing-masing terhadap order dan stok.
4. WHEN bukti diserahkan, THEN Shiro SHALL menetapkan STOP dengan referensi implementasi dan assertion test terikat revisi sesuai Requirement 2, termasuk perilaku yang belum terbukti runtime, tanpa menyamakan source test dengan test lulus.
5. WHEN penyimpangan atau kandidat perubahan dicatat, THEN Shiro SHALL menggunakan kolom, klasifikasi, bukti dampak, dan aturan prioritas Requirement 4.

### Requirement 7 — Langkah 4: Token dan Perjalanan Order TASK-104, Subtask 105–107

**User Story:** As a pembeli, I want alur token dan status order diperiksa, so that batas akses, jumlah pembayaran, dan opsi melanjutkan transaksi dapat dinilai.

#### Acceptance Criteria

1. WHEN TASK-100 telah diterima manusia, THEN Shiro sebagai pemilik langkah 4 SHALL menggunakan source token, ownership, total order, dan UI existing sebagai input untuk menghasilkan matriks alur pada TASK-104.
2. WHEN alur transaksi diperiksa, THEN Shiro SHALL memetakan token retry, pemeriksaan ownership, serta perhitungan total termasuk ongkir berdasarkan source yang relevan.
3. WHEN perjalanan status dipetakan, THEN Shiro SHALL mencakup status UI, respons yang mengubah tampilan, dan penanganan order manual lama tanpa mengasumsikan perilakunya sama dengan order baru.
4. WHEN matriks diserahkan, THEN Shiro SHALL menetapkan STOP dengan referensi source terikat revisi sesuai Requirement 2, assertion existing, dan keterbatasan bukti runtime; Yuuki SHALL memberi penilaian hanya apabila ada temuan UI relevan.
5. WHEN penyimpangan atau kandidat perubahan dicatat, THEN Shiro SHALL menggunakan kolom, klasifikasi, bukti dampak, dan aturan prioritas Requirement 4; preferensi UI SHALL NOT disebut cacat tanpa kewajiban yang berlaku dan bukti penyimpangan.

### Requirement 8 — Langkah 5: Webhook TASK-108, Subtask 109–111

**User Story:** As a pemilik toko, I want transisi webhook diperiksa terhadap konsistensi pembayaran dan stok, so that risiko transaksi parsial atau pengiriman berulang dapat dinilai dari bukti.

#### Acceptance Criteria

1. WHEN TASK-104 telah diterima manusia, THEN Shiro sebagai pemilik langkah 5 SHALL menggunakan handler webhook, layanan transisi order, dan assertion existing sebagai input untuk menghasilkan tabel transisi pada TASK-108.
2. WHEN validasi webhook diperiksa, THEN Shiro SHALL memetakan signature, pemetaan `transaction_id` ke `paymentTransactionId`, guard idempotency, dan batas transaksi database.
3. WHEN transisi pembayaran dianalisis, THEN Shiro SHALL memetakan duplicate serta concurrent deliveries, mutasi order, histori, dan stok, termasuk bukti bahwa decrement stok dimiliki checkout dan tidak diulang webhook.
4. WHEN penanganan kegagalan diperiksa, THEN Shiro SHALL menilai bukti bahwa kegagalan transient menghasilkan 5xx dan tidak ditelan sebagai respons 200.
5. WHEN final-status guard dan gross amount diperiksa, THEN Shiro SHALL mencatat urutan guard, respons tanpa mutasi pada status final, serta pembandingan gross amount dengan total order termasuk ongkir server-side.
6. WHEN tabel transisi diserahkan, THEN Shiro SHALL menetapkan STOP dengan status awal, notifikasi, guard, mutasi, respons, dan sumber assertion atomicity yang seluruh referensi sourcenya terikat revisi sesuai Requirement 2; keamanan race SHALL tetap BELUM DICEK apabila bukti yang tersedia tidak memadai.
7. WHEN temuan atomicity, idempotency, atau race dicatat, THEN Shiro SHALL memakai klasifikasi Requirement 4 dan membedakan pelanggaran yang terbukti, risiko berdasarkan interleaving yang dijelaskan, dan ketiadaan bukti eksekusi.

### Requirement 9 — Langkah 6: Operasional POS TASK-112, Subtask 113–115

**User Story:** As a operator toko, I want kemampuan POS dan recovery transaksi dipetakan, so that saya memahami tindakan yang benar-benar tersedia dan keterbatasannya.

#### Acceptance Criteria

1. WHEN TASK-108 telah diterima manusia, THEN Shiro sebagai pemilik langkah 6 SHALL menggunakan source POS, Tandai Lunas, polling, expiry, dan cleanup sebagai input untuk menghasilkan matriks kemampuan pada TASK-112.
2. WHEN alur operasional diperiksa, THEN Shiro SHALL memetakan POS, Tandai Lunas, polling/expiry, cleanup, dan perubahan status atau data yang terkait.
3. WHEN recovery diperiksa, THEN Shiro SHALL menelusuri perilaku yang didukung source setelah refresh atau tab ditutup serta membedakan penyimpanan state, pemulihan state, dan bukti runtime yang belum tersedia.
4. WHEN hasil diserahkan, THEN Shiro SHALL menetapkan STOP dengan kemampuan aktual berdasarkan source dan temuan yang diklasifikasikan menurut Requirement 4, beserta referensi source terikat revisi sesuai Requirement 2.
5. IF kemampuan recovery tidak ditemukan, THEN Shiro SHALL mencatat batas penelusuran dan sumber kebutuhan sebelum menyebutnya gap kemampuan; ketiadaan hasil pencarian tunggal atau dugaan perilaku setelah tab ditutup SHALL NOT dianggap bukti bug.

### Requirement 10 — Langkah 7: Coverage E2E TASK-116, Subtask 117–119

**User Story:** As a reviewer, I want cakupan pembuktian existing diklasifikasikan, so that rencana verifikasi berikutnya tidak menganggap mock sebagai transaksi nyata.

#### Acceptance Criteria

1. WHEN TASK-112 telah diterima manusia, THEN Shiro sebagai pemilik langkah 7 SHALL menggunakan inventaris test dan log existing sebagai input untuk menghasilkan coverage map pada TASK-116.
2. WHEN coverage diklasifikasikan, THEN Shiro SHALL membedakan mock, integration, UI, dan sandbox nyata berdasarkan source test serta konfigurasi yang dapat diperiksa tanpa secret.
3. WHEN suatu skenario dipetakan, THEN Shiro SHALL mencatat alur yang dicakup, assertion, batas mock, dependensi eksternal, referensi source terikat revisi, dan bukti hasil eksekusi existing beserta revisi eksekusinya jika tersedia.
4. WHEN pembuktian UI selanjutnya dirancang, THEN Shiro SHALL merencanakan hanya Sokudo E2E dan mencatat prasyaratnya tanpa menjalankan browser, membuka sandbox, atau menambah framework.
5. WHEN coverage map diserahkan, THEN Shiro SHALL menetapkan STOP dengan sumber setiap klaim coverage dan pemisahan antara skenario yang tersedia, pernah dijalankan dengan bukti pada revisi tertentu, dan BELUM DICEK.
6. IF skenario atau hasil eksekusi tidak tersedia, THEN Shiro SHALL mengklasifikasikannya sebagai gap bukti sesuai Requirement 4, kecuali terdapat bukti terpisah yang memenuhi kriteria cacat atau gap kemampuan; ketiadaan test SHALL NOT dengan sendirinya membuktikan fitur rusak.

### Requirement 11 — Langkah 8: Konsolidasi TASK-120, Subtask 121–124

**User Story:** As a pengambil keputusan, I want hasil audit dikonsolidasikan menjadi pilihan scope, so that perbaikan berikutnya dapat dipilih berdasarkan bukti dan kapasitas.

#### Acceptance Criteria

1. WHEN TASK-116 telah diterima manusia, THEN Shiro sebagai pemilik langkah 8 SHALL menggunakan hasil parent terdahulu yang telah diterima sebagai input untuk menghasilkan matriks bukti, baseline akhir, gap, dan kandidat implementasi pada TASK-120.
2. WHEN baseline akhir dicatat, THEN Shiro SHALL menyertakan branch, hash HEAD lengkap, status workspace, identitas konten worktree yang dirujuk, dan perbedaannya terhadap baseline awal melalui command read-only dengan output serta exit code asli.
3. IF baseline berubah selama audit, THEN Shiro SHALL menandai kesimpulan yang terdampak dan memeriksa ulang source terkait sebelum mempertahankan kesimpulan tersebut. Matriks SHALL mencatat bukti lama, bukti baru, hasil pemeriksaan ulang, dan penerimaan ulang yang diperlukan sesuai Requirement 1.
4. WHEN kandidat implementasi disusun, THEN Shiro SHALL menggunakan klasifikasi dan prioritas Requirement 4 serta memprioritaskan blocker pembayaran, integritas data, akses, dan perjalanan pembeli kritis berdasarkan bukti dampak dan keterpaparan. Kosmetik serta refactor SHALL dicatat sebagai kandidat tertunda dan tidak disebut bug tanpa bukti.
5. WHEN kandidat dibandingkan, THEN Shiro SHALL menyajikan ID temuan, klasifikasi, kewajiban yang mendasari, bukti terikat revisi, dampak, workaround bila ada, prioritas, hasil yang diinginkan, serta kebutuhan verifikasi; kandidat verifikasi SHALL dibedakan dari kandidat perubahan kode.
6. WHEN konsolidasi diserahkan, THEN Sora SHALL mereview matriks dan alasan prioritas, Neiru SHALL mencatat keputusan serta batasannya, dan langkah SHALL STOP sampai manusia menerima paket hasil serta menentukan scope perbaikan berikutnya melalui mekanisme Requirement 1.
7. WHEN audit dinyatakan selesai, THEN Neiru SHALL membedakan penyelesaian audit dari kesiapan fitur dan tidak menyatakan implementasi atau kesiapan rilis telah terbukti hanya karena delapan parent diterima. Bagian BELUM DICEK dan coverage tertunda SHALL tetap tercantum dalam hasil akhir.

### Requirement 12 — Kapasitas Dua Hari dan Keputusan Scope

**User Story:** As a solo developer yang juga kuliah, I want prioritas disesuaikan dengan kapasitas nyata, so that tenggat menghasilkan keputusan yang berguna tanpa mengasumsikan lembur atau penyelesaian seluruh antrean.

#### Acceptance Criteria

1. WHEN urutan operasional dibuat, THEN Neiru SHALL menempatkan recovery dan baseline/inventaris pertama sebagai prioritas awal, kemudian melanjutkan audit menurut dependensi dan kapasitas yang telah dikonfirmasi.
2. WHILE tanggal, jam penyerahan, zona waktu, kapasitas kerja pengguna, dan waktu review belum dikonfirmasi, THEN Neiru SHALL menggunakan dua hari sebagai batas prioritas tanpa membuat janji jam atau asumsi lembur. Keputusan kelayakan jadwal SHALL berstatus `MENUNGGU KONFIRMASI KAPASITAS`.
3. WHEN rencana pertama diserahkan, THEN Neiru SHALL meminta konfirmasi tanggal/jam penyerahan, zona waktu, jam kerja yang tersedia per hari, alokasi waktu review, dan batas scope yang diinginkan. Recovery, baseline, dan inventaris SHALL tetap mengikuti gate penerimaan setiap langkah; ketiadaan input jadwal SHALL NOT dianggap sebagai kapasitas tak terbatas.
4. WHEN baseline pertama tersedia, THEN Neiru SHALL menyajikan estimasi awal; WHEN inventaris TASK-096 diserahkan, THEN Neiru SHALL memperbaruinya sebelum keputusan melanjutkan TASK-100. Estimasi SHALL memuat:
   - Jumlah dan identitas langkah audit yang tersisa beserta dependensinya.
   - Rentang waktu kerja aktif untuk setiap langkah dan dasar estimasinya.
   - Jumlah checkpoint, rentang waktu review Sora, serta waktu review dan keputusan manusia.
   - Rentang jumlah putaran revisi bukti dan waktu kerja per putaran.
   - Kandidat perbaikan terbatas yang sudah didukung bukti, rentang langkah implementasi, serta waktu implementasi, pengujian, perbaikan hasil tes, dan review.
   - Waktu tunggu atau hambatan eksternal secara terpisah dari waktu kerja aktif.
   - Asumsi, ketidakpastian, dan rentang total yang memperhitungkan urutan dependensi serta kapasitas tiap pemilik.
5. IF scope perbaikan atau data estimasi belum tersedia, THEN Neiru SHALL mencatat bagian tersebut “belum dapat diestimasi” dan menyajikan skenario bersyarat beserta asumsi eksplisit, bukan memberi nilai nol atau menjanjikan seluruh perbaikan selesai.
6. WHEN TASK-096 mencapai STOP tetapi input kapasitas masih belum dikonfirmasi, THEN Neiru SHALL mempertahankan checkpoint keputusan jadwal sebelum TASK-100, mencatat estimasi sementara dan input yang hilang, serta menunggu keputusan manusia. Penerimaan inventaris SHALL NOT otomatis dianggap sebagai persetujuan jadwal.
7. WHEN kapasitas telah dikonfirmasi, THEN Neiru SHALL membandingkan rentang pekerjaan dengan jam kerja dan jendela review yang tersedia. Scope SHALL dinilai realistis hanya apabila batas atas estimasi, termasuk alokasi revisi dan review, muat dalam kapasitas serta dependensi waktunya; IF hanya batas bawah yang muat, THEN kelayakan SHALL dinyatakan bersyarat dan memerlukan keputusan tradeoff.
8. IF sisa pekerjaan tidak realistis, estimasi masih terlalu tidak pasti, atau penantian gate mengurangi kapasitas tersedia, THEN Neiru SHALL mengajukan tradeoff pada checkpoint berupa pengurangan scope hasil yang dijanjikan, penundaan pekerjaan, tambahan checkpoint estimasi, atau penyesuaian tenggat untuk diputuskan manusia.
9. WHEN tradeoff diajukan, THEN Neiru SHALL menjelaskan coverage yang belum diperiksa dan dampaknya tanpa diam-diam menghapus coverage, melewati dependensi, atau menyatakan parent tertunda sebagai selesai.
10. WHEN suatu checkpoint diterima atau muncul perubahan baseline, temuan besar, kegagalan recovery, atau revisi bukti, THEN Neiru SHALL memperbarui estimasi sisa pekerjaan dan kapasitas sebelum mendispatch langkah berikutnya. IF perubahan membuat scope tidak lagi muat, THEN langkah berikutnya SHALL menunggu keputusan tradeoff.
11. WHEN kapasitas dua hari dialokasikan, THEN Neiru SHALL menyisakan alokasi eksplisit dalam satuan waktu untuk review manusia, keputusan scope, revisi bukti, dan perbaikan terbatas apabila disetujui, tanpa mengisi seluruh kapasitas dengan audit. Alokasi SHALL mengikuti ketersediaan yang dikonfirmasi, bukan asumsi lembur.
12. IF manusia memilih implementasi terbatas sebelum seluruh audit selesai, THEN Neiru SHALL mencatat checkpoint penghentian, parent yang belum selesai, baseline terakhir yang diterima, dan batas bukti; implementasi SHALL hanya diambil dari hasil audit yang diterima melalui scope terpisah yang disetujui.
13. WHEN implementasi berikutnya direncanakan, THEN Neiru SHALL memecah scope yang diterima menjadi langkah kecil bernomor dengan pemilik, input, output, baseline, batas file atau perilaku yang boleh berubah, dependensi, dan STOP. Izin audit read-only SHALL NOT dianggap sebagai izin perubahan kode, konfigurasi, atau data.
14. BEFORE setiap langkah implementasi dimulai, THEN Neiru SHALL menyertakan acceptance criteria yang dapat diuji serta rencana tes yang memetakan setiap kriteria ke kasus, kondisi awal, input atau tindakan, hasil yang diharapkan, metode atau command verifikasi, dan lingkungan yang diperlukan. Kasus negatif, retry, concurrency, atau regresi SHALL dicantumkan apabila relevan dengan perilaku yang diubah.
15. WHEN rencana tes membutuhkan DB, layanan eksternal, install, atau perubahan konfigurasi, THEN Neiru SHALL mencatat prasyarat, isolasi data test, efek samping, dan tindakan yang memerlukan izin dalam scope implementasi. Pemeriksaan kesiapan tersebut SHALL NOT dijalankan sebagai perluasan audit read-only.
16. BEFORE perubahan implementasi dimulai, THEN Sora SHALL mereview scope, acceptance criteria, dan rencana tes, dan manusia SHALL menerima paket tersebut melalui mekanisme Requirement 1. IF hasil yang diharapkan atau lingkungan verifikasi belum dapat ditentukan, THEN langkah SHALL tetap menunggu dan tidak dinyatakan siap implementasi.
17. WHEN hasil implementasi diserahkan, THEN pelaksana SHALL menyertakan diff terikat revisi, hasil setiap kasus terhadap acceptance criteria, serta command, output asli, exit code, dan revisi yang diuji. Verifikasi UI SHALL menyertakan bukti Sokudo E2E yang terikat pada build atau revisi terkait; keberadaan test baru saja SHALL NOT dianggap bukti lulus.
18. IF kasus wajib gagal, tidak dijalankan, atau hanya memiliki bukti dari revisi sebelum perubahan terakhir yang relevan, THEN langkah implementasi SHALL tetap belum selesai dan kembali ke STOP untuk perbaikan atau keputusan scope eksplisit. Acceptance criteria atau tes SHALL NOT dilonggarkan diam-diam untuk memperoleh status lulus.
19. WHEN seluruh acceptance criteria langkah implementasi telah didukung bukti, THEN Sora SHALL mereview hasil dan manusia SHALL memberi penerimaan eksplisit sebelum langkah berikutnya dijalankan atau langkah tersebut dinyatakan selesai. Neiru SHALL memperbarui catatan parent atau handoff pada checkpoint yang sama agar status, revisi, bukti tes, dan pekerjaan tersisa tetap selaras.