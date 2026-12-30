# TASK-261: P-03: matriks per AcceptanceRecord, koreksi TASK-311

Tanggal: 10 Oktober 2026 (Asia/Jakarta). Status: **draft koreksi siap review teknis PM; acceptance manusia dan Approve user belum diberikan**. Parent aktif hanya TASK-311. Baseline worktree: `13f1a43242b01d3fc3a81933bc72ee506f068659`; scope hanya tiga file dokumentasi yang diminta. Pemeriksaan awal sebelum interupsi mencatat working tree bersih; saat resume, JSON hasil kerja sebelumnya sudah untracked, sehingga tidak diklaim bersih kembali.

Koreksi ini menggantikan kesimpulan matriks TASK-261 sebelumnya. TASK-310 yang diterima PM menjadi dasar koreksi; audit aplikasi tidak diulang. Dataset pendamping [coverage-records-task261.json](tasks/coverage-records-task261.json) menyimpan **1.381 ID existing, tepat satu CoverageRow aktif per ID**: 450 AC bernomor dan 931 kondisi lain. Angka tersebut adalah corpus tekstual parsial, termasuk kewajiban induk/anak dan sumber lintas scope; bukan jumlah fitur unik atau denominator requirement seluruh proyek.

Ada **1.372 belum diverifikasi, 9 tertunda eksternal, 0 selesai terbukti, dan 0 perlu implementasi**. Tidak adanya status perlu implementasi berarti koreksi ini belum menetapkan gap implementasi, bukan berarti aplikasi sudah lengkap. Status otoritas sumber disimpan terpisah; N0 tidak otomatis diubah menjadi status pelaksanaan seluruh row. Dokumen, Done, merge, inspeksi source, dan ringkasan tes lama tidak membuktikan runtime.

## Dasar, model, dan batas bukti

| Bukti | Locator persisten dan identitas | Batas pemakaian |
|---|---|---|
| INV302 | TASK-302 komentar `58fe5b1a-8677-4d60-a38b-1ba90871ca9d`; attachment `ad84fb010d06aac267f74760426471cfb5d17ea800029f0a62a58bc7be975ae3.md` | Himpunan ID, kutipan, parent, duplikasi, exclusions dan rujukan existing. Bukan daftar fitur website lengkap atau approval normatif. |
| S16/S17 | TASK-245 komentar `ac2426ca-db17-453f-92be-37072d496b21`; hash lengkap pada tabel sumber dan JSON | S16 adalah requirement proses penyusunan dan constraint Build bersyarat. Model SourceInventory/AcceptanceRecord/CoverageRow: S17:L393–419 dan L440–446. |
| MAP303 | TASK-303 komentar `abfff5fb-52df-415e-b81a-a555ff97ada4`; attachment `20043fb0fd415ab6bb9fceb9d7ee4788ab5e26a823e4ec80ea766fc911474f2a.md` | Pemetaan sumber, bukan verifikasi pelaksanaan atau approval N0. |
| AUDIT310 | Lampiran laporan `fcfdb0b4d3c6f3229b5220f8d1cc702a533853875063d54cc5d72dce536916d1.md` pada komentar `54a31c46-6b15-4789-97d5-15bb50cb2c84`; temuan juga `3d9abf21-dc7f-4e4c-ade0-20714e64f6f3` | Diterima PM sebagai dasar koreksi menurut instruksi TASK-311. Tidak menutup acceptance produk. |
| IMPORT306 | TASK-306 komentar `8b691659-a4d3-4d1a-abcf-76482de4372a`; penerimaan terbatas `ce13ae7e-a2e6-421b-a241-47517acd5a45` | Audit source importer historis, bukan runtime atau binding kandidat tujuan. |
| REUSE307 | TASK-307 komentar `c9f7161c-53a8-40fb-a8fe-ff9bd547481a`; attachment `509d034b9d1821cc276346d19ad6739dc370b46a32f38d9676c99fd219851618.md` | Rekomendasi reuse subset G-01 masih menunggu penerimaan PM. Tidak membuka seluruh R8/R10. |

