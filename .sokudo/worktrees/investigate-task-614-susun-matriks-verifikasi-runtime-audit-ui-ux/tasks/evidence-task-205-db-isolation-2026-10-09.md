# TASK-205: checkpoint DB terisolasi, 9 Oktober 2026

Status: **TERHENTI DI PREFLIGHT; DB dan identitas koneksi host BELUM TERBUKTI.**
Image lokal `postgres:16-alpine` tidak tersedia pada lookup tag: command inspect
exit 1 dengan `No such image: postgres:16-alpine`. Nilai Config.Image pada
container test lama hanya mencatat referensi konfigurasi; itu bukan bukti tag
image masih tersedia. Tidak dilakukan pull, retag, atau substitusi image.

Worktree: `/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox/.sokudo/worktrees/task-205-siapkan-db-test-terisolasi-dan-buktikan-identita`.
HEAD worktree dan checkout utama: `63ba741481278957ab7b3c47caaa4c346fb5c513`.
Laporan ini satu-satunya file repo yang dibuat untuk tiket ini.

## Sumber yang dibaca dan batas checkpoint

- Semantic `codebase_search` dijalankan dahulu untuk konsep isolasi DB/test,
  lalu file asli dibaca di filesystem; indeks menunjuk checkout utama.
- `AGENTS.md:1`: instruksi repo dibaca. Tidak ada kode Next.js atau source
  aplikasi yang ditulis. Lookup lokal direktori guide Next.js di worktree
  tidak tersedia; tidak diperlukan untuk checkpoint yang berhenti ini.
- `docker-compose.test.yml:3`: image wajib `postgres:16-alpine`;
  `docker-compose.test.yml:8`: database `fhreiz_test`;
  `docker-compose.test.yml:10`: compose lama memakai port 5433, sehingga
  compose tidak dijalankan.
- `tests/setup-env.ts:11`: pemilihan env test;
  `tests/setup-env.ts:22`: guard hanya `includes("fhreiz_test")`.
  File ini tidak di-import/dijalankan; probe wajib memakai guard exact sendiri.
- `prisma.config.ts:1`, `src/lib/prisma.ts:1`, dan `package.json:1` dibaca
  untuk verifikasi jalur DB/dependency; tidak ada install/generate.
- Bukti asli TASK-204 dibaca dari
  `/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox/tasks/evidence-task-204-2026-10-09.txt:36`
  (state/mount container), `:42` (listener), `:47` (SHA), dan `:54`
  (perubahan owner). Audit ini tidak mengulang probe env/provider TASK-202/203/204.

## Resource dan hasil yang dapat disimpulkan

| Pemeriksaan | Hasil |
| --- | --- |
| Kandidat container baru | `fhreiz-task205-test-db`, belum dibuat; tidak ada dalam daftar preflight |
| Kandidat named volume baru | `fhreiz-task205-test-pgdata`, belum dibuat; tidak ada dalam daftar preflight |
| Target yang direncanakan | host `127.0.0.1`, TCP `5434`, database `fhreiz_test` |
| Listener host | 5433, 5434, 3100 tidak muncul pada `ss -ltn` |
| Dependency host | `pg` existing dapat di-resolve dari node_modules checkout utama |
| Image lokal wajib | Lookup `postgres:16-alpine` gagal, exit 1; tidak diulang |
| Health/listener container baru | Tidak tersedia karena container belum dibuat |
| Host READ ONLY query | Tidak dijalankan; tidak ada hasil `current_database` atau `transaction_read_only` |
| Status resource baru | Tidak ada resource baru yang terlihat pada snapshot akhir |
| Container lama | Kedua container tetap exited; ID, state lengkap, binding dan mount identik sebelum/sesudah |
| Daftar volume | Identik pada snapshot sebelum/sesudah |
| Checkout utama | SHA dan status Git sama; perubahan owner tetap tercatat |

