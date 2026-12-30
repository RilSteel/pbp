# Design Document

## Overview

Dokumen ini merancang pemindahan docs-only dari branch `fix` ke branch bersih `docs/clean-port` yang dibuat dari `main` untuk tim Python read-only. Tidak ada perubahan kode aplikasi, DB, workflow, atau push oleh agen.

Satu-satunya acuan yang mengikat adalah Tabel 1 yang di-embed verbatim di `Components and Interfaces` §1, Tabel 2 (traceability artefak), dan Definition of Done pada Requirements. Ringkasan di `Overview` dan `Architecture` bersifat non-binding; bila redaksi ringkasan berbeda dari §1, maka §1 yang menang. Klaim "tepat 7 path" tanpa kualifikasi pada revisi lama dinyatakan tidak berlaku.

Ruang lingkup dibatasi pada tiga dokumen utama (`docs/python-onboarding.md`, `docs/api-chatbot-contract.md`, `docs/python-scope-semester.md`), satu arsip kondisional (`docs/archive/sokudo-context.md`), dua template Issue (`api-proposal.md`, `contract-bug.md`), dan satu file tooling (`gitleaks.toml`). File workflow diasumsikan sudah ada di `main`, wajib diverifikasi oleh pra-kondisi `git cat-file` pada `Architecture`, dan tidak boleh dibuat atau diubah oleh PR ini. Bila verifikasi gagal, berlaku jalur eskalasi pada `Error Handling`, bukan jalan pintas membuat workflow di branch ini.

Aturan kardinalitas yang mengikat: ALLOWLIST adalah batas atas (subset), bukan jumlah wajib. Baris 1, 2, 3, 5, 6, 7 pada Tabel 1 bersifat wajib. Baris 4 bersifat kondisional: boleh absen hanya bila path tersebut tidak ada di `fix`, dibuktikan dengan log gagal `git cat-file -e` dan status `PortRow` bernilai `tidak-ada-di-fix`. Dilarang membuat file kosong agar genap 7. Baris 7 bersifat buat-baru-bila-hilang: bila tidak ada di `fix`, wajib dibuat baru dengan pin versi pada `Components` §1. Hasil akhir yang sah adalah 6 sampai 7 file docs ditambah tepat 1 file meta `.port-mode`. Tabel keputusan kanonis ada di `Components` §1 dan tidak diulang di sini agar single source of truth terjaga.

File `.port-mode` wajib ada di root branch, berisi tepat satu baris yaitu `cherry-pick` atau `clean-copy` ditambah newline. File ini adalah META-ALLOW di luar hitungan 7 dan ditangani oleh implementasi guard terpisah pada `Components` §1. Alasan bisnis pemisahan ini: file penanda strategi tidak boleh dihitung sebagai dokumen port, tetapi ketiadaannya harus menggagalkan guard agar mode tercatat oleh mesin.

Pendekatan eksekusi memakai satu dari dua strategi yang saling eksklusif per branch: cherry-pick per-SHA dengan gate `diff-tree` (Req 1 AC2) atau salin-bersih 1 commit per baris Tabel 1 (Req 1 AC3). Mode eksklusif ditegakkan oleh `docs-commit-guard` dengan deteksi trailer eksak pada `Components` §2 dan dicatat di PR description plus file `.port-mode` di root branch.

## Architecture

Arsitektur adalah pipeline docs-only berlapis verifikasi: lapis pra-kondisi branch dan workflow, lapis pembuatan branch yang rerun-safe, lapis port konten, lapis lint lokal, lapis CI, dan lapis `baseline_gate` yang tetap required. Setiap lapis gagal-keras dan menghasilkan artefak log yang di-upload, bukan sekadar checklist manual. Rincian perintah kanonis tiap lapis ada di `Components` §2; bagian ini hanya menjelaskan urutan dan alasan.

Lapis pra-kondisi wajib jalan dalam urutan ini sebelum branch dibuat: verifikasi lima workflow ada di `main` via `git cat-file -e`, cek kolisi advisory via `ls-remote`, lalu `git checkout main`, lalu backup idempoten, lalu `fetch` dan `reset --hard origin/main`. Tiap langkah harus `exit 0` dan di-assert oleh job `docs-precondition-guard`. Alasan urutan ini: `branch -f` gagal bila target adalah HEAD yang sedang checkout, sehingga checkout dulu menutup kegagalan rerun yang sebelumnya tidak teruji.

Cek `ls-remote` bersifat advisory karena tidak atomic. Penegakan atomik yang sah adalah `git push` itu sendiri. Bila push ditolak karena branch sudah ada di origin, pekerja manusia wajib menjalankan urutan pasca-tolak: `git fetch origin` kedua, lalu `git log --oneline origin/docs/clean-port -1` untuk identifikasi pemilik, lalu rename ke `docs/clean-port-<inisial>-<YYYYMMDD>`, lalu `git push -u origin` dengan nama baru dan buka PR baru. Fetch kedua menutup jendela race antara advisory dan push; tanpa fetch kedua, hasil `git log` bisa basi. Agen dilarang memakai force push atau menimpa branch orang lain. Semantik rebase: `ours` adalah `origin/main`, `theirs` adalah branch yang di-rebase.