Semua path attachment lengkap, SHA-256, dan batas validitas bukti ada pada `sources`/`evidence` JSON. `condition` menunjuk baris inventory berisi teks kondisi; `sourceLocation` menunjuk baris snapshot sumber. S13/S14 memakai teks `task.description` pada pointer response MCP yang tersimpan, dengan hash UTF-8 tanpa tambahan newline. Tidak membuat ID untuk sumber yang belum terbaca.

Field row dinormalisasi: `sourceId` + `snapshot` + `authorityRef` menunjuk identitas/revisi, path dan otoritas; `evidence` menunjuk artefak serta batasnya; field lainnya mencakup jenis/scope, file bila diketahui, tiket kandidat/terverifikasi, status/alasan, owner, blocker dan dependensi. `owner: unknown` berarti assignment belum diketahui; pemilik proyek menetapkan owner yang diperlukan. `directDependencies.status: belum diverifikasi` tidak menyatakan tidak ada dependensi. Array tiket terverifikasi kosong tidak menyatakan tiketnya tidak ada. Locator file dan kandidat dari sumber/audit historis tidak menjadi hasil pemeriksaan aplikasi current.

Kandidat tiket disimpan sebagai ID `TASK-*` terpisah, dengan `tickets.sourceLiterals` mempertahankan seluruh token slash/range dari teks kondisi dan locator snapshotnya. Ledger REF inventory tetap utuh, termasuk token historis yang terpotong; kandidat memakai teks sumber lengkap, bukan memperpanjang token REF dengan tebakan. Tambahan kandidat/dependensi review importer hanya berlaku pada R10 dan anak `S16:LOC-L226`. AC payung R8 menyimpan TASK-307 sebagai contoh historis terbatas pada subset importer; kandidat literal dan dependensi langsungnya tetap belum terikat. Anak R8 untuk preservasi, profil, sandbox, chatbot, laporan, deliverable dan handoff mempertahankan kandidat areanya sendiri; review importer tidak memblokir area tersebut.

## Pemetaan R1–R16 yang dikoreksi

Tabel ini adalah navigasi sumber S16, **bukan pengganti 162 row S16** dalam JSON. Seluruh row S16 berstatus **belum diverifikasi** untuk pemenuhan pada kandidat tujuan. Kolom hitungan memakai known/mapped/audited sesuai definisi berikut. Prefix ID seluruhnya `S16:`; daftar anak eksplisit mempertahankan identitas inventory. Tidak ada R6 tambahan di kelompok lain.

