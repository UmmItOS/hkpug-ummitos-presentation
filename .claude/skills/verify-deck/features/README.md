# Deck verification map

The maintained source for verifying what a presenter gets from `ummitos-how-it-works.pptx`. Read this, then the feature file for the change.

## Baseline preconditions

- `verify.sh doctor` prints `doctor: ok`.
- `$UMMITOS_REPO` (default `../UmmItOS`) holds the `REV` in `slides.ts`.

## Driving conventions

- Drive a copy of the deck, never the user's file (`verify.sh run` does this).
- Name slides by number and title, as shown on `sheet.png`.
- Proof is the evidence directory plus what you saw on the sheet.

## Features

- [Build the deck](./build.md): `bun install`, `bun test`, `bun run build`.
- [Code panels](./code-panels.md): real code at `REV`, with file and line labels.
- [Embedded fonts](./embedded-fonts.md): Inter and JetBrains Mono travel inside the file.
