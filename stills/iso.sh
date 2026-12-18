#!/usr/bin/env bash
# The live ISO's desktop as UmmItOS's own iso-test saw it in QEMU: take its newest live-desktop.png, scale 1280x800 to 2560 wide,
# keep the top 1440 rows, write assets/live-iso.jpg and its blur.
#   stills/iso.sh [LIVE_DESKTOP_PNG]   default: newest iso-test-*/live-desktop.png in $UMMITOS/iso/out
set -euo pipefail
deck=$(cd "$(dirname "$0")/.." && pwd)
png=${1:-$(ls "${UMMITOS:-$HOME/UmmItOS}"/iso/out/iso-test-*/live-desktop.png | sort | tail -1)}
magick "$png" -resize 2560x -crop 2560x1440+0+0 +repage -strip -quality 88 "$deck/assets/live-iso.jpg"
"$deck/stills/blur.sh"