| Requirement dan makna sumber | Locator/ID existing | K/M/A | Interpretasi dan batas bukti |
|---|---|---:|---|
| S16:R1: Identitas dan kelengkapan sumber | S16:L39–53; `R1.AC1–R1.AC8` | 8/8/0 | Bukti sumber bukan schema DB. R01/N0 dan R02 menahan klaim kelengkapan/otoritas; sumber logis yang belum terikat tetap gap. |
| S16:R2: Traceability setiap acceptance/kondisi | S16:L54–68; `R2.AC1–R2.AC8` | 8/8/0 | CoverageRow lengkap ada dalam JSON; locator, status, evidence, owner dan dependensi per kondisi. Review koreksi dokumen ini tidak menyatakan seluruh R2 sumber terpenuhi. |
| S16:R3: Baseline faktual dan batas bukti administratif | S16:L69–94; `R3.AC1–R3.AC9; anak: LOC-L085, LOC-L086, LOC-L087, LOC-L088, LOC-L089, LOC-L090` | 15/15/0 | HEAD TASK-311 diketahui; laporan tes, status kartu, dan hasil audit historis dipisahkan dari pemenuhan pada kandidat sekarang. |
| S16:R4: Delegasi, keputusan, dan gerbang manusia | S16:L95–108; `R4.AC1–R4.AC7` | 7/7/0 | Instruksi TASK-311 mengizinkan delegasi serta review teknis PM; penugasan Build belum ditetapkan. Approve user untuk merge tetap gerbang. |
| S16:R5: Design, task aktual, dan unit Build bersyarat | S16:L109–187; `R5.AC1–R5.AC10; anak: P-01.1, P-02.1, P-03.1, P-04.1, P-05.1, P-06.1, B-01.1, B-02.1, B-03.1, B-04.1` | 20/20/0 | Identitas P-01–P-06 dan B-01–B-04 dipertahankan sebagai record anak. Task Build bersyarat belum boleh dijalankan dari matriks ini. |
| S16:R6: Ukuran checkpoint dan batas sesi | S16:L188–202; `R6.AC1–R6.AC8` | 8/8/0 | Scope tunggal, batas file, environment, STOP, handoff, dan kapasitas sesi. Delapan AC R6 masuk tepat sekali; tidak ada hitungan overlap. |
| S16:R7: Urutan berdasarkan dependensi nyata | S16:L203–215; `R7.AC1–R7.AC6` | 6/6/0 | Urutkan blocker terbukti dan dependensi langsung; kandidat TASK-125/128/129 belum wajib. Area website bukan bukti area tersebut gagal atau belum selesai. |
| S16:R8: Reuse tiket existing setelah verifikasi | S16:L216–241; `R8.AC1–R8.AC7; anak: LOC-L226, LOC-L227, LOC-L228, LOC-L229, LOC-L230, LOC-L231, LOC-L232, LOC-L233` | 15/15/0 | Reuse berarti membaca kartu, acceptance, status, relasi, owner, bukti, waktu/snapshot dan duplikasi. TASK-307 hanya rekomendasi subset importer, belum diterima PM. |
| S16:R9: Kandidat beku dan validitas/reuse bukti | S16:L242–257; `R9.AC1–R9.AC9` | 9/9/0 | SHA, tree/diff, scope, environment, metadata kandidat dan keputusan reuse harus terikat. Kandidat platform tidak ditebak; perubahan SHA tidak otomatis mewajibkan seluruh suite. |
| S16:R10: Kontrak importer dan invalidasi | S16:L258–272; `R10.AC1–R10.AC8` | 8/8/0 | TASK-306 hanya audit source importer terbatas: no-write saat konfigurasi lokal gagal; auth proxy/route terpisah; network/timeout/redirect/HTML/body invalid; DB/cache setelah gagal; log 503 → retry all-skipped. D1–D6 terbuka. |
| S16:R11: Prasyarat keselamatan environment dan perubahan lokal | S16:L273–287; `R11.AC1–R11.AC8` | 8/8/0 | Pemeriksaan Next/Prisma, adapter, isolasi DB test, preservasi patch dan pemulihan adalah prasyarat Build bersyarat. Tidak dijalankan untuk koreksi dokumen ini. |
| S16:R12: Invariant transaksi dan data sesuai scope | S16:L288–303; `R12.AC1–R12.AC9` | 9/9/0 | Webhook satu transaksi, idempoten paymentTransactionId, transient wajib 5xx; total termasuk ongkir, decrement di checkout sekali, parity validasi, tabel SQL fisik, invalidasi, stok awal 10 + OPENING_BALANCE. Terapkan hanya pada scope terkait. |
| S16:R13: Strategi test-first, gate, dan bukti asli | S16:L304–322; `R13.AC1–R13.AC12` | 12/12/0 | Strategi RED/GREEN, batas run, output asli, kandidat dan reuse berlaku per acceptance. Tidak ada tes baru atau klaim angka tes historis sebagai kelulusan current. |
| S16:R14: Gerbang manusia dan akses eksternal | S16:L323–336; `R14.AC1–R14.AC7` | 7/7/0 | Capability platform, sumber, log dan runtime Python tetap gerbang sesuai kebutuhan checkpoint. Konflik chatbot DB langsung vs HTTP tetap R03; concurrency webhook bukan konflik ini. |
| S16:R15: Status, penutupan bukti, dan handoff | S16:L337–351; `R15.AC1–R15.AC8` | 8/8/0 | Dokumen siap review tidak mengubah status implementasi. Commit, review, Approve, dan merge adalah peristiwa berbeda; downstream tidak ditutup. |
| S16:R16: Kesiapan dokumen, Build, simulasi, dan proyek | S16:L352–375; `R16.AC1–R16.AC9; anak: LOC-L362, LOC-L363, LOC-L364, LOC-L365, LOC-L366` | 14/14/0 | Kesiapan dibatasi penyusunan parsial untuk review. Sumber wajib, binding kandidat, runtime dan skenario belum terbukti; tidak ada klaim siap Build, simulasi lulus, atau seluruh proyek terpenuhi. |

