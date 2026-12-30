# Requirements Document

## Introduction

Dokumen ini menetapkan kebutuhan penyusunan rencana implementasi Fhreiz Fragrance melalui alur requirements → design → tasks. Rencana menggunakan sumber requirement yang dapat ditelusuri dan tiket existing yang telah diverifikasi, serta membagi pekerjaan menjadi checkpoint kecil dengan review manusia.

Cakupan dibedakan menjadi dua fase:

- **Penyusunan sekarang:** merekonsiliasi sumber dan bukti yang tersedia, menyusun matriks, keputusan, design, dan task aktual, serta menetapkan kesiapan per checkpoint. Tidak mencakup dispatch worker, implementasi kode, tes baru, mutasi DB, perubahan status platform, atau merge.
- **Build kemudian:** menjalankan task yang telah memenuhi prasyarat, menulis dan membuktikan acceptance test sebelum implementasi, melakukan implementasi terbatas, memverifikasi hasil, serta memperbarui bukti dan handoff. Kebijakan Build dalam dokumen ini harus tercantum pada rencana sekarang; hasil pelaksanaannya bukan acceptance penyusunan dokumen.

Requirement 5 menyertakan task penyusunan aktual dan unit task Build bersyarat. Task Build belum boleh dijalankan hanya karena tercantum dalam dokumen. Setiap langkah berakhir dengan STOP untuk review artefak; STOP tidak otomatis berarti meminta ulang izin owner untuk tindakan rutin yang sudah didelegasikan.

Laporan penyusunan sebelumnya menyatakan pembacaan lokal menemukan `.sokudo/specs/pemulihan-progres-fitur-web/requirements.md` dan `design.md`. Laporan tersebut mencatat hasil `sha256sum` yang cocok dengan komentar historis TASK-222 `63f691d0-7d7c-4310-a54b-fdb4a532f2a3`:

| File | SHA-256 dalam laporan sebelumnya |
|---|---|
| `requirements.md` | `e72639fae90a851c56551c60323014566169ff134c002f65cb58363e031e38fb` |
| `design.md` | `d16ecf4633110d7e9346b9c376436f52f586b7e5fb3b2723ebdcc4475debcafb` |

Laporan menyebut cwd `/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox`, exit code `1`, dan pesan `sha256sum: .sokudo/specs/pemulihan-progres-fitur-web/tasks.md: No such file or directory`. Revisi dokumen ini tidak menjalankan ulang command tersebut. Hash dan pesan itu merupakan bukti historis yang perlu ditautkan ke rekaman aslinya, bukan hasil pemeriksaan baru.

Menurut laporan yang sama, design lama menyatakan dokumen requirement eksternal 1–12 tidak disertakan dan ID `RD-*` merupakan requirement lokal. `.opencode/plans/requirements.md` dilaporkan khusus AI Chatbot Assistant; kedudukannya sebagai sumber proyek menyeluruh belum terbukti. Attachment sumber dan isi kartu platform belum tersedia dalam bahan revisi ini.

Baseline `main`, HEAD pendek `0a735fd`, dan `files []` juga merupakan laporan brief. Status kartu, kandidat importer, hasil tes, dan kegagalan build belum diterima sebagai fakta implementasi tanpa bukti asli. Tidak ada klaim bahwa plan menyeluruh siap Build.

## Assumptions

- **Perlu dikonfirmasi:** brief menyebut owner mendelegasikan koordinasi dan keputusan teknis rutin dalam scope kepada Neiru. Register keputusan harus menautkan pesan atau catatan delegasi beserta cakupannya sebelum kewenangan tersebut dipakai.
- Penugasan Shiro sebagai pelaksana dan Sora sebagai reviewer **belum ditetapkan**. Nama hanya boleh digunakan sebagai owner setelah sumber penugasan ditemukan atau penugasan eksplisit dicatat.
- **Perlu dikonfirmasi:** sasaran eksekusi adalah simulasi akademik website dengan pembayaran sandbox. Requirement chatbot tetap dipetakan; status integrasi runtime Python ditentukan setelah sumber dan ketersediaan repo/endpoint diperiksa.
- Stack, provider, dan model akses existing dipertahankan. Penambahan layanan berbayar, perubahan arsitektur, penghapusan data, atau perluasan fitur memerlukan keputusan eksplisit sesuai kewenangan.
- Review manusia dan Approve platform untuk merge tetap menjadi constraint Build. Delegasi tidak menggantikan capability platform yang tidak tersedia.
- Preferensi pemeriksaan setelah checkpoint diterapkan pada verifikasi akhir dan antislop. Acceptance test tetap wajib ditulis atau dipastikan sudah tersedia dan relevan **sebelum implementasi tiap task**. Jika preferensi owner ternyata melarang tahap test-first ini, konflik harus diselesaikan sebelum task implementasi dinyatakan siap.
- **Perlu dikonfirmasi:** kewajiban E2E melalui Sokudo dan batas tiga run TASK-179 berasal dari brief. Sampai sumber dan pemakaian run diverifikasi, rencana tidak menjadwalkan run tambahan.
- Sumber requirement proyek menyeluruh belum terverifikasi. Dokumen pemulihan, README, ringkasan chat, dan requirement lokal tidak otomatis menggantikannya.
- Penyusun dokumen merupakan pemilik pengumpulan bukti read-only yang dapat diakses. Penugasan pelaksana Build dan reviewer manusia harus konkret sebelum checkpoint Build dibuka.

