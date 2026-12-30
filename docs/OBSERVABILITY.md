# Observability — Auth & Diagnostik

Panduan operasional untuk mendiagnosis kegagalan auth di production.
Sumber kode tunggal untuk klasifikasi error: `src/lib/auth-error.ts`
(`AuthErrorCode`, union exhaustive Fase 2). Setiap kode di bawah wajib punya
tepat satu situs emit — `rg '"<code>"' src/` harus menemukan sumbernya.

## Auth Configuration Decision Tree (Fase 2)

Gejala awal menentukan cabang. Jalankan perintah verifikasi dalam urutan:
`curl -i /api/auth/providers` → `rg "\[auth\]\[error\]"` → kueri migrasi.

```bash
# 1. Provider terdaftar? (200 + credentials selalu ada; google hanya kalau
#    AUTH_GOOGLE_ID + AUTH_GOOGLE_SECRET dua-duanya terisi)
curl -i http://localhost:3000/api/auth/providers

# 2. Error auth berkode di log terstruktur? (JSON satu baris per log)
rg "\[auth\]\[error\]" logs/ | tail -20
rg "env_validation_failed|prisma_adapter_failed|rate_limit_store_failed|jwt_refresh_failed|google_config_mismatch|google_callback_failed|csrf_failed" logs/ | tail -20

# 3. Schema drift? (tabel buku migrasi — jangan pernah di-TRUNCATE)
psql "$DIRECT_URL" -c 'SELECT * FROM "_prisma_migrations" ORDER BY finished_at DESC LIMIT 5;'
```

