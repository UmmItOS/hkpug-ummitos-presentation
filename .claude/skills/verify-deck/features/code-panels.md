# Code panels

A `content` slide whose `visual` is `{ code, from, to }` shows those source lines from UmmItOS on the right, labelled `path:from-to`, with line numbers, syntax colours, and at least 12pt text.

## Sub-features

- `code.pinned`: code comes from the commit in `REV` in `slides.ts`, so line numbers stay right as the repo moves on.
- `code.label`: each panel shows `file:a-b` (or `file:a`) and the line numbers.
- `code.size`: the build picks the size from 20 to 12pt that wraps the fewest rows, the largest of those; below 12pt it throws.
- `code.exact`: `bun test` compares every panel's text with `git show` (test/deck.test.ts).

## How to get to it (user POV)

- Open the deck; the panels are the dark boxes with a purple file label.

## Driving it with verify.sh

Preconditions: doctor ok.

- Build: `bun run build`. Each panel prints its size; none may be under 12pt.
- Look: `verify.sh run`, open `sheet.png`. Each panel's text stays inside its box and the last line shown matches the label's end line.
- Repin proof: before changing `REV`, keep a copy of the old deck. After rebuilding, unzip both and run `diff -r old/ppt/slides new/ppt/slides && diff -r old/ppt/notesSlides new/ppt/notesSlides`. No output means the slides did not change.

## Gotchas

- A changed line range needs the speaker notes checked too; they may quote line numbers.
- Wrapping is checked on its own by the verify-code-wrap skill.