Tidak ada credential dibuat/disalin, env DB proses ditetapkan, file env diubah,
atau Config.Env dibaca. Tidak ada koneksi DB dilakukan.
Git status merupakan bukti lingkup, bukan verifikasi byte/mode semua file;
snapshot hash file owner/env sebelum seluruh audit tidak dibuat.
Snapshot tidak membuktikan ada/tidaknya resource sementara di antara dua titik
pemeriksaan; kesimpulan preservasi dibatasi pada state yang tercatat.

Cleanup operasional sekarang tidak diperlukan. **Hanya jika** container baru
nantinya dibuat dengan nama kandidat di atas, command stop opsional adalah
`docker stop fhreiz-task205-test-db`; belum dijalankan dan tidak menghapus volume.

## Command, output asli, dan exit

Blok berikut disalin dari hasil shell tool, termasuk output kosong dan error.
CWD default adalah worktree di atas; pengecualian CWD disebutkan per blok.
Urutan: preflight, lalu verifikasi preservasi setelah blocker. Inspect ulang
hanya membandingkan resource existing; tidak mengulang lookup image gagal.

### 1. Preflight

CWD: `worktree TASK-205`

```text
$ docker inspect --format '{{.Name}} id={{.Id}} image={{.Config.Image}} state={{json .State}} ports={{json .HostConfig.PortBindings}} mounts={{json .Mounts}}' fhreiz-fragrance-db fhreiz-test-db
/fhreiz-fragrance-db id=22336e9df49e2c4f99a2b4641a20a2a0d60d5792d8fdf72a0713489d0f7c2444 image=postgres:18 state={"Dead":false,"Error":"","ExitCode":0,"FinishedAt":"2026-10-08T17:32:15.995204734Z","OOMKilled":false,"Paused":false,"Pid":0,"Restarting":false,"Running":false,"StartedAt":"2026-10-08T14:45:30.08518958Z","Status":"exited"} ports={"5432/tcp":[{"HostIp":"127.0.0.1","HostPort":"5433"}]} mounts=[{"Destination":"/var/lib/postgresql","Driver":"local","Mode":"z","Name":"fhreiz-fragrance-pgdata","Propagation":"","RW":true,"Source":"/var/lib/docker/volumes/fhreiz-fragrance-pgdata/_data","Type":"volume"}]
/fhreiz-test-db id=22010ca582b360e0a5ec587b76ecee00ba95675b4e6d124ad5ade5214e969a15 image=postgres:16-alpine state={"Dead":false,"Error":"","ExitCode":0,"FinishedAt":"2026-10-07T10:18:48.374257889Z","OOMKilled":false,"Paused":false,"Pid":0,"Restarting":false,"Running":false,"StartedAt":"2026-10-07T10:18:12.538178964Z","Status":"exited"} ports={"5432/tcp":[{"HostIp":"127.0.0.1","HostPort":"5433"}]} mounts=[{"Destination":"/var/lib/postgresql/data","Driver":"local","Mode":"","Name":"503bb7480fcba15a926a09d84783c2ba74df2b5b41cc08c4326feb02325437b1","Propagation":"","RW":true,"Source":"/var/lib/docker/volumes/503bb7480fcba15a926a09d84783c2ba74df2b5b41cc08c4326feb02325437b1/_data","Type":"volume"}]
EXIT_CODE=0
```

### 2. Preflight

CWD: `worktree TASK-205`

Command: `docker ps -a --format '{{.ID}}\t{{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'`

Output asli di bawah dikodekan sebagai satu string JSON lossless agar TAB
akhir kolom kosong tetap tersimpan tanpa trailing whitespace di Markdown.

```json
"22336e9df49e\tfhreiz-fragrance-db\tpostgres:18\tExited (0) 12 hours ago\t\n22010ca582b3\tfhreiz-test-db\tpostgres:16-alpine\tExited (0) 43 hours ago\t\n68cb13c68fb1\tpostgres_db\tpostgres:15\tExited (0) 9 days ago\t\n9ee8705ae62f\tserene_meninsky\tpostgres:latest\tExited (1) 2 months ago\t\n52977928c628\tpostgres\tpostgres:latest\tExited (0) 2 months ago\t\n"
```