| # | Gejala | `code` (Fase 2 exhaustive) | Root cause | Fix | Verifikasi |
|---|--------|----------------------------|------------|-----|------------|
| 1 | Server menolak start; log `[env] Environment variable WAJIB belum diisi` | `env_validation_failed` (`src/lib/env.ts` → `validateEnv()`, dipanggil sekali di `src/instrumentation.ts`) | `DATABASE_URL` / `AUTH_SECRET` kosong (semua env), `RESEND_API_KEY` kosong (production hard-fail), atau `DATABASE_URL`/`DIRECT_URL` memakai skema `prisma+postgres://` (Accelerate, tidak kompatibel dengan `@prisma/adapter-pg`) | Isi var sesuai `.env.example` (`postgres://`, bukan `prisma+postgres://`); generate `AUTH_SECRET` (`openssl rand -hex 32`); restart server | `rg "env_validation_failed" logs/` menemukan baris boot; `curl -i /api/health` → `200 {"status":"ok"}` setelah fix |
| 2 | Boot crash / semua query Prisma gagal; log `prisma_adapter_failed` | `prisma_adapter_failed` (`src/lib/prisma.ts`, catch konstruksi `PrismaPg`) | Connection string invalid/kosong, DB tidak terjangkau, atau regresi `new PrismaPg(...)` di luar ekspresi `??` (bocor koneksi tiap hot-reload) | Pastikan `DATABASE_URL` `postgres://` valid + DB listen; `adapter` wajib di dalam `??` (gate `scripts/verify.sh` + CI menolak pola di luar); jangan andalkan `new PrismaClient()` tanpa adapter (invalid di Prisma 7) | `rg "prisma_adapter_failed" src/lib/prisma.ts` (situs emit ada); `SELECT * FROM "_prisma_migrations"` sukses = koneksi + migrasi OK |
| 3 | Login tetap jalan saat store limit mati + warn di log; tidak ada lockout massal | `rate_limit_store_failed` (`src/lib/auth-callbacks.ts` → `isRateLimitStoreFailure`: `RateLimitStoreError` ATAU raw Prisma `P1001`/`P1017`/`P1002`/`P2002` dari `isEmailLimited`) | Redis + Postgres sama-sama down (jalur email), atau koneksi DB terputus sesaat — **sengaja fail-open**: blokir login saat DB sakit = lockout massal, lebih buruk dari jendela brute-force sempit (masih dilindungi bcrypt + pencatatan gagal-login) | Perbaiki konektivitas DB / isi `UPSTASH_REDIS_REST_URL`+`_TOKEN`; tidak perlu revoke sesi — limit kembali otomatis saat store pulih | `rg "rate_limit_store_failed" logs/`; `curl -i /api/auth/providers` tetap `200` (auth hidup, cuma limit di-bypass) |
| 4 | Sesi lama tetap jalan dengan role terakhir saat DB sakit + error berkode di log | `jwt_refresh_failed` (catch `jwt()` di `src/auth.ts` + `resolveJwtToken` di `src/lib/auth-callbacks.ts`; identifier di-mask `sub:sha256:<16hex>` / `j***@e***.com`) | DB down di tengah refresh role/`sessionVersion` ~5 menit — **fail-open**: kembalikan token existing, tanpa retry, tanpa throw (throw = `?error=Configuration`) | Perbaiki DB; tidak ada aksi ke user — refresh berikutnya (≤5 menit) mengambil role terbaru otomatis | `rg "\[auth\]\[error\]" logs/ \| rg jwt_refresh_failed`; pesan termask (`messageMasked`, tidak ada secret mentah) |
| 5 | Login Google hilang tapi login email/password tetap jalan + warn di log | `google_config_mismatch` (`src/lib/auth-providers.ts` → `buildProviders`, XOR `hasId !== hasSecret`) | Hanya satu dari `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` yang terisi (typo nama var / lupa paste salah satu) — Google di-exclude, Credentials tetap jalan (dulu `Google` unconditional melempar `Configuration` yang mematikan SEMUA provider) | Isi keduanya, atau kosongkan keduanya kalau Google memang belum dipakai; tidak perlu restart darurat — Credentials tidak terdampak | `curl -i /api/auth/providers` → `google` absen = mismatch (hadir = lengkap); `rg "google_config_mismatch" logs/` |
| 6 | Redirect `/login?error=OAuthCallback` setelah klik login Google | `google_callback_failed` (catch `signIn()` + `redirect()` di `src/auth.ts`; mapping eksplisit ke `/login?error=OAuthCallback`, BUKAN `Configuration`) | Eksepsi di callback OAuth: `redirect_uri` tidak terdaftar persis di Google Cloud Console (trailing slash / http-vs-https), secret salah, atau URL parsing gagal | Samakan Authorized redirect URI persis (`<origin>/api/auth/callback/google`, origin ikut host request — lihat README §Google OAuth checklist); jangan longgarkan `redirect()` ke origin asing (open-redirect) | URL mengandung `error=OAuthCallback` (bukan `Configuration`); `rg "google_callback_failed" logs/`; `buildGoogleCallbackUrl` di `tests/unit/auth-providers.test.ts` = URI yang didaftarkan |
| 7 | `403 {"error":"Forbidden"}` pada POST (register/order) + warn berkode | `csrf_failed` (`src/lib/csrf.ts` → `sameOriginGuard`, di-log `scope:"auth"`) | Header `Origin` tidak cocok dengan `Host` (request cross-origin sungguhan atau proxy/CDN yang menulis ulang header). Request tanpa `Origin` (curl, cron Vercel, server-to-server) diizinkan — browser selalu mengirim `Origin` untuk cross-origin | Pastikan request same-origin; periksa rantai proxy tidak men-strip/menulis `Origin`/`Host`; `TRUSTED_PROXY_COUNT` sesuai topologi | `rg "csrf_failed" logs/` + `route` di payload menunjuk endpoint yang ditolak; repro: `curl -i -X POST /api/register -H "Origin: https://asing.test"` → `403` |
| 8 | URL `?error=Configuration` tapi **TIDAK ADA** baris `[auth][error]` di log | — (bukan `code` kita: `Configuration` milik Auth.js untuk throw saat **konstruksi module sebelum handler**) | Throw sebelum request mencapai `authorize()`/`jwt()`: provider wajib yang gagal dibangun (pola lama `Google` unconditional tanpa env), `AUTH_SECRET` kosong (`MissingSecret`), atau adapter/session-strategy miswired. Tidak ada log karena catch terluar tidak pernah terpasang | Cek boot log (bukan request log): error konstruksi muncul saat start; pastikan `curl -i /api/auth/providers` → `200`; kembalikan `strategy: "jwt"` eksplisit di `src/auth.config.ts`; pastikan migrasi teraplikasi (schema drift meniru gejala config rusak) | `curl -i /api/auth/providers` (non-200 / hilang = konstruksi gagal); `rg "\[auth\]\[error\]" logs/` **kosong** = konfirmasi cabang ini (error terjadi sebelum logging site); `SELECT * FROM "_prisma_migrations"` untuk menyingkirkan schema drift |

### NFR — rotasi `AUTH_SECRET` bukan `Configuration`

Rotasi `AUTH_SECRET` menginvalidasi SEMUA JWT yang sudah ditandatangani dengan
secret lama: `auth()` / `useSession` mengembalikan **session null** (user
dianggap logout, diminta login ulang) — BUKAN redirect `?error=Configuration`
dan BUKAN error berkode di log. Jangan mendiagnosisnya sebagai konfigurasi
rusak: ini perilaku yang diharapkan. Rencanakan rotasi di jam sepi + umumkan
logout massal satu kali; tidak ada migrasi DB yang terlibat
(`SELECT * FROM "_prisma_migrations"` tidak berubah oleh rotasi ini).

### Cakupan test tiap cabang

- Cabang 3–4, 8 (jalur credentials): `tests/integration/auth.configuration.spec.ts`
  (handler Auth.js asli, `?error=CredentialsSignin` vs `?error=Configuration`)
  + `tests/e2e/auth-error-paths.spec.ts` (browser + HTTP mentah, isolasi
  bucket `rateLimitEntry` per-email fresh).
- Cabang 5–6 (Google): `tests/unit/auth-providers.test.ts` + integration
  `GET /api/auth/providers` (`tests/integration/auth-providers-route.test.ts`).
- Cabang 1–2: `tests/unit/env.test.ts` + gate `prisma_adapter_failed`
  (`scripts/verify.sh`, `.github/workflows/ci.yml`).