### Requirement 1

**User Story:** As a pemilik proyek, I want identitas dan kelengkapan sumber requirement dipastikan, so that rencana mengikuti kebutuhan proyek yang sebenarnya.

#### Acceptance Criteria

1. WHEN baseline perencanaan ditetapkan THEN penyusun SHALL membaca isi aktual sumber yang dapat diakses dan menelusuri rujukannya, serta membedakan sumber proyek menyeluruh dari spec fitur atau pemulihan.
2. WHEN sumber digunakan THEN register SHALL mencatat path atau ID attachment, judul, revisi atau commit, hash snapshot jika dapat diperoleh, lokasi bagian, waktu pengambilan, status akses, dan pemilik sumber.
3. WHEN hash historis dibandingkan dengan file aktual THEN register SHALL menyertakan command dan output asli tanpa menganggap kecocokan hash membuktikan kelengkapan sumber proyek.
4. IF sumber tidak dapat diakses THEN register SHALL mencatat artefak yang hilang, rujukan yang menunjuk kepadanya, requirement atau checkpoint terdampak, pemilik pemulihan akses, serta kriteria pembukaan.
5. IF sumber proyek menyeluruh belum terbaca THEN penyusun SHALL tidak menggantikannya dengan README, ringkasan chat, daftar area fitur, atau requirement lokal `RD-*`.
6. WHEN dokumen chatbot lokal ditemukan THEN penyusun SHALL memverifikasi kedudukannya terhadap sumber proyek sebelum memakai requirement dan asumsi teknisnya sebagai baseline.
7. WHEN suatu himpunan sumber dinyatakan lengkap THEN register SHALL menunjukkan daftar sumber otoritatif yang disahkan pemilik requirement, isi seluruh sumber wajib yang dapat dibaca, identitas revisi, inventaris bagian dan acceptance, serta rekonsiliasi setiap rujukan atau lampiran.
8. IF lampiran tidak tersedia THEN kelengkapan SHALL hanya dapat dinyatakan setelah lampiran dipulihkan atau pemilik requirement secara eksplisit menetapkannya nonnormatif atau digantikan oleh sumber yang dapat dibaca. Penundaan akses saja SHALL tidak dianggap menutup kekurangan sumber.

### Requirement 2

**User Story:** As a reviewer, I want seluruh requirement terlacak sampai bukti dan pekerjaan pelaksanaan, so that tidak ada kebutuhan yang hilang diam-diam.

#### Acceptance Criteria

1. WHEN sumber tersedia THEN matriks SHALL memuat setiap ID requirement fungsional dan nonfungsional beserta acceptance criterion yang perlu dinilai terpisah.
2. WHEN baris matriks dibuat THEN baris SHALL memuat ID, lokasi sumber, revisi, file implementasi terkait jika diketahui, bukti, kandidat tiket atau tiket terverifikasi, gap, dependensi langsung, acceptance yang dapat diuji, dan owner.
3. IF sumber tidak memiliki ID stabil THEN matriks SHALL memakai ID lokal dengan pemetaan eksplisit ke lokasi sumber.
4. WHEN status cakupan dicatat THEN setiap acceptance SHALL berstatus selesai terbukti, belum diverifikasi, perlu implementasi, atau tertunda eksternal, disertai alasan.
5. WHEN requirement mencakup beberapa kondisi THEN matriks SHALL mempertahankan status per kondisi.
6. WHEN kelengkapan diperiksa THEN penyusun SHALL merekonsiliasi inventaris sumber dengan matriks dan melaporkan ID yang belum terpetakan, duplikasi, serta pengecualian yang diputuskan secara eksplisit.
7. IF requirement ditunda THEN matriks SHALL mempertahankan requirement, dependensi, owner, dampak, dan kriteria pembukaannya.
8. IF sumber suatu bagian belum tersedia THEN matriks SHALL mencatat kekosongan inventaris bagian tersebut tanpa mengarang ID atau menyatakan seluruh requirement telah terpetakan.

### Requirement 3

**User Story:** As a koordinator proyek, I want baseline faktual dibedakan dari laporan administratif, so that keputusan berikutnya tidak dibangun di atas status yang keliru.

#### Acceptance Criteria

