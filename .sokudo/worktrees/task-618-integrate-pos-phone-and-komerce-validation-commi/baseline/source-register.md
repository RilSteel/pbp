# Register Sumber Baseline TASK-427

## Tujuan dan batas

Register ini membekukan objek sumber yang benar-benar dapat ditelusuri untuk checkpoint TASK-427 subtask 1.1. Register ini tidak membuat requirements pengganti, tidak mengesahkan design, dan tidak menyatakan inventaris lengkap. Tanggal diterima, tanggal dibuat, tanggal commit, dan tanggal disetujui adalah fakta yang berbeda. Nilai `UNKNOWN` berarti bukti yang diperlukan belum tersedia.

Status checkpoint: **HOLD** sampai pemilik requirements atau approver yang berwenang mengikat identitasnya, revisi yang disetujui, dan hash sumber secara eksplisit.

## Sumber yang dibekukan

| Source ID | Lokasi tepat | Judul | Revisi | SHA-256 | Tanggal diterima | Tanggal disetujui | Pemilik sumber | Status otoritas atau binding | Peran dalam checkpoint | Gap keluar |
|---|---|---|---|---|---|---|---|---|---|---|
| SR-TASK426 | Deskripsi Sokudo `TASK-426`, bagian requirements sementara `1.1`, `1.4`, `1.5`, `10.2`, diterima dalam permintaan kerja ini | Rekonsiliasi baseline requirements dan status persetujuan design | Revisi platform tidak diekspor | UNKNOWN | 2026-10-26, diterima dalam run ini | UNKNOWN | Product owner, identitas belum dicatat | Instruksi tiket berlaku untuk pekerjaan ini; bukan bukti isi atau persetujuan locator yang dirujuk | Menetapkan locator sementara dan tujuan rekonsiliasi | Teks asli untuk `1.1`, `1.4`, `1.5`, dan `10.2` tidak tersedia sebagai snapshot ber-hash |
| SR-TASK427 | Deskripsi live Sokudo `TASK-427`, subtask `1.1 Bekukan sumber dan selesaikan referensi yang hilang`, dibaca melalui `kanban_get_task` | Bekukan sumber dan selesaikan referensi yang hilang | Revisi platform tidak diekspor | UNKNOWN | 2026-10-26, dibaca dari live board | UNKNOWN | Requirements owner atau approver belum diidentifikasi | Instruksi checkpoint operatif; tidak mengesahkan requirements produk, R14 kandidat, alias, atau design | Menetapkan artefak, metadata minimum, recovery request, dan STOP review lengkap | R14 approved, definisi alias, keputusan gate, owner, approver, dan binding approval masih belum tersedia |
| SR-S16 | `/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox/.sokudo/specs/rencana-lengkap-requirement-simulasi-web/requirements.md`, khususnya L323-L336 | Requirements Document, Requirement 14 | `TASK-245 snapshot komentar ac2426ca-db17-453f-92be-37072d496b21` menurut SR-COV261 | `3ab7061ee3665a4eb2a59b17775bd1e065a10cb898f6ea0b946735de5ac8b751` | UNKNOWN | UNKNOWN | UNKNOWN | `N0: revisi normatif belum disahkan`; teks tersedia hanya sebagai kandidat | Menyediakan candidate text R14.AC1-R14.AC7 untuk rekonsiliasi, bukan original approved text | Perlu approved R14 text atau koreksi eksplisit, identitas approver, revisi, dan binding hash |
| SR-S17 | `/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox/.sokudo/specs/rencana-lengkap-requirement-simulasi-web/design.md`, khususnya L7-L26 dan L107-L121 | Design Document | `TASK-245 snapshot komentar ac2426ca-db17-453f-92be-37072d496b21` menurut SR-COV261 | `765009c7b940e8dc2b37ebdd74d978f90449e90c6d9c6a4e4aafb71a6dd9f705` | UNKNOWN | UNKNOWN | UNKNOWN | `N0: revisi normatif belum disahkan`; L9 dan L117 menyatakan pemetaan R1-R16, termasuk R14, belum terverifikasi | Bukti bahwa label atau mapping design tidak cukup untuk approval | Perlu revisi design yang disetujui dan irisan applicability yang terikat ke requirements approved |
| SR-COV261 | `tasks/coverage-records-task261.json`, source registry L117-L151, source gaps L286-L403, R14 summary L5543-L5558, dan records L6088-L6094 | Coverage records TASK-261 | Git blob `d359cdfb799eee5480a91b8c257c4926edcd4555` pada HEAD `86bdaa81160e6bf0d84ff90bcc0368be19d26172`; last-change commit `ab8bb99ef0d8c1d4bd9162c5260fb6adc0b8f57e` | `00ce51cad43e6466508dc5ddcbfc239821116149dc5df5b7b029724890d23f26` | UNKNOWN | UNKNOWN | UNKNOWN; Git author bukan bukti owner approval | Audit record, bukan sumber normatif. Mencatat S16 dan S17 sebagai N0 serta S05, S06, S11, S23, dan S24 sebagai gap | Bukti sekunder status authority, locator, dan gap binding | Approval produk untuk S05/S06, website source S11, approval normatif S23, dan process baseline S24 belum terbukti |
| SR-ANALYSIS-README | `docs/analisis/README.md`, L1-L3, L17, dan L23-L26 | Dokumen analisis Fragrance de la Vie | Git commit terakhir `60f52443e4572937c59d6a63d6b5593ff72fe9fc`, 2026-10-19T01:08:22+07:00 | `667759ec777d7ee2112551f99fa446393fea6324df09fcfa8144661f157ef634` | UNKNOWN | UNKNOWN | UNKNOWN; `Fhreiz77` hanya Git author | Dokumen berstatus `DRAFT` pada L3. Klaim L25 bahwa B.3 adalah sumber kebutuhan fungsional belum disertai approval atau binding revisi | Menunjukkan klasifikasi sumber yang diklaim dan batas `docs/scope-1-semester.md` | Berkas B.3, revisi approved, hash, owner, dan approver belum terikat ke checkpoint ini |
| SR-SCOPE | `docs/scope-1-semester.md`, khususnya L1-L4 dan L30-L54 | Peta Scope 1 Semester: Fhreiz Fragrance | Git commit terakhir `01883b513deb9e2b1878f9a51437b3e1ac22ec79`, 2026-09-22T15:32:25+07:00 | `4cb0a4619499e39008250ce5cbc368d424d54ecf20f81e6d65387323e3dfb60a` | UNKNOWN | UNKNOWN | UNKNOWN; `Fhreiz77` hanya Git author | Peta modul dan batas chatbot, bukan sumber requirements produk yang disetujui | Konteks scope teknis saja | Tidak boleh dipakai untuk mengisi teks criterion atau approval yang hilang |

