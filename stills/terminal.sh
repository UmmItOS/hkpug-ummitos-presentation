#!/usr/bin/env bash
# The terminals on the install and testing slides, drawn at 2560x1440 to assets/<name>.jpg, and their blur.
# Nothing here installs or opens anything. The replies in ipc.jpg come from the running shell; those two calls only read.
# The lines in vm-tests.jpg are cut from two real reports of 2026-12-21, UmmItOS e5379aa (iso/out/, git-ignored there).
# The questions are from install/archinstall/ (shortened) and the checklist from lib/install-flow.sh, UmmItOS 51fd758.
set -euo pipefail
deck=$(cd "$(dirname "$0")/.." && pwd)
raw=https://raw.githubusercontent.com/UmmItOS/UmmItOS/HEAD
ipc() { qs -c ummitos ipc call "$@" 2>&1; }

# terminal NAME ROW...: comments are grey, commands white and wrapped as a terminal does, everything else green.
terminal() {
  local name=$1 draw=() y=150 r c line
  shift
  for r in "$@"; do
    case $r in "#"*) c="#A9A9C0" ;; "$"*) c="#E8E8F0" ;; *) c="#6BDF9A" ;; esac
    while IFS= read -r line; do
      line=${line/#  /$'\u00a0\u00a0'} # magick drops leading plain spaces
      draw+=(-fill "$c" -annotate "+130+$y" "$line")
      y=$((y + 108))
    done < <(fold -w 45 <<< "$r")
  done
  magick -size 2560x1440 xc:"#12101F" -font "$deck/fonts/JetBrainsMono-Regular.ttf" -pointsize 88 "${draw[@]}" -strip -quality 90 "$deck/assets/$name.jpg"
}

terminal install-iso \
  "$ bash <(curl -fsSL $raw/install/archinstall/install.sh)" \
  "How should the disk be set up?" \
  "  1) Standard  2) Full encryption" \
  "Choose 1 or 2: 1" \
  "Disk to wipe (for example /dev/sda): /dev/vda" \
  "Type the disk name again to go on: /dev/vda" \
  "Username [ummitos]: ummitos" \
  "Password:" \
  "Password again:" \
  "# no more questions: archinstall --silent"

terminal install-arch \
  "$ bash <(curl -fsSL $raw/setup.sh)" \
  "# a few yes or no questions, then a checklist" \
  "What should be installed?" \
  "❯ [✓] Main packages" \
  "  [✓] GPU packages" \
  "  [ ] Laptop packages    Not a laptop" \
  "  [✓] SF Pro font" \
  "  [✓] oh-my-zsh" \
  "  [✓] Dotfiles" \
  "  [✓] Login screen"

terminal ipc \
  "# list every target and function" \
  "$ qs -c ummitos ipc show" \
  "# open a screen, no key pressed" \
  "$ qs -c ummitos ipc call sao toggle" \
  "$ qs -c ummitos ipc call launcher apps" \
  "$ qs -c ummitos ipc call settings page 2" \
  "$ qs -c ummitos ipc call fps set 1" \
  "# ask the shell a question" \
  "$ qs -c ummitos ipc call lock isLocked" \
  "$(ipc lock isLocked)" \
  "$ qs -c ummitos ipc call sao nosuch" \
  "$(ipc sao nosuch)"

terminal vm-tests \
  "# install Arch on an empty disk, then boot it" \
  "$ archinstall-test.sh --all" \
  "PASS standard: the installed disk boots to a login prompt" \
  "PASS luks: the install exits 0" \
  "archinstall-test: 36 passed, 0 failed" \
  "# build the live ISO, then boot it" \
  "$ iso-test.sh" \
  "PASS Hyprland is running on tty1" \
  "PASS the shell (qs) is running" \
  "iso-test: 70 passed, 0 failed"

"$deck/stills/blur.sh" | tail -1