Backup bersifat rerun-safe dan rollback terdefinisi. Urutan kanonis: `checkout main`, deteksi via `show-ref`, lalu `branch -f` bila ada atau `branch` bila belum ada. Rollback abort: `checkout main`, `reset --hard backup-main`, hapus `docs/clean-port` lokal. Log tiap langkah di-upload sebagai artefak dan di-assert mesin, bukan ditempel mentah tanpa cek.

```mermaid
flowchart TD
  A["Cek workflow"] --> B["Cek kolisi"]
  B --> C["Backup dan reset"]
  C --> D["Buat branch"]
  D --> E{"Pilih strategi"}
  E -- "cherry pick" --> F["Gate per SHA"]
  E -- "salin bersih" --> G["Satu commit per baris"]
  F --> H["Lint lokal"]
  G --> H
  H --> I["Push manusia"]
  I --> J["CI dan baseline"]
  J --> K["Review artefak"]
```

Penjelasan node dipindah ke prose agar label tetap pendek. Node A sampai C adalah lapis pra-kondisi yang di-assert `docs-precondition-guard`. Node F menutup Req 1 AC2, node G menutup Req 1 AC3. Node I menegaskan tidak ada push oleh agen. Node J mencakup lima job docs plus `baseline_gate`.

Alur permintaan dan data bersifat baca-tulis file markdown saja. Tidak ada request runtime, tidak ada migrasi, tidak ada operasi tulis DB. Satu-satunya interaksi jaringan yang diizinkan adalah `git fetch`, `git clone --single-branch`, dan API GitHub read-only oleh reviewer manusia.

```mermaid
sequenceDiagram
  participant W as Workstation
  participant U as Upstream
  participant C as CI
  participant R as Reviewer
  W->>U: fetch dan reset
  W->>W: buat branch baru
  W->>W: uji clone opsi A dan B
  W->>C: upload log uji
  C->>R: lapor hasil job
  R->>U: buka PR draft
```

## Components and Interfaces

Komponen dibagi menjadi artefak dokumen, gerbang verifikasi, dan antarmuka PR.

**1. Artefak dokumen dan Tabel 1 kanonis.**

Tabel 1 berikut adalah salinan verbatim acuan implementasi dan satu-satunya copy yang mengikat. `PortRow` 1 sampai 7 merujuk nomor baris tabel ini. Tidak ada path kedelapan yang sah selain file meta pada aturan di bawah.

| No | Path sumber di fix | Path tujuan di main |
|----|--------------------|---------------------|
| 1 | docs/python-onboarding.md di fix | docs/python-onboarding.md di main |
| 2 | docs/api-chatbot-contract.md di fix | docs/api-chatbot-contract.md di main |
| 3 | docs/python-scope-semester.md di fix | docs/python-scope-semester.md di main |
| 4 | docs/archive/sokudo-context.md di fix | docs/archive/sokudo-context.md di main |
| 5 | .github/ISSUE_TEMPLATE/api-proposal.md di fix | .github/ISSUE_TEMPLATE/api-proposal.md di main |
| 6 | .github/ISSUE_TEMPLATE/contract-bug.md di fix | .github/ISSUE_TEMPLATE/contract-bug.md di main |
| 7 | gitleaks.toml di fix atau dibuat baru | gitleaks.toml di main |

Bentuk path kanonis repo-relatif bersifat exact-match dan case-sensitive: `docs/python-onboarding.md`, `docs/api-chatbot-contract.md`, `docs/python-scope-semester.md`, `docs/archive/sokudo-context.md`, `.github/ISSUE_TEMPLATE/api-proposal.md`, `.github/ISSUE_TEMPLATE/contract-bug.md`, `gitleaks.toml`.

Tabel keputusan kardinalitas 4x2 berikut mengikat dan menutup edge case yang sebelumnya hilang (fix tanpa baris 4 sekaligus tanpa baris 7):

| fix punya baris 4 | fix punya baris 7 | Hasil sah | Total docs plus meta |
|---|---|---|---|
| ada | ada | port 7 baris | 7 docs ditambah 1 meta |
| ada | hilang | port 6 baris plus buat-baru baris 7 | 7 docs ditambah 1 meta |
| hilang | ada | port 6 baris, baris 4 status tidak-ada-di-fix | 6 docs ditambah 1 meta |
| hilang | hilang | port 5 baris plus buat-baru baris 7, baris 4 status tidak-ada-di-fix | 6 docs ditambah 1 meta |

Empat kombinasi di atas masing-masing wajib punya satu test positif di `docs-scope-guard`. Kasus baris 4 hilang wajib melampirkan log gagal `git cat-file -e fix:docs/archive/sokudo-context.md` dan status `PortRow` bernilai `tidak-ada-di-fix`; tanpa log tersebut DoD subset tidak sah. Dilarang membuat file kosong sebagai pengisi agar genap 7.

