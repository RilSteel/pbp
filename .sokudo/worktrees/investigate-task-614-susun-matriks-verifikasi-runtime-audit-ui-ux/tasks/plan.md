# TASK-323: inventaris dan STOP readiness T323-I1

11 Oktober 2026, Asia/Jakarta. Koordinator teknis: Krisna. Tracker pekerjaan adalah Kanban TASK-323, bukan checklist lokal. Paket ini melaksanakan pembacaan dan penyusunan TASK-324; **belum mengaktifkan TASK-325**.

Ada **54 instance kandidat** yang terdaftar: 44 klausul kartu dan 10 ID sumber kontrak importer. Jumlah acceptance unik akhir **belum diketahui dan perlu dikonfirmasi**. Sebagian klausul kartu beririsan dengan ID sumber importer; otoritas dan pemetaan lintas plan juga belum lengkap. `inventory_complete=false`, `count_confirmed=false`, `final_unique_instance_count=null`. Tidak ada instance yang diaktifkan atau ditutup dalam run ini. TASK-323 tetap terbuka.

## Baseline, sumber, dan batas inventaris

- HEAD worktree: `0ff5d4f972da33983510f37124cbf8ba7e991b78`; tree `89d249e5704f1ab3333c1fa608c952da72ebf7e2`. Status awal bersih. Git/log/status diperiksa untuk identitas penyusunan dokumen, bukan audit ulang source aplikasi.
- TASK-319 sudah shipped dan direuse. Paket T319-R2, komentar `8b01e92a-805c-4eaf-b661-d7f024be2f9f`, manifest SHA-256 `32620501608a7d20a01102c7d5a8b786f9df9518657d2bacdddee77a35d67201`. Sembilan lampiran paket cocok dengan ukuran dan hash pada readback baru.
- Baseline requirements checkout/POS: SHA-256 `cc96cc22d27f163a8867eb181c964a856770c6d92b29119221d876bfdbfd9d5a`. Nomor requirement plan lama tidak disamakan dengan nomor baseline ini. G02 T319-R2 tetap HOLD.
- Dua halaman Kanban setelah restart berisi 200 dan 180 kartu, 380 ID unik, cursor terakhir null. Ini census metadata; tidak membuktikan acceptance 380 kartu atau seluruh komentar historis telah diaudit.
- Batas pencarian: 32 kandidat TASK-307 yang diterima TASK-319, ditambah seluruh kartu masih terbuka bernomor sebelum TASK-319. Gabungannya 55 kartu. Kartu Done lain tidak diaudit ulang. Parent container tidak dihitung lagi sebagai instance anak.
- Dari sumber itu tersimpan 83 klausul: setiap bullet pada bagian Acceptance criteria, atau baris STOP acceptance untuk leaf tanpa bagian tersebut. Semua kondisi dan langkah asli dipertahankan dalam `source-snapshot.json`; klausul tidak boleh dibaca tanpa konteks itu.
- Sebanyak 39 klausul mereuse keputusan penerimaan dokumenter/historis. Sebanyak 44 klausul memerlukan disposition lanjutan. Sepuluh ID S16 dicatat terpisah agar tidak hilang dalam pemetaan, dengan overlap yang belum diputuskan. A01–A16 adalah assertion, bukan 16 acceptance tambahan.

Register lengkap: [task-323-acceptance-register.json](task-323-acceptance-register.json). Setiap baris memiliki ID stabil, teks asli, locator baris, hash sumber, status, profile readiness, prasyarat, dan batas scope. Profile yang dirujuk adalah bagian kontrak tiap baris. Snapshot sumber dan command/output asli dilampirkan ke komentar TASK-323/TASK-324. Hash snapshot ada dalam register; lampiran harus diperiksa sebelum reuse.

## Keputusan pencatatan T323-D1

**Context:** tiket lama, anak tiket, dan ID requirement memakai satuan berbeda; status Done tidak selalu berarti acceptance ditutup. User meminta satu instance per acceptance dan melarang pengulangan audit parent.

