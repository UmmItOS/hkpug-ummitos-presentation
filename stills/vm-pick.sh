#!/usr/bin/env bash
# Turn one frame from stills/vm-shots.sh into a deck picture: the VM screen is 1280x800 and its text sits in the top rows, so keep
# the top 1280x720 and double it (no smoothing, the console font stays crisp) to 2560x1440. Then rebuild the blur.
#   stills/vm-pick.sh NAME FRAME [Y]  Y = first row kept (default 0); for example stills/vm-pick.sh vm-archinstall install-end 40
set -euo pipefail
deck=$(cd "$(dirname "$0")/.." && pwd)
[[ $# == 2 || $# == 3 ]] || { sed -n '2,5p' "$0" >&2; exit 2; }
frame=$deck/stills/out/vm/$2.ppm
[[ -f $frame ]] || { echo "vm-pick: no frame $frame" >&2; exit 1; }
magick "$frame" -crop 1280x720+0+${3:-0} +repage -filter point -resize 200% -strip -quality 90 "$deck/assets/$1.jpg"
"$deck/stills/blur.sh" | tail -1
