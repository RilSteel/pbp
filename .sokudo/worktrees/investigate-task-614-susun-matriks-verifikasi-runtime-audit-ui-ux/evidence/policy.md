# Evidence policy — FF-EVIDENCE-1

Status dokumen: **DRAFT — menunggu review manusia pada TASK-447**.

Dokumen ini menetapkan batas penyimpanan evidence untuk TASK-446. Dokumen ini
tidak memberi izin untuk capture bootstrap, menjalankan aplikasi, menghubungi
database/provider, mengimpor aplikasi, atau mengunduh dependency.

## 1. Root dan kepemilikan

- Semua artefak retained harus berada di bawah `ARTIFACT_ROOT` yang diberikan
  eksplisit oleh operator. Tidak ada default ke repo, `/tmp`, home directory,
  atau current working directory.
- Sebelum dipakai, path root di-resolve dengan `realpath` lalu dibuka dengan
  directory descriptor dan no-follow (`O_DIRECTORY|O_NOFOLLOW` pada platform
  yang mendukungnya). Root harus absolut, berada di luar checkout source, tidak
  berupa symlink setelah resolusi, dimiliki oleh akun operator, dan existing
  root harus tetap `0700` (group/other bits nonzero = reject). Jika root belum
  ada, operator membuatnya dengan mode direktori `0700`; fasilitas hanya boleh
  membuat child yang tervalidasi di bawah descriptor tersebut.
- File evidence ditulis atomik dengan mode `0600` atau ekuivalen. Fasilitas
  tidak mengikuti symlink, tidak menimpa file yang sudah ada, dan menolak path
  traversal, `.`/`..`, nama kosong, serta ID selain alfabet aman
  `[A-Za-z0-9][A-Za-z0-9._-]{0,127}`.
- Root retained dan raw temporary dipisahkan. Raw temporary wajib berada di
  child root privat di bawah `ARTIFACT_ROOT`, dibuat khusus untuk satu run,
  tidak boleh menjadi target approval, dan harus dihapus sesuai prosedur
  setelah review. Fasilitas tidak menerima `TMPDIR`/path temporary eksternal.

## 2. Batas data yang boleh disimpan

Default adalah **deny**. Capture hanya membaca regular file literal yang telah
masuk allowlist tertulis; direktori, pathspec glob, dan descendant implisit
ditolak. Klasifikasi dilakukan sebelum isi dibaca.

Tidak boleh ditulis ke file, transcript, attachment, log, atau stdout/stderr
retained:

- isi `.env*` nyata, secret manager export, private key, certificate key,
  credential, access token, API key, cookie, session store, password, atau URL
  berkredensial;
- HAR mentah, database dump, upload, log produksi, request/response body yang
  memuat data pribadi nyata, dan header autentikasi;
- output Git dari path untracked/ignored/symlink yang belum diklasifikasi;
- `.env.example`, lockfile, `.npmrc`, atau file konfigurasi lain secara
  otomatis — nama file saja tidak membuatnya aman.

Evidence aman boleh memuat metadata nonsecret yang diperlukan untuk provenance:
ID run, timestamp UTC, SHA Git, branch, versi tool, status file tanpa isi,
ukuran dan SHA-256 byte file yang memang dibaca setelah allowlist. Hash secret
tidak mengubah secret menjadi evidence aman; secret tetap `EXCLUDED_SENSITIVE`.

## 3. Sanitasi dan fail-closed

- Producer dan sanitizer dijalankan sebagai langkah terpisah. Producer tidak
  boleh mewarisi stdout/stderr terminal: kedua stream dipipe ke sanitizer
  in-memory, `argv` yang ditulis ke transcript juga disanitasi, lalu hanya
  output sanitized yang boleh dipersistenkan. Simpan exit code producer dan
  exit code sanitizer secara terpisah.
- Output berisiko harus masuk sanitizer in-memory sebelum persistensi atau
  transcript. Sanitizer menghapus nilai URL credential/query sensitif, header
  sensitif, cookie, token, key, password, dan nilai nested JSON; marker
  `[REDACTED]` menjadi bukti bahwa redaksi terjadi.
- Sanitizer tidak boleh menulis input mentah ke fallback, exception, temporary
  file, atau console. Format yang didukung harus eksplisit: UTF-8 JSON value
  tunggal dan UTF-8 text stream dengan redaksi line-oriented. Input lebih besar
  dari batas yang ditetapkan, malformed, duplicate key, scanner crash, encoding
  invalid, timeout, signal, truncation, atau redaksi yang tidak dapat dibuktikan
  lengkap membuat output retained **tidak dibuat** dan operasi berakhir
  nonzero.
