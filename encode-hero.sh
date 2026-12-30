#!/usr/bin/env bash
# Encode semua master di hero-master/ ke public/hero/.
# Tiap master menghasilkan 4 file:
#   <nama>.mp4 / <nama>.webm       -> desktop, lebar 1280px
#   <nama>-m.mp4 / <nama>-m.webm   -> mobile, lebar 720px
# Pemakaian: ./encode-hero.sh [folder_master]   (default: hero-master)
# Butuh ffmpeg dengan libx264 dan libvpx-vp9.
set -euo pipefail

SRC_DIR="${1:-hero-master}"
OUT_DIR="public/hero"
mkdir -p "$OUT_DIR"

shopt -s nullglob
masters=("$SRC_DIR"/*.mp4)
if [ ${#masters[@]} -eq 0 ]; then
  echo "Tidak ada file .mp4 di $SRC_DIR"
  exit 1
fi

for input in "${masters[@]}"; do
  name=$(basename "$input" .mp4)
  echo "==> $name (desktop)"
  # -an: buang audio. Video hero selalu muted, dan ini memangkas ukuran.
  ffmpeg -y -loglevel error -i "$input" -an -vf "scale=1280:-2" \
    -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p \
    -movflags +faststart "$OUT_DIR/$name.mp4"
  ffmpeg -y -loglevel error -i "$input" -an -vf "scale=1280:-2" \
    -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 \
    "$OUT_DIR/$name.webm"

  echo "==> $name (mobile)"
  ffmpeg -y -loglevel error -i "$input" -an -vf "scale=720:-2" \
    -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p \
    -movflags +faststart "$OUT_DIR/$name-m.mp4"
  ffmpeg -y -loglevel error -i "$input" -an -vf "scale=720:-2" \
    -c:v libvpx-vp9 -crf 40 -b:v 0 -row-mt 1 \
    "$OUT_DIR/$name-m.webm"
done

echo
ls -lh "$OUT_DIR"
