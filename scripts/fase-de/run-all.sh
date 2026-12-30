#!/usr/bin/env bash
# Menjalankan seluruh pengujian Fase D dan E, lalu menulis laporan.
# Pemakaian dari root project:
#   bash scripts/fase-de/run-all.sh
# Opsional:
#   RUN_INTEGRATION=1 bash scripts/fase-de/run-all.sh   (butuh database test)
#   RUN_E2E=1 bash scripts/fase-de/run-all.sh           (butuh browser Playwright)
set -uo pipefail

cd "$(dirname "$0")/../.." || exit 1

TS="$(date +%Y%m%d-%H%M%S)"
OUT="artifacts/fase-de/$TS"
mkdir -p "$OUT"
: > "$OUT/status.txt"

log() { echo "$*" | tee -a "$OUT/run.log"; }

log "== Pengujian Fase D dan E =="
log "Waktu mulai: $TS"

# 1. Dependency
if [ ! -d node_modules ]; then
  log "[1] npm ci ..."
  npm ci >>"$OUT/run.log" 2>&1 || { log "GAGAL: npm ci"; exit 1; }
fi
if ! npm ls @vitest/coverage-v8 >/dev/null 2>&1; then
  log "[1] Memasang @vitest/coverage-v8 ..."
  npm install -D @vitest/coverage-v8 >>"$OUT/run.log" 2>&1
fi

# 2. Unit test + cakupan (white box dan unit)
log "[2] Unit test + cakupan ..."
npx vitest run --project unit --coverage \
  --coverage.reporter=text --coverage.reporter=json-summary \
  --reporter=default --reporter=json --outputFile.json="$OUT/unit.json" \
  > "$OUT/unit.txt" 2>&1
echo "unit=$?" >> "$OUT/status.txt"
[ -f coverage/coverage-summary.json ] && cp coverage/coverage-summary.json "$OUT/coverage-summary.json"

# 3. Integrasi (opsional)
if [ "${RUN_INTEGRATION:-0}" = "1" ]; then
  log "[3] Integrasi test ..."
  npx vitest run --project integration \
    --reporter=default --reporter=json --outputFile.json="$OUT/integration.json" \
    > "$OUT/integration.txt" 2>&1
  echo "integration=$?" >> "$OUT/status.txt"
else
  log "[3] Integrasi dilewati (set RUN_INTEGRATION=1 untuk menjalankan)"
  echo "integration=SKIP" >> "$OUT/status.txt"
fi

# 4. E2E (opsional)
if [ "${RUN_E2E:-0}" = "1" ]; then
  log "[4] E2E Playwright ..."
  npx playwright test --reporter=json > "$OUT/e2e.json" 2> "$OUT/e2e.txt"
  echo "e2e=$?" >> "$OUT/status.txt"
else
  log "[4] E2E dilewati (set RUN_E2E=1 untuk menjalankan)"
  echo "e2e=SKIP" >> "$OUT/status.txt"
fi

# 5. Laporan
log "[5] Membuat laporan ..."
node scripts/fase-de/gen-report.mjs "$OUT" | tee -a "$OUT/run.log"

log "Selesai. Laporan: $OUT/LAPORAN-FASE-DE.md"