# Build the deck

A presenter or maintainer runs three bun commands and gets `ummitos-how-it-works.pptx` with 15 slides.

## Sub-features

- `build.deps`: `bun install` installs pptxgenjs and jszip from `bun.lock`.
- `build.media`: `bun run media` cuts clips and frames from the film into `media/`.
- `build.deck`: `bun run build` writes the pptx and prints `built`.

## How to get to it (user POV)

- Repo root, after cloning beside `UmmItOS`, `Video` and `www`.

## Driving it with verify.sh

Preconditions: the sibling repos exist; `../Video/out/ummitos-film.mp4` exists for `build.media`.

- Build: `bun run build`. Expect one `<file>:<a>-<b> <N>pt <rows> rows` line per code panel, then `built`, exit 0.
- Check: `.claude/skills/verify-deck/verify.sh run`. Expect `slides: 15  embedded fonts: 3` and an `evidence:` line.

## Gotchas

- `bun run build` overwrites the deck in place; check for `.~lock.ummitos-how-it-works.pptx#` first.
- `bun run media` re-encodes the full film and takes minutes. Skip it unless `media.sh` or the film changed.
- `fatal: invalid object name <rev>` means a pinned commit is gone from a sibling repo. See code-panels.md.
