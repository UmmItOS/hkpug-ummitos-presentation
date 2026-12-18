#!/usr/bin/env bash
# Run UmmItOS's own unattended Arch install in its QEMU test VM (the repo's verify-ummitos scripts) and screendump the VM's
# real console while it runs: the Arch ISO prompt, archinstall --silent, then the installed disk's first boot.
#   stills/vm-shots.sh            install, boot the installed disk, write PPM frames to $OUT (default stills/out/vm, git-ignored)
# Env: UMMITOS  the UmmItOS checkout (default ~/UmmItOS; read only, nothing is written there)
#      OUT      where the frames go
# It erases the VM's disk (~/.local/state/verify-ummitos/vm, a test disk) and starts QEMU, a config server and a git daemon, and
# stops them at the end. The first boot is the repo's dry run (no packages), as in its own archinstall-test.
set -euo pipefail
U=${UMMITOS:-$HOME/UmmItOS}
V=$U/.claude/skills/verify-ummitos/scripts
D=${VM_DIR:-$HOME/.local/state/verify-ummitos/vm}
OUT=${OUT:-$(cd "$(dirname "$0")" && pwd)/out/vm}
mkdir -p "$OUT"; rm -f "$OUT"/*.ppm

shot() { python3 -I -c 'import socket,sys,time
s=socket.socket(socket.AF_UNIX); s.connect(sys.argv[1]); s.sendall(("screendump "+sys.argv[2]+"\n").encode()); time.sleep(0.6)' "$D/mon.sock" "$1" 2>/dev/null || true; }
frames() { # frames TAG SECONDS: a frame every SECONDS until the flag file goes
  local n=0; while [[ -f $OUT/.go ]]; do shot "$OUT/$1-$(printf %03d $n).ppm"; n=$((n + 1)); sleep "$2"; done; }
trap '"$V/vm.sh" down >/dev/null 2>&1 || true; rm -f "$OUT/.go"' EXIT

"$V/vm.sh" down >/dev/null 2>&1 || true
"$V/vm.sh" reset >/dev/null 2>&1 || true        # erase the test disk, so the installer starts from nothing
"$V/vm.sh" start
python3 -I "$V/install-e2e-config.py" "$D/e2e"   # config for /dev/vda, pointing the first boot at the host
curl -fsS --max-time 5 -o /dev/null http://127.0.0.1:8000/config.json
"$V/install-vm.sh" exec 'setfont ter-v28n -C /dev/tty1; chvt 1; clear > /dev/tty1' 30 >/dev/null
shot "$OUT/iso-000.ppm"

touch "$OUT/.go"; frames install 5 & fp=$!
rc=0
"$V/install-vm.sh" exec 'umount -R /mnt 2>/dev/null; archinstall --config-url http://10.0.2.2:8000/config.json --creds-url http://10.0.2.2:8000/creds.json --silent </dev/null >/dev/tty1 2>&1; rc=$?; (exit $rc)' 1800 || rc=$?
rm -f "$OUT/.go"; wait "$fp" || true
shot "$OUT/install-end.ppm"
echo "archinstall rc=$rc"
((rc == 0)) || exit "$rc"

# Boot what was installed. The first boot runs the unit (it prints on tty1) and reboots, and QEMU runs with -no-reboot, so it
# exits there; a second boot then reaches the login prompt.
alive() { [[ -f $D/qemu.pid ]] && kill -0 "$(<"$D/qemu.pid")" 2>/dev/null; }
"$V/install-vm.sh" down >/dev/null
"$V/install-vm.sh" up disk
touch "$OUT/.go"; frames boot 3 & fp=$!
for _ in $(seq "${BOOT_WAIT:-300}"); do alive || break; sleep 1; done
rm -f "$OUT/.go"; wait "$fp" || true
alive && echo "note: the first boot did not finish in ${BOOT_WAIT:-300} s"
"$V/install-vm.sh" down >/dev/null; "$V/install-vm.sh" up disk
sleep "${LOGIN_WAIT:-60}"; shot "$OUT/login.ppm"
ls "$OUT" | wc -l