Definisi scope memakai dua gate terpisah dengan prioritas eksplisit:

- `ALLOWLIST_DOCS`: tepat 7 path Tabel 1 di atas sebagai batas atas. `META_ALLOW`: tepat 1 path `.port-mode` di root. Alasan bisnis pemisahan ini: file meta strategi tidak boleh dihitung sebagai dokumen port, tetapi ketiadaannya harus menggagalkan guard agar mode AC2 versus AC3 selalu terekam mesin.
- Skrip kanonis `docs-scope-guard` yang sah hanya satu bentuk di bawah. Alasan pin ini: varian pola grep yang berbeda dan penanganan carriage return yang longgar membuat value berekor spasi lolos `cat` tetapi gagal diam-diam di guard.

```bash
diff=$(git diff --name-only origin/main...HEAD)
echo "$diff" | grep -v -x "^\.port-mode$" > /tmp/scope-docs.txt || true
echo "$diff" | grep -x "^\.port-mode$" > /tmp/scope-meta.txt || true
content=$(tr -d '\r' < .port-mode | head -n1)
printf "%s\n" "$content" | grep -qxE "^(cherry-pick|clean-copy)$"
cat -A .port-mode > port-mode-visible.log
```

Aturan yang ditegakkan skrip di atas: triple-dot wajib dan double-dot dilarang; pemisah meta memakai `grep -x` dengan pola exact `^\.port-mode$`; isi `.port-mode` dinormalisasi dari carriage return lalu diambil baris pertama lalu di-assert exact dua nilai via `grep -qxE`; trailing space membuat assert gagal sebagaimana mestinya; file `port-mode-visible.log` hasil `cat -A` wajib di-upload agar whitespace dan EOF-newline bisa diaudit. Mengubah ALLOWLIST menjadi 8 atau memakai wildcard dilarang.

- `DENYLIST` bersifat fail-closed. Array regex final yang di-test di job `docs-denylist-guard` adalah:

```yaml
denylist:
  - "^src/"
  - "^prisma/"
  - "(^|/)package-lock\\.json$"
  - "(^|/)pnpm-lock\\.yaml$"
  - "(^|/)yarn\\.lock$"
  - "^scripts/"
  - "^\\.github/workflows/"
  - "(?i)^Dockerfile"
  - "(?i)^docker-compose"
  - "^next\\.config\\.(ts|js|mjs)$"
  - "^prisma\\.config\\.(ts|js|mjs)$"
  - "(^|/)\\.env(\\..*)?$"
```

Bentuk substring tanpa anchor seperti pencarian kata `workflows` tanpa anchor dilarang karena menabrak `.github/ISSUE_TEMPLATE` yang sah. Entri `Dockerfile` dan `docker-compose` dicocokkan case-insensitive tetapi tetap ber-anchor di awal path. Pola env terakhir menutup celah `.env.local` dan `env.example` tanpa dot di subfolder yang sebelumnya lolos. Dua baris Tabel 1 di bawah `.github/ISSUE_TEMPLATE/` lolos karena tidak ada pola DENYLIST yang cocok dengan anchor tersebut. Jika sebuah path lolos ALLOWLIST secara literal namun cocok DENYLIST, DENYLIST menang dan job `exit 1`.

- Gate placeholder env diperluas agar tidak bocor: gate lama yang hanya memindai fenced berlabel env dinyatakan tidak cukup. Bentuk sah sekarang adalah dua lapis: lapis pertama memindai semua fenced block tanpa memandang label bahasa, lapis kedua menjalankan `grep -R` assignment di markdown untuk pola `DATABASE_URL`, `SECRET`, `TOKEN`, dan `KEY` dalam bentuk assignment. Regex placeholder yang sah di dalam contoh: pola `YOUR_` diikuti huruf kapital atau angka, nama `FORK_URL`, nama `UPSTREAM_URL`, kata `EXAMPLE`, kata `CHANGEME`, kata `localhost`, atau string kosong. Nilai selain itu adalah temuan. File `.env.example` top-level tidak ada di ALLOWLIST sehingga PR ini dilarang menambah atau menyentuhnya. Alasan bisnisnya: contoh env yang sah harus copy-paste aman tanpa secret nyata, dan pemindai berlabel saja membiarkan blok tanpa label membawa secret.
- Secret-scan dua-pass berjalan pada seluruh diff tanpa path exclusion. Bentuk dengan exclude path dinyatakan tidak sah dan ditolak review. Pass pertama mengumpulkan kandidat, pass kedua memastikan assignment tetap temuan walau nama-bare diizinkan. Bentuk satu-pass dengan filter allowlist dilarang.
- Lima file workflow yang diverifikasi pra-kondisi via `git cat-file -e` terhadap main: guard scope, guard commit, lint sokudo, scan secret, dan verify matrix. Bila satu pun hilang maka fail-fast dan eskalasi ke maintainer untuk merge workflow terlebih dahulu. Alasan bisnisnya: tanpa CI yang diminta, PR docs akan tampak hijau padahal verifikasi yang dijanjikan tidak pernah jalan.

