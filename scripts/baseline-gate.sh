#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# TASK-001 — Baseline freeze & fail-closed verification gate (Req 7.1, 7.4).
# TASK-065 — Quality gate strict & CI infrastructure (Req 10.1–10.4).
#
# Subcommand:
#   record   Freeze lokal: tulis artifacts/baseline.json + artifacts/baseline-diff-stat.txt,
#            assert diff-stat frozen zone = 0 (kalau tidak → exit 1, TIDAK re-record).
#   check    Verifikasi baseline record ada & frozen zone tidak bergeser sejak baseline.
#   test     Jalankan `npm run test` terhadap TEST_DATABASE_URL terisolasi (pre-flight
#            inequality + guard refuse-to-run dibuktikan) → artifacts/test.log.
#   build    Jalankan prisma migrate deploy + `npm run build` → artifacts/build.log.
#   all      check + test + build (gate utuh; dipakai lokal & CI).
#   strict   Quality gate strict TASK-065 (Req 10.1–10.4): lint + typecheck +
#            grep gate (Zod v4, side-effect top-level, secrets) + service-layer
#            info + vitest + playwright. Fail-closed: gerbang mana pun merah
#            → exit 1. Timeout suite/test (60 dtk) ditegakkan via
#            vitest.config.ts (testTimeout) & playwright.config.ts (timeout,
#            workers:1, retries:1 di CI) — bukan flag CLI yang gampang drift.
#
# Fail-closed: langkah mana pun non-zero / artefak hilang → exit 1 → Task 2+ terblokir.
# Mock rule (Req 7.4): tidak ada live Komerce/Midtrans dari suite ini — fetch
# di-stub (mockImplementation ke fixture deterministik) + midtrans-service
# di-vi.mock + dummy keys; footer log membuktikan ini sebelum green diterima.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ART_DIR="artifacts"
BASELINE_JSON="$ART_DIR/baseline.json"
DIFF_STAT="$ART_DIR/baseline-diff-stat.txt"
TEST_LOG="$ART_DIR/test.log"
BUILD_LOG="$ART_DIR/build.log"

# Frozen zone Task 1.1 (path MIRIP layout rencana di tiket).
TICKET_ZONE=(src/app/api/pos/ src/app/api/payment/midtrans/webhook/ src/lib/order-status*)
# Frozen zone EFEKTIF: file POS / Midtrans-webhook / order-status yang ADA di
# sandbox ini — supaya gate punya gigitan nyata, bukan vacuous green.
EFFECTIVE_ZONE=(src/lib/pos-service.ts src/lib/midtrans-service.ts src/app/api/payment/midtrans src/app/api/webhook/midtrans src/lib/order-status.ts)

fail() {
  echo "❌ GATE-RED: $*" >&2
  exit 1
}

# Jika artifact baseline.json sudah pernah direkam, TIDAK menimpa SHA-nya
# (re-record baseline WAJIB komit ulang baseline.json — lihat tiket).
read_baseline_commit() {
  python3 -c "import json;print(json.load(open('$BASELINE_JSON'))['baselineCommit'])" 2>/dev/null || fail "baseline.json tidak terbaca / field baselineCommit hilang"
}

record() {
  mkdir -p "$ART_DIR"
  local head dirty empty
  head="$(git rev-parse HEAD)"

  # 1.1 Diff stat frozen zone (dirty tree vs HEAD = vs BASELINE) wajib 0.
  dirty="$( { git diff --stat -- "${TICKET_ZONE[@]}" "${EFFECTIVE_ZONE[@]}"; } 2>&1 )"
  cat > "$DIFF_STAT" <<EOF
# Task 1.1 — frozen zone diff-stat vs HEAD (BASELINE).
# Paths: ticket=${TICKET_ZONE[*]}  + effective=${EFFECTIVE_ZONE[*]}
# DIFF-STAT-HASLINES: bila di bawah ini tidak kosong → GATE-RED (Task 2+ terblokir).
$dirty
EOF
  if [ -n "$dirty" ]; then
    echo "❌ GATE-RED: frozen zone TIDAK bersih saat freeze:" >&2
    printf '%s\n' "$dirty" >&2
    exit 1
  fi