1. WHEN baseline implementasi dinilai THEN penyusun SHALL meminta atau mengambil bukti mentah branch, SHA penuh, working tree, log relevan, diff, dan isi file sebelum menyimpulkan selesai atau belum.
2. IF dokumentasi dan commit atau laporan bertentangan THEN penyusun SHALL menahan kesimpulan untuk bagian terdampak sampai audit terarah terhadap Git, file, dan artefak selesai.
3. WHEN status TASK-222 Under Review, TASK-223–226 Done, dan TASK-227/228 Under Review dicatat THEN register SHALL menandainya sebagai laporan administratif belum terverifikasi sampai kartu dan acceptance dibaca.
4. WHEN hubungan TASK-222, TASK-219, dan TASK-229 diperiksa THEN koordinator yang sah SHALL mencatat discrepancy dan dampak langsung tanpa mengulang audit yang tidak terkait.
5. WHEN kandidat `8c67aa2146851a26e440b72e1e54f862731d591f` dibahas THEN klaim unit 517 pass, integration 306 pass, dan kegagalan build/typecheck pada export `EXPIRE_BATCH_SIZE` SHALL tetap berstatus laporan sampai log dan source terkait tersedia.
6. WHILE penyusunan berlangsung THEN PM SHALL tidak menjalankan tes baru untuk menggantikan log yang hilang.
7. WHEN bukti belum tersedia THEN penyusunan SHALL menggunakan pembagian tanggung jawab berikut:

   | Bukti hilang | Pemilik pengambilan atau pemulihan | Tindakan dan batas |
   |---|---|---|
   | Git, diff, dan source lokal | Penyusun | Baca secara read-only; jika repo tidak dapat diakses, minta ekspor mentah kepada pemilik repo. |
   | Dokumen atau attachment | Pemilik sumber; penyusun mencatat permintaan | Pulihkan akses atau sediakan snapshot dengan identitas revisi. |
   | Kartu, acceptance, relasi, metadata kandidat | Pemilik akses platform | Sediakan rekaman asli atau ekspor; penyusun tidak menebak status. |
   | Log tes/build historis | Pembuat bukti atau pemilik artefak CI | Cari artefak asli; jika tidak ditemukan, tandai tidak tersedia. |
   | Bukti pengujian baru yang diperlukan | Pelaksana Build yang ditetapkan | Jalankan hanya pada task Build terpisah setelah environment aman dan batas run jelas. |
   | Keputusan validitas bukti | Reviewer yang ditetapkan | Nilai cakupan, kandidat, environment, dan perubahan berdasarkan Requirement 9 dan 13. |

8. IF pemilik bukti belum diketahui THEN penyusun SHALL mencatat owner penetapan sebagai pemilik proyek dan menahan hanya checkpoint yang bergantung pada bukti tersebut.
9. IF log historis tidak dapat dipulihkan THEN rencana SHALL tetap dapat disusun dengan status belum diverifikasi dan task pembuktian bersyarat; ketiadaan log SHALL tidak dianggap bukti kegagalan ataupun kelulusan.

### Requirement 4

**User Story:** As a pemilik proyek, I want keputusan dan kewenangan ditetapkan di depan, so that pelaksanaan tidak berhenti untuk approval teknis rutin.

#### Acceptance Criteria

1. WHEN register keputusan disusun THEN register SHALL menautkan sumber delegasi Neiru dan batasnya; penugasan Shiro dan Sora SHALL tetap belum ditetapkan sampai tersedia sumber penugasan eksplisit.
2. WHEN keputusan dicatat THEN register SHALL memuat ID, dasar kewenangan, cakupan, alasan, dampak, instruksi lama yang digantikan, dan kondisi peninjauan ulang.
3. WHEN checkpoint Build dinyatakan siap THEN pelaksana, koordinator, dan reviewer manusia SHALL sudah memiliki penugasan konkret dan dasar kewenangan.
4. WHEN STOP memenuhi kriteria review THEN pihak yang diberi kewenangan SHALL dapat melanjutkan tindakan rutin tanpa meminta ulang izin owner.
5. WHERE review manusia atau Approve platform diwajibkan THEN rencana SHALL mempertahankan gerbang tersebut.
6. IF tindakan melampaui delegasi THEN rencana SHALL mencatat keputusan manusia yang diperlukan beserta hasil konkret untuk direview.
7. WHEN instruksi lama meminta “tunggu owner” THEN penyusun SHALL menggantinya hanya jika delegasi yang menggantikan instruksi tersebut terbukti.

### Requirement 5

**User Story:** As a pelaksana Build, I want requirements diterjemahkan menjadi design dan task aktual yang kecil serta test-first, so that pekerjaan dapat dijalankan dan direview satu per satu.

#### Acceptance Criteria

