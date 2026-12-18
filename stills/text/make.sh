#!/usr/bin/env bash
# Pull the lines the install slides show out of a real archinstall-test run of UmmItOS (its evidence folder), unchanged except
# for the journal prefix on first-boot lines. Writes archinstall-silent.txt and first-boot.txt next to this script.
#   stills/text/make.sh [EVIDENCE_DIR]   default: the newest archinstall-test-* in $UMMITOS/iso/out (UMMITOS default /home/$USER/UmmItOS)
# Lines stay under 100 columns so a kitty window shows them without wrapping.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
ev=${1:-$(ls -d "${UMMITOS:-$HOME/UmmItOS}"/iso/out/archinstall-test-* | sort | tail -1)}
for f in standard-install.txt standard-boot1.log; do [[ -f $ev/$f ]] || { echo "make: $ev has no $f" >&2; exit 1; }; done
clean() { sed 's/\x1b\[[0-9;?]*[a-zA-Z]//g; s/\r/\n/g'; }

clean < "$ev/standard-install.txt" |
  grep -E "^(Fetching Arch Linux package database|Starting device modifications|5\.\.\.4|Wiping partitions|Creating partitions: |Starting installation|Waiting for time sync|Waiting for Arch Linux keyring|Wrote to /mnt/etc/vconsole|Installing packages: |Adding bootloader|Installation finished|Creating user ummitos|Setting password for|Enabling sudo permissions|Updating /mnt/etc/fstab|Syncing the system|Installation completed|Log files temporarily|You may reboot)" |
  awk 'length <= 98' > "$here/archinstall-silent.txt"

clean < "$ev/standard-boot1.log" |
  grep -E '^\[ *[0-9.]+\] ummitos-first-boot\[[0-9]+\]: (==>|== )' |
  sed -E 's/^\[ *[0-9.]+\] ummitos-first-boot\[[0-9]+\]: //' |
  awk 'length <= 98' > "$here/first-boot.txt"

wc -l "$here/archinstall-silent.txt" "$here/first-boot.txt"