| Opsi | Kecocokan dan biaya | Keputusan |
|---|---|---|
| Register instance dengan pointer ke kartu existing | Memakai kontrak dan tracker existing; baca JSON/Markdown tanpa dependency, biaya runtime nol. Memerlukan review alias sebelum menetapkan jumlah unik. | Dipilih untuk paket readiness. |
| Kartu baru untuk setiap klausul | Mudah terlihat di board, tetapi menggandakan pekerjaan dan dapat melewati batas retry atau dispatch subtask. | Tidak dibuat. |
| Audit ulang seluruh parent dan seluruh website | Cakupan besar, mengulang bukti diterima, serta tidak menyelesaikan keputusan aktivasi. | Di luar mandat. |

**Decision:** daftarkan kandidat secara terpisah dalam register, reuse kartu lama, pertahankan 39 penerimaan existing beserta scope-nya, lalu STOP pada TASK-324. Tidak mengubah keputusan historis menjadi approval baru. **Trade-off:** register sekarang lengkap untuk klausul yang diekstrak dari batas pencarian ini, tetapi kelengkapan normatif dan deduplikasi acceptance belum disahkan; parent tidak dapat ditutup.

## Reuse keputusan yang sudah ada

| Kartu | Disposition yang direuse | Batas |
|---|---|---|
| TASK-254/TASK-257 | T319-D2, TASK-321/`78332e8f-8f45-4fbf-b86a-c8b0c59677c4` | PASS laporan G-01; Backlog administratif tidak memerintahkan audit ulang. |
| TASK-208/TASK-209 | T319-R2 dan keputusan TASK-206/`d67573ca-3376-4931-8950-13540b57df11` | Audit/rekomendasi historis; TASK-207 tetap terbuka. |
| TASK-189 | TASK-189/`07a3b037-7c58-4581-ac98-5f8d9bcb4ede` | Kontrak dipulihkan lewat TASK-318; tidak membuka Python/runtime. |
| TASK-192 | TASK-192/`c0851a36-1fb5-4ed5-962a-dec396191256` | Paket persiapan historis diterima; sumber harus diikat ulang sebelum integrasi. |
| TASK-195–199 | Keputusan PM per kartu tersimpan dalam snapshot/register | Sampel HTTP historis; tidak mengklaim environment atau runtime current identik. |
| TASK-211–213 dan TASK-194 | TASK-210/`68fe64c8-4cf6-4076-8f92-ef6eb23a9e07` | TASK-195 kanonik; TASK-194 duplikat, tanpa instance/test baru. |
| TASK-201 | TASK-201/`ea5dc2c3-b06f-4048-afc6-a3bbe0162cb5` | Audit konfigurasi; credential valid, Snap/callback nyata tetap UNCHECKED. |
| TASK-219 | TASK-219/`2b47f10e-e72f-4baa-ab19-131e403c204c` | Backup/preservasi diterima; tidak membuktikan riwayat apply atau menutup TASK-207/234. |

PASS di atas adalah penerimaan yang direuse, bukan hasil tes baru. Merge N/A hanya untuk laporan tanpa diff. Bukti merge implementasi tetap memerlukan kandidat/target dan keputusan yang relevan.

## Readiness dan dependency per kelompok instance

Semua 54 instance kandidat mempunyai readiness **HOLD** dan acceptance **UNCHECKED** untuk penutupan yang diajukan sekarang. Ini tidak membatalkan bagian bukti historis yang telah diterima. Tidak ada FAIL aplikasi baru. Sumber setiap acceptance tersedia verbatim pada register.