1. WHEN design disusun THEN design SHALL mencakup kelompok kemampuan, dependensi langsung, batas file, kontrak perilaku, strategi pembuktian, dan constraint Build yang relevan.
2. WHEN task ditulis THEN task SHALL merujuk requirement dan acceptance sumber, bagian design, tiket terverifikasi atau kandidat tiket yang jelas ditandai, deliverable tunggal, owner, dependensi, serta bukti kelulusan.
3. WHEN task implementasi disiapkan THEN task SHALL memiliki pendahulu penulisan acceptance test dan bukti RED sebelum perubahan perilaku. Test existing boleh dipakai bila relevansi dan kegagalannya terhadap gap terbukti.
4. WHEN test belum dapat dieksekusi karena dependensi THEN penulisan spesifikasi test SHALL boleh diselesaikan, tetapi implementasi dependen SHALL tetap tertahan sampai bukti RED yang relevan tersedia.
5. WHEN plan lama direvisi THEN catatan perubahan SHALL menunjukkan instruksi yang dipertahankan, digantikan, atau tidak berlaku beserta sumber dan alasan.
6. WHEN `tasks.md` diterbitkan THEN task di bawah SHALL dipertahankan identitas dan urutannya; rincian Build SHALL diisi dari hasil verifikasi, bukan asumsi tentang tiket atau gap.
7. WHILE penyusunan berlangsung THEN task berikut SHALL menjadi pekerjaan aktual penyusunan, tanpa dispatch atau implementasi:

   **P-01 — Register sumber**

   Konteks: laporan historis dan hash sudah tercantum; akses aktual dan kelengkapan belum terbukti. Owner: penyusun. Dependensi: akses sumber atau ekspor dari pemiliknya.

   1. Inventarisasi dan baca sumber yang tersedia, rekam revisi serta rujukan yang hilang. **STOP — Review:** tunjukkan register sumber, lokasi bagian yang dibaca, dan command/output asli untuk pembacaan atau hash yang diklaim dilakukan; sumber tak terbaca memiliki owner pemulihan.

   **P-02 — Baseline bukti dan kandidat tiket**

   Konteks: status brief belum membuktikan implementasi. Owner: penyusun; pemulihan bukti mengikuti Requirement 3. Dependensi: P-01 untuk sumber yang relevan.

   1. Cocokkan satu kelompok acceptance prioritas dengan Git, file, kartu, dan log yang tersedia. **STOP — Review:** tunjukkan bukti mentah, daftar discrepancy, dan tabel kandidat tiket yang membedakan acceptance terbaca dari laporan; jangan simpulkan gap yang belum terbukti.

   **P-03 — Matriks cakupan**

   Konteks: gunakan hasil P-01/P-02 tanpa mengulang pembacaan yang masih valid. Owner: penyusun. Dependensi: inventaris sumber terverifikasi untuk bagian yang dipetakan.

   1. Petakan acceptance sumber ke bukti, gap, dependensi, dan kandidat pekerjaan. **STOP — Review:** tunjukkan matriks dan hasil rekonsiliasi ID, termasuk bagian yang inventarisnya belum diketahui.

   **P-04 — Design satu checkpoint**

   Konteks: hanya gap terbukti atau kebutuhan pembuktian yang boleh dipilih. Owner: penyusun. Dependensi: satu bagian P-03 dengan sumber dan dependensi jelas.

   1. Susun kontrak perilaku, batas file, test sasaran, dan constraint untuk satu checkpoint. **STOP — Review:** tunjukkan bagian design, acceptance rujukan, keputusan berwenang, dan alasan checkpoint tidak bergantung pada sumber yang belum tersedia.

   **P-05 — Task konkret untuk checkpoint terpilih**

   Konteks: design P-04 menjadi dasar; penugasan dan tiket belum boleh ditebak. Owner: penyusun. Dependensi: P-04.

   1. Instansiasikan B-01–B-04 di bawah dengan acceptance, file, command, owner, dan tiket yang telah diverifikasi. **STOP — Review:** tunjukkan task yang dapat dieksekusi tanpa placeholder untuk checkpoint yang diklaim siap, dengan pendahulu RED sebelum implementasi.

   **P-06 — Keputusan kesiapan dan handoff dokumen**

   Konteks: checkpoint lain boleh tetap tertunda. Owner: penyusun dan reviewer yang ditetapkan. Dependensi: P-01–P-05 untuk cakupan yang dinilai.

   1. Rekonsiliasi requirements, design, tasks, dan register gerbang. **STOP — Review:** tunjukkan status siap penyusunan, siap Build terbatas, atau siap Build menyeluruh sesuai Requirement 16, beserta daftar kekurangan dan teks handoff.

8. WHEN satu checkpoint Build diinstansiasikan THEN task berikut SHALL dibuat sebagai unit terpisah dan dijalankan berurutan:

   **B-01 — Acceptance test sebelum implementasi**

   Konteks: acceptance dan gap sudah diverifikasi; perilaku sasaran belum diubah. Owner: pelaksana Build yang ditetapkan. Dependensi: P-06 menyatakan checkpoint siap dan prasyarat pengujian aman.

   1. Tulis atau pilih acceptance test untuk satu perubahan perilaku, lalu jalankan terhadap baseline. **STOP — Review:** tunjukkan diff test, command/output asli, exit code, kandidat, dan kegagalan RED karena perilaku yang ditargetkan; kegagalan setup tidak memenuhi RED.

   **B-02 — Implementasi minimum**

   Konteks: bukti RED B-01 diterima. Owner: pelaksana yang sama. Dependensi: review B-01.

   1. Implementasikan hanya perilaku sasaran dan jalankan kembali test yang sama. **STOP — Review:** tunjukkan diff dalam batas file, output GREEN asli, exit code, serta identitas kandidat baru.

   **B-03 — Verifikasi checkpoint**

   Konteks: perilaku sasaran sudah GREEN; gate terkait belum otomatis lulus. Owner: pelaksana dan reviewer yang ditetapkan. Dependensi: review B-02.

   1. Jalankan gate relevan yang ditetapkan design dan lakukan review antislop sesuai scope. **STOP — Review:** tunjukkan command/output asli untuk gate baru, keputusan reuse bukti, serta `tsc --noEmit` melalui executable repo jika diwajibkan; kegagalan dicatat tanpa menurunkan gate.

   **B-04 — Penutupan bukti**

   Konteks: hasil B-03 tersedia; status merged belum diasumsikan. Owner: pelaksana dan reviewer yang ditetapkan. Dependensi: review B-03.

   1. Perbarui matriks, evidence, status, dan handoff sesuai hasil. **STOP — Review:** tunjukkan artefak pembaruan dan keputusan review manusia; jika akses read-only, sertakan teks bertanda “belum ditulis ke platform”. Merge tetap gerbang terpisah.

9. IF belum ada checkpoint dengan sumber dan gap terverifikasi THEN P-05 SHALL mencatat B-01–B-04 sebagai unit bersyarat belum siap, tanpa mengarang rincian implementasi atau mengklaim backlog proyek lengkap.
10. WHEN checkpoint berikutnya disiapkan THEN penyusun SHALL mengulangi hanya P-04–P-06 dan bagian bukti yang berubah, dengan satu checkpoint implementasi aktif.

### Requirement 6

**User Story:** As a solo developer mahasiswa, I want checkpoint kecil dengan batas yang jelas, so that progres dapat dihentikan dan direview tanpa membebani satu sesi.