`EXIT_CODE=0`

### 3. Preflight

CWD: `worktree TASK-205`

```text
$ docker volume ls --format '{{.Name}}'
1cd3f94b939a1ab6acb592329738e8f3a9c507544a0b5f75455a606c2aec4458
7ca6e5fffb0b2abc1ff81dd1439e2fb6e6a3af0816d18dfab58bb585a664b574
503bb7480fcba15a926a09d84783c2ba74df2b5b41cc08c4326feb02325437b1
ed4803bb93c80ec96c47a7be08e921922b8108f21c66361249783f21c7f7b28f
fhreiz-fragrance-pgdata
full-stack-school-custom-auth_postgres_data
full-stack-school_postgres_data
EXIT_CODE=0
```

### 4. Preflight

CWD: `worktree TASK-205`

```text
$ docker image inspect postgres:16-alpine --format '{{.Id}} {{json .RepoTags}}'

Error response from daemon: No such image: postgres:16-alpine
EXIT_CODE=1
```

### 5. Preflight

CWD: `worktree TASK-205`

```text
$ ss -ltn '( sport = :5433 or sport = :5434 or sport = :3100 )'
State Recv-Q Send-Q Local Address:Port Peer Address:Port
EXIT_CODE=0
```

### 6. Preflight

CWD: `worktree TASK-205`

```text
$ node -e 'console.log(JSON.stringify({pg:require.resolve("pg"),node:process.version}))'
{"pg":"/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox/node_modules/pg/lib/index.js","node":"v20.20.2"}
EXIT_CODE=0
```

### 7. Preflight

CWD: `worktree TASK-205`

```text
$ git rev-parse HEAD
63ba741481278957ab7b3c47caaa4c346fb5c513
EXIT_CODE=0
```

### 8. Preflight

CWD: `worktree TASK-205`

```text
$ git status --short --untracked-files=all
EXIT_CODE=0
```

### 9. Preflight

CWD: `/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox`

```text
$ git status --short --untracked-files=all
 M docs/api-chatbot-contract.md
 M src/app/layout.tsx
 M src/app/opengraph-image.tsx
?? docs/rag-corpus/customer/02-browsing-searching.md
?? tasks/audit-task-188-2026-10-08.md
?? tasks/audit-task-190-2026-10-08.md
?? tasks/checkpoint-task-192-2026-10-08.md
?? tasks/diff-task-191-2026-10-08.patch
?? tasks/evidence-2026-10-08.txt
?? tasks/evidence-board-reconciliation-2026-10-08.txt
?? tasks/evidence-contract-correction-2026-10-08.txt
?? tasks/evidence-task-179-preflight-2026-10-08.txt
?? tasks/evidence-task-179-root-cause-2026-10-08.txt
?? tasks/evidence-task-188-2026-10-08.txt
?? tasks/evidence-task-190-2026-10-08.txt
?? tasks/evidence-task-191-2026-10-08.txt
?? tasks/evidence-task-192-2026-10-08.txt
?? tasks/evidence-task-193-2026-10-08.txt
?? tasks/evidence-task-194-2026-10-08.txt
?? tasks/evidence-task-195-2026-10-08.txt
?? tasks/evidence-task-196-2026-10-08.txt
?? tasks/evidence-task-197-2026-10-08.txt
?? tasks/evidence-task-198-2026-10-08.txt
?? tasks/evidence-task-199-2026-10-08.txt
?? tasks/evidence-task-200-2026-10-08.txt
?? tasks/evidence-task-201-2026-10-08.txt
?? tasks/evidence-task-204-2026-10-09.txt
?? tasks/evidence-web-focus-2026-10-08.txt
?? tasks/plan.md
?? tasks/review-task-191-2026-10-08.md
?? tasks/review-task-193-2026-10-08.md
?? tasks/review-task-195-2026-10-08.md
?? tasks/review-task-196-2026-10-08.md
?? tasks/review-task-197-2026-10-08.md
?? tasks/review-task-198-2026-10-08.md
?? tasks/review-task-199-2026-10-08.md
EXIT_CODE=0
```