| Instance / profile | Prasyarat dan blocker aktual | Scope dan pemegang keputusan |
|---|---|---|
| T323-128-AC01, T323-129-AC01 / PARKED | Recovery diparkir oleh TASK-125/`f5e68569-f0b4-4f70-aab6-2dd24cee26f4`; dependency langsung belum terbukti. | Neiru; reuse laporan, tanpa probe/retry. |
| T323-179-AC01–03 / PROFILE | TASK-179/`ee119986-80af-49b3-98c3-8fdbc1c6a563`: tiga percobaan terpakai; profil belum tercapai. | Pertahankan fixture existing dan batas retry; tidak menjalankan browser atau membuat tiket pengganti. |
| T323-187-AC01–05, T323-227-AC01, T323-228-AC01 / IMPORT_LEGACY | T319 G03/G04, binding/gate final dan D1–D6 belum ditutup. Batas dua file pada acceptance 187 telah direvisi izin route; baca keputusan sebelum menilai. | Reuse kode/audit. Konflik catatan dengan commit/source wajib diaudit terarah sebelum scope perubahan. |
| T323-191-AC01–04 / CORPUS | Review dokumen `f01efd01-435b-4ca1-8bb1-70553b36e947` tersedia; hash ZIP current masih UNCHECKED. HEAD berisi commit corpus, tetapi itu tidak menggantikan keputusan closure/Approve. | Neiru/Fhreiz; bukti penerimaan yang ada dipertahankan. Tidak koreksi ulang atau indexing. |
| T323-207-AC01–03 / PRESERVATION | T319 G05; perlu sumber/lapisan historis yang sama. Worktree baru bersih bukan bukti preservasi. | Read-only saja; tidak restore, stash, reset, atau clean. |
| T323-234-AC01 / RECOVERY | Operasi sesudah backup belum diketahui. Jawaban owner `2` belum terikat ke opsi asli, TASK-232/`38ce414d-ac60-458a-bceb-eb4d574925ad`. | TASK-232/TASK-234 tetap HOLD; tidak apply/pop/drop/reset/salin manual. |
| T323-236-AC01, T323-237-AC01, T323-243-AC01, T323-244-AC01 / FEATURE_CHAIN | Bukti integrasi, pemulihan lokal, brief/gate/ledger sesuai jalur asli. TASK-244 mengizinkan handoff blocker, bukan closure fitur. | Keputusan gate produk hanya untuk rantai ini; TASK-237 mengecualikan pembayaran Sandbox/Python. |
| T323-258-AC01 / LOGS | T319-D3 mengusulkan, belum mengaktifkan, inventaris log kandidat `8c67aa2`. | Usulan tunggal selanjutnya; inventaris artefak, tanpa test ulang. |
| T323-259-AC01 / BINDING | Log asli, SHA/tree/patch/untracked dan metadata platform diperlukan; belum terbukti. | Setelah inventaris yang relevan; hash redaksi tidak menggantikan hash asli. |
| T323-260-AC01 / DISCREPANCY | Hasil log/binding dan resolusi D1–D6 atau blocker dengan owner. | Satu disposition per discrepancy; tidak memulihkan atau membuka Build otomatis. |
| T323-317-AC01–04 / T1 | TASK-317/`db8b391f-3afe-44a8-a853-0215a54540d9`: terinterupsi, satu restart terpakai, hasil final T1 belum tersedia. | Tidak restart/pengambilalihan/penggantian tiket. Node/engines parsial tidak menjadi final T1 atau aplikasi PASS. |
| T323-284–287, 289–291, 293–295, 297–299, masing-masing AC01 / BUILD | Gate asli di tabel berikut; RD1/RD2/RD3 dan hasil T1 belum menutup aktivasi. | Agus B01/B04, Bagas B02/B03, Krisna koordinator; Fhreiz untuk aktivasi manusia/Approve. |
| T323-S16-R10-AC1–8 dan T323-S16-R12-AC7–8 / BUILD | S16 hash `3ab7061e…751`, baris 264–271 dan 300–301; authority/overlap belum disahkan. | Sepuluh ID dipertahankan; A01–A16 tidak dijadikan acceptance baru. R10.AC8 adalah review scope dokumen, runtime N/A. |

