---
name: verify-deck
description: Verify the UmmItOS slide deck (ummitos-how-it-works.pptx) the way a presenter meets it. Builds it with bun, checks the zip, slides, embedded fonts, media and privacy, then renders it in LibreOffice with only fallback fonts installed and keeps a PDF, slide PNGs and a contact sheet as proof. Use after any change to build.js, media.sh, fonts/, assets/ or package.json, or before saying the deck works.
---

# Verify the deck

The product is one file, `ummitos-how-it-works.pptx`, built from code. A user opens it in a presentation app. There is no server: "launch" means build, "drive" means render it the way an app would and look at the result.

The helper is `.claude/skills/verify-deck/verify.sh`, run from the repo root.

## Launch (build)

```sh
bun install          # once, or after package.json / bun.lock change
bun run media        # only if media/ is missing or media.sh changed; needs ../Video/out/ummitos-film.mp4 and ../www
bun run build        # prints a line per code panel, then "built"
```

Ready means `bun run build` printed `built` and exited 0. The build reads code with `git show <rev>:<path>` from `../UmmItOS` and `../Video` (or `$UMMITOS_ROOT`), at the commits pinned in `REV` at the top of `build.js`. It throws if a code panel would need text under 12pt.

`bun run build` overwrites `ummitos-how-it-works.pptx` in place. If `.~lock.ummitos-how-it-works.pptx#` exists, the user has it open: tell them before rebuilding.

## Doctor

```sh
.claude/skills/verify-deck/verify.sh doctor
```

Read-only. Prints `doctor: ok`, or one line per problem: missing tool, a pinned commit not found in the sibling repo, no `node_modules`, no `media/`, a deck older than `build.js` or `package.json`, or the deck open in LibreOffice. A missing pinned commit usually means that repo's history was rewritten: find the commit with the same subject (`git -C ../Video log --format='%h %s' | grep '<subject>'`), repin it, and prove the slide XML is unchanged (see features/code-panels.md).

## Drive and evidence

```sh
.claude/skills/verify-deck/verify.sh run            # evidence in .verify/<timestamp>/
.claude/skills/verify-deck/verify.sh run <dir>      # or in <dir>
```

It works on a copy (`<dir>/deck.pptx`), never the user's file, and stops at the first `FAIL:` line. It checks:

1. The zip is sound and every XML part parses.
2. There are 15 slides, 3 `.fntdata` parts and `embedTrueTypeFonts="1"`.
3. Every video and audio part decodes (`media.txt` lists each with its duration).
4. No `/home/`, `/tmp/` or email address appears in any XML part.
5. LibreOffice, with a private profile and a fontconfig holding only Liberation, renders the deck to PDF. The PDF must use Inter and JetBrains Mono (`fonts.txt`). Since neither is in that fontconfig, they can only come from the deck.

Then it writes `slide-01.png` … `slide-15.png` at 60 dpi and `sheet.png`, a 4-across contact sheet. A run takes about 8 s.

A pass of the script is not the whole proof. Open `sheet.png` and look: text inside its boxes, no code panel cut off, media placed under or beside the code, the slide number in the corner. Zoom into a `slide-NN.png` for any slide the change touched.

Report: the evidence directory, the script's last line, and what you saw on the sheet.

## Not covered

LibreOffice is a stand-in. PowerPoint is not available here, so these stay unverified until someone opens the deck there: video and audio playback, the poster frames, whether PowerPoint honours the embedded fonts (PowerPoint for the web and older Mac versions may not), and any "repair" prompt.

## Cleanup

The script deletes its unzipped copy, LibreOffice profile and fontconfig cache. It keeps the evidence in `.verify/<timestamp>/`, which git ignores. Delete old runs only when the user asks: `rm -rf .verify/<timestamp>`. The script starts LibreOffice in the foreground under a 300 s timeout, so it leaves no process behind. Never kill `soffice` by name: the user may have their own window open.

## Feature map

Read `features/README.md` before verifying a specific change.
