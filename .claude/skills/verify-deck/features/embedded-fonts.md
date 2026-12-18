# Embedded fonts

The deck carries Inter Regular, Inter Bold and JetBrains Mono Regular, so it looks the same on a machine that has none of them.

## Sub-features

- `fonts.parts`: three `ppt/fonts/*.fntdata` parts and `embedTrueTypeFonts="1"`.
- `fonts.used`: a renderer with only fallback fonts still draws Inter and JetBrains Mono.

## How to get to it (user POV)

- Open the deck on a machine without Inter: titles are Inter, code is JetBrains Mono.

## Driving it with verify.sh

Preconditions: doctor ok.

- Run: `verify.sh run`. `fonts.txt` lists `Inter-Regular`, `Inter-Bold` and `JetBrainsMono-Regular`.
- Negative control, when the embedding code changes: copy the deck, delete `<p:embeddedFontLst>…</p:embeddedFontLst>` from `ppt/presentation.xml`, rezip and render it with the same fontconfig. `pdffonts` must show only `LiberationSans`. If it still shows Inter, the test is not isolated.

## Gotchas

- Only TrueType (`glyf`) fonts whose `fsType` allows embedding can go in. SF Pro is CFF and Apple-licensed: never embed it.
- Inter and JetBrains Mono have no Chinese. Chinese text needs another embedded font.
- LibreOffice is a stand-in; PowerPoint's handling stays unverified.