## Rekonsiliasi per sumber/revisi

- **Known**: AcceptanceRecord tekstual pada inventory TASK-302 untuk snapshot tersebut, termasuk record induk/anak.
- **Mapped**: ID inventory mempunyai tepat satu row aktif dengan locator. Ini bukan jumlah kondisi yang implementasi atau tiketnya telah diaudit.
- **Audited**: kondisi dengan audit pemenuhan yang terikat acceptance dan kandidat tujuan pada TASK-311. Nilainya 0; audit sumber historis TASK-306 dan investigasi TASK-310 tetap ada, tetapi tidak dihitung sebagai audit pemenuhan current.

| Sumber | Revisi snapshot SHA-256 | AC + kondisi lain | Known | Mapped | Audited | Belum diverifikasi / tertunda eksternal |
|---|---|---:|---:|---:|---:|---:|
| S01 | `e72639fae90a851c56551c60323014566169ff134c002f65cb58363e031e38fb` | 70 + 0 | 70 | 70 | 0 | 70 / 0 |
| S02 | `d16ecf4633110d7e9346b9c376436f52f586b7e5fb3b2723ebdcc4475debcafb` | 0 + 213 | 213 | 213 | 0 | 213 / 0 |
| S04 | `ccdde406d814b0ecff451c0bd78919814643fd14552b04af39155c9e59a62956` | 53 + 1 | 54 | 54 | 0 | 52 / 2 |
| S13 | `34c94e979c742128eec91e410f901d4896f33ae45f28944c372f7a2b1ffb128b` | 0 + 2 | 2 | 2 | 0 | 2 / 0 |
| S14 | `6403a1a88e682fd4daaffd37231245633646c805c7c3bc86426b45ed6112f574` | 0 + 4 | 4 | 4 | 0 | 4 / 0 |
| S16 | `3ab7061ee3665a4eb2a59b17775bd1e065a10cb898f6ea0b946735de5ac8b751` | 133 + 29 | 162 | 162 | 0 | 162 / 0 |
| S17 | `765009c7b940e8dc2b37ebdd74d978f90449e90c6d9c6a4e4aafb71a6dd9f705` | 0 + 317 | 317 | 317 | 0 | 317 / 0 |
| S18 | `1bfc883088cfd90722ac2da3101b4dbe8b9e3d154ca2df3fcf4517a3136edcc4` | 113 + 13 | 126 | 126 | 0 | 126 / 0 |
| S19 | `e90e379a4761e288b9f3ea18be2b0c7e09d3d53d10d4c06ce2c176661476da18` | 0 + 167 | 167 | 167 | 0 | 167 / 0 |
| S20 | `48729c65e32dcdb07eeefabfcfde631d244f4d1b47e57eb15552d1b8c28bc24e` | 81 + 50 | 131 | 131 | 0 | 129 / 2 |
| S21 | `c6190754885023182bc8974c55769e8f74ce3028837db590fab9fa519465af0b` | 0 + 111 | 111 | 111 | 0 | 110 / 1 |
| S22 | `4cb0a4619499e39008250ce5cbc368d424d54ecf20f81e6d65387323e3dfb60a` | 0 + 24 | 24 | 24 | 0 | 20 / 4 |
| **Total corpus** | **12 snapshot, tidak dijumlah sebagai satu baseline approved** | **450 + 931** | **1381** | **1381** | **0** | **1372 / 9** |