#### Acceptance Criteria

1. WHEN checkpoint ditulis THEN checkpoint SHALL memuat konteks yang sudah terbukti, deliverable tunggal, scope perilaku, batas file, dan prasyarat environment nonrahasia.
2. IF asumsi belum terbukti THEN checkpoint SHALL menandainya “perlu dikonfirmasi”, menyebut cara verifikasi, owner, dan pekerjaan yang bergantung padanya.
3. WHEN langkah dirinci THEN setiap langkah SHALL bernomor dan berakhir STOP dengan artefak serta kriteria review spesifik.
4. WHEN typecheck diwajibkan THEN task SHALL mencantumkan `tsc --noEmit` melalui executable repo, output asli, exit code, dan identitas kandidat sebagai bukti Build.
5. WHILE Build berjalan THEN kebijakan pelaksanaan SHALL membatasi satu parent aktif tanpa dispatch paralel.
6. WHEN kapasitas sesi tidak cukup THEN task SHALL menyediakan titik berhenti aman dan handoff yang dapat dilanjutkan.
7. WHEN estimasi dibuat THEN rencana SHALL memakai rentang berbasis scope dan kapasitas kuliah, tanpa urgensi karier palsu atau janji tenggat historis.
8. WHEN penyusunan dinilai THEN reviewer SHALL memeriksa keberadaan dan kelayakan batas tersebut; pelaksanaan Build bukan syarat kelulusan dokumen.

### Requirement 7

**User Story:** As a koordinator Build, I want urutan berdasarkan dependensi requirement nyata, so that blocker penting ditutup tanpa menjadikan audit sebagai gerbang umum.

#### Acceptance Criteria

1. WHEN urutan ditetapkan THEN rencana SHALL memprioritaskan blocker build/typecheck yang terbukti, kemudian gap lain sesuai dependensi langsung dan dampaknya.
2. WHEN alur website dipetakan THEN area akun, profil, alamat, katalog, cart, ongkir, checkout, pembayaran sandbox, pesanan, dan admin SHALL diperiksa hanya sejauh tercantum pada sumber.
3. WHEN area pemeriksaan dicatat THEN rencana SHALL tidak menyimpulkan area tersebut belum selesai tanpa bukti.
4. WHEN nonfungsional dijadwalkan THEN prasyarat SHALL ditempatkan pada checkpoint yang membutuhkan dan pemeriksaan lintas alur pada gate yang relevan.
5. IF akses platform atau importer tertahan THEN koordinator yang sah SHALL memilih checkpoint independen yang memenuhi Requirement 16.
6. WHEN TASK-125/128/129 dipertimbangkan THEN tiket tersebut SHALL tetap kandidat sampai sumber, acceptance, status, dan dependensinya diperiksa.

### Requirement 8

**User Story:** As a pemilik backlog, I want tiket existing digunakan kembali setelah diverifikasi, so that rencana tidak menduplikasi pekerjaan dan kepemilikan.

#### Acceptance Criteria

1. WHEN inventaris tiket awal dibuat THEN seluruh pemetaan berikut SHALL berstatus **kandidat — perlu diverifikasi**:

   | Area menurut brief | Kandidat tiket |
   |---|---|
   | Importer dan invalidasi | TASK-187/222/227/228 |
   | Preservasi atau pemulihan | TASK-219/232/234 |
   | Profil | TASK-179 |
   | Sandbox | TASK-201 |
   | Kontrak, corpus, integrasi, bukti katalog | TASK-189/191/192 dan TASK-194–199 |
   | Laporan parent | TASK-207–213 |
   | Deliverable berikutnya | TASK-236/237 |
   | Penutupan dan handoff | TASK-243/244 |

2. WHEN kandidat akan menjadi tiket wajib suatu task THEN penyusun SHALL membaca isi kartu, acceptance, status aktual, relasi, owner, dan bukti relevan; hasil pemeriksaan SHALL dicatat beserta waktu dan revisi atau snapshot.
3. IF tiket cocok THEN tasks SHALL memakai ID terverifikasi dengan alasan reuse dan batas acceptance.
4. IF tiket tidak cocok atau belum dapat dibaca THEN pemetaan SHALL tetap kandidat atau ditolak dengan alasan; task SHALL tidak mengklaim reuse telah ditetapkan.
5. IF laporan parent telah memenuhi acceptance terverifikasi THEN rencana SHALL menggunakan bukti yang masih valid tanpa dispatch ulang subtugas.
6. WHEN task dibuat THEN task SHALL mencatat hasil pemeriksaan duplikasi.
7. IF gap terbukti tidak memiliki tiket setelah pencarian existing THEN rencana SHALL mengizinkan usulan tiket baru yang merujuk gap spesifik; penyusunan ini tidak membuat tiket platform.

### Requirement 9

**User Story:** As a reviewer kandidat beku, I want perubahan dan bukti tetap terikat pada kandidat yang jelas, so that dasar review tidak berubah diam-diam.

#### Acceptance Criteria

