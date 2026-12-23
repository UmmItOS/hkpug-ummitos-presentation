# Build the deck

A presenter or maintainer runs bun and gets `ummitos-5min.pptx` with one slide per entry in `slides.ts`.

## Sub-features

- `build.deps`: `bun install` installs pptxgenjs, jszip, typescript and the bun types from `bun.lock`.
- `build.tests`: `bun run check` typechecks; `bun test` runs the unit tests, checks the slide data against `$UMMITOS_REPO`, and builds a deck into a temp file to check it.
- `build.deck`: `bun run build` writes the pptx and prints `built`.
- `build.kinds`: `build.ts` draws each `Slide["kind"]`: `cover` (full-bleed picture, scrim, title), `content` and `picture` (the screen blurred across the slide from `assets/blur/`, made by `stills/blur.sh`; the sharp screen whole on the right as a rounded, shadowed window; the title and bullets or caption in a column on the left, clear of it; any code on a card floating over the screen's lower edge).

## How to get to it (user POV)

- Repo root, with the UmmItOS checkout at `../UmmItOS` or named in `UMMITOS_REPO`.

## Driving it with verify.sh

Preconditions: the UmmItOS checkout holds `REV`.

- Build: `bun run build`. Expect one `<file>:<a>-<b> <N>pt <rows> rows` line per code panel, then `built`, exit 0.
- Check: `.claude/skills/verify-deck/verify.sh run`. Expect `slides: <slides.length>  embedded fonts: 3` and an `evidence:` line.

## Gotchas

- `bun run build` overwrites the deck in place; check for `.~lock.ummitos-5min.pptx#` first.
- The repo keeps only `ummitos-5min.pdf`; git ignores the pptx. After a change to the slides, build, then run `soffice --headless --convert-to pdf ummitos-5min.pptx`. Do not copy the PDF from `.verify/`: that render has only fallback fonts, so Chinese text is lost.
- `cannot read <file> at <rev>` means `$UMMITOS_REPO` is wrong or lacks `REV`.
- A section name may not come back after another section; the build throws.
- `build.pictures`: every picture in `assets/` is 2560x1440. The screenshots come from `stills/capture.sh` (the running shell, opened with `qs -c ummitos ipc call`, or a kitty that Hyprland starts and this script stops by pid, shot with grim, then painted over by its REDACT table; raw unredacted PNGs stay in the git-ignored `stills/out/`). `stills/demo.sh` cuts `sao-menu.jpg`, `convert.jpg` and `lock-alarm.jpg` into `demo.jpg`, the demo slide. `stills/terminal.sh` draws the terminals on the install and testing slides. `vm-first-boot.jpg` is the console of a QEMU test VM on a dry run (`stills/vm-shots.sh`, `stills/vm-pick.sh`). `capture.sh` with no names, `vm-pick.sh`, `iso.sh` and `stills.sh` also make pictures for the 24 slide talk, which was removed after 47fad73. The scripts own disjoint names, so none overwrites another. Tests use `desktop.jpg` and `menu.png` as fixtures.
- `build.strike`: `~~text~~` inside a point is a struck-through run in the same bullet paragraph (`pointRuns` in `build.ts`; `onePPr` in `lib.ts` lets a later run's plain no-bullet `a:pPr` give way to the bulleted first). `test/layout.test.ts` counts one paragraph per point and the struck runs.
- `build.links`: `stills/qr.sh` makes `assets/links.jpg` (the QR code for lamkin.me, with a note that ummit.dev is a CNAME of it) and, with `OUT=repo`, `assets/repo.jpg` (the talk's page on docs.ummit.dev and UmmItOS on GitHub, the last slide), each over a blur of the desktop (qrcode 1.5.4 through `bunx` in a temp folder, with `</dev/null` or the CLI waits on stdin forever). Decode them again after changing a URL.
