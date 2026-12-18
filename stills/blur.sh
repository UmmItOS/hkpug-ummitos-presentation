#!/usr/bin/env bash
# The frosted glass under each slide's text: every picture in assets/, blurred and dimmed, to assets/blur/<name>.jpg.
# build.ts crops the part under a card from it, so the card reads as glass over the same screen. stills.sh runs this last.
set -euo pipefail
DECK=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$DECK/assets/blur"
for f in "$DECK"/assets/*.jpg "$DECK"/assets/*.png; do
  n=$(basename "${f%.*}")
  # Small, since the blur hides the pixels; dimmed so light text on it reads on any screen.
  magick "$f" -resize 640x -blur 0x10 -modulate 55,120 -strip -quality 85 "$DECK/assets/blur/$n.jpg"
done
echo "assets/blur: $(ls "$DECK/assets/blur" | wc -l) pictures"