Isi per artefak:

- `docs/python-onboarding.md`: definisi tunggal variabel `UPSTREAM_URL` dan `FORK_URL` di bagian atas, urutan clone kanonis single-branch dengan HTTPS (SSH dilarang untuk bukti), urutan Opsi A (repo terpisah) dan Opsi B (subfolder) yang eksplisit, aturan kondisional dependensi Python (`requirements.txt` bila ada, jika tidak paket ter-pin), dan larangan campur `pnpm` dengan `npm` (kanonis `npm ci` dan `npm run` hanya untuk contoh TS, `venv` dan `pip` hanya untuk Python).
- `docs/api-chatbot-contract.md`: format usulan endpoint (nama, method dan path, contoh JSON, validasi Zod v4 kunci `error` plus padanan Pydantic, auth, rate-limit via single source tanpa hardcode header, enum `courier` dan `channel` exhaustive dengan tabel snapshot nilai plus nama file sumber plus SHA `main` yang di-pin di header dokumen, envelope sukses versus error plus satu assertion), dan cara lapor bug (endpoint, payload, aktual versus ekspektasi, reproduksi, environment, label, severity S1 sampai S3 dengan SLA, triage owner via template). Contoh kode TS di dokumen ini wajib memakai Zod v4 `error:` dan dilarang memakai `errorMap` atau `invalid_type_error`. Validasi enum memakai skrip inline `enum-snapshot.sh` di workflow yang sudah ada (bukan file baru agar ALLOWLIST terjaga): `git show` satu file kanonis pada `MAIN_SHA` yang ter-pin di dokumen; bila path pindah, fallback menjalankan `ls` sorted pada pola glob dan `exit 1` bila jumlah match tidak sama dengan 1; lalu `diff -u` snapshot versus tabel di dokumen dengan pesan drift kontrak yang eksplisit. Alasan bisnisnya: referensi simbolik plus SHA saja tidak cukup karena rename atau pindah file akan membuat cek lama lolos palsu atau gagal tanpa pesan yang bisa ditindaklanjuti.
- `docs/python-scope-semester.md`: peta scope 6 bulan, endpoint chatbot dan milestone, tanpa narasi asumsi lokasi.
- `docs/archive/sokudo-context.md`: satu-satunya tempat kutipan Sokudo historis yang sah; jalur onboarding utama nol hit Sokudo. Kondisional sesuai tabel keputusan di atas.
- `gitleaks.toml`: konfigurasi secret-scan ter-pin versi `v8.24.3`. Header file adalah single source of truth dan wajib memuat baris komentar `gitleaks.version: v8.24.3` beserta checksum rilis sebagai komentar agar tidak menambah file baru di luar ALLOWLIST. File checksum terpisah di luar PR ini dicatat sebagai tindak lanjut, bukan bagian dari diff port. Workflow memakai action atau binary eksak yang sama, instruksi instal lokal memakai URL rilis eksak yang sama, dan job `docs-secret-scan` plus matrix A plus matrix B masing-masing menjalankan `gitleaks version | grep -q v8.24.3` dan meng-upload `*-gitleaks-version.log`. Kebijakan upgrade: pin exact tidak boleh dilonggarkan ke rentang di PR ini; upgrade patch hanya via PR terpisah dengan catatan checksum dan verifikasi ulang lokal versus CI. Bila rilis ditarik, fallback adalah versi action yang ter-cache ditambah persetujuan maintainer tercatat, bukan silent downgrade. Alasan bisnisnya: tiga tempat yang menyebut versi tanpa kebijakan upgrade membuat PR rapuh terhadap yank release dan perbedaan lokal versus CI.
- `.github/ISSUE_TEMPLATE/api-proposal.md` dan `contract-bug.md`: frontmatter YAML valid (`name`, `about`, `title`, `labels`, `assignees`) plus heading untuk setiap field minimal Req 4 AC2.

**2. Gerbang verifikasi (perintah kanonis, bentuk terlarang ditolak).**

