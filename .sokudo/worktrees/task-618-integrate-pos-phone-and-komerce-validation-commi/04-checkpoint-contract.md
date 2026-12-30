> Revisi current: **P314-SCOPE-r1**, bagian terakhir dokumen ini. Bagian TASK-312 berikut dipertahankan sebagai histori; status usulan/gate historis dibaca bersama keputusan current, tanpa mengubah assertion pada proof map.

# P-04: kontrak checkpoint importer/invalidasi

Tanggal penyusunan: 11 Oktober 2026, Asia/Jakarta. Checkpoint dokumen: **P04-IMPORT-RETRY-312**, paket TASK-265 yang dirework oleh TASK-312. Ini berbeda dari checkpoint matriks TASK-261. Status: **DRAFT untuk review berurutan TASK-266 → TASK-267 → TASK-268 → TASK-269**. Bagian independen selesai dirancang; blocker penerimaan dan eksekusi tetap terbuka. Semua gate aplikasi di paket ini adalah **RENCANA**, tanpa hasil aktual.

## TASK-266: satu hasil dan batas scope

**Hasil teramati yang dipilih:** import JSON valid telah commit ke DB test; invalidasi kemudian gagal dan CLI keluar nonzero dengan status DB/cache terpisah. Retry input identik melewati seluruh item existing, tidak mengubah data katalog/ledger, tetap meminta invalidasi, dan hanya keluar sukses setelah respons invalidasi tervalidasi. Keberhasilan route aplikasi dan efek cache harus mempunyai bukti tersendiri; fixture HTTP tidak mencukupinya. Target utama adalah `S16:R10.AC5`, dengan kondisi pendukung `S16:R10.AC1`, `S16:R10.AC2`, `S16:R10.AC3`, `S16:R10.AC4`, `S16:R10.AC6`, `S16:R10.AC7`, `S16:R10.AC8`. Seluruh ID itu existing dalam JSON; A01–A16 di proof map adalah ID assertion lokal, bukan acceptance baru.

Konfigurasi, auth dan respons gagal berada dalam scope karena menentukan kapan hasil tersebut boleh disebut sukses. Deliverable checkpoint yang dirancang adalah satu paket bukti hasil importer/invalidasi pada kandidat beku, bukan pengembangan ulang importer. Ukuran diusulkan untuk satu sesi review karena jalurnya tunggal: konfigurasi → commit → invalidasi → replay. Penerimaan ukuran oleh reviewer masih **UNCHECKED**; tidak ada tenggat atau estimasi kelulusan fitur.

**Konteks terbukti terbatas:** TASK-311 landed pada HEAD worktree `ab8bb99ef0d8c1d4bd9162c5260fb6adc0b8f57e`. Working tree awal kosong; tree `532636f4c3d7f6deaf4b32e07ddd2c0f420683f8`. TASK-306 mendukung mekanisme existing melalui inspeksi source historis; TASK-307 adalah rekomendasi reuse yang belum diterima PM. Pemeriksaan path/hash TASK-312 mengonfirmasi importer, sample, route dan helper cocok byte dengan audit historis; ini tidak menguji auth, DB atau cache. Dataset 1.381 kondisi tekstual bukan jumlah fitur dan tidak menghasilkan persentase kesiapan. R7 = dependensi, R8 = reuse tiket, R10 = importer/invalidasi.

### Manifest ringkas dan sumber

Locator attachment pada tabel berarti file bernama hash tersebut dalam `/home/fhreiz/.sokudo/userdata/attachments/`. `sources` dan `evidence` pada [JSON upstream](tasks/coverage-records-task261.json) menyimpan path absolut, hash lengkap, revisi dan batas validitas. Hash di tabel diverifikasi dari bytes, tanpa mengaudit kembali corpus.