### 10. Verifikasi setelah blocker

CWD: `/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox`

```text
$ git rev-parse HEAD
63ba741481278957ab7b3c47caaa4c346fb5c513
EXIT_CODE=0
```

### 11. Verifikasi setelah blocker

CWD: `worktree TASK-205`

```text
$ docker inspect --format '{{.Name}} id={{.Id}} image={{.Config.Image}} state={{json .State}} ports={{json .HostConfig.PortBindings}} mounts={{json .Mounts}}' fhreiz-fragrance-db fhreiz-test-db
/fhreiz-fragrance-db id=22336e9df49e2c4f99a2b4641a20a2a0d60d5792d8fdf72a0713489d0f7c2444 image=postgres:18 state={"Dead":false,"Error":"","ExitCode":0,"FinishedAt":"2026-10-08T17:32:15.995204734Z","OOMKilled":false,"Paused":false,"Pid":0,"Restarting":false,"Running":false,"StartedAt":"2026-10-08T14:45:30.08518958Z","Status":"exited"} ports={"5432/tcp":[{"HostIp":"127.0.0.1","HostPort":"5433"}]} mounts=[{"Destination":"/var/lib/postgresql","Driver":"local","Mode":"z","Name":"fhreiz-fragrance-pgdata","Propagation":"","RW":true,"Source":"/var/lib/docker/volumes/fhreiz-fragrance-pgdata/_data","Type":"volume"}]
/fhreiz-test-db id=22010ca582b360e0a5ec587b76ecee00ba95675b4e6d124ad5ade5214e969a15 image=postgres:16-alpine state={"Dead":false,"Error":"","ExitCode":0,"FinishedAt":"2026-10-07T10:18:48.374257889Z","OOMKilled":false,"Paused":false,"Pid":0,"Restarting":false,"Running":false,"StartedAt":"2026-10-07T10:18:12.538178964Z","Status":"exited"} ports={"5432/tcp":[{"HostIp":"127.0.0.1","HostPort":"5433"}]} mounts=[{"Destination":"/var/lib/postgresql/data","Driver":"local","Mode":"","Name":"503bb7480fcba15a926a09d84783c2ba74df2b5b41cc08c4326feb02325437b1","Propagation":"","RW":true,"Source":"/var/lib/docker/volumes/503bb7480fcba15a926a09d84783c2ba74df2b5b41cc08c4326feb02325437b1/_data","Type":"volume"}]
EXIT_CODE=0
```

### 12. Verifikasi setelah blocker

CWD: `worktree TASK-205`

Command: `docker ps -a --format '{{.ID}}\t{{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'`

Output asli di bawah dikodekan sebagai satu string JSON lossless agar TAB
akhir kolom kosong tetap tersimpan tanpa trailing whitespace di Markdown.

```json
"22336e9df49e\tfhreiz-fragrance-db\tpostgres:18\tExited (0) 12 hours ago\t\n22010ca582b3\tfhreiz-test-db\tpostgres:16-alpine\tExited (0) 43 hours ago\t\n68cb13c68fb1\tpostgres_db\tpostgres:15\tExited (0) 9 days ago\t\n9ee8705ae62f\tserene_meninsky\tpostgres:latest\tExited (1) 2 months ago\t\n52977928c628\tpostgres\tpostgres:latest\tExited (0) 2 months ago\t\n"
```

`EXIT_CODE=0`

### 13. Verifikasi setelah blocker

CWD: `worktree TASK-205`

