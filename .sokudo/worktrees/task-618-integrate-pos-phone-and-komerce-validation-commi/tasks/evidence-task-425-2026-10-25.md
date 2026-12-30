# TASK-425 Paket C Evidence

Tanggal: 2026-10-25 (Asia/Jakarta)

## Identitas perubahan

- Baseline wajib: `1265469ee31ae0cdaa61d88740185e7829c805e0`
- Main saat audit awal dan audit pra-evidence: `1265469ee31ae0cdaa61d88740185e7829c805e0`
- Branch worker: `task-425-implement-paket-c-pengganti-task-424-dengan-base`
- SHA implementasi dan test yang menjadi sumber bukti gate: `7a29b379c2ae47a479a98f08f4b901274636b68b`
- Commit pembawa artefak evidence ini dibuat sesudah SHA implementasi di atas. SHA commit pembawa tidak ditanam di dalam berkas karena nilai commit berubah saat isi berkas diubah; SHA HEAD final wajib diambil dengan `git rev-parse HEAD` dan dicantumkan pada paket review/final response.
- Rebase akhir: tidak diperlukan karena main tetap tepat di baseline dan `git diff --name-only baseline main` kosong.
- Merge/cherry-pick ke main: tidak dilakukan.

## Diff baseline sampai source akhir

Command:

```text
env -i PATH=/usr/local/bin:/usr/bin:/bin GIT_OPTIONAL_LOCKS=0 git diff --stat 1265469ee31ae0cdaa61d88740185e7829c805e0
```

Output asli pra-commit evidence, exit code 0:

```text
 src/app/api/reviews/[id]/route.ts               |  15 +-
 src/components/admin/NoteForm.tsx               |   7 +-
 src/components/admin/ParfumForm.tsx             |  40 ++-
 src/components/parfum/detail/ReviewComposer.tsx |  22 +-
 src/components/parfum/detail/ReviewSection.tsx  |   9 +-
 src/lib/validation.ts                           |  14 +-
 tasks/evidence-task-425-2026-10-25.md           | 286 +++++++++++++++
 tests/unit/task425-paket-c.test.ts              | 456 ++++++++++++++++++++++++
 8 files changed, 824 insertions(+), 25 deletions(-)
```

Daftar file aktual:

```text
src/app/api/reviews/[id]/route.ts
src/components/admin/NoteForm.tsx
src/components/admin/ParfumForm.tsx
src/components/parfum/detail/ReviewComposer.tsx
src/components/parfum/detail/ReviewSection.tsx
src/lib/validation.ts
tasks/evidence-task-425-2026-10-25.md
tests/unit/task425-paket-c.test.ts
```

Jumlah file: 8.

## Status per butir Paket C

1. ✅ Parity validasi review server.
   - POST dan PATCH memakai `reviewTextSchema` yang sama: string, trim, minimum 10, maksimum 2.000.
   - PATCH memakai `parseBody` dan tetap tidak mewajibkan `parfumId` atau `rating`.
   - Auth, CSRF, ownership, transaksi update/rating, dan cache invalidation dipertahankan.
2. ✅ Parity validasi review klien setelah review round 1.
   - ReviewComposer dan editor ReviewSection memakai `reviewTextSchema` yang sama dengan server.
   - Kedua textarea menyatakan batas 2.000 melalui `maxLength`.
   - Input 2.001 karakter ditolak sebelum `fetch` pada POST dan PATCH.
   - Payload valid memakai hasil schema parse sehingga spasi tepi di-trim sebelum `fetch`.
3. ✅ Batas upload klien pada ParfumForm dan NoteForm.
   - `clientAllowedFormats: ["jpg", "jpeg", "png", "webp"]`.
   - `maxImageFileSize: 10_000_000`.
   - Signature endpoint, sources, dan folder existing tidak diubah.
   - Ini hanya pencegahan sisi klien, bukan klaim batas server.
4. ✅ Hapus foto parfum dengan konfirmasi.
   - Tombol memakai komponen Button variant danger.
   - Dialog memakai ConfirmDialog existing.
   - Batal mempertahankan URL foto.
   - Konfirmasi mengubah state menjadi `imageUrl: null`; submit PATCH mengirim null.
   - Tidak ada penghapusan remote Cloudinary.
5. ✅ Kontrak source `imageUrl: null` dikonfirmasi.
   - `parfumCreateSchema.imageUrl` nullable.
   - `parfumUpdateSchema` mewarisi nullable melalui partial.
   - Route PATCH parfum memetakan `imageUrl ?? null`.