- `docs-scope-guard`: triple-dot wajib, double-dot dilarang; non-allowlist membuat job `exit 1`. Implementasi pemisahan meta mengikuti skrip kanonis §1 termasuk upload `port-mode-visible.log`. Gate DENYLIST jalan sebagai job terpisah `docs-denylist-guard` dengan array pada §1.
- `docs-commit-guard`: jumlah commit docs 1 sampai 7 ditambah file mode, pesan berprefix `docs:`, tanpa `feat:` atau `fix(src:`. Klasifikasi cherry-pick memakai regex exact yang di-anchor di akhir baris body: `\(cherry picked from commit [0-9a-f]{40}\)$` dengan hex lowercase. Alasan pin ini: pola longgar berbasis substring menolak commit biasa yang kebetulan mengutip hash, sedangkan trailer eksak adalah sinyal mesin stabil yang dihasilkan opsi `-x`. Matrix test wajib: commit dengan bare 40-hex di body tanpa trailer harus diklasifikasikan bukan cherry-pick, commit dengan trailer eksak plus `Signed-off-by` sesudahnya harus tetap cherry-pick, commit merge harus ditolak via log tanpa merge pada range triple-dot yang sama. Commit `fixup!`, `squash!`, `amend!` dilarang. Perintah rebase dengan preservasi merge yang merusak range wajib dihindari. Mode yang lolos ditulis ke `.port-mode` dan judul mode dicantumkan di PR description.
- Pra-cherry-pick per-SHA: `git diff-tree --no-commit-id --name-only -r` lalu `sort -u`; bentuk `git show` dengan format kosong dilarang karena header bocor dan kutip kosong error. Sebelum cherry-pick, wajib `git cat-file -e` pada SHA pin; jika objek hilang (misal akibat force-push di `fix`) maka fail dan pin harus diperbarui plus verifikasi ulang oleh verifikator bernama kedua.
- `docs-sokudo-lint`: pola terpusat dengan dua argumen path dan satu exclude arsip; bare `kanban` dan `e2e_` dilarang; varian `approve discard` ditangkap kelas karakter.
- Validator `N/A beralasan`: format persis `N/A` ditambah dash plus satu kalimat minimal 10 karakter yang menyebut tool alternatif. Contoh minimal yang lolos menyebutkan clone dan CLI GitHub untuk daftar issue. Two-pass portable tanpa lookahead adalah satu-satunya bentuk sah: pass-1 menemukan klaim placeholder dengan pola nama variabel, pass-2 memastikan tiap baris klaim memuat salah satu tool dari allowlist yang diperluas yaitu `git`, `github`, `npm`, `npx`, `pip`, `pip3`, `python`, `python3`, `venv`, atau `uv` dengan batas kata. Bentuk satu-pass dilarang di CI dalam bentuk apa pun, termasuk dengan flag PCRE, agar CI yang lupa flag tidak meloloskan sintaks yang tidak portable. Pola lookahead PCRE dilarang di semua gate portabel.
- Placeholder lokasi: dua assert hit-count terpisah untuk tiap placeholder; bentuk gabungan satu regex dilarang; sintaks lama kurung kurawal ganda harus nol hit; placeholder selalu dalam backticks. Pola kanonis pass-1 dan pass-2 sama dengan validator N/A di atas.
- Secret-scan dua lapis: pass kandidat lalu pass assignment-detection sehingga nama-bare diizinkan dan assignment tetap temuan; bentuk satu-pass dengan filter allowlist dilarang; ditambah `gitleaks detect` tanpa git dengan config ter-pin dan gate blok env pada §1. Cek versi wajib jalan di tiga job yaitu secret-scan plus matrix A plus matrix B, masing-masing meng-upload log versi. Alasan bisnisnya: versi yang hanya dicek di satu job memungkinkan matrix memakai binary berbeda tanpa terdeteksi.
- DB-write guard dua-pass pada seluruh diff tanpa path exclusion: nama-bare URL database diizinkan, assignment dan pemanggilan tulis Prisma digagalkan. Contoh markdown TS tidak boleh mengimpor runtime Prisma; contoh validasi wajib Zod v4 `error:`.

**3. Antarmuka PR description.**

PR description adalah kontrak bukti: Tabel 1 sumber-ke-tujuan, tabel pemetaan commit ke baris Tabel 1 dengan status tiap `PortRow` (termasuk log `cat-file` gagal untuk status `tidak-ada-di-fix`), mode strategi plus isi `.port-mode`, output `diff --stat`, keputusan terima atau tolak per-SHA, log fail-fast branch, log clone segar atau link matrix, output semua grep dua-pass, versi gitleaks lokal versus CI per job (secret-scan, matrix A, matrix B), checklist Tabel 2 per baris dengan link artifact, pernyataan no-push-oleh-agen, `sha256sum` tiap log, dan daftar tindak lanjut kode atau DB yang tidak dikerjakan (Req 5 AC4).

Setiap baris Tabel 2 memakai format lima kolom: Req, AC, log path, bukti URL, sha. Kolom bukti URL adalah union dua varian: varian CI wajib URL runs GitHub berpola domain github disusul runs dan ID numerik, varian lokal pra-push wajib skema `local` disusul path log dan dibolehkan hanya untuk fase lokal. Validator CI menerima salah satu dari dua pola dan menolak baris tanpa keduanya. Pembeda anti-palsu: validator menolak baris `local` bila HEAD sudah ter-push, dibuktikan dengan cek apakah SHA HEAD tercatat di `ls-remote` origin; reviewer tidak bisa mengklaim bukti lokal untuk state pasca-push. Tiap artifact wajib mencantumkan `sha256sum` di PR description dan memakai nama stabil. Alasan bisnisnya: desain dua fase no-push membutuhkan bukti lokal pra-push, tetapi tanpa guard push-state bukti lokal bisa dipalsukan pasca-push.

