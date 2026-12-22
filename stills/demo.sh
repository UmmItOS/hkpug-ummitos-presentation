#!/usr/bin/env bash
# The five minute talk's demo picture: the three screens the demo opens, side by side at 2560x1440, so the slide still tells
# the story if the live demo fails. Cut from the deck's own screenshots; run it again after stills/capture.sh takes new ones.
set -euo pipefail
deck=$(cd "$(dirname "$0")/.." && pwd)
magick \( "$deck/assets/sao-menu.jpg" -crop 430x732+0+60 \) \( "$deck/assets/convert.jpg" -crop 760x1294+900+73 \) \
  \( "$deck/assets/lock-alarm.jpg" -crop 640x1089+960+0 \) +repage -resize 846x1440! -background black -splice 11x0 \
  +append -chop 11x0 -strip -quality 88 "$deck/assets/demo.jpg"
"$deck/stills/blur.sh" | tail -1
