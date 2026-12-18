---
name: verify-code-wrap
description: Check that wrap() in lib.ts, which splits long source lines into rows on the deck's code panels, keeps every character in order and in its own syntax colour, keeps rows inside the panel, numbers only the first row, and ends. A bounded exhaustive check over every short line, plus mutants that prove the check catches breakage. Use when a change touches wrap(), tokens() or the code panel in build.ts, or before saying code panels are right.
---

# Verify code wrapping

## The promise

Every code panel shows the real source line: each visible character appears once, in order, in the colour `tokens()` gave it, no row is wider than the panel, and wrapping always ends. Harm if broken: a slide shows code that is not in the repo, colours land on the wrong characters, text runs off the panel, or the build hangs.

## Coverage

| Covered | Where |
|---|---|
| `wrap(line, colors, max, number, pad)` | `lib.ts`, a generator of rows |
| How the code panel calls it: one call per source line, `max` from the panel width and font size | `build.ts`, `layout` inside `code()` |

Not covered: `tokens()` colours (test/tokens.test.ts), dedenting and the font-size search. `bun test` checks the drawn panel text against `git show`, and `verify-deck` covers the look.

**Sync commit: e977938.** The check was last confirmed to describe `wrap()` at this commit. If `git diff e977938 -- lib.ts` touches `wrap()`, reread `test/wrap-check.ts` against the code before trusting a pass. Move this commit forward only after you have done that.

## Run it

```sh
bun test test/wrap.test.ts                         # about 1 s
bun .claude/skills/verify-code-wrap/mutants.ts     # about 10 s; run after editing wrap() or the check
```

**Scope:** every line made of `"a"` and `" "` up to 14 characters, with every `max` from 1 to 14: 458,738 cases. Each character's colour is its own index, so a colour on the wrong character is caught. Two letters are enough for everything but one rule: with no space to break at, `wrap()` cuts after the last `(`, `,` or `.`, and `test/wrap.test.ts` checks that rule directly. A code panel fits 36 characters per row at 20pt and 64 at 12pt.

What each case checks (`verify()` in `test/wrap-check.ts`):
- it ends (at most 2 × length + 2 rows; `wrap()` is a generator, so a hang shows as a failure, not a stuck test);
- each row has one colour per character;
- no row is wider than `max`, unless the whole line already fitted on one row;
- the first row carries the line number and the others carry spaces of the same width;
- every non-space character of the line appears exactly once, in order, as itself;
- characters `wrap()` adds are spaces inside a continuation row's indent; spaces dropped at a cut are allowed.

## Reading the result

A pass is the test passing, with `fails` empty. A failure lists the smallest counterexample of each kind as `wrap(<line>, max <n>): <why>`. Read the line literally: `"  "` is two spaces.

`mutants.ts` reads `wrap()` from `lib.ts` by its text (`export function* wrap<` at the start of a line, up to the first `}` at the start of a line), changes one piece, strips the types with `Bun.Transpiler` and runs the same check. Every mutant must print `caught`. If a mutant's text no longer appears in `wrap()`, update `MUTANTS` to break the new code the same way. Keep `wrap()` a top-level function that uses no outer name.

## Fixed: the hang at `wrap("  ", max 1)`

Continuation rows were indented `lead + 4`. When that was `max` or more, the indent alone filled each row, so the loop never moved on and the build hung. The indent is now `min(lead + 4, max - 1)`, which leaves room for at least one character of the line on every row. The first mutant puts the old indent back and must be caught as `never ends`.

## Changing wrap() on purpose

1. Run the test. A new failure means the change breaks the promise; fix the change, not the check.
2. If the promise itself changes, change `verify()` to match, then run `mutants.ts`.
3. Run `verify-deck` to see the panels drawn.
4. Move the sync commit in this file forward.