6. ✅ Tes mock khusus Paket C.
   - Batas server 1.999/2.000/2.001.
   - Kesetaraan POST/PATCH untuk tipe salah, minimum, dan rating salah tipe.
   - Penolakan klien 2.001 sebelum fetch untuk POST dan PATCH.
   - Trim payload klien untuk POST dan PATCH.
   - Opsi widget kedua form.
   - Cancel/confirm hapus foto dan payload `imageUrl:null`.

## Audit awal baseline dan pengawalan main

Command worktree awal:

```text
env -i PATH=/usr/local/bin:/usr/bin:/bin GIT_OPTIONAL_LOCKS=0 git log -3 --oneline --decorate
env -i PATH=/usr/local/bin:/usr/bin:/bin GIT_OPTIONAL_LOCKS=0 git status --short --branch
```

Output asli, exit code 0:

```text
2ece2b7 (HEAD -> task-425-implement-paket-c-pengganti-task-424-dengan-base) feat: add review parity and confirmed perfume photo removal
85c8dc8 fix: complete package C review and image safeguards
1265469 (task-424-implement-paket-c-batas-review-upload-klien-dan, main) Merge branch 'task-422-implement-paket-a-t7-sisa-dialog-struk-koleksi-d'
## task-425-implement-paket-c-pengganti-task-424-dengan-base
```

Command main awal dan pra-evidence:

```text
env -i PATH=/usr/local/bin:/usr/bin:/bin GIT_OPTIONAL_LOCKS=0 git -C /home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox log -3 --oneline --decorate
env -i PATH=/usr/local/bin:/usr/bin:/bin GIT_OPTIONAL_LOCKS=0 git -C /home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox status --short --branch
env -i PATH=/usr/local/bin:/usr/bin:/bin GIT_OPTIONAL_LOCKS=0 git -C /home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox diff --name-only 1265469ee31ae0cdaa61d88740185e7829c805e0 main
```

Main log tetap dimulai dari:

```text
1265469 (HEAD -> main) Merge branch 'task-422-implement-paket-a-t7-sisa-dialog-struk-koleksi-d'
f3b8060 fix: complete cart validation and interaction safeguards
3fb4f87 test: cover package A confirmation interactions
```

Output `diff --name-only` kosong, exit code 0. Tidak ada overlap main dengan file scope dan tidak ada rebase yang perlu dilakukan.

Perubahan lokal checkout main yang dilindungi dan tetap ada:

```text
 D 03-coverage-matrix.md
 D 04-checkpoint-contract.md
 D 04-proof-map.md
 D 05-build-units.md
 D 05-prerequisites.md
 D 05-test-contract.md
 D 06-handoff.md
 D 06-readiness.md
 M public/fhreiz_fragrance_icon_dark.webp
 M public/fhreiz_fragrance_icon_light.webp
 M public/fhreiz_fragrance_logo_dark.webp
 M public/fhreiz_fragrance_logo_light.webp
 M src/app/(storefront)/parfum/page.tsx
 M src/lib/validations/shipping.ts
?? anti-slop/audit-004-2026-10-11.md
?? docs/specs/bottle-size-variants-external-review.md
?? identity-rename.patch
?? src/components/chatbot/
?? src/lib/chatbot/
?? tasks/chatbot-dark-mode-plan-task-381-382.md
?? tasks/dark-mode-inventory-task-382.md
?? tasks/evidence-task-381-2026-10-11.txt
?? tasks/evidence-task-382-2026-10-11.txt
```

`src/app/opengraph-image.tsx` juga tidak disentuh. Tidak ada clean, reset, stash, merge, cherry-pick, atau perubahan checkout main.

## TDD review round 1

Command RED:

```text
env -i PATH=/usr/local/bin:/usr/bin:/bin npm run test:unit -- tests/unit/task425-paket-c.test.ts
```

Output asli bagian akhir, exit code 1:

```text
❯ unit tests/unit/task425-paket-c.test.ts (15 tests | 2 failed)
× rejects a 2001-character POST in the client before fetch
  AssertionError: expected undefined to be 2000
× rejects a 2001-character PATCH in the client before fetch
  AssertionError: expected undefined to be 2000
Test Files  1 failed (1)
Tests       2 failed | 13 passed (15)
```

Kegagalan mereproduksi dua gap klien sebelum implementasi koreksi.

## Gate akhir source SHA 7a29b379c2ae47a479a98f08f4b901274636b68b

### Focused unit

Command:

```text
env -i PATH=/usr/local/bin:/usr/bin:/bin npm run test:unit -- tests/unit/task425-paket-c.test.ts
```

Output asli bagian akhir, exit code 0:

```text
✓ unit tests/unit/task425-paket-c.test.ts (17 tests) 92ms
Test Files  1 passed (1)
Tests       17 passed (17)
Duration    785ms (transform 157ms, setup 0ms, import 471ms, tests 92ms, environment 0ms)
```