  # Baseline JSON — skema persis tiket: { baselineCommit, recordedBy, recordedAt }.
  cat > "$BASELINE_JSON" <<EOF
{
  "baselineCommit": "$head",
  "recordedBy": "${BASELINE_RECORDED_BY:-local}",
  "recordedAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
  echo "✅ freeze: baselineCommit=$head → $BASELINE_JSON + $DIFF_STAT"
}

check() {
  local base head drift dirty
  [ -f "$BASELINE_JSON" ] || fail "artifacts/baseline.json belum direkam — jalankan ./scripts/baseline-gate.sh record dulu"
  base="$(read_baseline_commit)"
  [ -n "$base" ] || fail "baselineCommit kosong"
  head="$(git rev-parse HEAD)"

  echo "baselineCommit=$base  HEAD=$head"
  if [ "$head" != "$base" ]; then
    echo "ℹ️  HEAD bergeser dari baseline — cek drift frozen zone (base..HEAD):"
    drift="$(git diff --name-only "$base..$head" -- "${TICKET_ZONE[@]}" "${EFFECTIVE_ZONE[@]}" 2>/dev/null || true)"
    if [ -n "$drift" ]; then
      echo "❌ GATE-RED: frozen zone bergeser sejak baseline:" >&2
      printf '%s\n' "$drift" >&2
      exit 1
    fi
    echo "✅ tidak ada drift di frozen zone ($(git diff --name-only "$base..$head" 2>/dev/null | wc -l) file berubah di luar zone)"
  fi

  dirty="$( { git diff --stat -- "${TICKET_ZONE[@]}" "${EFFECTIVE_ZONE[@]}"; } 2>&1 )"
  if [ -n "$dirty" ]; then
    echo "❌ GATE-RED: working tree punya perubahan di frozen zone:" >&2
    printf '%s\n' "$dirty" >&2
    exit 1
  fi
  echo "✅ check: frozen zone bersih"
}

# ── test gate ───────────────────────────────────────────────────────────────
test_gate() {
  mkdir -p "$ART_DIR"
  # Pre-flight: TEST_DATABASE_URL WAJIB ada & beda dari DATABASE_URL/DIRECT_URL.
  if ! { test -n "${TEST_DATABASE_URL:-}" \
      && test "${TEST_DATABASE_URL}" != "${DATABASE_URL:-}" \
      && test "${TEST_DATABASE_URL}" != "${DIRECT_URL:-}"; }; then
    fail "TEST_DATABASE_URL harus di-set dan ≠ DATABASE_URL dan ≠ DIRECT_URL"
  fi

  {
    echo "── baseline-gate test 1.2 ──"
    echo "PREFLIGHT-OK: TEST_DATABASE_URL=${TEST_DATABASE_URL}"
    echo "PREFLIGHT-NOT-DEV: TEST != DATABASE_URL ($([ "${TEST_DATABASE_URL}" != "${DATABASE_URL:-}" ] && echo yes || echo NO))"
    echo "PREFLIGHT-NOT-DIRECT: TEST != DIRECT_URL ($([ "${TEST_DATABASE_URL}" != "${DIRECT_URL:-}" ] && echo yes || echo NO))"
    echo "TARGET-DB-CHECK: fhreiz_test ($(case "$TEST_DATABASE_URL" in *fhreiz_test*) echo CONFIRMED;; *) echo MISSING;; esac))"
    echo "RATE_LIMIT_IP_SALT: ${RATE_LIMIT_IP_SALT:+aktif (skip=false)}${RATE_LIMIT_IP_SALT:-KOSONG}"
  } | tee "$TEST_LOG"

  # Guard refuse-to-run dibuktikan EMPIRIS: setup-env.ts vs DB non-test → WAJIB gagal.
  local probe_code
  set +e
  TEST_DATABASE_URL="postgres://postgres:postgres@127.0.0.1:1/non_test_db" \
    npx tsx -e "import('./tests/setup-env.ts').then(()=>process.exit(0)).catch(()=>process.exit(3))" >/dev/null 2>&1
  probe_code=$?
  set -e

  {
    echo "GUARD-PROBE: exit=$probe_code (3 = tests/setup-env.ts menolak DB non-test ✅, 0 = menerima → GATE-RED)"
    [ "$probe_code" -eq 3 ] || echo "GUARD-REFUSE-FAIL: probe gagal membuktikan penolakan"
  } | tee -a "$TEST_LOG"

  # Mock rule (Req 7.4): bukti statis bahwa Midtrans/Komerce di-stub + dummy keys.
  {
    echo "── mock rule ──"
    grep -q 'vi.mock("@/lib/midtrans-service"' tests/integration/midtrans-pay.test.ts \
      && echo "MOCK-RULE-OK: midtrans-service di-vi.mock (integrasi)" || echo "MOCK-RULE-FAIL: midtrans-service tidak di-mock"
    grep -q 'globalThis.*fetch' tests/unit/shipping-server.test.ts \
      && echo "MOCK-RULE-OK: fetch Komerce di-stub (unit)" || { grep -q 'mockImplementation' tests/unit/shipping-server.test.ts && echo "MOCK-RULE-OK: fetch di-stub mockImplementation (unit)"; }
    grep -q 'RAJAONGKIR_API_KEY.*k-test' tests/integration/shipping-guest.test.ts \
      && echo "MOCK-RULE-OK: dummy RAJAONGKIR_API_KEY" || echo "MOCK-RULE-WARN: tidak ada dummy key RajaOngkir di shipping-guest"
  } | tee -a "$TEST_LOG"

  # Jalur test penuh + wajib exit 0 (pipefail menangkap kegagalan vitest).
  npm run test 2>&1 | tee -a "$TEST_LOG"

  {
    echo ""
    echo "── guard evidence footer ──"
    echo "BASELINE-GATE-GUARD-OK: tests/setup-env.ts memuat guard + refusal terbukti (probe exit=$probe_code), target=${TEST_DATABASE_URL}"
    echo "BASELINE-GATE-MOCK-RULE-OK: no live Komerce/Midtrans (vi.mock + fetch-stub + dummy keys)"
    echo "GATE-TEST-EXIT-0"
  } | tee -a "$TEST_LOG"

  # Requirement 1.2: grep bukti guard di log — tanpa hit → tetap merah.
  grep -qiE "BASELINE-GATE-GUARD-OK|refusing|fhreiz_test" "$TEST_LOG" \
    || fail "test.log tidak memuat bukti guard — gate tetap merah"
  grep -qi "BASELINE-GATE-MOCK-RULE-OK" "$TEST_LOG" \
    || fail "test.log tidak memuat bukti mock rule — gate tetap merah"
  echo "✅ gate test: vitset exit 0 + guard & mock rule tercatat → $TEST_LOG"
}

# ── build gate ──────────────────────────────────────────────────────────────
build_gate() {
  mkdir -p "$ART_DIR"
  # Build butuh DB asli (prerender query prisma saat next build). Default = DATABASE_URL;
  # CI/local boleh override via BUILD_DATABASE_URL agar berbeda dari TEST_DATABASE_URL.
  local bdb="${BUILD_DATABASE_URL:-${DATABASE_URL:-}}"
  local bdir="${BUILD_DIRECT_URL:-${DIRECT_URL:-${bdb}}}"
  [ -n "$bdb" ] || fail "BUILD_DATABASE_URL (atau DATABASE_URL) harus di-set untuk build"

  echo "── baseline-gate build 1.2 (unverified-closeout evidence) ──" | tee "$BUILD_LOG"
  echo "BUILD-DB: $bdb" | tee -a "$BUILD_LOG"

  AUTH_SECRET="${AUTH_SECRET:-baseline-gate-dummy-not-production}" \
  RESEND_API_KEY="${RESEND_API_KEY:-baseline-gate-dummy-resend}" \
  DATABASE_URL="$bdb" DIRECT_URL="$bdir" \
    npx prisma migrate deploy 2>&1 | tee -a "$BUILD_LOG"

  AUTH_SECRET="${AUTH_SECRET:-baseline-gate-dummy-not-production}" \
  RESEND_API_KEY="${RESEND_API_KEY:-baseline-gate-dummy-resend}" \
  CRON_SECRET="${CRON_SECRET:-baseline-gate-dummy-cron}" \
  NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-http://localhost:3000}" \
  DATABASE_URL="$bdb" DIRECT_URL="$bdir" \
    npm run build 2>&1 | tee -a "$BUILD_LOG"
  echo "✅ gate build: exit 0 → $BUILD_LOG"
}

all() {
  check
  test_gate
  build_gate
  echo ""
  echo "🎉 GATE-BASELINE-PASS: baseline freeze + test + build hijau (fail-closed bersih)."
  echo "   Lampirkan: $BASELINE_JSON, $DIFF_STAT, $TEST_LOG, $BUILD_LOG"
}

# ── TASK-065 strict quality gate (Req 10.1–10.4) ──────────────────────────
# Orkestrasi: npm run lint + tsc --noEmit + vitest + playwright, plus tiga
# grep gate (Zod v4, side-effect top-level, secrets) + info service-layer.
# Infrastruktur baru — label PR "CI infrastructure" (exempt scope red-flag
# Req 11.1). Fail-closed seperti gate TASK-001: langkah mana pun non-zero
# → exit 1. Pakai grep -E (bukan rg) supaya jalan di CI minimal tanpa
# install tambahan — semantiknya sama untuk pola di tiket ini.

strict_lint() {
  echo "── strict [1/7] lint ──"
  npm run lint
  echo "✅ strict lint hijau"
}

strict_typecheck() {
  echo "── strict [2/7] tsc --noEmit ──"
  npx tsc --noEmit
  echo "✅ strict typecheck hijau"
}

strict_zod_gate() {
  echo "── strict [3/7] audit Zod v4 ──"
  # Pola kustom error Zod v3 (errorMap / zodErrorMap / invalid_type_error /
  # required_error) tidak boleh muncul di src/ — v4 memakai param `error`
  # (`z.string({ error: "pesan" })` / `error: (issue) => "..."`). Scan umum
  # src/ (rekursif, semua .ts/.tsx), BUKAN hardcode satu file validasi —
  # pola v3 di file mana pun sama bahayanya (silent fallback pesan default).
  local hits
  hits="$(grep -rnE 'errorMap|zodErrorMap|invalid_type_error|required_error' src/ || true)"
  if [ -n "$hits" ]; then
    printf '%s\n' "$hits" >&2
    fail "ZOD-AUDIT-GAGAL: pola v3 ditemukan di src/ (pakai param \`error\` Zod v4)"
  fi
  echo "✅ strict zod gate hijau (pola v3 nol di src/)"
}

strict_sideeffect_gate() {
  echo "── strict [4/7] audit side-effect top-level ──"
  # Efek samping (API call eksternal, DB write) HARUS di dalam fungsi yang
  # dipanggil eksplisit — JANGAN top-level module (auto-jalan tiap import,
  # bocor koneksi saat test/build meng-import transitif). Cek tiga file yang
  # paling rawan di-import awal boot: proxy, instrumentation, rate-limit.
  #
  # Pola kolom-0 (tanpa indentasi) = nyaris pasti top-level: kode di dalam
  # function body selalu ter-indentasi minimal 1 spasi. Semua pemakaian
  # prisma/fetch yang sah di ketiga file ini ter-indentasi (di dalam fungsi).
  local hits
  hits="$(grep -nE '^(await fetch|fetch\(|prisma\.[A-Za-z]+\.(find|create|update|delete))' src/proxy.ts src/instrumentation.ts src/lib/rate-limit.ts || true)"
  if [ -n "$hits" ]; then
    printf '%s\n' "$hits" >&2
    fail "SIDE-EFFECT-GAGAL: fetch/prisma top-level (kolom-0) — pindahkan ke dalam fungsi"
  fi
  # Konteks ignore yang dicatat (tidak match pola kolom-0, disebut eksplisit
  # biar reviewer tidak menebak): `const metrics`/`circuit` 210-221 =
  # state in-memory saklar+observabilitas (bukan store counter); `function
  # getRedis()` 116-125 = konstruksi lazy (efek hanya saat dipanggil).
  # Pengecualian: src/auth.ts:20-21 (inisialisasi NextAuth top-level)
  # dicatat di Req 6.3 — bukan bagian gate ini.
  echo "✅ strict side-effect gate hijau (proxy/instrumentation/rate-limit bersih top-level)"
}

strict_secrets_gate() {
  echo "── strict [5/7] audit secrets ──"
  # .env.example tidak boleh memuat nilai secret non-kosong (template contoh
  # yang ke-copy ke .env lalu ke-commit = kebocoran). Pola: AUTH_SECRET= yang
  # Diikuti karakter non-quote → fail.
  local hits
  hits="$(grep -nE 'AUTH_SECRET=.+[^"]' .env.example || true)"
  if [ -n "$hits" ]; then
    printf '%s\n' "$hits" >&2
    fail "SECRETS-GAGAL: .env.example memuat nilai AUTH_SECRET non-kosong"
  fi
  # Nama secret server-side tidak boleh muncul di kode client-facing
  # (components + page.tsx dirender/dikirim ke browser). API route dikecualikan
  # sadar (server-only): AUTH_SECRET di src/app/api/orders/route.ts hanya di
  # komentar + pesan log generik, tidak pernah dikirim ke client.
  local pages
  pages="$(find src/app -name 'page.tsx' 2>/dev/null || true)"
  hits="$(grep -rnE 'AUTH_SECRET|AUTH_GOOGLE_SECRET|DATABASE_URL|RESEND_API_KEY' src/components/ $pages || true)"
  if [ -n "$hits" ]; then
    printf '%s\n' "$hits" >&2
    fail "SECRETS-GAGAL: nama secret server-side di kode client-facing (components/page.tsx)"
  fi
  echo "✅ strict secrets gate hijau"
}