| Input | Identitas snapshot/hash SHA-256 | Batas |
|---|---|---|
| [Matriks terkoreksi](03-coverage-matrix.md) | `33cb76296e6202ca164d899c24e09095712b1e850bf65120200b9a38772c490d` pada HEAD ab8bb99 | Navigasi; tidak membuktikan runtime. |
| `tasks/coverage-records-task261.json` | `00ce51cad43e6466508dc5ddcbfc239821116149dc5df5b7b029724890d23f26` pada HEAD ab8bb99 | ID/locator existing; row tetap belum diverifikasi. |
| [Koreksi evidence TASK-261](tasks/evidence-task-261-2026-10-10.md) | Bagian sebelum delimiter HISTORI SUPERSEDED, pada HEAD ab8bb99 | Bagian histori sesudah delimiter tidak dipakai untuk status current. |
| S16 | `S16@sha256:3ab7061ee3665a4eb2a59b17775bd1e065a10cb898f6ea0b946735de5ac8b751`; attachment `.md` dengan hash ini | TASK-245 komentar `ac2426ca-db17-453f-92be-37072d496b21`; R10:L264–271, R12:L294–302, R6:L194–201, R9:L248–256. N0 tetap terbuka. |
| S17 | `S17@sha256:765009c7b940e8dc2b37ebdd74d978f90449e90c6d9c6a4e4aafb71a6dd9f705`; attachment `.md` dengan hash ini | Snapshot komentar TASK-245 yang sama; P-04:L299–304, kontrak importer:L359–372, model:L393–419. N0 tetap terbuka. |
| INV302 | `ad84fb010d06aac267f74760426471cfb5d17ea800029f0a62a58bc7be975ae3.md` | Inventory ID/teks saja. `S16:R10.AC1` sampai `S16:R10.AC8` menunjuk INV302:L638–645 dan S16:L264–271 secara berurutan. |
| IMPORT306 | `4b2246b22b1cae94a8c89e0911c3245727ca731e8f659aa8ced4092117c96c6a.md`; komentar `8b691659-a4d3-4d1a-abcf-76482de4372a` | Audit source diterima terbatas pada `ce13ae7e-a2e6-421b-a241-47517acd5a45`; bukan runtime atau kandidat platform. |
| REUSE307 | `509d034b9d1821cc276346d19ad6739dc370b46a32f38d9676c99fd219851618.md`; komentar `c9f7161c-53a8-40fb-a8fe-ff9bd547481a` | Rekomendasi subset G-01, belum acceptance PM; D1–D6 terbuka. |

### Path dan environment

Perubahan **TASK-312 hanya** `04-checkpoint-contract.md` dan `04-proof-map.md`. Evidence command, validasi dan review menjadi attachment Kanban, bukan file tracked tambahan. Tidak ada install/generate, importer, DB, build/test suite, E2E atau LSP dijalankan; tidak ada source yang diedit.

| Path konkret untuk checkpoint yang dirancang | Keadaan pada baseline / batas usulan |
|---|---|
| `prisma/import-generic.ts` | Existing, SHA-256 `a830cc777c2f9cec37a6455e676b9143116b53380ae883e735b268c9e07ae6f1`; reuse mekanisme, rework hanya jika assertion membuktikan sebab. |
| `prisma/import-generic.sample.json` | Existing, SHA-256 `c4f4efa1d145cdb958353f8ca3f45e18e271d926f5e8db5bb75329e8320ce55b`; contoh historis, fixture target harus diikat hash sendiri. |
| `src/app/api/admin/catalog/revalidate/route.ts` | Existing, SHA-256 `34e7022b14236b7f690ac926b04ec2babc8e9c130e04decbcc87325fe164fb62`; pembuktian route, bukan asumsi perlu diubah. |
| `src/lib/revalidate.ts` | Existing, SHA-256 `6b50aca1d16ce173b374a1ca59c76d7d8fac2fb2ea7d64415f71e6c14bc3784f`; pembuktian invalidasi tag/path. |
| `src/lib/cache.ts`, `src/proxy.ts`, `src/auth.ts`, `src/lib/csrf.ts`, `src/lib/validation.ts` | Existing dependensi baca untuk cache, auth, Origin, body. Bukan izin perubahan. Scope ulang melalui PM bila akar sebab berada di sini. |
| `prisma/schema.prisma`, `prisma.config.ts`, `src/lib/prisma.ts`, `tests/setup-env.ts`, `vitest.config.ts`, `package.json` | Existing prasyarat baca Build: mapping data, isolasi dan runner; tanpa perubahan schema/config/dependency. |
| `tests/integration/import-generic-cache-retry.test.ts` | **Tidak ada** pada HEAD ab8bb99. Hanya rujukan tes historis pada kandidat C; reuse belum disahkan dan tidak disalin pada TASK-312. |
| `tests/integration/import-generic-contract.test.ts`, `tests/integration/catalog-revalidate-route.test.ts` | **Usulan path baru**, belum ada/harness belum dibuat. TASK-270 kelak mengikat selector/command/discovery setelah P-04 diterima. Tidak diklaim runnable. |

