# Code panels

A `content` slide with `code: { file, from, to }` (its text panel on the left) shows those source lines from UmmItOS on the right, under a 16pt `path:from-to` label, with line numbers, syntax colours, and text at 16pt or more unless the code is too tall for that.

## Sub-features

- `code.pinned`: code comes from the commit in `REV` in `slides.ts`, so line numbers stay right as the repo moves on.
- `code.label`: each panel shows `file:a-b` (or `file:a`) in 16pt bold, and the line numbers.
- `code.size`: the build tries 20pt down to 12pt in half points. It takes the fewest rows at 16pt or more, then the largest size with that many rows. It goes under 16pt only when nothing fits the panel at 16pt or more, and throws when nothing fits at 12pt. `test/code-panel.test.ts` checks each case.
- `code.exact`: `bun test` compares every panel's text with `git show` (test/deck.test.ts).

## How to get to it (user POV)

- Open the deck; the panels are the dark boxes with a purple file label.

## Driving it with verify.sh

Preconditions: doctor ok.

- Build: `bun run build`. Each panel prints its size and rows; the talk's panels must be 16pt or more.
- Look: `verify.sh run`, open `sheet.png`. Each panel's text stays inside its box and the last line shown matches the label's end line.
- Repin proof: before changing `REV`, keep a copy of the old deck. After rebuilding, unzip both and run `diff -r old/ppt/slides new/ppt/slides && diff -r old/ppt/notesSlides new/ppt/notesSlides`. No output means the slides did not change.

## Gotchas

- A changed line range needs the speaker notes checked too; they may quote line numbers.
- Wrapping is checked on its own by the verify-code-wrap skill. It never breaks at a space inside a string.
- pptxgenjs writes an `a:pPr` before every run, so a row in several colours had several, which the schema rejects. `finish()` in lib.ts keeps one per paragraph, and `test/deck.test.ts` checks every paragraph.