- Producer nonzero hanya boleh diterima jika exit code tersebut tercantum dalam
  allowlist command. Exit non-allowlisted, signal, timeout, partial output,
  atau sanitizer nonzero selalu `CAPTURE_INVALID`; tidak ada fallback ke raw.
- File baru dibuat setelah sanitasi berhasil, dengan create-exclusive dan mode
  `0600`; file yang sudah ada tidak boleh ditimpa.
- Scanner adalah bantuan, bukan keputusan penerimaan. Reviewer manusia tetap
  wajib memeriksa konteks, boundary, dan hasil redaksi. Jika ada keraguan,
  jangan simpan.

## 4. Inventaris dan identitas input

Setiap capture mengikat:

- `capture_id`, timestamp UTC awal/akhir, `HEAD`, branch, versi Git, dan
  status perubahan tanpa membaca seluruh isi file;
- source identity: repo root setelah resolusi, commit/tree, allowlist path,
  dan hash byte fasilitas yang digunakan;
- runtime identity: versi Node/platform dan command binding yang benar-benar
  dipakai;
- fixture identity: ID fixture sintetis, ukuran, dan SHA-256 byte;
- exit code producer, sanitizer, validator, dan verifier secara terpisah.

Source, runtime, dan fixture facility adalah input provenance, bukan klaim
bahwa aplikasi atau database telah diverifikasi. Jika identity sebelum dan
sesudah capture berubah, capture invalid dan harus dibuat ulang dengan ID baru;
capture lama tidak diedit.

## 5. Retensi dan penghapusan

- Raw temporary maksimal tujuh hari dan dihapus lebih cepat setelah review.
- Paket retained yang menjadi dasar keputusan disimpan selama pekerjaan aktif
  dan sekurang-kurangnya 90 hari setelah acceptance. Perpanjangan atau
  pengurangan retensi harus dicatat sebagai keputusan manusia.
- Paket immutable tidak ditimpa. Koreksi membuat versi/hash baru dan menautkan
  `supersedes`; ringkasan tidak mempertahankan kemampuan verifikasi paket yang
  sudah dihapus.
- Penghapusan hanya menyasar path run yang teridentifikasi, bukan root umum,
  checkout, atau direktori pengguna.

## 6. Penanganan insiden

Jika secret/data pribadi masuk ke output atau transcript:

1. hentikan distribusi dan attachment;
2. batasi akses ke root dan tandai run sebagai `COMPROMISED`;
3. catat waktu, run ID, path, jenis data, dan hash file tanpa menyalin nilainya;
4. beri tahu pemilik/reviewer yang berwenang;
5. lakukan rotasi/revokasi hanya atas otorisasi pemilik secret;
6. hapus evidence yang terkontaminasi sesuai prosedur dan simpan receipt tanpa
   nilai rahasia;
7. evaluasi dampak, lalu capture ulang dengan ID baru dan tautan `supersedes`.

Jangan mengklaim incident resolved hanya karena file lokal telah dihapus.
Distribusi, attachment, transcript, dan cache di luar root juga harus dinilai
oleh pemilik yang berwenang.

## 7. Checkpoint dan status

Policy ini harus disetujui sebelum capture bootstrap. Approval harus berupa
file keputusan terpisah yang memuat status `APPROVED`, reviewer ID, timestamp
UTC, scope, dan hash bundle policy yang cocok persis. `scripts/evidence-policy-
gate.mjs` memvalidasi approval, hash bundle, root, owner, dan mode sebelum
producer boleh membaca source/runtime/fixture. Sampai gate itu exit 0, status
pekerjaan adalah `HOLD_POLICY_REVIEW`; capture bootstrap, manifest final, dan
acceptance evidence tidak boleh dijalankan.

Approval juga harus mengikat root yang telah di-resolve, operasi, daftar file
literal, retensi, dan incident owner. Perubahan policy, scope, root, operasi,
allowlist, sanitizer, fixture, retensi, atau incident owner membuat binding atau
hash bundle berubah dan otomatis membatalkan approval lama. Runner juga wajib
menolak `--repo-root` yang berbeda dari checkout tempat runner dan modul
fasilitas benar-benar dimuat.

Status evidence dibedakan sebagai berikut:

- `PRESENT`: file aman dibaca dan byte/hash diverifikasi;
- `DELETED`: sebelumnya ada, lalu dihapus dengan receipt;
- `MISSING`: diharapkan tetapi belum tersedia;
- `EXCLUDED_SENSITIVE`: sengaja tidak dibaca/disimpan karena klasifikasi.

`EXCLUDED_SENSITIVE` bukan bukti isi, dan tidak boleh diberi SHA-256 byte.