Escape hatch Req 1 AC6 bersifat test-driven, bukan klaim manual: escape direkam sebagai file mesin `port-escape.json` di root branch dengan JSON schema berikut. Field `tanggal` memakai ISO-8601 `YYYY-MM-DDTHH:MM:SSZ`; `opened_at` memakai format yang sama dan menjadi awal jendela 7x24 jam UTC; `approver` wajib maintainer yang terdaftar di GitHub team.

```json
{
  "type": "object",
  "required": ["alasan", "tanggal", "approver", "opened_at"],
  "properties": {
    "alasan": {"type": "string", "minLength": 20},
    "tanggal": {"type": "string", "pattern": "^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$"},
    "approver": {"type": "string", "minLength": 1},
    "opened_at": {"type": "string", "pattern": "^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$"}
  },
  "additionalProperties": false
}
```

Job `docs-escape-guard` memvalidasi file ini dengan `jq -e` untuk keempat required keys, mem-parse `opened_at` via `date -d`, dan `exit 1` bila field hilang atau `now - opened_at` kurang dari 604800 detik. Jendela dihitung dari jam buka PR (`opened_at`), bukan jam tutup. Verifikasi penuh Req 1 AC5 di branch bersih tetap wajib. Jika pin SHA hilang akibat force-push `fix`, langkah wajib adalah `git cat-file -e` gagal lalu re-pin ke SHA baru lalu re-verify penuh oleh verifikator bernama kedua sebelum port dilanjut.

## Data Models

Tidak ada model Prisma baru, tidak ada migrasi, tidak ada perubahan `prisma.config.ts`. Bagian ini memodelkan artefak dokumen sebagai data agar lint dan CI dapat di-assert deterministik.

- **PortRow**: nomor baris Tabel 1 (1 sampai 7), path sumber di `fix`, path tujuan di `main`, status (`di-port`, `tidak-ada-di-fix` hanya sah untuk baris 4, `dibuat-baru` hanya sah untuk baris 7), SHA cherry-pick atau SHA commit bersih, keputusan gate. Relasi satu-baris-ke-satu-commit pada strategi salin-bersih; squashing lintas baris dilarang agar traceability per-dokumen terjaga. Bukti absen baris 4 adalah log gagal `cat-file`; tanpa log tersebut DoD subset tidak sah. Total sah mengikuti tabel keputusan 4x2 pada `Components` §1.
- **PlaceholderDef**: definisi tunggal di atas onboarding untuk URL repo Python dan direktori kerja, dipakai konsisten di semua contoh Opsi A dan Opsi B; contoh path absolut atau URL hardcode sebagai lokasi final dilarang. Diverifikasi oleh pola kanonis pass-1 dan pass-2 pada `Components` §2.
- **IssueTemplate**: frontmatter YAML plus body heading; template kosong atau tanpa frontmatter gagal CI parse.
- **EvidenceRow**: satu baris Tabel 2 memetakan satu Requirement ke file log plus bukti URL plus SHA. Format baris kanonis lima kolom mengikuti `Components` §3. Setiap baris CI wajib memuat URL runs dan SHA commit atau SHA main acuan; setiap baris lokal wajib skema lokal plus SHA dan hanya sah pra-push. Validator CI memakai dua pola OR ditambah guard push-state (`ls-remote` berisi HEAD SHA menolak klaim lokal) dan mewajibkan `sha256sum` tiap artifact di PR description; baris tanpa bukti sah membuat job `exit 1`. Log di-upload sebagai artifact dengan nama stabil.
- **EscapeRecord**: dipakai hanya untuk Req 1 AC6 bila `fix` hilang atau verifikator tak respons dalam 7x24 jam UTC sejak `opened_at` PR; memuat `alasan`, `tanggal`, `approver`, dan `opened_at` UTC sesuai JSON schema pada `Components` §3; verifikasi penuh Req 1 AC5 di branch bersih tetap wajib. Jika pin SHA hilang akibat force-push `fix`, langkah wajib adalah `git cat-file -e` gagal lalu re-pin ke SHA baru lalu re-verify penuh oleh verifikator bernama kedua sebelum port dilanjut.

Tidak ada diagram ER database karena tidak ada entitas runtime yang berubah; model di atas adalah model dokumen dan bukti, diverifikasi dengan pemindaian teks, diff git, dan job CI, bukan dengan query Prisma.

## Error Handling

Penanganan galat memakai semantik fail-fast dan pemisahan kanal yang eksplisit agar kegagalan `main` tidak disalahkan ke PR docs.

```mermaid
stateDiagram-v2
  [*] --> BranchBersih
  BranchBersih --> PortKonten
  PortKonten --> LintLokal
  LintLokal --> CIDocs
  CIDocs --> BaselineGate
  BaselineGate --> SiapReview
  BaselineGate --> Exempt
  Exempt --> SiapReview
  LintLokal --> Perbaiki
  Perbaiki --> LintLokal
  CIDocs --> Perbaiki
  SiapReview --> [*]
```

