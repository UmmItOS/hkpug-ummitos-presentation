#!/usr/bin/env bash
# The author's GitHub organisation page, from a full-page screenshot the author took: keep the top 16:9 slice (the header,
# the profile and the start of the README), scale it to 2560x1440, write assets/github.jpg and its blur.
#   stills/github.sh SCREENSHOT_PNG
set -euo pipefail
deck=$(cd "$(dirname "$0")/.." && pwd)
png=${1:?usage: stills/github.sh SCREENSHOT_PNG}
w=$(identify -format %w "$png")
magick "$png" -crop "${w}x$((w * 9 / 16))+0+0" +repage -filter Lanczos -resize 2560x1440! -strip -quality 90 "$deck/assets/github.jpg"
"$deck/stills/blur.sh" | tail -1
