#!/usr/bin/env bash
# Validator Tabel 2 port docs — gate eksklusivitas strategi per branch.
#
# Alasan bisnis: satu branch hanya boleh memakai SATU strategi port (IF/ELSE
# mesin via ./.port-mode). Campuran trailer cherry-pick DAN commit docs:
# tanpa trailer berarti riwayat tidak bisa diaudit ulang per baris Tabel 1,
# sehingga docs-commit-guard wajib fail, bukan sekadar dokumentasi.
#
# Alasan bootstrap order: file ini dibuat dulu sebagai file kerja di
# working-tree (belum di-commit), diuji via vektor /tmp/, baru dipakai gate.
# Pemanggil DILARANG meng-invoke path ini tanpa cek executable dulu:
#   test -x docs/tools/validate-table2.sh || { echo "helper-belum-dibuat"; exit 1; }
# agar gate yang helpernya belum ada fail eksplisit, bukan false-pass.
set -euo pipefail

usage() {
  echo "pakai: $0 --check-exclusivity <cherry-pick|clean-copy> | --check-sha <sha>" >&2
  exit 2
}

# Gate eksklusivitas: hitung DUA arah sekaligus ke satu file log agar reviewer
# bisa verifikasi SKIP sisi lawan tanpa oracle kedua.
check_exclusivity() {
  local mode="$1"
  local docs_count cherry_count

  # Pola grep disamakan dengan kontrol merah /tmp/mixed-sample.txt supaya
  # bukti merah (sampel sintetis campur) membuktikan pola yang sama mampu fail.
  docs_count=$(git log --oneline origin/main...HEAD --grep="^docs: " | wc -l)
  cherry_count=$(git log --oneline origin/main...HEAD --grep="cherry picked from commit" | wc -l)

  # Dua baris: baris 1 = hitungan docs:, baris 2 = hitungan trailer cherry-pick.
  # Alasan dua arah di satu file: satu oracle untuk kedua sisi IF/ELSE.
  {
    echo "$docs_count"
    echo "$cherry_count"
  } > /tmp/exclusivity.log

  case "$mode" in
    cherry-pick)
      # Mode cherry-pick: branch tidak boleh berisi commit docs: tanpa trailer
      # (itu ciri strategi clean-copy). Ada >=1 berarti campur -> fail.
      test "$docs_count" -eq 0
      ;;
    clean-copy)
      # Mode clean-copy: branch tidak boleh berisi trailer cherry-pick.
      # Ada >=1 berarti campur -> fail.
      test "$cherry_count" -eq 0
      ;;
    *)
      echo "mode tidak dikenal: $mode (wajib cherry-pick atau clean-copy)" >&2
      exit 2
      ;;
  esac
}

# Gate per SHA pin: pastikan objek ada, daftar path via diff-tree saja.
# Alasan larangan git show --name-only --pretty=format:: output porcelain
# tidak stabil dan bisa membocorkan body diff ke daftar path; diff-tree
# --name-only hanya mengeluarkan daftar path sehingga bisa di-assert 0 denylist.
check_sha() {
  local sha="$1"

  # Objek commit harus ada dulu sebelum diinspeksi.
  git cat-file -e "$sha" || { echo "tolak: $sha tidak ada di object store"; exit 1; }

  # Daftar path yang disentuh SHA ini (satu path per baris, unik, terurut).
  git diff-tree --no-commit-id --name-only -r "$sha" | sort -u

  # Klasifikasi cherry-pick HANYA via trailer eksak di baris akhir body,
  # bukan via subject/grep longgar yang mudah false-positive.
  if git log -1 --format=%B "$sha" | grep -Eq "\(cherry picked from commit [0-9a-f]{40}\)$"; then
    echo "klasifikasi: $sha = cherry-pick (trailer eksak cocok)"
  else
    echo "klasifikasi: $sha = bukan-cherry-pick (tanpa trailer eksak)"
  fi
}

test $# -ge 1 || usage
case "${1:-}" in
  --check-exclusivity)
    test $# -eq 2 || usage
    case "${2:-}" in
      cherry-pick|clean-copy) check_exclusivity "$2" ;;
      *) usage ;;
    esac
    ;;
  --check-sha)
    test $# -eq 2 || usage
    check_sha "$2"
    ;;
  *)
    usage
    ;;
esac
