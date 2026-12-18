#!/usr/bin/env bash
# Take the deck's pictures from a real, running UmmItOS: open each surface with the shell's own IPC and grab the screen with
# grim. Run it inside the Hyprland session that runs the shell (qs -c ummitos), ideally on a 2560x1440 screen.
#   stills/capture.sh                 every picture in SHOTS
#   stills/capture.sh name ...        only these
# It moves to an empty workspace, opens one surface at a time, and goes back to your workspace when it ends. It only opens
# and closes surfaces: nothing that locks, suspends, applies a setting or runs a command (so no `lock lock`, no `session`
# tiles, no `displays` buttons), and none that list your files (gallery, notifications, doctor).
# Writes raw PNGs to $RAW (default stills/out, git-ignored, NOT redacted), then redacted 2560x1440 JPEGs in assets/ plus their
# blur (stills/blur.sh). REDACT below paints over what is yours: the desktop's account cards (DeepSeek balance, Claude Code and
# Antigravity usage), the lock screen's user name and the monitor's serial. Look at every JPEG before you publish.
set -euo pipefail

# name             open (ipc target:function[=arg])   close
SHOTS=(
  "desktop          -                        -"
  "fastfetch-kitty  kitty:fastfetch          -"
  "kitty-archinstall kitty:show=archinstall-silent -"
  "kitty-first-boot kitty:show=first-boot    -"
  "lock             lock:preview             lock:preview"
  "cheat-sheet      cheatsheet:toggle        cheatsheet:close"
  "launcher         launcher:apps            launcher:close"
  "dashboard        dashboard:tab=0          dashboard:close"
  "settings-bar     settings:page=5          settings:close"
  "settings-language settings:page=8         settings:close"
  "sao-menu         sao:toggle               sao:close"
  "convert          convert:toggle           convert:close"
  "displays         displays:toggle          displays:close"
)
WAIT=${WAIT:-1.6} # surfaces animate in: wait until they stop

