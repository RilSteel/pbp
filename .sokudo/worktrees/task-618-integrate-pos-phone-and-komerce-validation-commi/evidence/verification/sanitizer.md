# Sanitizer verification contract

Status: **DESIGN ONLY — belum dijalankan sebelum policy disetujui**.

Uji fasilitas sanitizer harus memakai canary sintetis yang tidak berasal dari
environment, database, provider, cookie jar, atau file aplikasi.

## Cases

### `sanitizer-removes-canary`

Input JSON sintetis memuat canary pada URL query, header Authorization/Cookie,
dan nested object. Expected output mempertahankan field aman, mengganti seluruh
nilai sensitif dengan `[REDACTED]`, memuat `redactionApplied`, dan tidak memuat
canary. Assertion dilakukan pada file output dan transcript yang disiapkan.

### `sanitizer-fails-closed`

Input malformed JSON, invalid UTF-8, scanner crash, timeout, signal, atau
truncated stream. Expected: command nonzero, output retained tidak ada, input
mentah tidak masuk stdout/stderr, dan exit code producer serta sanitizer tetap
dibedakan. Tidak boleh ada fallback yang menyalin input.

### `sanitizer-preserves-safe-evidence`

Input aman JSON dan text stream mempertahankan assertion nonsecret dan exit code
producer. Tidak ada redaction marker palsu jika tidak ada field yang
disanitasi.

## Supported input boundary

Sanitizer hanya menerima UTF-8 JSON value tunggal atau UTF-8 text stream dengan
batas 1 MiB per stream. JSON diproses recursive untuk object/array; text
diproses per baris dengan redaksi URL credential/query, Authorization/Cookie,
token, password, key, dan credential. Duplicate JSON key, number non-integer,
unpaired surrogate, invalid UTF-8, dan input di atas batas ditolak. Format lain
berstatus `UNSUPPORTED_FORMAT`, bukan diteruskan.

## Evidence command contract

Command aktual dicatat dalam bentuk argv yang sudah disanitasi, bersama cwd yang
relatif, fixture ID, output path relatif, producer exit, sanitizer exit, dan
hash output. Nilai env, credential, cookie, URL credential, dan raw input tidak
dicatat. Producer stdout/stderr tidak boleh inherited ke terminal. Scanner pass
tanpa review manusia bukan approval.

## Current disposition

Source/fixture implementation belum dijalankan pada ticket ini karena
`policy.md` belum disetujui. Menjalankan capture lebih awal akan melanggar
checkpoint 3.1 dan menghasilkan evidence yang tidak sah.