Environment yang perlu dikonfirmasi pelaksana Build: Node/npm/toolchain dan dependency bytes; PostgreSQL **test terisolasi** dengan guard test aktif; `DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL` menunjuk DB test yang diidentifikasi tanpa credential; app target menggunakan DB yang sama dengan CLI; `AUTH_SECRET`, `RATE_LIMIT_IP_SALT` dan sesi admin/non-admin dari login nyata; `IMPORT_ADMIN_COOKIE` hanya disuplai rahasia saat run; app-origin lokal HTTP atau HTTPS sah. Rekam host/port/database/schema serta identitas server, mode cache dan cwd tanpa secret. Jangan menyimpan cookie/header rahasia, URL bercredential atau hash secret pada artefak. Salt namespace/fixture diisolasi dari rate-limit agar 429 bukan keberhasilan invalidasi.

Environment **belum diperiksa runtime**. Sesi nyata, kesamaan DB CLI/HTTP, warm-cache dan dependency/runner menjadi blocker bukti, bukan klaim tersedia. Cookie nonkosong hanya memenuhi konfigurasi lokal; cookie dummy hanya untuk fixture transport. `EXPIRE_BATCH_SIZE` berada pada `src/app/api/cron/expire-orders/route.ts`, di luar importer: laporan build historis tidak menetapkan keadaan current. Bila gate kandidat baru membuktikan blocker tersebut, PM harus menetapkan checkpoint terpisah; tidak memperbaikinya untuk membuat paket ini hijau. Payment, fulfillment, profil, chatbot, scraper/API sumber eksternal dan migrasi berada di luar scope. Konflik DB–HTTP upstream adalah kontrak chatbot, bukan invalidasi atau webhook.

## TASK-267: input spesifik, reuse dan kekurangan

TASK-228 acceptance asli dibaca dari Kanban, `updated_at=2026-10-09T15:33:04.527+00:00`; capture description/attachments dilampirkan bersama evidence TASK-312. Metadata itu bukan waktu review v2 dan bukan revision number baru. TASK-266–269 juga dibaca langsung dari Kanban; requirement/revisi sumber tidak diganti dengan kesimpulan draf lama.

Alias revisi historis dari IMPORT306/REUSE307: **S** = `b431ac11aadd00a3d7ae44df07651c684e9da0b5`; **M** = `0a735fd0ae52b37c24d91b025b9c7cdc0f651816`, tree `5821bdca82eb5ce07cc7e5ce06b6f764c26a6862`; **C** = `8c67aa2146851a26e440b72e1e54f862731d591f`, tree `0bf47ae808baea3b56f45f607d86079f6cf6723e`. Delta S→C hanya tes retry, hash patch `147ea81949b7515eaff925b9bd74498a93ad98c96f5a7eb384763620276035fc`. Tidak menganggap C sebagai kandidat baru atau objek Approve.