Label state dibuat pendek; detail tiap transisi ada pada bullets di bawah.

- **Kolisi branch dan main lokal diverged**: langkah awal wajib cek kolisi advisory dan gagal bila branch sudah ada disertai instruksi rename berpola inisial dan tanggal; agen dilarang menimpa. Lalu backup idempoten sebelum reset mengikuti `Architecture` dengan urutan `checkout main` dulu. Urutan `fetch`, `checkout main`, `reset --hard origin/main` harus `exit 0`; bila diverged maka gagal non-zero dan pekerja dilarang membuat branch sebelum reset atau rebase manual terdokumentasi. Alternatif setara mensyaratkan `fetch` mendahului `pull --ff-only`. Bukti tiap langkah adalah log yang di-assert `docs-precondition-guard`: pola keluaran `ls-remote` kosong, pola backup sukses, dan pola reset sukses. Alasan bisnisnya: tanpa assert mesin, output yang ditempel di PR bisa basi atau diedit manual.
- **Push race TOCTOU**: dua workstation yang sama-sama lolos cek advisory akan diputus oleh push atomik; yang ditolak wajib menjalankan `fetch` kedua, verifikasi pemilik via `git log` remote satu baris, ganti nama branch berpola inisial dan tanggal, dan buka PR baru. Force push dilarang.
- **Workflow hilang di main**: `git cat-file -e` gagal berarti port diblokir dan eskalasi ke maintainer untuk merge workflow dulu; dilarang membuat workflow di branch docs agar riwayat review CI tetap terpisah.
- **SHA menyentuh denylist**: cherry-pick ditolak sebelum dijalankan; keputusan terima atau tolak per-SHA ditempel di PR.
- **Konflik rebase terhadap `main` yang maju**: semantik eksplisit (`ours` adalah `origin/main`, `theirs` adalah branch yang di-rebase); path non-Tabel 1 dipertahankan dari `ours`, path Tabel 1 dari `theirs` yang sudah teruji clone; verifikasi pasca-rebase (status unmerged kosong, status porcelain, log terhadap main) di-assert sebagai langkah terpisah dari gate scope. Merge commit dan rebase dengan preservasi merge dilarang.
- **Prosedur Sokudo-only**: bila dibutuhkan tim Python maka tulis alternatif CLI atau plain-GitHub inline (perintah copy-paste, tool standar, output ekspektasi); bila tidak dibutuhkan maka tulis `N/A beralasan` inline plus baris checklist di PR; alasan generik tanpa nama tool ditolak reviewer dan validator pass-2.
- **Istilah tanpa padanan satu-ke-satu**: hapus dan ganti instruksi netral-tool yang lolos checklist tiga kriteria (tool standar saja, perintah plus ekspektasi, satu kalimat alasan); frasa tanpa ketiganya gagal.
- **Dokumen `fix` belum teruji clone**: dilarang port hingga pin SHA plus bukti verifikator manusia (nama, tanggal, log) ditempel; escape hanya bila `fix` hilang atau jendela 7x24 jam UTC lewat dengan approver maintainer bernama dan file mesin lolos `docs-escape-guard`; pin stale akibat force-push mewajibkan `git cat-file -e` lalu re-pin lalu verifikasi ulang oleh verifikator bernama kedua.
- **`baseline_gate` merah pada diff terbukti docs-only**: maintainer mencatat link run plus SHA `main` yang gagal mandiri dan boleh memakai `workflow_dispatch` retry atau exemption yang disetujui satu maintainer; exemption tanpa bukti kerusakan `main` gagal; kegagalan akibat file PR memblokir merge tanpa pengecualian.
- **Denylist tersentuh**: `docs-denylist-guard` `exit 1`, PR gagal dan harus dipecah ke PR terpisah; tidak ada pengecualian untuk `src`, `prisma`, lockfile, `scripts`, path workflows ber-anchor, `Dockerfile` (deteksi case-insensitive ber-anchor), config build, atau `.env`. ALLOWLIST tidak mengalahkan DENYLIST.
- **Bukti no-push agen (dua fase)**: fase lokal pra-PR memakai `status --porcelain` kosong plus log terhadap main saja dan dilarang mengklaim bukti remote. Fase pasca-push oleh manusia wajib cek `ls-remote` dari workstation reviewer atau API branch GitHub plus link runs. Status ringkas plus log saja tidak cukup untuk fase pasca-push; working tree akhir harus porcelain kosong; push langsung ke main oleh agen menggagalkan AC.

## Testing Strategy

Strategi pengujian adalah verifikasi berlapis tanpa DB tulis dan tanpa menjalankan migrasi atau seed untuk task ini. Setiap klaim butuh artefak log plus artifact CI yang bisa di-verify ulang. Setiap gate di bawah adalah job terpisah dengan skrip inline di workflow yang sudah ada (bukan file baru agar ALLOWLIST terjaga), masing-masing dengan test `exit 0` dan `exit 1` yang log-nya di-upload sebagai artifact.

