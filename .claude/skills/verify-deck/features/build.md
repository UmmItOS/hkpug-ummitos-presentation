# Build the deck

A presenter or maintainer runs bun and gets `ummitos-how-it-works.pptx` with one slide per entry in `slides.ts`.

## Sub-features

- `build.deps`: `bun install` installs pptxgenjs, jszip, typescript and the bun types from `bun.lock`.
- `build.tests`: `bun run check` typechecks; `bun test` runs the unit tests, checks the slide data against `$UMMITOS_REPO`, and builds a deck into a temp file to check it.
- `build.deck`: `bun run build` writes the pptx and prints `built`.
- `build.kinds`: `build.ts` draws each `Slide["kind"]`: `cover` (full-bleed picture, scrim, title), `content` and `picture` (the whole screen as a full-bleed picture, with the title and bullets or caption on a frosted-glass card on its `panel` side, left by default, and any code panel on the other side; the glass is the same picture blurred by `stills/blur.sh` into `assets/blur/`, cropped to the card, with corners rounded in `finish()`).

## How to get to it (user POV)

- Repo root, with the UmmItOS checkout at `../UmmItOS` or named in `UMMITOS_REPO`.

## Driving it with verify.sh

Preconditions: the UmmItOS checkout holds `REV`.

- Build: `bun run build`. Expect one `<file>:<a>-<b> <N>pt <rows> rows` line per code panel, then `built`, exit 0.
- Check: `.claude/skills/verify-deck/verify.sh run`. Expect `slides: <slides.length>  embedded fonts: 3` and an `evidence:` line.

## Gotchas

- `bun run build` overwrites the deck in place; check for `.~lock.ummitos-how-it-works.pptx#` first.
- `cannot read <file> at <rev>` means `$UMMITOS_REPO` is wrong or lacks `REV`.
- A section name may not come back after another section; the build throws.