### Gate asli rantai importer

| Tahap / acceptance leaf | Syarat masuk yang harus dibuktikan | Keputusan yang belum tersedia |
|---|---|---|
| TASK-283: TASK-284 | TASK-280 P-06.2 berlaku, tidak ada hold, snapshot/untracked terikat, prasyarat dan backup | Aktivasi manusia lengkap; hasil T1 diterima; RD1 AUTHORITY, RD2 SOURCE-GAPS, RD3 HUMAN-REVIEW. |
| TASK-283: TASK-285 | TASK-284 diterima; test/helper/observer dalam allowed delta P04/P05 | TEST-REVIEW sebelum TASK-286; bukan izin menjalankan baseline sekarang. |
| TASK-283: TASK-286/287 | Test diterima, command/fixture/binding terikat, hasil assertion aktual | RED-Diterima atau Existing-Diterima, bukan setup error atau GREEN parsial. |
| TASK-288: TASK-289/290/291 | TASK-287 dan aktivasi berlaku | Perubahan hanya setelah RED-Diterima; Existing-Diterima menutup B02 sebagai TidakBerlaku, tanpa perubahan buatan. |
| TASK-292: TASK-293/294/295 | TASK-287 plus TASK-291 diterima, atau TASK-289 TidakBerlaku-Existing | Run/reuse per gate, satu kandidat akhir, semua gate wajib, ledger dan penerimaan akhir. |
| TASK-296: TASK-297/298/299 | TASK-292 diterima dengan bukti berlaku dan tanpa hold | Rekonsiliasi, readback penyimpanan, handoff. Local closure, platform sync dan Approve/merge tetap terpisah. |

Structured edges dibaca: TASK-317 blocks TASK-283; TASK-283 blocks TASK-288 dan TASK-292; TASK-288 blocks TASK-292; TASK-292 blocks TASK-296. TASK-280 Done hanya penyusunan parsial menurut komentar `3d556c56-c1b4-4c17-b3ec-7581501406c9`, bukan aktivasi. Kontrak current [06-readiness.md](../06-readiness.md) baris 148–172 membedakan gate aktivasi, gate command dan gate akhir.

Tidak ditemukan bukti dalam paket yang dibaca bahwa importer/recovery menjadi dependency global payment/POS. TASK-328 mempunyai edge masuk dari TASK-319 dan tidak dari TASK-323/importer/recovery pada readback. Ketiadaan edge saja bukan bukti independensi teknis; hubungan tetap **perlu dikonfirmasi** jika hendak dijadikan blocker. Tidak menambahkan edge baru dan tidak mengaktifkan payment/POS.

## Gap inventaris yang menahan jumlah final

| Gap | Bukti minimum untuk penutupan | Owner |
|---|---|---|
| I01: 54 kandidat belum merupakan 54 acceptance unik yang disahkan | Pemetaan alias/overlap klausul TASK-187/228 dengan sepuluh ID S16, plus review granularitas tiap klausul bersyarat. Simpan ID asal dan alasan setiap penggabungan. | Neiru + Krisna |
| I02: normatif belum lengkap | Disposition RD1/RD2 untuk 12 sourceGaps pada P06; authority/revisi/precedence dan dampaknya terhadap scope. Sumber hilang tidak berarti nol acceptance. | Pemilik sumber/Fhreiz melalui Krisna |
| I03: beberapa closure masih perlu disposition | TASK-191 hash ZIP current dan approval/merge; TASK-187/227/228 binding/gate; keputusan penutupan yang tidak boleh diturunkan dari Done. | Neiru; Fhreiz untuk Approve |
| I04: cakupan census terbatas | Konfirmasi batas 55 kartu sebagai inventaris awal antrean lama. Jika ditemukan sumber acceptance tambahan, daftarkan instance sebelum parent ditutup. | Neiru |