1. WHEN kandidat dibekukan THEN register SHALL mencatat SHA penuh, tree atau patch hash, scope file, baseline requirement, dependensi, environment relevan, dan bukti berlaku.
2. IF binding `PLATFORM_CANDIDATE_ID` dan `PLATFORM_CANDIDATE_SHA` belum terbukti THEN register SHALL meminta metadata asli tanpa menebak ID.
3. IF perbaikan `EXPIRE_BATCH_SIZE` terbukti diperlukan dan melintasi scope importer THEN design SHALL menetapkan checkpoint terpisah atau revisi scope eksplisit.
4. WHEN kandidat berubah THEN register SHALL mencatat identitas baru, hubungan kandidat, diff, dan acceptance terdampak.
5. WHEN bukti lama akan digunakan kembali THEN reviewer yang ditetapkan SHALL memutuskan validitasnya berdasarkan diff, kontrak acceptance, dependensi, konfigurasi, environment, fixture, dan metode pengujian.
6. WHEN perubahan memengaruhi jalur yang diuji, schema/migration, dependency atau lockfile relevan, runtime/toolchain, konfigurasi, test/fixture, atau kontrak layanan THEN bukti terkait SHALL kedaluwarsa untuk klaim pada kandidat baru sampai verifikasi ulang yang sesuai dilakukan.
7. IF identitas environment atau dampak perubahan tidak dapat ditentukan THEN bukti terkait SHALL berstatus belum berlaku sampai ketidakpastian diselesaikan atau pengujian ulang dilakukan.
8. IF perubahan hanya dokumentasi atau bagian yang terbukti tidak memengaruhi skenario THEN reviewer SHALL boleh menerima reuse dengan alasan tertulis; perubahan SHA saja tidak otomatis mewajibkan seluruh suite.
9. IF gate gagal THEN pelaksana Build SHALL memperbaiki penyebab atau mencatat blocker tanpa menurunkan gate atau menghapus acceptance.

### Requirement 10

**User Story:** As a operator importer, I want gap invalidasi direncanakan berdasarkan kontrak yang terverifikasi, so that keberhasilan import dan cache dapat dipercaya.

#### Acceptance Criteria

1. IF sumber dan acceptance kandidat TASK-228 mengonfirmasi skenario terkait THEN tasks SHALL memetakan konfigurasi lokal gagal tanpa mutasi, admin sukses, penolakan autentikasi/otorisasi, network error, timeout, redirect HTML, dan body invalid.
2. WHEN status respons dipetakan THEN matriks SHALL memverifikasi kontrak tiap lapisan secara terpisah; laporan proxy tanpa cookie `401` dan route non-admin `403` SHALL tidak diterima tanpa source atau bukti terkait.
3. WHEN fixture HTTP dan cookie dummy digunakan THEN bukti SHALL tidak dianggap membuktikan sesi admin atau invalidasi route aplikasi.
4. WHEN laporan penerimaan skenario `503 → retry all-skipped` digunakan THEN register SHALL menautkan keputusan owner, acceptance, dan log asli sebelum menerima reuse.
5. WHEN kegagalan invalidasi terjadi setelah mutasi THEN acceptance SHALL membedakan status DB dan cache, mensyaratkan exit nonzero, dan tidak mengklaim rollback atau sukses keseluruhan.
6. WHEN konfigurasi lokal gagal THEN acceptance SHALL mensyaratkan bukti tidak ada penulisan DB; validasi lokal kredensial bukan bukti sesi sah.
7. WHEN redirect, HTML, body invalid, atau timeout dinilai THEN acceptance SHALL mensyaratkan kegagalan dikenali, rahasia terlindungi, dan ketidakpastian status invalidasi dilaporkan.
8. WHEN audit importer direncanakan THEN task SHALL dibatasi pada gap yang memengaruhi keputusan implementasi atau review.

### Requirement 11

**User Story:** As a pemilik environment dan perubahan lokal, I want prasyarat keselamatan dimasukkan ke task Build, so that pengujian dan pemulihan tidak merusak data atau pekerjaan.

#### Acceptance Criteria

1. WHEN penyusunan dinilai THEN reviewer SHALL memeriksa bahwa task Build mencantumkan pemeriksaan berikut; operasi tersebut tidak dijalankan sebagai acceptance dokumen.
2. BEFORE perubahan Next.js THEN pelaksana Build SHALL membaca panduan relevan dari `node_modules/next/dist/docs/` yang terpasang.
3. BEFORE install atau generate THEN pelaksana SHALL memverifikasi `prisma.config.ts`, konfigurasi koneksi yang valid, serta keberadaan `DATABASE_URL` dan `DIRECT_URL` tanpa mencetak rahasia.
4. WHEN prasyarat Prisma diperiksa THEN pelaksana SHALL memverifikasi adapter `PrismaPg`, connection string dari environment, dan konstruktor singleton di dalam ekspresi `??`.
5. BEFORE tes mutatif, termasuk tahap RED THEN pelaksana SHALL membuktikan isolasi DB test dan guard; reset, truncate, atau seed pengujian terhadap DB development SHALL dilarang.
6. BEFORE menyisihkan perubahan profil THEN task SHALL mensyaratkan rekaman patch, staged/unstaged, backup beridentitas stabil, dan batas path.
7. IF riwayat apply tidak diketahui THEN task SHALL mensyaratkan audit jurnal, Git, file, dan index tanpa mencoba apply ulang sebagai pemeriksaan.
8. WHEN pemulihan dinilai THEN reviewer SHALL membedakan merge dari pemulihan dan mempertahankan backup sampai keutuhan perubahan terbukti.

### Requirement 12

**User Story:** As a pengguna simulasi website, I want aturan transaksi dan data existing dipertahankan, so that penyelesaian fitur tidak menimbulkan regresi.

#### Acceptance Criteria

