#!/usr/bin/env bash
# QR codes on one 2560x1440 picture, over a blur of the desktop: assets/$OUT.jpg (default links) and its blur.
#   stills/qr.sh [URL LABEL]...      default: https://lamkin.me lamkin.me; NOTE=text is written small under the last label
#                                   (default: ummit.dev is the same site, a CNAME). OUT=name picks the file.
#   OUT=slido NOTE='or slido.com #1438 610' stills/qr.sh https://app.sli.do/event/ID 'Ask a question'
#   OUT=repo NOTE= stills/qr.sh https://github.com/UmmItOS/UmmItOS 'Get UmmItOS'
# The QR codes come from the qrcode package, pinned, fetched by bunx into a temporary folder (nothing enters this repo).
set -euo pipefail
deck=$(cd "$(dirname "$0")/.." && pwd)
args=("$@"); ((${#args[@]})) || args=(https://lamkin.me lamkin.me)
note=${NOTE-ummit.dev is the same site, a CNAME}; out=${OUT:-links}
((${#args[@]} % 2 == 0)) || { echo "qr: give URL LABEL pairs" >&2; exit 2; }
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
font=$(fc-match "sans:bold" file | sed 's/^:file=//')
n=$((${#args[@]} / 2)); cardw=840; gap=280
x=$(((2560 - n * cardw - (n - 1) * gap) / 2))
cmd=(magick "$deck/assets/desktop.jpg" -blur 0x40 -modulate 45)
for ((i = 0; i < n; i++)); do
  url=${args[2 * i]}; label=${args[2 * i + 1]}
  (cd "$work" && bunx qrcode@1.5.4 -o "qr$i.png" -w 760 -q 2 -d 000000FF -l FFFFFFFF "$url" </dev/null >/dev/null)
  magick -size "${cardw}x1260" xc:none -fill white -draw "roundrectangle 0,0 $((cardw - 1)),$((cardw - 1)) 48,48" \
    "$work/qr$i.png" -geometry +40+40 -composite -font "$font" -pointsize 100 -fill white -gravity south -annotate +0+"$([[ -n $note ]] && echo 150 || echo 30)" "$label" \
    ${note:+-pointsize 54 -fill "#c9c3e6" -annotate +0+40 "$note"} "$work/card$i.png"
  cmd+=("$work/card$i.png" -geometry "+$((x + i * (cardw + gap)))+90" -composite)
done
"${cmd[@]}" -strip -quality 90 "$deck/assets/$out.jpg"
"$deck/stills/blur.sh" | tail -1