| Input / requirement dan revisi | Asal yang dapat ditelusuri | Lapisan, fixture / command / SHA | Outcome dan batas reuse |
|---|---|---|---|
| Konfigurasi gagal sebelum write; `S16:R10.AC6`, TASK-228 §3.6 | TASK-228 description; IMPORT306 C15; S16:L269 | CLI + DB; valid JSON dan variasi env hilang/URL/cookie invalid; inspeksi S/M/C bukan run | Requirement tersedia. Bukti no-write runtime belum lengkap; rancang run baru A01. |
| Admin sah; `S16:R10.AC1`, `S16:R10.AC3` | TASK-228; IMPORT306 C18–C22; S17:L366–372 | App route/runtime + sesi login nyata; fixture C memakai `session-for-test-only` | Requirement tersedia. Fixture C tidak menguji admin/route; rancang A02/A03/A15. |
| Auth tiap lapisan; `S16:R10.AC2` | TASK-228 meminta tanpa sesi/non-admin403; IMPORT306 D2, REUSE307 D2; S16:L265 | Proxy no-cookie401 menurut audit; guard route403; cookie invalid/non-admin dan admin nyata | Detail lapisan tersedia, rumusan belum harmonis. A04–A07 memisahkan observasi; penerimaan normatif **blocked D2**, bukan waiver worker. |
| Network/timeout/redirect/HTML/body salah; `S16:R10.AC1`, `S16:R10.AC7` | TASK-228; IMPORT306 C17, D3; S16:L264/L270 | CLI transport + DB; C hanya HTTP fixture503→200 | Requirement tersedia, log skenario lengkap belum ada untuk target; rancang bukti baru A08–A12. |
| Commit→503→retry all-skipped; `S16:R10.AC4`, `S16:R10.AC5` | TASK-228 v2 komentar `be8cd61c-af1b-4cd2-988f-51242548ebed`, attachment `2a5252f94e5af416ef6484acf8254645e388a50804e0d96a463270849699f891.md`; harness `33191bba4e5b8a73143410bba7e8b4cb5d230fd334a95c153bb4cd6da89f4ab6.md` pada `37e306ee-fabf-489a-a1de-76b3e5fec994` | C; fixture acak satu parfum/brand/note/accord; server lokal503 lalu `{ revalidated: true }`; command historis `npm run test:integration` dari worktree C | Laporan teknis parsial dan requirement tersedia; tidak cukup sebagai log asli chain DB/cache per assertion. Rancang run baru A13–A15. Tidak reuse sebagai kelulusan current. |
| Log suite kandidat C | TASK-228 komentar `36333544-dc60-4caf-ad6d-299c9aff7a96`, `116a792a7c7214476e20590c6f1bfd7d6512995101dc0f00973fa8b07c871383.log` | `npm run test:integration`, cwd C; log memuat ringkasan 41/306 dan INTEGRATION_EXIT=0, DB test historis 5434 | Log agregat dibaca; tidak memuat transcript CLI/HTTP/state per assertion atau binding environment target baru. Angka tidak dipromosikan menjadi readiness. |
| Keputusan owner/reviewer tentang jalur tes saja | IMPORT306 A4/A6; REUSE307 baris TASK-187/222/225/226; komentar owner TASK-187 `b4fc7bc7-6734-45cd-b62e-a8951dd8b3eb`, PM TASK-222 `63f691d0-7d7c-4310-a54b-fdb4a532f2a3` | S, lalu C; reviewer menerima hasil tes historis dan izin bukti teknis sebelum binding | Reuse konteks, tanpa restart audit/implementasi. Keputusan itu tidak menerima seluruh TASK-228 atau transfer bukti ke ab8bb99. Keputusan reuse target menunggu PM, REUSE307 belum diterima. |
| Binding kandidat dan gate akhir | TASK-228; IMPORT306 C26/D6; S16:R9.AC1, `S16:R9.AC2` | C dibekukan lokal; platform candidate ID/SHA belum terbukti; target Build baru belum ditetapkan | **Blocked** untuk final acceptance/Approve. Koordinator platform mengambil metadata asli, bukan meminta ID internal kepada user atau menebaknya. Review teknis draf boleh berlanjut. |
| DB/cache dan atomisitas opening | IMPORT306 C11/C12/C16/C20/C21; `S16:R12.AC7`, `S16:R12.AC8` | C fixture memeriksa hitungan/stock10/ledger; bukan snapshot seluruh joins atau cache Next terpasang | Mekanisme source boleh menjadi referensi; A13–A16 perlu bukti baru terikat DB/app/fixture. |

Pekerjaan yang tidak perlu diulang: koreksi TASK-311 dan corpus TASK-302; audit source TASK-306; pencarian duplikasi terbatas TASK-307; implementasi invalidasi yang sudah ada sejak S. TASK-187/222/227/228 tetap referensi reuse bersyarat, bukan empat fitur baru. TASK-309 adalah duplikat TASK-266, bukan tambahan acceptance. Requirement tak pulih tidak boleh menjadi kontrak tebakan: keluaran tersebut **blocked/deferred** sampai pemilik sumber menyerahkan teks/revisi. Untuk subset importer di atas, requirement tersedia; kekurangan utamanya adalah keputusan normatif auth, penerimaan reuse dan bukti eksekusi target.

## Dependency, blocker dan titik review

