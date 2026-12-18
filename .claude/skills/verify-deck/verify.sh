#!/usr/bin/env bash
# Checks and renders the built deck. Usage: verify.sh doctor | verify.sh run [OUT_DIR]
set -euo pipefail
repo=$(cd "$(dirname "$0")/../../.." && pwd)
deck=$repo/ummitos-how-it-works.pptx
root=${UMMITOS_ROOT:-$repo/..}

doctor() {
  local bad=0
  for t in bun soffice pdftoppm pdffonts magick ffprobe xmllint unzip git; do
    command -v "$t" >/dev/null || { echo "missing tool: $t"; bad=1; }
  done
  for r in UmmItOS Video; do
    rev=$(grep -o "$r: \"[0-9a-f]*\"" "$repo/build.js" | grep -o '[0-9a-f]\{7,\}')
    git -C "$root/$r" cat-file -e "$rev^{commit}" 2>/dev/null || { echo "pinned $r commit $rev not found in $root/$r"; bad=1; }
  done
  [ -d "$repo/node_modules" ] || { echo "no node_modules: run bun install"; bad=1; }
  [ -f "$repo/media/film.mp4" ] || { echo "no media/: run bun run media"; bad=1; }
  if [ -f "$deck" ]; then
    for f in "$repo/build.js" "$repo/package.json"; do
      [ "$deck" -nt "$f" ] || { echo "deck is older than ${f##*/}: run bun run build"; bad=1; }
    done
  else echo "no deck: run bun run build"; bad=1; fi
  [ -e "$repo/.~lock.ummitos-how-it-works.pptx#" ] && echo "warning: the deck is open in LibreOffice; a rebuild overwrites it under the user"
  [ $bad = 0 ] && echo "doctor: ok"
  return $bad
}

run() {
  local out=${1:-$repo/.verify/$(date +%Y%m%d-%H%M%S)}
  mkdir -p "$out" && cp "$deck" "$out/deck.pptx" && cd "$out"
  rm -rf x && mkdir x && unzip -q deck.pptx -d x
  python3 -I -c 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None' deck.pptx
  find x \( -name '*.xml' -o -name '*.rels' \) -exec xmllint --noout {} +
  local slides fonts
  slides=$(find x/ppt/slides -maxdepth 1 -name 'slide*.xml' | wc -l); fonts=$(find x/ppt -path '*/fonts/*.fntdata' | wc -l)
  echo "slides: $slides  embedded fonts: $fonts"
  if [ "$slides" != 15 ] || [ "$fonts" != 3 ]; then echo "FAIL: expected 15 slides and 3 fonts"; return 1; fi
  grep -q 'embedTrueTypeFonts="1"' x/ppt/presentation.xml || { echo "FAIL: embedTrueTypeFonts not set"; return 1; }
  for f in x/ppt/media/*.mp4 x/ppt/media/*.wav; do
    ffprobe -v error -show_entries format=duration -of csv=p=0 "$f" | sed "s|^|${f##*/} |"
  done > media.txt
  cat media.txt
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
