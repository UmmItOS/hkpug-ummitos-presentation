---
name: verify-deck
description: Verify the UmmItOS slide deck (ummitos-how-it-works.pptx) the way a presenter meets it. Builds it with bun, runs the tests, checks the zip, slides, embedded fonts and privacy, then renders it in LibreOffice with only fallback fonts installed and keeps a PDF, slide PNGs and a contact sheet as proof. Use after any change to slides.ts, build.ts, lib.ts, fonts/, assets/ or package.json, or before saying the deck works.
---

# Verify the deck

The product is `ummitos-how-it-works.pptx`, built from `slides` in `slides.ts`. The same build writes the five minute talk, `ummitos-5min.pptx`, from `short`; `bun test` checks both, but `verify.sh` renders only the first. A user opens it in a presentation app. There is no server: "launch" means build, "drive" means render it the way an app would and look at the result.

The helper is `.claude/skills/verify-deck/verify.sh`, run from the repo root.

## Launch (build)

```sh
bun install          # once, or after package.json / bun.lock change
bun run check        # tsc --noEmit
bun test             # unit tests, the slide data, and a deck built into a temp file
bun run build        # prints a line per code panel, then "built"
```

Ready means `bun run build` printed `built` and exited 0. Code comes from one repo, `$UMMITOS_REPO` (default `../UmmItOS` beside this repo), read with `git show <REV>:<file>` at the `REV` in `slides.ts`. The build throws if a code panel needs text under 12pt, if a content slide's points do not fit at 24pt, or if a code range is outside its file.

`bun run build` overwrites `ummitos-how-it-works.pptx` in place. If `.~lock.ummitos-how-it-works.pptx#` exists, the user has it open: tell them before rebuilding.

## Doctor

```sh
.claude/skills/verify-deck/verify.sh doctor
```

Read-only. Prints `doctor: ok`, or one line per problem: a missing tool, the `REV` from `slides.ts` not found in `$UMMITOS_REPO`, no `node_modules`, a deck older than `build.ts`, `lib.ts`, `slides.ts` or `package.json`, or the deck open in LibreOffice.

## Drive and evidence

```sh
.claude/skills/verify-deck/verify.sh run            # evidence in .verify/<timestamp>/
.claude/skills/verify-deck/verify.sh run <dir>      # or in <dir>
```

It works on a copy (`<dir>/deck.pptx`), never the user's file, and stops at the first `FAIL:` line. It checks:

1. The zip is sound and every XML part parses.
2. The slide count equals `slides.length` in `slides.ts`, with 3 `.fntdata` parts and `embedTrueTypeFonts="1"`.
3. Any video or audio part decodes (`media.txt`; the deck has none today, so it prints `media: none`).
4. No `/home/`, `/tmp/` or email address appears in any XML part.
5. LibreOffice, with a private profile and a fontconfig holding only Liberation, renders the deck to PDF. The PDF must use Inter and JetBrains Mono (`fonts.txt`). Since neither is in that fontconfig, they can only come from the deck.

Then it writes `slide-NN.png` at 60 dpi and `sheet.png`, a 4-across contact sheet.

A pass of the script is not the whole proof. Open `sheet.png` and look: text inside its boxes, no code panel cut off, pictures not stretched, the slide number in the corner. Zoom into a `slide-NN.png` for any slide the change touched.

Report: the evidence directory, the script's last line, and what you saw on the sheet.

## Not covered

LibreOffice is a stand-in. PowerPoint is not available here, so whether PowerPoint honours the embedded fonts (PowerPoint for the web and older Mac versions may not) and any "repair" prompt stay unverified until someone opens the deck there. The points-fit check estimates text width; the sheet is the real check.

## Cleanup

The script deletes its unzipped copy, LibreOffice profile and fontconfig cache. It keeps the evidence in `.verify/<timestamp>/`, which git ignores. Delete old runs only when the user asks. The script starts LibreOffice in the foreground under a 300 s timeout, so it leaves no process behind. Never kill `soffice` by name: the user may have their own window open.

## Feature map

Read `features/README.md` before verifying a specific change.