Catatan waktu: tanggal commit pada SR-ANALYSIS-README dan SR-SCOPE adalah metadata pembuatan perubahan Git, bukan tanggal penerimaan atau persetujuan requirements.

## Status referensi yang belum terurai

- `C0` sampai `C18`: definisi kanonik tidak ditemukan pada sumber repo-linked atau link tiket yang tersedia. Setiap alias tetap blocker terpisah.
- `M`, `V`, `I`, `D`, dan `N`: definisi kanonik tidak ditemukan. Tidak ada arti yang diasumsikan dari hurufnya.
- Google provider-live: gate role belum diputuskan. Keputusan tertulis harus memilih `MERGE_ACCEPTANCE`, `RELEASE_GATE`, atau `OPERATIONAL_EVIDENCE`, atau memberikan klasifikasi lain yang dinyatakan eksplisit oleh approver. Register ini tidak memilih salah satunya.
- `S05 Approved requirements`, `S06 Approved design`, `S11 website requirements`, `S23 normative approval`, dan `S24 process baseline`: label atau referensi ada dalam SR-COV261, tetapi binding ke objek, revisi, hash, owner, dan approval belum terbukti.

## Mini-ADR: perlakuan baseline yang belum terikat

### Context

Candidate requirements dan design tersedia secara lokal dan ber-hash, tetapi SR-COV261 memberi keduanya status N0. Label `Approved requirements` dan `Approved design` juga tercatat sebagai source gap tanpa binding. Checkpoint harus memperoleh sumber otoritatif, bukan mengganti sumber yang hilang dengan dokumen lokal atau label platform.

### Options considered

1. Perlakukan SR-S16 sebagai approved karena teks R14 tersedia dan hash stabil. Opsi ini ditolak karena ketersediaan dan integritas file tidak membuktikan persetujuan normatif.
2. Perlakukan label `Approved requirements` atau `Approved design` sebagai approval. Opsi ini ditolak karena objek, revisi, hash, approver, dan applicability label belum terikat.
3. Pertahankan HOLD sambil menyimpan candidate text dan meminta binding eksplisit. Opsi ini menjaga traceability tanpa menghilangkan bahan yang mungkin dipakai setelah disahkan.

### Decision

Pilih opsi 3. Status baseline dan design tetap **HOLD pending explicit owner-approved binding**. R14 dari SR-S16 dicatat sebagai candidate text `UNMAPPED` dengan execution status `HOLD_N0`. Alias dan Google gate role tetap blocker sampai sumber atau keputusan berwenang diterima.

### Trade-offs accepted

- Pemetaan dan approval checkpoint tidak dapat ditutup sekarang.
- Candidate text tetap terlihat sehingga recovery tidak mengulang penemuan sumber.
- Tidak ada kemajuan semu dari label, timestamp, Git author, atau file hash yang disalahartikan sebagai approval.

## Recovery request kepada requirements owner atau approver

Berikan satu paket keputusan tertulis yang memuat:

1. Teks R14 yang disetujui beserta acceptance criteria asli, atau koreksi eksplisit yang menyatakan bahwa SR-S16 L323-L336 adalah teks kanonik.
2. Definisi kanonik individual `C0` sampai `C18`, dengan locator sumber dan aturan jika ada alias yang digabung atau tidak berlaku.
3. Definisi kanonik individual `M`, `V`, `I`, `D`, dan `N`, tanpa perluasan arti secara inferensi.
4. Keputusan gate role Google provider-live: `MERGE_ACCEPTANCE`, `RELEASE_GATE`, `OPERATIONAL_EVIDENCE`, atau klasifikasi eksplisit lain.
5. Identitas requirements owner dan approver, ruang lingkup kewenangan masing-masing, serta binding approval ke judul, revisi, SHA-256, tanggal approval, dan applicability sumber.
6. Binding untuk label atau gap S05, S06, S11, S23, dan S24, atau keputusan eksplisit bahwa masing-masing nonnormatif atau tidak berlaku.

Sampai paket tersebut diterima dan direview, `baseline/requirement-index.csv` tidak mengklaim completeness atau approval.