1. WHEN task pembayaran disusun THEN task SHALL mensyaratkan bukti konfigurasi Midtrans sandbox sebelum transaksi Build.
2. WHEN webhook disentuh THEN acceptance SHALL mempertahankan transisi dalam satu transaksi DB, idempotensi `paymentTransactionId`, dan respons `5xx` untuk kegagalan transient.
3. WHEN jumlah pembayaran diverifikasi THEN acceptance SHALL menggunakan total order DB termasuk ongkir server-side.
4. WHEN stok checkout dan webhook diperiksa THEN acceptance SHALL membuktikan pengurangan sekali pada checkout tanpa pengurangan ulang oleh settlement atau capture.
5. WHEN validasi input diubah THEN acceptance SHALL memeriksa kesetaraan client/server dan mendokumentasikan pelonggaran yang disengaja.
6. WHEN raw SQL migration direncanakan THEN task SHALL mensyaratkan nama tabel PostgreSQL fisik sesuai mapping Prisma.
7. WHEN mutasi katalog direncanakan THEN acceptance SHALL mempertahankan invalidasi katalog yang diwajibkan repo.
8. WHEN jalur pembuatan parfum disentuh THEN acceptance SHALL mempertahankan stok awal 10 dan `OPENING_BALANCE` secara atomik.
9. WHEN penyusunan dinilai THEN constraint ini SHALL dipetakan hanya ke task terkait; dokumen tidak mengklaim perilaku existing sudah terverifikasi.

### Requirement 13

**User Story:** As a reviewer, I want verifikasi test-first dengan bukti asli dan aturan reuse jelas, so that kelulusan dapat dipercaya tanpa pengulangan yang menghabiskan kapasitas.

#### Acceptance Criteria

1. WHEN checkpoint direncanakan THEN strategi SHALL menetapkan acceptance sasaran, test sebelum implementasi, bukti historis, gate setelah implementasi, batas run, dan pemicu rework.
2. BEFORE tiap task implementasi THEN pelaksana Build SHALL menulis atau memilih test yang menguji acceptance sasaran dan menunjukkan RED yang relevan sesuai B-01; kegagalan environment SHALL tidak dihitung sebagai bukti perilaku.
3. AFTER implementasi THEN pelaksana SHALL menunjukkan GREEN pada test yang sama dan menjalankan gate relevan serta antislop sesuai scope.
4. WHEN klaim beres atau lulus dibuat THEN bukti SHALL menyertakan command/output asli, exit code, cwd, SHA/tree atau patch hash, environment nonrahasia, serta acceptance yang didukung.
5. IF command belum dijalankan atau log tidak tersedia THEN laporan SHALL menyatakan belum diverifikasi tanpa membuat output perkiraan.
6. WHEN E2E diperlukan THEN task SHALL mensyaratkan verifikasi kebijakan Sokudo dan pemakaian batas run. Selama kebijakan dari brief belum direkonsiliasi, runner alternatif dan bypass SHALL tidak diizinkan.
7. WHEN E2E terkait kandidat TASK-179 direncanakan THEN sisa batas tiga run SHALL dibuktikan sebelum run, termasuk run RED. Jika tidak cukup, task SHALL ditahan atau strategi pembuktian direvisi secara eksplisit tanpa mengurangi acceptance maupun mereset batas.
8. WHEN kandidat, acceptance, dependensi, environment, fixture, atau metode tes berubah THEN reviewer SHALL menerapkan pemicu kedaluwarsa Requirement 9 dan menetapkan skenario yang wajib diuji ulang.
9. IF pemeriksaan gagal THEN reviewer SHALL menentukan rework dan verifikasi ulang berdasarkan dampak; seluruh suite SHALL diulang hanya jika dampak lintas suite atau ketidakpastian relevan membutuhkannya.
10. WHEN semua pemeriksaan yang diperlukan lulus dan bukti masih berlaku THEN pelaksana SHALL tidak mengulang atau memperluas verifikasi tanpa pemicu tercatat.
11. WHEN reuse diputuskan THEN register SHALL mencatat reviewer, bukti asal, kandidat tujuan, perubahan yang dinilai, acceptance tercakup, keputusan, dan alasan. Tanpa keputusan tersebut bukti lama SHALL tidak otomatis berlaku.
12. WHEN penyusunan dinilai THEN keberadaan strategi dan task test-first SHALL menjadi acceptance; hasil RED/GREEN baru merupakan acceptance Build.

### Requirement 14

**User Story:** As a koordinator, I want kebutuhan manusia dan akses eksternal terkumpul dalam gerbang yang jelas, so that pekerjaan independen tetap bergerak.

#### Acceptance Criteria

1. WHEN kebutuhan eksternal ditemukan THEN register SHALL mencatat sumber atau capability yang hilang, kegagalan aktual jika ada, requirement terdampak, pemilik tindakan, dan kriteria pembukaan.
2. IF akses belum dicoba THEN register SHALL menyebut “belum diperiksa”, bukan mengarang kegagalan.
3. WHEN metadata kandidat atau capability platform tidak tersedia THEN rencana SHALL tidak menjadikannya izin untuk melewati review atau merge.
4. IF runtime Python belum tersedia dan dibutuhkan sumber THEN requirement terkait SHALL berstatus tertunda eksternal dengan kontrak integrasi tetap terlihat.
5. IF checkpoint independen memenuhi Requirement 16 THEN koordinator yang sah SHALL dapat menyiapkannya dengan batas satu parent aktif.
6. WHEN tindakan manusia diperlukan THEN penyusun atau pelaksana SHALL terlebih dahulu menyiapkan artefak, bukti, dampak, dan keputusan yang dibutuhkan.
7. IF lampiran hilang memiliki dampak yang belum dapat dibatasi THEN checkpoint yang berpotensi bergantung padanya SHALL belum siap; pekerjaan dokumentasi dan pemulihan akses boleh berlanjut.