Satu usulan tetap TASK-258. I01–I04 tidak ditambahkan sebagai blocker global pembacaan log atau audit payment; mereka menahan klaim kelengkapan/penutupan parent. Aktivasi instance tetap keputusan terpisah pada STOP.

## Urutan tracker dan brief langkah berikut

| Tiket | Status pekerjaan run ini | Acceptance penutup |
|---|---|---|
| TASK-324 | Paket readiness siap review; belum Done | Setiap kandidat mempunyai acceptance, sumber, prasyarat, blocker, scope; reviewer menetapkan disposition jumlah/overlap dan scope yang boleh berjalan. |
| TASK-325 | Pending; tidak dijalankan | Hanya satu acceptance yang diaktifkan, bukti existing valid atau focused test; command/output/exit/SHA/status aktual. |
| TASK-326 | Pending; tidak dijalankan | Hanya gap yang disetujui, RED–GREEN–uji balik dan regression sesuai perubahan. Existing PASS membuat perubahan N/A. |
| TASK-327 | Pending; tidak dijalankan | Sinkronisasi per instance, keputusan, merge/N/A, readback dan satu usulan berikut; parent tetap terbuka sampai seluruh disposition sah. |

**Brief calon instance T323-258-AC01:** Neiru mengoordinasi inventaris log historis; reviewer teknis Krisna. Context: reuse T319-D3, TASK-307 dan lampiran TASK-228 untuk kandidat `8c67aa2146851a26e440b72e1e54f862731d591f`. Scope: baca artefak yang sudah ada; angka unit 517/integration 306 dan kegagalan build/typecheck adalah klaim historis yang dicocokkan ke log, bukan hasil baru. Tidak menjalankan test atau mengambil alih TASK-317. Deliverable: satu `task323-258-log-inventory.md` sebagai attachment, berisi lokasi/hash/provenance tiap log, command/output/exit yang tersedia, batas redaksi, gap dan permintaan artefak spesifik. Bukti hilang diberi UNCHECKED/HOLD; tidak diberi exit code buatan. Target satu sesi dokumenter, paling banyak satu hari; jika perlu pemulihan atau run baru, STOP dan ajukan scope terpisah. Belum ada assignee worker/sesi atau aktivasi yang diterbitkan.

1. **STOP TASK-324:** review register, 55 sumber kartu, sepuluh ID S16, reuse 39 klausul dan I01–I04. Jangan menganggap angka 54 sebagai denominator final.
2. Sesudah keputusan aktivasi satu instance, kerjakan TASK-325 dan **STOP** pada evidence aktual. Tidak melompati ke implementasi.
3. Jika gap terbukti dan perubahan diterima, TASK-326 lalu **STOP** pada diff teratribusi dan regression. Jika existing PASS, tulis N/A dengan keputusan, jangan membuat perubahan.
4. TASK-327 lalu **STOP** pada paket penutupan. Syarat parent: inventory lengkap, jumlah terkonfirmasi, semua disposition sah dan status sinkron.

## Verifikasi dan review paket

Command/output/exit/cwd/waktu tersimpan dalam lampiran evidence. Sembilan lampiran T319-R2 lolos hash/ukuran; S16 cocok hash sumber. Verifikasi register mencocokkan teks verbatim dan locator, ID unik, count kategori, serta larangan aktivasi/penutupan tanpa keputusan. Pemeriksaan ini hanya memeriksa artefak.

Runtime aplikasi, HTTP, DB, test/unit/integration/build/typecheck/E2E tetap **UNCHECKED/HOLD** dan tidak dijalankan. Tidak ada perubahan source, schema, env, dependency, atau kontrak importer current. Tidak ada commit/merge/push dari sesi ini. Hasil menunggu review; paket dokumentasi ini tidak menutup TASK-323.

Antislop diterapkan setelah drafting sesuai preferensi tersimpan. Bukti editorial dan keterbatasan LSP dicatat pada lampiran review, terpisah dari bukti aplikasi. Gate visual/interaksi tidak berlaku karena deliverable hanya register dan laporan.
