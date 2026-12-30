# Evidence workspace

Artefak di folder ini adalah kontrak dan spesifikasi yang aman untuk direview.
Capture aktual harus ditulis ke lokasi eksternal yang diberikan melalui
`ARTIFACT_ROOT`; jangan menyimpan `.env`, raw log, DB dump, upload, cookie,
credential, atau paket runtime di repository.

Urutan wajib:

```text
3.1 policy approval
→ 3.2 bootstrap capture
→ 4.1 static inspection
→ 3.3.1–3.3.6 facility review
→ 3.3.7 final capture
```

Sampai policy disetujui, artefak ini hanya berstatus draft dan tidak menjadi
bukti verifikasi produk.

Runner bootstrap yang disediakan adalah `npm run evidence:capture`. Runner
wajib menerima `ARTIFACT_ROOT`/`--artifact-root`, approval file,
`--incident-owner`, dan setidaknya satu `--path` yang menunjuk regular file
literal. Ia menjalankan policy gate terlebih dahulu; tanpa
approval valid runner berhenti dengan `HOLD_POLICY_REVIEW` sebelum membaca Git,
runtime, fixture, dependency, aplikasi, database, atau provider.