| ID | Keadaan / dependency langsung | Pemilik pemulihan dan kriteria pembukaan |
|---|---|---|
| DEP-311 | TASK-311 hadir pada HEAD ab8bb99; dependency drafting terpenuhi | Jangan mengaudit ulang TASK-310/311. |
| AUTHORITY | N0/R01 upstream: revisi normatif belum disahkan; approval matriks bukan approval produk | Pemilik requirement melalui PM mengikat revisi/scope atau batas nonnormatif eksplisit; drafting independen tetap boleh. |
| AUTH-LAYER | D2: rumusan TASK-228403 versus proxy401 belum seragam | PM menetapkan kontrak per lapisan berdasarkan sumber; A04/A05 tidak dapat final PASS sebelum itu. |
| REUSE | TASK-307 belum diterima; raw chain dan transfer environment/fixture belum terikat | PM putuskan batas reuse atau pembuktian baru; usulan paket ini menggunakan bukti baru A01–A16. |
| ENV-RUN | Sesi nyata, DB CLI=HTTP, cache terpasang, runner/discovery dan fixture target belum tersedia sebagai evidence | Pelaksana Build yang kelak ditunjuk melalui PM menyediakan bukti nonsecret dan kontrak command di P-05; jangan menjalankan sekarang. |
| CANDIDATE | Kandidat Build baru, pasangan ID platform–SHA/tree serta target integrasi belum terikat | Koordinator mengambil metadata platform; final acceptance memerlukan binding. Komit dokumen TASK-312 bukan kandidat aplikasi. |
| GATE-CRON | Kegagalan EXPIRE_BATCH_SIZE/build historis di luar importer | Current **UNCHECKED**. Jika terulang pada gate baru, checkpoint terpisah dengan sebab/output; tidak otomatis prioritas dari log lama. |
| MAIN-UNTRACKED | Dua file root MAIN untracked: hash kontrak `d630439e6bfb7fe3f48397d487c7b800723ec33f4428da92d7cf1c1dc48697ee`, proof map `a50459f717b54bb7c50692641de22ce0aa5c4667f467bc623e3ab79955c7423f` | Potensi hambatan Approve/integrasi karena path sama; tetap terjaga. Penyelesaian di luar TASK-312 oleh pemilik operasi setelah review; tidak hapus/stash/commit/ubah MAIN. |

R03 chatbot DB langsung versus HTTP tetap deferred di luar checkpoint ini dan bukan blocker umum importer. D1–D6 dari laporan historis tetap dicatat: D1 dokumentasi revisi lama, D2 auth, D3 bukti parsial, D4 perbedaan tree/runner, D5 JSON lokal tetap memakai network invalidasi, D6 status administratif bukan acceptance. D1/D5 dijelaskan dalam draf ini tanpa mengklaim semua tiket asal telah ditutup.

1. **TASK-266 STOP:** review hasil tunggal, manifest/path/dependency/environment dan ukuran scope. Tidak ada implementasi/fitur yang dihitung verified.
2. **TASK-267 STOP:** review input table dan keputusan pembuktian baru; blocker normatif yang tersisa tetap terlihat. Tidak perlu memulihkan semua corpus/log historis untuk merancang bagian independen.
3. **TASK-268 STOP:** review [proof map](04-proof-map.md), termasuk fixture, keadaan awal/akhir, assertion per lapisan dan rework; jangan menerima transport fixture sebagai bukti route/cache nyata.
4. **TASK-269 STOP:** review invariant yang berlaku dan alasan TidakBerlaku. Setelah validasi/commit dua dokumen dan attachment, STOP untuk PM serta Approve user. Jangan menjalankan TASK-270/Build atau memindahkan TASK-265/subtasks ke Done.

## Verdict dokumen TASK-266–269

PASS berikut hanya pemeriksaan draf; final acceptance PM tetap UNCHECKED. Tidak ada PASS runtime.