die() { echo "capture: $*" >&2; exit 1; }
DECK=$(cd "$(dirname "$0")/.." && pwd)
RAW=${RAW:-$DECK/stills/out}
for c in qs grim hyprctl magick; do command -v "$c" >/dev/null || die "needs $c"; done
[[ -n ${HYPRLAND_INSTANCE_SIGNATURE:-} ]] || die "run this inside the Hyprland session"
ipc() { local t=${1%%:*} rest=${1#*:} f=${1#*:} a=""; [[ $rest == *=* ]] && { f=${rest%%=*}; a=${rest#*=}; }; qs -c ummitos ipc call "$t" "$f" ${a:+"$a"}; }
ipc_ok() { timeout 5 qs -c ummitos ipc show >/dev/null 2>&1; }
ipc_ok || die "no running shell answers 'qs -c ummitos ipc show'"
# One screen only, and say which.
mon=$(hyprctl monitors -j | python3 -c "import sys,json; m=json.load(sys.stdin); print(m[0]['name'], m[0]['width'], m[0]['height'])")
read -r MON MW MH <<<"$mon"
[[ $MW == 2560 && $MH == 1440 ]] || echo "capture: warning: $MON is ${MW}x${MH}, not 2560x1440" >&2

orig=$(hyprctl activeworkspace -j | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
used=$(hyprctl workspaces -j | python3 -c "import sys,json; print(' '.join(str(w['id']) for w in json.load(sys.stdin)))")
empty=1; while [[ " $used " == *" $empty "* ]]; do empty=$((empty + 1)); done

want=("$@")
wanted() { ((${#want[@]} == 0)) && return 0; local n; for n in "${want[@]}"; do [[ $n == "$1" ]] && return 0; done; return 1; }

open=""
cleanup() {
  [[ -n $open ]] && ipc "$open" 2>/dev/null || true
  hyprctl dispatch "hl.dsp.focus({ workspace = $orig })" >/dev/null
}
trap cleanup EXIT
hyprctl dispatch "hl.dsp.focus({ workspace = $empty })" >/dev/null
sleep 1
mkdir -p "$RAW"

taken=()
for row in "${SHOTS[@]}"; do
  read -r name op cl <<<"$row"
  wanted "$name" || continue
  kpid=""
  if [[ $op == kitty:* ]]; then # a real kitty running the command; this script starts it and stops it by pid
    # Hyprland starts it, so fastfetch sees kitty as its terminal and the window does not inherit this shell's environment
    cmd=${op#kitty:} font=()
    # show=NAME prints stills/text/NAME.txt, in a bigger font so a projector can read it (lines are under 80 columns)
    [[ $cmd == show=* && ! -f $DECK/stills/text/${cmd#show=}.txt ]] && "$DECK/stills/text/make.sh" >/dev/null # derived from your evidence, not committed
    [[ $cmd == show=* ]] && { cmd="cat $DECK/stills/text/${cmd#show=}.txt"; font=(-o "font_size=${SHOW_FONT:-26}"); }
    hyprctl dispatch "hl.dsp.exec_cmd('kitty --class deck-shot ${font[*]} zsh -ic \"$cmd; sleep 120\"')" >/dev/null
    for _ in $(seq 40); do
      kpid=$(hyprctl clients -j | python3 -c "import sys,json; print(next((c['pid'] for c in json.load(sys.stdin) if c['class']=='deck-shot'), ''))")
      [[ -n $kpid ]] && break; sleep 0.25
    done
    [[ -n $kpid ]] || die "kitty did not open"
    sleep "$WAIT"; sleep 1
  elif [[ $op != - ]]; then ipc "$op" >/dev/null; open=$cl; sleep "$WAIT"; fi
  grim -o "$MON" "$RAW/$name.png"
  if [[ -n $kpid ]]; then kill "$kpid" 2>/dev/null || true; wait "$kpid" 2>/dev/null || true; sleep 0.8
  elif [[ $op != - ]]; then ipc "$cl" >/dev/null; open=""; sleep 0.8; fi
  taken+=("$name"); echo "captured $name"
done

# Private parts, in the 2560x1440 frame. fill = repaint from the column just left of the box, row by row (the wallpaper is a
# smooth gradient there); blur = frost the box. Both run on a copy, so $RAW stays untouched.
REDACT=(
  "* fill 2170 740 390 700"      # desktop account cards and the "Activate Linux" mark over them
  "lock blur 1240 1005 80 40"    # user name on the lock screen
  "displays blur 1012 848 140 30" # monitor serial
  "fastfetch-kitty blur 700 86 230 34"  # user @ host
  "fastfetch-kitty blur 1040 812 170 36" # VPN address
  "*kitty* fill 2150 80 380 650"          # the account cards, ghosted through a kitty window
)
redact() { # in.png name -> out.png
  local in=$1 name=$2 out=$RAW/.redacted.png r n k x y w h
  cp "$in" "$out"
  for r in "${REDACT[@]}"; do
    read -r n k x y w h <<<"$r"
    [[ $name == $n ]] || continue
    [[ $n == "*" && ( $name == lock || $name == *kitty* ) ]] && continue
    if [[ $k == fill ]]; then
      magick "$out" \( "$out" -crop 1x"$h"+$((x - 20))+"$y" +repage -scale "${w}x${h}!" -blur 0x6 \) -geometry +"$x"+"$y" -composite "$out"
    else
      magick "$out" \( "$out" -crop "${w}x${h}+${x}+${y}" +repage -blur 0x25 \) -geometry +"$x"+"$y" -composite "$out"
    fi
  done
  echo "$out"
}

for name in "${taken[@]}"; do
  magick "$(redact "$RAW/$name.png" "$name")" -resize 2560x -crop 2560x1440+0+0 +repage -strip -quality 88 "$DECK/assets/$name.jpg"
done
"$DECK/stills/blur.sh"
