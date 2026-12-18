# Code panels

Slides 4 to 15 show real source lines from UmmItOS and Video, each panel labelled `path:a-b` with line numbers, syntax colours, and at least 12pt text.

## Sub-features

- `code.pinned`: code comes from the commits in `REV` in `build.js`, so line numbers stay right as the repos move on.
- `code.label`: each panel shows `file:a-b` (or `file:a`) and the line numbers.
- `code.size`: no panel goes below 12pt; the build throws instead.

## How to get to it (user POV)

- Open the deck; the panels are the dark boxes with a purple file label.

## Driving it with verify.sh

Preconditions: doctor ok.

- Build: `bun run build`. Each panel prints its size; none may be under 12pt.
- Look: `verify.sh run`, open `sheet.png`. Each panel's text stays inside its box and the last line shown matches the label's end line.
- Repin proof: before changing `REV`, keep a copy of the old deck. After rebuilding, unzip both and run `diff -r old/ppt/slides new/ppt/slides && diff -r old/ppt/notesSlides new/ppt/notesSlides`. No output means the slides did not change.

## Gotchas

- The Video repo's history has been rewritten before (bcc1b78 became 6cc61c4). Find the new hash by commit subject.
- A changed line range needs the speaker notes checked too; they quote line numbers.
