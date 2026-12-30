# Approval hash policy — FF-EVIDENCE-1

Status dokumen: **DRAFT — menunggu review manusia pada TASK-447**.

## Hash yang sah

`artifact_hash` hanya boleh memakai salah satu bentuk berikut:

```text
sha256:file:<64 lowercase hexadecimal characters>
sha256:package:<64 lowercase hexadecimal characters>
```

Mode `file` adalah SHA-256 atas seluruh byte file aman yang tersimpan persis,
termasuk newline dan BOM bila ada. Tidak ada canonicalization diam-diam.
Keputusan harus mencatat `artifact_id`, path relatif aman, dan ukuran byte.

Mode `package` adalah SHA-256 atas byte kanonis index FF-EVIDENCE-1. Index
memuat ukuran dan SHA-256 byte persis dari setiap anggota aman. Verifikasi harus
memeriksa index lalu seluruh anggota; hash index saja tidak cukup.

Index tidak memuat dirinya sendiri, sidecar hash dirinya, atau keputusan
approval. Artefak `EXCLUDED_SENSITIVE`, raw temporary, dan lampiran di luar
paket tidak tercakup oleh hash paket.

## Binding approval policy

Approval policy adalah file keputusan di luar artefak yang disetujui, dengan
shape minimal berikut (contoh ini bukan approval nyata):

```json
{"approvedAtUtc":"2026-01-01T00:00:00Z","binding":{"artifactRoot":"/absolute/private/evidence-root","allowlistedPaths":["evidence/policy.md"],"incidentOwner":"owner-safe-id","operation":"TASK-446.bootstrap-git-baseline","retention":{"rawTemporaryMaxDays":7,"retainedMinimumDays":90}},"policyBundleHash":"sha256:package:<64 lowercase hex>","reviewerId":"reviewer-safe-id","scope":"TASK-446","status":"APPROVED","version":"FF-POLICY-APPROVAL-1"}
```

`policyBundleHash` dihitung dari index bundle policy yang mencatat path relatif,
ukuran, dan SHA-256 byte persis untuk setiap dokumen policy, executable gate,
sanitizer, strict parser, runner, dan fixture sintetis. Gate wajib menolak status
selain `APPROVED`, reviewer/scope kosong, timestamp bukan UTC, hash tidak cocok,
approval symlink, approval yang dapat ditulis akun lain, serta binding yang tidak
cocok dengan root, operasi, allowlist file literal, retensi, dan incident owner
pada invocation.

## Aturan keputusan

- Sebelum fasilitas paket tersedia, approval bootstrap hanya boleh menunjuk
  satu file immutable yang memuat semua bukti yang direview.
- Keputusan approval berada di luar artefak yang disetujui. Koreksi tidak
  menimpa byte lama: buat ID/hash baru dan tautkan `supersedes`.
- Penggantian paket dengan ringkasan memerlukan keputusan baru dan hash baru.
  Ringkasan tidak membuat hash paket yang telah dihapus tetap dapat diverifikasi.
- Hash atas secret atau file yang tidak dibaca bukan bukti secret tersebut aman.
- Target approval tidak boleh berupa raw temporary atau path yang resolusinya
  melewati root retained.
- Approval lama otomatis tidak berlaku bila byte policy, scope, root, operasi,
  allowlist, retensi, incident owner, sanitizer, atau fixture berubah. Buat
  keputusan baru dengan hash/binding baru; jangan edit file approval lama untuk
  mengubah sejarah.

## Verifikasi minimal

Reviewer mengulang hash dengan tool lokal terpisah dari fasilitas yang sedang
dinilai, lalu mencocokkan:

1. format `artifact_hash`;
2. artifact/package ID dan path relatif;
3. ukuran byte;
4. hash byte file atau index;
5. seluruh anggota paket dan statusnya;
6. identity source/runtime/fixture pada capture.

Uji wajib mencakup hash ulang file sintetis yang cocok, kemudian perubahan satu
byte yang menghasilkan mismatch. Output command dan exit code producer,
sanitizer, serta verifier disimpan terpisah dan tidak boleh memuat secret.
