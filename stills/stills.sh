#!/usr/bin/env bash
# Draw the deck's pictures with the UmmItOS film's own code (Remotion, in the Video repo), with every wallpaper slot
# holding UmmItOS.png and every pointer image transparent, then write assets/<name>.jpg: 2560 wide, cropped, quality 88.
#   stills/stills.sh                      make every picture in STILLS below
#   stills/stills.sh name=scene:beat ...  only render these moments, full frame, to PNGs in $OUT (default stills/out)
# Env: VIDEO  the Video repo (default: ../Video beside this repo), with its node_modules and its generated assets
#             (python3 scripts/assets.py)
#      BROWSER  a Chrome headless shell, e.g. Remotion's (npx remotion browser ensure, in the Video repo)
set -euo pipefail

# name             moment               crop x,y,w,h in the 2560x1600 frame (the film's 1680x1050 screen, scaled to 2560 wide)
# Every picture is 2560x1440, a 16:9 screen like the one UmmItOS runs on: the top 1440 rows, so the bar stays and the bottom
# tenth of the film's 16:10 screen (empty desktop, the watermark) is left out. A moment is a film scene:beat, or a
# stills/surfaces/<Name>.tsx drawn over a film moment (Name starts upper case).
STILLS=(
  "desktop            timecode:4.4         0,0,2560,1440"
  "fastfetch-kitty    FastfetchStill:0     0,0,2560,1440"
  "lock-screen        lock:4               0,0,2560,1440"
  "setup-run          SetupRun:0           0,0,2560,1440"
  "install-menu       InstallMenu:0        0,0,2560,1440"
  "cheat-sheet        CheatSheet:0         0,0,2560,1440"
  "packages-missing   attend:8             0,0,2560,1440"
  "dashboard          dash:3.5             0,0,2560,1440"
  "accent             accent:2             0,0,2560,1440"
  "settings-cantonese settings:14          0,0,2560,1440"
  "sao-menu           sao:6.5              0,0,2560,1440"
  "convert            Convert:0            0,0,2560,1440"
  "displays           displays:4.5         0,0,2560,1440"
  "displays-chooser   displays:6.5         0,0,2560,1440"
  "nested-test      NestedTest:0         0,0,2560,1440"
  "lint-block       LintBlock:0          0,0,2560,1440"
  "timecode           timecode:1           0,0,2560,1440"
  "docs-site          web:6                0,0,2560,1440"
)

die() { echo "stills: $*" >&2; exit 1; }
DECK=$(cd "$(dirname "$0")/.." && pwd)
want=${VIDEO:-$DECK/../Video}
VIDEO=$(cd "$want" 2>/dev/null && pwd) || die "no Video repo at $want: set VIDEO"
[[ -n ${BROWSER:-} && -x $BROWSER ]] || die "set BROWSER to a Chrome headless shell (Remotion's: npx remotion browser ensure)"
[[ -d $VIDEO/node_modules/@remotion/renderer ]] || die "$VIDEO has no node_modules: run bun install there, or set VIDEO"
[[ -d $VIDEO/public/local && -f $VIDEO/src/film/local.json && -f $VIDEO/src/film/fastfetch.json ]] ||
  die "$VIDEO lacks its generated assets: run python3 scripts/assets.py there"
command -v magick >/dev/null || die "needs ImageMagick (magick)"

# The public dir the film reads, as real copies (Remotion does not serve symlinks inside it).
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
PUBLIC=$TMP/public RAW=$TMP/raw
mkdir -p "$PUBLIC" "$RAW"
cp -rL "$VIDEO/public/local" "$VIDEO/public/sfx" "$VIDEO/public/web" "$PUBLIC/"
WALLS=$VIDEO/public/local/walls
for w in "$PUBLIC"/local/walls/*.jpg; do
  case $w in *-blur.jpg) cp "$WALLS/UmmItOS-blur.jpg" "$w" ;; *) cp "$WALLS/UmmItOS.jpg" "$w" ;; esac
done
# the wallpaper picker's cards, too
logo=$(node -p "require('$VIDEO/src/film/local.json').pick.indexOf('UmmItOS')")
((logo >= 0)) || die "UmmItOS is not among the film's wallpapers (src/film/local.json pick)"
for p in "$PUBLIC"/local/pick/*.jpg; do cp "$VIDEO/public/local/pick/$logo.jpg" "$p"; done
for c in "$PUBLIC"/local/cursor-*.png; do magick -size 1x1 xc:none "PNG32:$c"; done
export VIDEO PUBLIC BROWSER
SCALE=2 # twice the film's 1680x1050 screen, then down to 2560 wide: sharper than rendering at 2560

if (($#)); then
  OUT=${OUT:-$DECK/stills/out}
  mkdir -p "$OUT"
  node "$DECK/stills/render.mjs" "$OUT" "$SCALE" "$@"
  echo "PNGs in $OUT"
  exit
fi

moments=()
for row in "${STILLS[@]}"; do read -r name moment _ <<<"$row"; moments+=("$name=$moment"); done
node "$DECK/stills/render.mjs" "$RAW" "$SCALE" "${moments[@]}"
for row in "${STILLS[@]}"; do
  read -r name _ crop <<<"$row"
  geom=()
  if [[ $crop != full ]]; then IFS=, read -r x y w h <<<"$crop"; geom=(-crop "${w}x${h}+${x}+${y}" +repage); fi
  magick "$RAW/$name.png" -resize 2560x "${geom[@]}" -strip -quality 88 "$DECK/assets/$name.jpg"
  echo "assets/$name.jpg $(magick identify -format %wx%h "$DECK/assets/$name.jpg")"
done

"$DECK/stills/blur.sh"
