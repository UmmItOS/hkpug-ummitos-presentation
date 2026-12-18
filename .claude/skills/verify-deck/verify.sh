#!/usr/bin/env bash
# Checks and renders the built deck. Usage: verify.sh doctor | verify.sh run [OUT_DIR]
set -euo pipefail
repo=$(cd "$(dirname "$0")/../../.." && pwd)
deck=$repo/ummitos-how-it-works.pptx
ummitos=${UMMITOS_REPO:-$repo/../UmmItOS}

doctor() {
  local bad=0
  for t in bun soffice pdftoppm pdffonts magick xmllint unzip git; do
    command -v "$t" >/dev/null || { echo "missing tool: $t"; bad=1; }
  done
  rev=$(grep -o '^export const REV = "[0-9a-f]*"' "$repo/slides.ts" | grep -o '[0-9a-f]\{7,\}')
  git -C "$ummitos" cat-file -e "$rev^{commit}" 2>/dev/null || { echo "REV $rev from slides.ts not found in $ummitos (set UMMITOS_REPO)"; bad=1; }
  [ -d "$repo/node_modules" ] || { echo "no node_modules: run bun install"; bad=1; }
  if [ -f "$deck" ]; then
    for f in "$repo/build.ts" "$repo/lib.ts" "$repo/slides.ts" "$repo/package.json"; do
      [ "$deck" -nt "$f" ] || { echo "deck is older than ${f##*/}: run bun run build"; bad=1; }
    done
  else echo "no deck: run bun run build"; bad=1; fi
  [ -e "$repo/.~lock.ummitos-how-it-works.pptx#" ] && echo "warning: the deck is open in LibreOffice; a rebuild overwrites it under the user"
  [ $bad = 0 ] && echo "doctor: ok"
  return $bad
}

run() {
  local out=${1:-$repo/.verify/$(date +%Y%m%d-%H%M%S)} want
  want=$(cd "$repo" && bun -e 'import { slides } from "./slides.ts"; console.log(slides.length)')
  mkdir -p "$out" && cp "$deck" "$out/deck.pptx" && cd "$out"
  rm -rf x && mkdir x && unzip -q deck.pptx -d x
  python3 -I -c 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None' deck.pptx
  find x \( -name '*.xml' -o -name '*.rels' \) -exec xmllint --noout {} +
  local slides fonts
  slides=$(find x/ppt/slides -maxdepth 1 -name 'slide*.xml' | wc -l); fonts=$(find x/ppt -path '*/fonts/*.fntdata' | wc -l)
  echo "slides: $slides  embedded fonts: $fonts"
  if [ "$slides" != "$want" ] || [ "$fonts" != 3 ]; then echo "FAIL: expected $want slides and 3 fonts"; return 1; fi
  grep -q 'embedTrueTypeFonts="1"' x/ppt/presentation.xml || { echo "FAIL: embedTrueTypeFonts not set"; return 1; }
  shopt -s nullglob
  for f in x/ppt/media/*.mp4 x/ppt/media/*.wav; do
    ffprobe -v error -show_entries format=duration -of csv=p=0 "$f" | sed "s|^|${f##*/} |"
  done > media.txt
  shopt -u nullglob
  if [ -s media.txt ]; then cat media.txt; else echo "media: none"; fi
  if grep -rlE '/home/|/tmp/|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}' x --include='*.xml'; then
    echo "FAIL: path or email in the deck XML (files above)"; return 1; fi
  # Fallback-only fonts, so any Inter or JetBrains Mono in the PDF came from the deck itself.
  mkdir -p fc && printf '<?xml version="1.0"?>\n<fontconfig><dir>/usr/share/fonts/liberation</dir><cachedir>%s/fc/cache</cachedir></fontconfig>\n' "$out" > fc/fonts.conf
  FONTCONFIG_FILE=$out/fc/fonts.conf timeout 300 soffice -env:UserInstallation="file://$out/profile" \
    --headless --convert-to pdf deck.pptx >soffice.log 2>&1
  pdffonts deck.pdf | tee fonts.txt
  if ! grep -q Inter fonts.txt || ! grep -q JetBrainsMono fonts.txt; then echo "FAIL: embedded fonts were not used"; return 1; fi
  pdftoppm -r 60 -png deck.pdf slide
  magick montage slide-*.png -tile 4x -geometry +4+4 -background '#222' sheet.png
  rm -rf x profile fc
  echo "evidence: $out (deck.pdf, slide-*.png, sheet.png, fonts.txt, media.txt)"
}

case ${1:-} in doctor) doctor ;; run) shift; run "$@" ;; *) echo "usage: $0 doctor | run [OUT_DIR]"; exit 2 ;; esac