| Acceptance asli | Verdict draf | Dasar dan batas |
|---|---|---|
| TASK-266: satu hasil, konteks/ID/manifest/path/dependency/env dan reuse | PASS | Kontrak di atas dan acceptanceId JSON; file scope konkret, yang absen diberi label usulan. |
| TASK-266: ukuran dapat diterima satu sesi review oleh reviewer | PASS teknis; PM UNCHECKED | Reviewer independen menerima 179 baris/two-file scope untuk satu sesi review teknis; laporan dilampirkan. Penerimaan PM tetap terpisah. |
| TASK-267: setiap input tersedia atau punya outcome yang sah | PASS | Tabel input; log chain belum lengkap → rancang bukti baru, auth normatif → blocked. Tidak mengarang requirement. |
| TASK-267: keputusan reuse historis/final acceptance | UNCHECKED | REUSE/AUTHORITY/CANDIDATE belum ditutup; tidak mengklaim reuse diterima. |
| TASK-268: assertion/fixture/lapisan/gate/evidence/rework tiap kondisi | PASS | A01–A16 pada proof map; seluruhnya RENCANA. |
| TASK-268: input wajib terpenuhi atau draft dengan blocker | PASS | Proof map tetap DRAFT dengan AUTH-LAYER/ENV-RUN/REUSE/CANDIDATE, bukan siap simulasi. |
| TASK-269: invariant relevan terhubung, pengecualian beralasan | PASS | Tabel invariant proof map; pembayaran/fulfillment/chatbot TidakBerlaku. |
| TASK-269: pencantuman bukan bukti existing verified | PASS | Semua test/gate RENCANA dan hasil aktual UNCHECKED. |
| Paket: hanya dua file, commit/evidence bisa direview, MAIN terjaga | PASS mekanis; Approve UNCHECKED | Validasi scope/hash MAIN dan commit nyata dicatat pada attachment Kanban; penerimaan dan Approve tetap terpisah. |

Tidak ada FAIL aplikasi yang ditetapkan oleh draf. Bukti tidak lengkap tetap UNCHECKED/blocked, dan paket ini tidak menyatakan Build siap, simulasi lulus atau fitur siap.

## P314-SCOPE-r1: Rekonsiliasi current setelah TASK-313

11 Oktober 2026, Asia/Jakarta. Baseline dokumen SHA `d6f0192d0b97648b7b82884ce02b72faa5e3fc1b`, tree `1da5bd2a522c41210789ffd8763a4aa12c7cb8dc`, worktree TASK-314 bersih sebelum editing. Review TASK-313 `021bfac1-f826-44f3-bd94-9eab80fa3bb7` menerima **D-P313-METHOD-r2 sebagai rancangan**, ditegaskan `9509e206-3d0d-4a6d-9ed1-bdcd85f5a07c`. Komentar Lead TASK-280 `41e95a31-afdc-4674-bb6b-7ae8c660be46` memilih H1/N1/T1/G1/G2/E1/S1 dan menyetujui pencantuman delta di bawah. Ini kewenangan penyelarasan kontrak, **belum izin implementasi, persiapan atau eksekusi Build**. Scope hasil commit→invalidasi gagal→retry dan seluruh A01–A16 serta review `S16:R10.AC8` tetap utuh.

### Batas delta checkpoint setelah aktivasi

| Kandidat / paket | Exact paths dan batas kontrak current |
|---|---|
| CLI baseline+test / H1 | Tiga test `tests/integration/import-generic-contract.test.ts`, `tests/integration/catalog-revalidate-route.test.ts`, `tests/integration/catalog-revalidate-runtime.test.ts`; helper `tests/helpers/importer-evidence.ts`, `tests/helpers/importer-pg-preload.cjs`, `tests/helpers/command-capture-preload.cjs`; fixture `tests/fixtures/import-generic-contract.json`. Transaksi pg asli dan loader CJS H1; tidak mengubah source baseline, importer, adapter atau auth. Test N ada dalam paket test, dijalankan terhadap kandidat runtime terikat. |
| Runtime observer / N1 | Tambah `src/lib/importer-checkpoint-observer.ts`; instrumentation-only pada `src/app/api/admin/catalog/revalidate/route.ts`, `src/lib/revalidate.ts`, `src/lib/cache.ts`; helper test-only `tests/helpers/auth-expiry-preload.cjs`. Default-off, sink privat, fault sebelum helper sesudah seluruh guard sukses. Tidak mengubah auth/proxy, transaksi, query, TTL, stock, schema, args atau dependency. Empat source path ini pengecualian observasi yang eksplisit, bukan izin umum rework source baseline. |
| Register/output B01 | `build/execution-register.md`, `build/B-01-baseline.md` sesudah aktivasi. Evidence privat/attachment di luar Git; generated/output T1/G1 dicatat terpisah. Tidak membuat register atau helper pada TASK-314. |
| G2 repo | Adaptasi script/CI/runner pada checkpoint gate repo tersendiri sesuai P05 r2; tidak masuk delta importer. Semua coverage/audit existing dipertahankan. Importer tidak meluluskan gate repo. |