Scope sumber tetap berbeda: S01/S02 pemulihan; S04/S20 chatbot DB langsung; S13/S14 instruksi proses TASK-245/246; S16/S17 proses penyusunan; S18/S19 audit existing; S21 kontrak chatbot HTTP dan API website parsial; S22 batas integrasi chatbot dan peta website parsial. Revisi S13/S14 mengikuti waktu `updated_at` snapshot MCP dalam JSON, sedangkan snapshot file mengikuti TASK-245. Hash mengikat teks, bukan mengesahkan sumber.

Rekonsiliasi identitas: 1.381 ID unik = 1.381 row aktif; 0 hilang, 0 ID baru, 0 merge/split, 0 record dikecualikan, 0 ID unmapped. **32 kelompok DUP** dipertahankan sebagai relasi kandidat, bukan penghapusan record: teks mirip/identik lintas sumber tidak menetapkan authority atau supersession. **86 relasi induk/anak** tetap menunjuk ID existing. Alternatif `S17:LOC-L023` atau `S17:LOC-L024` di bawah `S17:LOC-L021` tetap OR, bukan kewajiban melakukan keduanya. `selectionExclusions` menyimpan 11 kelompok batas seleksi inventory (konteks, contoh, heading, pengulangan), bukan penghapusan ID acceptance.

Ledger memiliki **461 kelompok rujukan / 1.656 kemunculan**: corpus 292/1.103, konteks REGISTER/AUTH249/INV247 169/553. Jumlah rujukan bukan jumlah lampiran fisik wajib. Ketersediaan rujukan diwarisi dari inventory dan dibatasi waktunya; isi setiap target rujukan tidak diaudit ulang. Jumlah requirement proyek, sumber/lampiran wajib lengkap, dan persentase fitur **unknown**; tidak dihitung dari 1.381 atau 16 heading S16.

## Konflik, penundaan, dan sumber yang belum lengkap

Konflik **DB–HTTP** adalah kontrak chatbot: S04:R7.AC2 dan S20:R7.AC2 mengarah ke DB langsung; S20:L243–246 memuat konfirmasi/asumsi FastAPI–shared PostgreSQL/Prisma Python; S21:L8–18 serta S22:L44–54/L70–74 membatasi HTTP Next.js/read-only. Keputusan precedence R03 belum tersedia. JSON mempertahankan sembilan row **tertunda eksternal**: `S04:R7.AC2`, `S04:LOC-L158`, `S20:R7.AC2`, `S20:LOC-L243`, `S21:LOC-L010`, `S22:LOC-L054`, `S22:LOC-L072`, `S22:LOC-L073`, `S22:LOC-L074`. Owner aktual unknown; peran pembuka pemilik requirement bersama PM; reopening membutuhkan keputusan beridentitas actor/waktu/revisi/scope dan audit pada kandidat tujuan. Gerbang konfirmasi asumsi tetap gerbang, tidak diubah menjadi kewajiban teknologi final.

Risiko concurrency webhook/admin/cron dari laporan lama tetap risiko aplikasi terpisah dengan runtime belum terbukti; tidak dijadikan requirement normatif atau konflik DB–HTTP. Klaim DB drift/migration hilang dalam laporan lama tidak memiliki pembuktian query pada koreksi ini dan tidak boleh dipakai sebagai gap terkonfirmasi. R10 membahas importer, bukan inventaris migrasi. R12.AC2 mensyaratkan **5xx untuk kegagalan transient**, bukan kebijakan payment selalu 200; respons deterministik perlu kontrak sesuai kondisinya.