### Requirement 15

**User Story:** As a pemilik proyek, I want status dan handoff mengikuti bukti, so that dokumentasi tidak tertinggal dari implementasi.

#### Acceptance Criteria

1. WHEN penyusunan ditutup THEN keluaran SHALL mencakup status artefak dokumen, matriks, register bukti, gerbang, dan handoff tanpa mengubah status implementasi berdasarkan rencana saja.
2. WHEN checkpoint Build ditutup THEN task SHALL mewajibkan pembaruan plan, matriks, evidence, handoff, dan status subtugas pada checkpoint yang sama.
3. WHEN progres dilaporkan THEN laporan SHALL membedakan `implemented`, `verified`, `reviewed`, `merged`, `blocked`, dan `deferred` beserta bukti atau alasan.
4. IF kartu Done atau worker dilaporkan merged THEN laporan SHALL tidak menyimpulkan acceptance lengkap tanpa bukti.
5. WHEN sesi terputus THEN handoff SHALL mencatat kandidat, operasi terakhir, hasil diketahui dan belum diketahui, backup, blocker, serta langkah aman berikutnya.
6. WHERE akses read-only THEN keluaran SHALL menyediakan teks pembaruan bertanda “belum ditulis ke platform”.
7. WHEN integrasi Build disiapkan THEN task SHALL mensyaratkan bukti sesuai kandidat dan target, review manusia, serta Approve owner.
8. WHEN merge diklaim THEN bukti SHALL mencakup hasil platform dan Git pada target; perubahan SHA akibat squash atau rebase SHALL memiliki pemetaan ke perubahan yang direview.

### Requirement 16

**User Story:** As a mahasiswa yang mendemonstrasikan proyek, I want kesiapan dokumen, Build, dan kelulusan simulasi dibedakan secara terukur, so that hasil dapat ditinjau tanpa klaim berlebihan.

#### Acceptance Criteria

1. WHEN status kesiapan dilaporkan THEN reviewer SHALL memakai kategori berikut:

   | Status | Bukti minimum |
   |---|---|
   | Penyusunan parsial siap direview | Sumber yang tersedia tercatat, batas cakupan dan kekurangan eksplisit, task penyusunan aktual memiliki owner serta STOP. Tidak mengizinkan implementasi. |
   | Checkpoint tertentu siap Build | Sumber dan acceptance checkpoint lengkap terbaca, baseline serta gap terbukti, design dan task konkret konsisten, pelaksana/reviewer ditetapkan, dependensi siap, test-first dan environment dapat dijalankan. |
   | Plan menyeluruh siap Build | Kelengkapan sumber memenuhi Requirement 1, seluruh acceptance sumber terpetakan, design dan tasks mencakup seluruh pekerjaan, keputusan berlaku tercatat, dan checkpoint awal siap. Dependensi eksternal yang teridentifikasi tetap boleh tertunda dengan gerbang eksplisit. |
   | Simulasi website lulus | Acceptance skenario website yang dinilai memiliki bukti berlaku dan review manusia; batas environment serta fitur tertunda disebutkan. |
   | Seluruh requirement proyek terpenuhi | Seluruh acceptance dalam baseline sumber yang disahkan memiliki bukti dan review; tidak ada requirement wajib yang masih tertunda. |

2. IF sumber eksternal belum tersedia THEN checkpoint terbatas SHALL boleh dinyatakan siap hanya jika sumber otoritatif untuk checkpoint tersebut lengkap dan reviewer mencatat bukti bahwa sumber yang hilang tidak menentukan acceptance, kontrak bersama, atau dependensinya.
3. IF dampak sumber yang hilang belum diketahui THEN reviewer SHALL tidak menganggap checkpoint independen; kesiapan dibatasi pada penyusunan dan pemulihan bukti.
4. WHEN “seluruh requirement terpetakan” diklaim THEN laporan SHALL menyertakan inventaris sumber per revisi, jumlah acceptance per sumber, pemetaan setiap acceptance, serta rekonsiliasi tanpa ID wajib yang hilang. Baris placeholder untuk lampiran tak terbaca SHALL tidak memenuhi klaim tersebut.
5. WHEN latihan simulasi disusun THEN rencana SHALL menetapkan skenario berulang, data awal, langkah, hasil teramati, bukti, dan penanganan keadaan akhir.
6. WHEN simulasi dinilai THEN reviewer SHALL memeriksa acceptance website dan nonfungsional yang berlaku serta mencatat batas sandbox, layanan eksternal, dan runtime chatbot.
7. IF requirement eksternal masih tertunda THEN laporan SHALL memisahkan kelulusan simulasi website dari pemenuhan keseluruhan proyek.
8. WHEN final gate dan handoff disusun THEN artefak SHALL memuat matriks akhir, bukti berlaku, keputusan review, status merge, batasan, dan kelanjutan. TASK-243/244 SHALL dipakai hanya setelah pemetaan tiket diverifikasi sesuai Requirement 8.
9. WHEN simulasi dinyatakan lulus THEN laporan SHALL membatasi klaim pada skenario dan environment yang terbukti tanpa menyatakan production-ready.