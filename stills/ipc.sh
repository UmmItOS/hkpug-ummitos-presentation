#!/usr/bin/env bash
# The testing slide's terminal: the commands as you would type them, drawn at 2560x1440 to assets/ipc.jpg, and its blur.
# The two replies come from the running shell. Those calls only read; the ones that open a screen are drawn, not run.
set -euo pipefail
deck=$(cd "$(dirname "$0")/.." && pwd)
ipc() { qs -c ummitos ipc call "$@" 2>&1; }
rows=(
  "# list every target and function"
  "$ qs -c ummitos ipc show"
  "# open a screen, no key pressed"
  "$ qs -c ummitos ipc call sao toggle"
  "$ qs -c ummitos ipc call launcher apps"
  "$ qs -c ummitos ipc call settings page 2"
  "$ qs -c ummitos ipc call fps set 1"
  "# ask the shell a question"
  "$ qs -c ummitos ipc call lock isLocked"
  "$(ipc lock isLocked)"
  "$ qs -c ummitos ipc call sao nosuch"
  "$(ipc sao nosuch)"
)
draw=() y=150
for r in "${rows[@]}"; do
  case $r in "#"*) c="#A9A9C0" ;; "$"*) c="#E8E8F0" ;; *) c="#6BDF9A" ;; esac
  draw+=(-fill "$c" -annotate "+130+$y" "$r")
  y=$((y + 108))
done
magick -size 2560x1440 xc:"#12101F" -font "$deck/fonts/JetBrainsMono-Regular.ttf" -pointsize 88 "${draw[@]}" -strip -quality 90 "$deck/assets/ipc.jpg"
"$deck/stills/blur.sh" | tail -1