```text
$ docker volume ls --format '{{.Name}}'
1cd3f94b939a1ab6acb592329738e8f3a9c507544a0b5f75455a606c2aec4458
7ca6e5fffb0b2abc1ff81dd1439e2fb6e6a3af0816d18dfab58bb585a664b574
503bb7480fcba15a926a09d84783c2ba74df2b5b41cc08c4326feb02325437b1
ed4803bb93c80ec96c47a7be08e921922b8108f21c66361249783f21c7f7b28f
fhreiz-fragrance-pgdata
full-stack-school-custom-auth_postgres_data
full-stack-school_postgres_data
EXIT_CODE=0
```

### 14. Verifikasi setelah blocker

CWD: `worktree TASK-205`

```text
$ ss -ltn '( sport = :5433 or sport = :5434 or sport = :3100 )'
State Recv-Q Send-Q Local Address:Port Peer Address:Port
EXIT_CODE=0
```

### 15. Verifikasi setelah blocker

CWD: `/home/fhreiz/projects/Ngodang-ngoding/Belajar/Fragrance_store/fragrance-sandbox`

```text
$ git status --short --untracked-files=all
 M docs/api-chatbot-contract.md
 M src/app/layout.tsx
 M src/app/opengraph-image.tsx
?? docs/rag-corpus/customer/02-browsing-searching.md
?? tasks/audit-task-188-2026-10-08.md
?? tasks/audit-task-190-2026-10-08.md
?? tasks/checkpoint-task-192-2026-10-08.md
?? tasks/diff-task-191-2026-10-08.patch
?? tasks/evidence-2026-10-08.txt
?? tasks/evidence-board-reconciliation-2026-10-08.txt
?? tasks/evidence-contract-correction-2026-10-08.txt
?? tasks/evidence-task-179-preflight-2026-10-08.txt
?? tasks/evidence-task-179-root-cause-2026-10-08.txt
?? tasks/evidence-task-188-2026-10-08.txt
?? tasks/evidence-task-190-2026-10-08.txt
?? tasks/evidence-task-191-2026-10-08.txt
?? tasks/evidence-task-192-2026-10-08.txt
?? tasks/evidence-task-193-2026-10-08.txt
?? tasks/evidence-task-194-2026-10-08.txt
?? tasks/evidence-task-195-2026-10-08.txt
?? tasks/evidence-task-196-2026-10-08.txt
?? tasks/evidence-task-197-2026-10-08.txt
?? tasks/evidence-task-198-2026-10-08.txt
?? tasks/evidence-task-199-2026-10-08.txt
?? tasks/evidence-task-200-2026-10-08.txt
?? tasks/evidence-task-201-2026-10-08.txt
?? tasks/evidence-task-204-2026-10-09.txt
?? tasks/evidence-web-focus-2026-10-08.txt
?? tasks/plan.md
?? tasks/review-task-191-2026-10-08.md
?? tasks/review-task-193-2026-10-08.md
?? tasks/review-task-195-2026-10-08.md
?? tasks/review-task-196-2026-10-08.md
?? tasks/review-task-197-2026-10-08.md
?? tasks/review-task-198-2026-10-08.md
?? tasks/review-task-199-2026-10-08.md
EXIT_CODE=0
```

## Area belum diperiksa dan STOP untuk review owner

Acceptance koneksi belum terpenuhi: resource DB baru belum dibuat dan probe
host belum dijalankan. Belum ada bukti bahwa DB baru kosong, exact URL guard
menolak target lain, atau transaksi query benar-benar READ ONLY. Timeout
koneksi/wait belum diuji karena proses provisioning/probe tidak dimulai.

Schema/migrasi, seed, fixture TASK-179, akun, login, ongkir server, callback,
checkout, dan pembayaran **BELUM DIUJI**. Tidak ada server, browser/E2E,
integration truncate, request provider, tunnel, merge, atau push dijalankan.
Tidak diperlukan tsc/build/LSP source karena source tidak diubah.

