# Deck verification map

The maintained source for verifying what a presenter gets from `ummitos-how-it-works.pptx`. Read this, then the feature file for the change.

## Baseline preconditions

- `verify.sh doctor` prints `doctor: ok`.
- `../UmmItOS` and `../Video` hold the commits pinned in `build.js`.
- `media/` was made by `bun run media` from the current film.

## Driving conventions

- Drive a copy of the deck, never the user's file (`verify.sh run` does this).
- Name slides by number and title, as shown on `sheet.png`.
- Proof is the evidence directory plus what you saw on the sheet.

## Features

- [Build the deck](./build.md): `bun install`, `bun run media`, `bun run build`.
- [Code panels](./code-panels.md): real code at pinned commits, with file and line labels.
- [Embedded fonts](./embedded-fonts.md): Inter and JetBrains Mono travel inside the file.
- [Media](./media.md): the videos, the audio clip and their cover frames.