| Gap/blocker existing | Kondisi yang dipertahankan | Owner/pembuka dan dampak |
|---|---|---|
| N0, B04/R01 | Otoritas, pemilik normatif dan binding S05/S06/S11/S12/S24 belum terbukti | Owner aktual unknown; pemilik requirement memberi keputusan revisi/hash, actor/waktu, scope/precedence. Menahan klaim baseline normatif, bukan penulisan koreksi ini. |
| R02 | S11 dan paket requirement website/lampiran wajib belum lengkap diketahui | Pemilik sumber memulihkan paket atau menetapkan pengganti/nonnormatif eksplisit. Total proyek tetap unknown; independence checkpoint belum diasumsikan. |
| R03 | Konflik chatbot DB–HTTP dan batas endpoint belum diputuskan | Pemilik requirement/otoritas arsitektur yang sah; sembilan row terkait tetap tertunda. Runtime Python/endpoint yang diperlukan juga belum terbukti tersedia. |
| B01/B02/B03/R04 | Bytes/log historis, S03 tasks.md, provenance delapan sumber, S07/S08 belum lengkap | Pemilik artefak/sumber, assignment unknown; penyusun mengikuti locator baru. Tanpa menelusuri seluruh histori lagi. |
| B05 | URL HTTP(S) asli sumber tidak tersedia dalam corpus yang dipakai | Pemilik artefak memberi URL dan provenance; tidak mengarang tautan atau jumlah lampiran. |
| D1–D6 importer | Binding platform, reuse/log asli, auth per lapisan, kesamaan DB CLI/HTTP dan pembuktian failure matrix belum lengkap menurut TASK-306/307 | Pelaksana/reviewer checkpoint berikutnya belum ditetapkan; TASK-307 menunggu PM. Bukan izin menjalankan importer atau memperbaiki kode pada TASK-311. |
| candidate-binding / runtime-evidence / row-evidence-binding | Belum ada bukti pemenuhan current per row; evidence lama terbatas sumber dan kandidat asal | Penetapan reviewer/Build oleh PM; jangan menebak candidate ID. Pengujian hanya pada task terpisah setelah checkpoint diterima. |

`sourceGaps` JSON mempertahankan **S03/S05/S06/S07/S08/S09/S10/S11/S12/S15/S23/S24**: masing-masing 0 record *diekstraksi* dan total acceptance sebenarnya `null`/unknown. S09/S10 adalah laporan hash/log, bukan teks acceptance. S15 adalah pesan historis TASK-245 yang belum tersedia asli; instruksi user TASK-311 sekarang tidak menggantikannya. Tidak ada placeholder AcceptanceRecord untuk gap tersebut. Pengaruh sumber hilang yang belum dapat dibatasi menahan kesiapan checkpoint dependen.

## Keputusan dan handoff

**Mini-ADR TASK-311.** Context: P-03 merged berisi pemetaan keliru dan klaim kelulusan tanpa binding; downstream membutuhkan matriks yang dapat ditelusuri. Options: memakai matriks lama; mengulang audit seluruh aplikasi; mengoreksi dokumen dari inventory dan bukti yang tersedia. Decision: opsi ketiga, sesuai instruksi owner TASK-311; pertahankan semua ID existing dan ketidakpastian eksplisit. Trade-offs: tiga file dokumentasi berubah sebelum TASK-265; row yang belum diaudit tetap belum diverifikasi; approval sumber dan audit runtime tidak direkayasa agar koreksi dapat selesai.

Kesiapan hasil ini: **penyusunan parsial siap direview**, terbatas diff koreksi P-03. TASK-310 selesai merupakan dasar; hasil TASK-311 tetap perlu review PM terhadap TASK-262–264 dan kartu Approve user. Opsi A owner tetap berlaku: setelah koreksi diterima, TASK-265 menyiapkan proposal checkpoint importer; TASK-266 → TASK-267 → TASK-268 → TASK-269 dituntaskan berurutan sebelum TASK-270. Koreksi ini tidak melaksanakan task tersebut, tidak menutup status downstream, dan tidak menyatakan siap Build atau simulasi lulus.

Owner penyusunan: pelaksana TASK-311; review teknis: PM sesuai delegasi user; Approve merge: user. Setelah commit dokumentasi di worktree, **STOP**; tidak merge. Ringkasan verdict per acceptance dan supersession laporan lama ada pada [evidence TASK-261](tasks/evidence-task-261-2026-10-10.md). Log command/cwd/stdout/stderr/exit code asli verifikasi mekanis dilampirkan di tiket TASK-311, terpisah dari tiga file tracked. Tidak ada command aplikasi, DB, test suite, build, E2E, install/generate, atau perubahan source/schema/environment.