```mermaid
flowchart LR
  A["Scope dan commit"] --> B["Sokudo dan NA"]
  B --> C["Secrets dua pass"]
  C --> D["Guard DB write"]
  D --> E["Matrix opsi A"]
  D --> F["Matrix opsi B"]
  E --> G["Baseline gate"]
  F --> G
```

Penjelasan node dipindah ke prose agar label tetap pendek. Pemetaan job ke workflow yang sudah ada: `docs-scope-guard` dan `docs-meta-guard` plus `docs-denylist-guard` hidup sebagai job terpisah di file guard scope; `docs-precondition-guard` dan `docs-escape-guard` hidup sebagai job di file verify matrix; tidak ada file workflow baru.

- **Gerbang cakupan dan komit**: `docs-scope-guard`, `docs-meta-guard`, dan `docs-denylist-guard` masing-masing harus `exit 0` dengan skrip dan test terpisah; output `diff --stat` dan log terhadap main ditempel plus link run. `docs-meta-guard` meng-assert skrip kanonis `.port-mode` pada `Components` §1 termasuk upload `cat -A`. `docs-denylist-guard` meng-assert array final pada `Components` §1 termasuk empat kombinasi kardinalitas. Guard commit menolak campuran mode cherry-pick dan clean-copy dalam satu range dengan regex trailer eksak dan matrix tiga kasus pada `Components` §2.
- **Lint Sokudo dan validator N/A**: pola terpusat nol hit di luar arsip; two-pass N/A dengan allowlist diperluas pada `Components` §2 (pass-1 menemukan klaim, pass-2 memastikan tiap baris menyebut tool yang sah); bentuk satu-pass dilarang; bukti kriteria (a) sampai (c) Req 2 AC3 per prosedur yang diganti.
- **Netralitas lokasi**: dua assert hit-count terpisah dengan pola kanonis variabel placeholder, nol hit sintaks kurung kurawal ganda, nol hit narasi asumsi-lokasi, blok Opsi A dan B kanonis dengan urutan clone yang benar (larangan pola clone tanpa argumen direktori lalu buat folder lalu cd ambigu; pembuatan folder wajib pada varian subpath karena folder belum ada di clean clone).
- **Matriks dua opsi**: job `docs-verify` memakai pin eksak os ubuntu, opsi A dan B, dengan python 3.12, Node 20, npm 10, tanpa Sokudo. macOS hanya untuk reproduksi lokal, bukan required CI. Job menjalankan skrip verifikasi sama per opsi, termasuk clone ke direktori `python` untuk Opsi B; log per opsi di-upload sebagai artifact; checklist manual tanpa log matrix gagal. Ketiga job scan dan matrix masing-masing meng-upload log versi gitleaks dan di-assert mengandung pin eksak `v8.24.3`.
- **Kontrak chatbot**: kutipan contoh Zod v4 plus padanan Pydantic, daftar enum exhaustive yang dibandingkan dengan snapshot hasil `git show` pada `MAIN_SHA` yang ter-pin (nilai tak terdokumen atau jumlah match glob tidak sama dengan 1 membuat job `exit 1` dengan pesan drift), contoh envelope sukses versus error plus satu assertion, dan validitas frontmatter dua template via parse YAML. CI memakai `diff -u` terhadap snapshot ekspektasi, bukan perbandingan manual.
- **Keamanan**: secret-scan dua-pass nol hit assignment pada seluruh diff tanpa path exclusion plus `gitleaks` versi ter-pin nol temuan dengan perbandingan versi lokal versus CI di tiga job; gate blok env mengikuti definisi yang diperluas pada `Components` §1; gate `.env.example` lulus vakum hanya untuk blok kode di markdown karena file top-level dilarang disentuh.
- **DB-write guard**: dua-pass pada seluruh diff nol hit tulis Prisma atau assignment URL; pernyataan eksplisit bahwa tidak ada migrasi, seed, atau studio yang dijalankan untuk task ini. Contoh kode di markdown dilarang mengimpor runtime Prisma.
- **Definition of Done**: subset ALLOWLIST 6 sampai 7 file sesuai tabel keputusan 4x2 tanpa denylist ditambah file mode sah, semua grep nol hit dengan artifact, matriks A dan B lulus via CI, checklist Tabel 2 penuh dengan link artifact per baris memakai format lima kolom dan lolos validator union plus guard push-state plus `sha256sum`, bukti no-push dua fase lengkap (lokal plus pasca-push), pra-kondisi workflow dan branch ter-assert mesin via `docs-precondition-guard`, escape bila ada lolos `docs-escape-guard` dengan schema dan jendela 604800 detik, dan CI ringan hijau plus `baseline_gate` hijau atau exemption terdokumentasi dengan bukti kerusakan `main` tak terkait.
