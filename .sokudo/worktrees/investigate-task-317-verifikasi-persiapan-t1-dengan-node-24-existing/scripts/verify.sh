#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────
# Gerbang verifikasi tiap fix (TASK-046 / Requirements 21.1–21.3).
#
# Menjalankan LIMA gerbang berurutan dan menyimpan tiap output sebagai
# FILE LOG di logs/verify-<timestamp>/ — klaim "sudah jalan/aman" TANPA
# file log ini ditolak (`unverified`, fail-closed).
#
#   1. npm run lint
#   2. npx tsc --noEmit
#   3. TEST_DATABASE_URL=<db-test> npx vitest run
#      (guard tests/setup-env.ts menolak DB non-test; truncate hanya DB test)
#   4. npx playwright test
#      (project `webhook` untuk tiket webhook/signature/gross/status +
#      project `chromium` skenario buyer register→login→cart→checkout→review)
#   5. Audit Zod v4: grep errorMap / required_error|invalid_type_error
#      harus NOL (v4 memakai param `error`), + review `message:` di validasi
#
# Gagal di gerbang mana pun → script exit non-zero, tiket BELUM selesai.
# Prasyarat lokal: DB test jalan (lihat README §Testing — database
# `fhreiz_test` di port 5433) dan browser Playwright ter-install
# (`npx playwright install chromium`).
# ─────────────────────────────────────────────────────────────────────────
set -euo pipefail

LOGDIR="logs/verify-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$LOGDIR"
echo "Gerbang verifikasi → log di $LOGDIR/"

# DB test: TEST_DATABASE_URL menang; fallback ke URL docker lokal README.
export TEST_DATABASE_URL="${TEST_DATABASE_URL:-postgres://postgres:postgres@127.0.0.1:5433/fhreiz_test}"

echo "[1/5] lint…"
npm run lint 2>&1 | tee "$LOGDIR/01-lint.log"

echo "[2/5] tsc --noEmit…"
npx tsc --noEmit 2>&1 | tee "$LOGDIR/02-tsc.log"

echo "[3/5] vitest (TEST_DATABASE_URL mengarah ke DB test)…"
npx vitest run 2>&1 | tee "$LOGDIR/03-vitest.log"

echo "[4/5] playwright (webhook + buyer)…"
npx playwright test 2>&1 | tee "$LOGDIR/04-playwright.log"

echo "[5/5] audit Zod v4…"
{
  echo "── grep errorMap (harus NOL) ──"
  if grep -rn "errorMap" src/; then
    echo "ZOD-AUDIT-GAGAL: pola v3 'errorMap' ditemukan"
    exit 1
  else
    echo "bersih: errorMap nol"
  fi
  echo "── grep required_error|invalid_type_error (harus NOL) ──"
  if grep -rn "required_error\|invalid_type_error" src/; then
    echo "ZOD-AUDIT-GAGAL: pola v3 ditemukan"
    exit 1
  else
    echo "bersih: pola v3 nol"
  fi
  echo "── review message: di validasi ──"
  grep -rn "message:" src/lib/validation.ts || echo "catatan: tidak ada 'message:' di validation.ts"
} 2>&1 | tee "$LOGDIR/05-zod-audit.log"

echo "[6/6] audit Prisma adapter singleton (anti-regresi 24 Jul)…"
{
  echo "── grep 'const adapter = new PrismaPg' (harus NOL di src/lib/prisma.ts) ──"
  if grep -rn "const adapter = new PrismaPg" src/lib/prisma.ts; then
    echo "PRISMA-AUDIT-GAGAL: const adapter = new PrismaPg(...) sebelum ?? ditemukan — harus new PrismaPg di dalam ??"
    exit 1
  else
    echo "bersih: const adapter nol di src/lib/prisma.ts"
  fi
  echo "── verifikasi pola kanonik src/lib/prisma.ts ──"
  if ! grep -q "??" src/lib/prisma.ts || ! grep -q "new PrismaPg" src/lib/prisma.ts || ! grep -q "new PrismaClient" src/lib/prisma.ts; then
    echo "PRISMA-AUDIT-GAGAL: src/lib/prisma.ts harus pakai ?? dengan new PrismaPg & new PrismaClient di dalamnya"
    exit 1
  fi
  echo "bersih: pola ?? + new PrismaPg + new PrismaClient ada"
  echo "── verifikasi prisma_adapter_failed log ──"
  if ! grep -q "prisma_adapter_failed" src/lib/prisma.ts; then
    echo "PRISMA-AUDIT-GAGAL: src/lib/prisma.ts harus log code prisma_adapter_failed saat konstruktor gagal"
    exit 1
  fi
  echo "bersih: prisma_adapter_failed ada"
  echo "── verifikasi prisma.config.ts sibling package.json ──"
  if [ ! -f "prisma.config.ts" ]; then
    echo "PRISMA-AUDIT-GAGAL: prisma.config.ts tidak ada di root (sibling package.json)"
    exit 1
  fi
  if ! grep -q "DATABASE_URL" prisma.config.ts; then
    echo "PRISMA-AUDIT-GAGAL: prisma.config.ts harus referensi DATABASE_URL"
    exit 1
  fi
  echo "bersih: prisma.config.ts ada & referensi DATABASE_URL"
  echo "── verifikasi schema.prisma tanpa field url ──"
  if grep -q '^\s*url\s*=' prisma/schema.prisma; then
    echo "PRISMA-AUDIT-GAGAL: prisma/schema.prisma tidak boleh punya field url (Prisma 7: pindah ke prisma.config.ts)"
    exit 1
  fi
  echo "bersih: schema.prisma tanpa url"
  echo "── verifikasi validateEnv tolak prisma+postgres:// ──"
  if ! grep -q "prisma+postgres" src/lib/env.ts; then
    echo "PRISMA-AUDIT-GAGAL: src/lib/env.ts harus tolak skema prisma+postgres://"
    exit 1
  fi
  echo "bersih: validateEnv tolak prisma+postgres://"
  echo "── verifikasi next.config.ts serverExternalPackages ──"
  if ! grep -q "serverExternalPackages" next.config.ts || ! grep -q "@prisma/client" next.config.ts || ! grep -q '"pg"' next.config.ts; then
    echo "PRISMA-AUDIT-GAGAL: next.config.ts harus punya serverExternalPackages: [\"@prisma/client\",\"pg\"]"
    exit 1
  fi
  echo "bersih: next.config.ts serverExternalPackages ok"
} 2>&1 | tee "$LOGDIR/06-prisma-audit.log"

echo "SEMUA GERBANG LOLOS — lampirkan file di $LOGDIR/ ke tiket."
