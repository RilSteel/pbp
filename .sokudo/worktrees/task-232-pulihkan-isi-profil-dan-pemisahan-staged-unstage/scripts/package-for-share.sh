#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────
# package-for-share.sh — buat archive .zip berisi source project AMAN untuk
# di-share (mis. dikirim ke pedagang/.zip ke orang lain).
#
# WAJIB dipakai — bukan `zip -r` manual — karena `.gitignore` TIDAK berlaku
# untuk perintah `zip`: file `.env` (berisi secret) sudah bocor DUA KALI
# lewat arsip manual (lihat AGENTS.md & git history), padahal `.env`
# memang ter-ignore oleh git.
#
# Cara kerja: arsip dibangun HANYA dari daftar file git (tracked + untracked
# non-ignored) lewat `-@`, jadi file seperti `.env`, `.next/`, `node_modules/`
# MUSTAHIL ikut — tanpa perlu menghafal daftar exclusion. Di ujung ada
# verifikasi otomatis: kalau ada `.env`/kunci secret yang lolos, arsip
# langsung dihapus & skrip keluar dengan error.
# ─────────────────────────────────────────────────────────────────────────

set -euo pipefail

# ── Config ───────────────────────────────────────────────────────────────
# Nama output: bisa dikirim sebagai argumen pertama (tanpa/ dengan .zip).
# Arsip ditaruh DI LUAR folder project (parent dir) supaya arsipnya sendiri
# tidak ikut ter-zip.
OUT_NAME="${1:-fragrance-sandbox-src}"
[[ "$OUT_NAME" != *.zip ]] && OUT_NAME="${OUT_NAME}.zip"

# Sensitive ARTIFACT yang tidak boleh ada di dalam arsip (belt-and-suspenders;
# daftar file dari git sudah menjamin .env & folder build tidak ter-include).
# Catatan: pengecekan `.env` ditangani khusus di bawah menyusul, karena
# `.env.example` (template aman) HARUS tetap boleh ikut. `PASSWORD`/nama env
# lain sengaja TIDAK dicek per nama — nama route seperti `reset-password`
# adalah file yang sah.
FORBIDDEN_PATTERNS=(
  '\.pem$'
  '(^|/)\.git(/|$)'
  '(^|/)node_modules(/|$)'
  '(^|/)\.next(/|$)'
  '(^|/)\.vercel(/|$)'
)

cd "$(dirname "$0")/.."
ROOT="$(pwd)"

# Pastikan ini repo git — script bergantung pada daftar file dari git.
git rev-parse --is-inside-work-tree > /dev/null 2>&1 || {
  echo "ERROR: bukan repo git. Script ini butuh git untuk daftar file aman." >&2
  exit 1
}

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Daftar file: (1) tracked di git, (2) untracked TAPI tidak di-ignore git
# (mis. file baru yang belum di-commit — tetap boleh ikut, selama tidak
# di-ignore). Output git -z berupa NUL-separated → konversi ke newline
# karena `zip -@` membaca satu path per baris.
{
  git ls-files -z
  git ls-files -z --others --exclude-standard
} | tr '\0' '\n' | sort -u > "$TMP/files.txt"

FILE_COUNT="$(wc -l < "$TMP/files.txt")"
if [ "$FILE_COUNT" -eq 0 ]; then
  echo "ERROR: tidak ada file untuk diarsipkan." >&2
  exit 1
fi

# ── Bangun arsip ─────────────────────────────────────────────────────────
DEST="$(dirname "$ROOT")/${OUT_NAME}"
echo "→ Membuat ${DEST}"
(cd "$ROOT" && zip -q -r -@ "$DEST" < "$TMP/files.txt")

# ── Verifikasi (belt-and-suspenders) ────────────────────────────────────
# 1. `.env` apa pun TIDAK boleh ada di arsip — KECUALI `.env.example`
#    (template kosong tanpa secret, memang aman).
SENSITIVE_HIT="$(unzip -l "$DEST" 2>/dev/null | grep -iE '(^|/)\.env' | grep -viE '\.env\.example' || true)"
if [ -n "$SENSITIVE_HIT" ]; then
  echo "ERROR: file env/secret terdeteksi di arsip — arsip dihapus." >&2
  rm -f "$DEST"
  exit 1
fi

# 2. Pengecekan pola generik lain (folder build, kunci, dsb).
for pat in "${FORBIDDEN_PATTERNS[@]}"; do
  if unzip -l "$DEST" 2>/dev/null | grep -iE "$pat" > /dev/null; then
    echo "ERROR: pola sensitif '$pat' ditemukan di arsip — arsip dihapus." >&2
    rm -f "$DEST"
    exit 1
  fi
done

SIZE="$(du -h "$DEST" | cut -f1)"
echo "✓ Selesai: ${DEST}  (${FILE_COUNT} file, ${SIZE})"
echo "  Catatan: arsip memakai daftar file git — file yang di-ignore git"
echo "  (termasuk .env) tidak mungkin ikut. Tetap periksa sekali lagi sebelum share."