### Seluruh unit suite

Command:

```text
env -i PATH=/usr/local/bin:/usr/bin:/bin npm run test:unit
```

Output asli bagian akhir, exit code 0:

```text
Test Files  98 passed (98)
Tests       1414 passed (1414)
Start at    21:50:51
Duration    11.00s (transform 9.90s, setup 0ms, import 50.53s, tests 17.47s, environment 22ms)
```

Warning Vite config dan stderr terkontrol dari test failure-path existing tetap muncul; exit code suite 0.

### TypeScript

Command:

```text
env -i PATH=/usr/local/bin:/usr/bin:/bin node_modules/.bin/tsc --noEmit --incremental false
```

Output asli, exit code 0:

```text
(tidak ada output)
```

### ESLint terarah

Command:

```text
env -i PATH=/usr/local/bin:/usr/bin:/bin node_modules/.bin/eslint 'src/app/api/reviews/[id]/route.ts' src/components/admin/ParfumForm.tsx src/components/admin/NoteForm.tsx src/components/parfum/detail/ReviewSection.tsx src/components/parfum/detail/ReviewComposer.tsx src/lib/validation.ts tests/unit/task425-paket-c.test.ts
```

Output asli, exit code 0:

```text
(tidak ada output)
```

### LSP diagnostics

Dipanggil sesudah koreksi untuk empat file yang berubah pada round ini:

```text
src/lib/validation.ts: diagnostics did not arrive in time
src/components/parfum/detail/ReviewSection.tsx: diagnostics did not arrive in time
src/components/parfum/detail/ReviewComposer.tsx: diagnostics did not arrive in time
tests/unit/task425-paket-c.test.ts: diagnostics did not arrive in time
```

Status: UNCHECKED karena timeout, bukan PASS. TSC dan ESLint terarah keduanya exit 0.

## Review Sora

Verdict approval lama untuk `85c8dc851e305c89305b51ed5cffe860759469bb` sengaja tidak dipakai sebagai bukti run ini.

Status saat artefak diregenerasi: PENDING. Review wajib dilakukan oleh Sora atas SHA HEAD final yang sudah memuat koreksi source, test, dan evidence ini. Verdict APPROVE/REWORK dicatat pada paket final tanpa mengubah atau mengklaim ulang approval historis.

## Antislop delivery gate, batas perubahan ini

- Design read: form review existing untuk pembeli, bahasa visual existing proyek, ENERGY 1 / RHYTHM 1 / MOTION 1.
- R-26 PASS source/mock: submit valid memanggil fetch; input 2.001 tidak memanggil fetch dan menampilkan pesan validasi.
- R-32 PASS source: textarea dan tombol tetap elemen native/Button existing; tidak ada interaksi baru yang mengubah pola keyboard.
- R-03 PASS source: tidak ada perubahan layout atau ukuran container.
- R-35 UNCHECKED runtime: browser/click-through dilarang brief; interaksi hanya diverifikasi melalui mock unit.
- Tidak ada aset, layout, warna, ikon, animasi, statistik, klaim pemasaran, atau navigasi baru.

## Asumsi dan keputusan

- Kontrak `imageUrl:null` dikonfirmasi dari source aktual, bukan DB.
- Skema review diekspor agar validator klien dan server memakai sumber aturan yang sama; tidak ada skema non-review yang diubah pada round ini.
- `maxLength` dipasang sebagai pencegahan input browser, sedangkan schema parse tetap menjadi guard sebelum fetch dan sumber trim payload.
- Perlu dikonfirmasi: enforcement dan UX native `maxLength` pada browser nyata karena browser test dilarang.

## UNCHECKED dan risiko tersisa

- UNCHECKED: DB/rollback nyata, browser/click-through, integration, build penuh, upload Cloudinary nyata, dan layanan eksternal.
- Batas format/ukuran hanya client-side sesuai scope; signing route server tidak diubah dan tidak diklaim menegakkan batas tersebut.
- Penghapusan foto hanya mengosongkan referensi saat simpan; aset Cloudinary lama tidak dihapus remote.
- LSP diagnostics timeout dan tetap UNCHECKED.
- Perlu dikonfirmasi: perilaku fokus dialog, browser native `maxLength`, dan widget Cloudinary pada runtime nyata.
- Perlu dikonfirmasi: rollback database nyata untuk update review/parfum.

## Kesimpulan pra-review

Source dan mock test Paket C beserta koreksi review round 1 sudah terverifikasi pada `7a29b379c2ae47a479a98f08f4b901274636b68b`. Artefak ini menggantikan evidence stale, tidak mengklaim approval lama, dan menunggu verdict Sora atas SHA HEAD final pembawa artefak.