Owner perlu mereview kegagalan preflight sebelum keputusan pengadaan image.
Tidak ada otorisasi pull yang diasumsikan dan tidak ada kelanjutan checkpoint DB.

## Verifikasi lingkup laporan

`git add -N -- tasks/evidence-task-205-db-isolation-2026-10-09.md`
exit 0, output kosong. Ini hanya intent-to-add file evidence di index worktree;
isi file belum di-stage untuk commit.

Pemeriksaan pertama menemukan TAB akhir pada output asli Docker ps serta
blank line EOF. Output Docker ps kemudian disimpan dengan encoding JSON
lossless, dan blank line EOF laporan dihapus. Tidak ada output Docker diubah
nilainya dan tidak ada konfigurasi Git whitespace dilemahkan.
Output kegagalan awal (string JSON lossless):

```text
$ git diff --check
```

```json
"tasks/evidence-task-205-db-isolation-2026-10-09.md:84: trailing whitespace.\n+22336e9df49e\tfhreiz-fragrance-db\tpostgres:18\tExited (0) 12 hours ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:85: trailing whitespace.\n+22010ca582b3\tfhreiz-test-db\tpostgres:16-alpine\tExited (0) 43 hours ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:86: trailing whitespace.\n+68cb13c68fb1\tpostgres_db\tpostgres:15\tExited (0) 9 days ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:87: trailing whitespace.\n+9ee8705ae62f\tserene_meninsky\tpostgres:latest\tExited (1) 2 months ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:88: trailing whitespace.\n+52977928c628\tpostgres\tpostgres:latest\tExited (0) 2 months ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:230: trailing whitespace.\n+22336e9df49e\tfhreiz-fragrance-db\tpostgres:18\tExited (0) 12 hours ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:231: trailing whitespace.\n+22010ca582b3\tfhreiz-test-db\tpostgres:16-alpine\tExited (0) 43 hours ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:232: trailing whitespace.\n+68cb13c68fb1\tpostgres_db\tpostgres:15\tExited (0) 9 days ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:233: trailing whitespace.\n+9ee8705ae62f\tserene_meninsky\tpostgres:latest\tExited (1) 2 months ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:234: trailing whitespace.\n+52977928c628\tpostgres\tpostgres:latest\tExited (0) 2 months ago\t\ntasks/evidence-task-205-db-isolation-2026-10-09.md:323: new blank line at EOF.\n"
```

`EXIT_CODE=2`

Pemeriksaan ulang setelah koreksi format laporan:

```text
$ git diff --check
EXIT_CODE=0
```

```text
$ git diff --name-status
A	tasks/evidence-task-205-db-isolation-2026-10-09.md
EXIT_CODE=0
```

```text
$ git status --short --untracked-files=all
 A tasks/evidence-task-205-db-isolation-2026-10-09.md
EXIT_CODE=0
```

## Tindak lanjut review Sora

Sora meminta klaim preservasi resource dipersempit karena snapshot hanya
membuktikan state pada dua titik pemeriksaan. Tabel dan batas bukti di atas
sudah diperbaiki sesuai review. Review Sora menyatakan laporan siap untuk
review owner setelah koreksi tersebut; attachment tiket belum diperiksa Sora.
Lookup image, Docker, dan query DB tidak diulang saat revisi laporan.

Verifikasi setelah revisi review (output asli):

```text
$ git diff --check
EXIT_CODE=0
```

```text
$ git diff --name-status
A	tasks/evidence-task-205-db-isolation-2026-10-09.md
EXIT_CODE=0
```

```text
$ git status --short --untracked-files=all
 A tasks/evidence-task-205-db-isolation-2026-10-09.md
EXIT_CODE=0
```

```text
$ git rev-parse HEAD
63ba741481278957ab7b3c47caaa4c346fb5c513
EXIT_CODE=0
```