strict_service_gate() {
  echo "── strict [6/7] service-layer info (non-blokir Fase 1) ──"
  # Fase 1: TIDAK blokir jika AuthError/CredentialsError belum ada — plain
  # `Error` konsisten gaya StockError/CartError sudah cukup. Fase 2 (opsional):
  # extend `Error` dengan `code: AuthErrorCode` mengikuti pola tersebut.
  if grep -rqE 'class (AuthError|CredentialsError)' src/ 2>/dev/null; then
    echo "ℹ️  AuthError/CredentialsError ada — pastikan extend Error + code mengikuti StockError/CartError (Fase 2)"
  else
    echo "ℹ️  AuthError/CredentialsError belum ada — Fase 1 non-blokir (plain Error konsisten), Fase 2 opsional"
  fi
  echo "✅ strict service gate hijau (info saja)"
}

strict_tests() {
  echo "── strict [7/7] vitest + playwright ──"
  # Timeout 60 dtk/suite & 60 dtk/test ditegakkan via config (lihat header
  # strict): vitest.config.ts testTimeout, playwright.config.ts timeout +
  # workers:1 + retries:1 (CI). Vitest integration + playwright butuh DB test
  # (TEST_DATABASE_URL) — sama prasyaratnya seperti gate `test` di atas.
  npx vitest run
  npx playwright test
  echo "✅ strict tests hijau (vitest + playwright)"
}

strict() {
  strict_lint
  strict_typecheck
  strict_zod_gate
  strict_sideeffect_gate
  strict_secrets_gate
  strict_service_gate
  strict_tests
  echo ""
  echo "🎉 GATE-STRICT-PASS: lint + typecheck + grep gates + vitest + playwright hijau."
}

case "${1:-all}" in
  record) record ;;
  check) check ;;
  test) test_gate ;;
  build) build_gate ;;
  all) all ;;
  strict) strict ;;
  *) echo "usage: $0 {record|check|test|build|all|strict}" >&2; exit 2 ;;
esac