Baseline CLI+test dan runtime observer dibekukan masing-masing dengan SHA/tree/diff/fixture/toolchain/env sendiri. Observer membungkus fn `home:data` dan mengubah namespace internal cache; **tidak mengklaim cache baseline byte-identik**. Review transfer/retest wajib atas delta instrumentasi/clock dan bila observer dimatikan/diangkat. A01–A16, review R10.AC8 dan gate akhir harus diterima pada **satu kandidat akhir** dengan binding platform asli. Kandidat dokumen ini bukan kandidat aplikasi. Delta B02 tetap hanya sebab RED terbukti dan batas P05; perubahan auth/query/TTL/schema di luar batas kembali review scope.

### Metode dan urutan yang berlaku

H1 memakai preload boundary `pg.Client.prototype.query`, write-attempt sebelum delegasi, fault ledger dalam transaksi asli serta positive control pada bytes identik. N1 memakai Next nyata, Credentials nyata, DB CLI=HTTP, warm-hit `home:data`, completion helper/path/tag dan freshness eventual terpisah dari TTL. Loader/argv, sink, event schema dan seluruh varian **persis** [kontrak test r2](05-test-contract.md) dan [prasyarat r2](05-prerequisites.md). Status rekomendasi sebelum review di dua dokumen beku itu adalah histori; penerimaan metode dilokasikan di atas. Mechanics tidak diganti oleh rekonsiliasi ini.

- A06: cookie Credentials dibekukan; valid-before control; target `exp + toleransi decoder kandidat terverifikasi + 2s`. Referensi tolerance15s dari checkout utama bukan bukti kandidat. Penolakan403/helper0 sesudah offset merupakan hasil assertion.
- A15/A16: readiness/capture dan pemicu terpisah dari hasil. Dengan capture sehat dan pemicu tercapai, hasil salah atau event hasil hilang adalah **FAIL**; kekurangan setup/capture adalah **UNCHECKED**. Rollback/freshness bukan syarat targetReached.
- A15: `commit.done → post.begin (receipt route) → fault-before-helper → HTTP500 → commit.observed → retry`. `commit.observed` adalah observasi DB setelah fault; receipt bukan waktu fetch/wire-send.

Urutan: review kontrak TASK-314 → paket keputusan tersisa dan mandat T1 terikat melalui Krisna → persiapan terizin → keputusan aktivasi TASK-280 → TASK-284 readback/register/isolation → TASK-285 implementasi metode/test dan review test → TASK-286 baseline fokus. Hasil DB/session/cache saat setup bukan syarat sebelum izin setup. Test/helper/fixture/observer dan variant map wajib direview sebelum baseline. Tidak memilih ulang metode yang diterima.

### Gate current dan preservasi histori

AUTH-LAYER/REUSE mengikuti keputusan existing TASK-265/TASK-270 yang dilokasikan P05: proxy no-cookie401, direct-null/non-admin403; histori hanya konteks, bukti baru wajib. AUTHORITY/SOURCE-GAPS dan humanActivationDecision belum ditutup oleh metode. S1 hanya mapping teknis S17; E1 menetapkan browser importer **TidakBerlaku**, repo **Blocked-Ledger**, used/remaining **UNVERIFIED**. Sebelum aktivasi, sebelum command, dan final acceptance memakai register current [P06](06-readiness.md), bukan daftar hold historis yang belum direkonsiliasi.

MAIN-UNTRACKED historis tidak lagi menahan integrasi: disposition Lead TASK-278 `86501652-1641-48f9-a321-92ec29e3157d`, integrasi `dfb56b2a-5eba-4dc2-8243-18b89c4c0fd1`, dan snapshot TASK-314 mengonfirmasi MAIN d6f0192 bersih. Tidak ada backup baru dibuat atau MAIN diubah oleh TASK-314. Histori drift dan klaim run Sora tetap unknown/UNVERIFIED, bukan hasil runtime baru.

**STOP:** TASK-314 hanya merevisi empat kontrak untuk review Lead sebelum TASK-283. Semua runtime A01–A16 dan gate repo UNCHECKED, B01 Template/Bersyarat; Dokumen Diterima, aktivasi, final acceptance dan Approve merge adalah peristiwa berbeda.
