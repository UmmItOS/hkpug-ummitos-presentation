---
name: verify-code-wrap
description: Check that wrap() in build.js, which splits long source lines into rows on the deck's code panels, keeps every character in order and in its own syntax colour, keeps rows inside the panel, numbers only the first row, and ends. A bounded exhaustive check over every short line. Use when a change touches wrap(), code() or tokens() in build.js, or before saying code panels are right.
---

# Verify code wrapping

## The promise

Every code panel shows the real source line: each visible character appears once, in order, in the colour `tokens()` gave it, and no row is wider than the panel. Harm if broken: a slide shows code that is not in the repo, colours land on the wrong characters, or text runs off the panel. The deck has about 30 wrapped rows, so a normal build barely tests this.

## Coverage

| Covered | Where |
|---|---|
| `wrap(l, cols, max, n, rows)` | `build.js`, top-level function above `code()` |
| How `code()` calls it: one call per source line, `max` from the panel width and font size | `build.js`, `layout` inside `code()` |

Not covered: `tokens()` itself (which colour a token gets), dedenting, the font-size search, and how pptxgenjs draws the runs. `verify-deck` covers the drawn result by eye.

**Sync commit: 880c105.** The check was last confirmed to describe `wrap()` at this commit. If `git diff 880c105 -- build.js` touches `wrap()` or its call in `code()`, reread the check against the code before trusting a pass. Move this commit forward only after you have done that.

## Run it

```sh
bun .claude/skills/verify-code-wrap/check.js            # about 2 s
bun .claude/skills/verify-code-wrap/check.js --mutants  # about 13 s; run after editing check.js
```

Tested with bun 1.4.5. `check.js` reads `wrap()` straight from `build.js` by its text (`function wrap(` at the start of a line, up to the first `}` at the start of a line), so it tests the real code without running the build. Keep `wrap()` a top-level function declaration that uses no outer name but `LIGHT`.

**Scope:** every line made of `"a"` and `" "` up to 14 characters, with every `max` from 1 to 14: 458,738 cases. Each character's colour is set to its own index, so a colour that lands on the wrong character is caught. Two letters are enough, because `wrap()` treats every non-space character the same. A pass covers lines and widths up to 14, not wider panels; real panels fit 17 to 40 characters per row.

What each case checks:
- it ends (at most 2 × length + 2 rows);
- each row has one colour per character;
- no row is wider than `max`, unless the whole line already fitted on one row;
- the first row carries the line number and the others carry five spaces;
- every non-space character of the line appears exactly once, in order, as itself;
- characters `wrap()` adds are spaces inside a continuation row's indent (`lead + 4`); spaces dropped at a cut are allowed.

## Reading the result

`ok: 458738 cases` is a pass. Otherwise it prints one `FAIL:` line per kind of failure, each with its smallest counterexample, as `wrap(<line>, max <n>): <why>`. Read the line literally: `"  "` is two spaces.

**Known finding, open: `wrap("  ", max 1): never ends`.** When a line needs wrapping and its indent plus 4 is `max` or more, each continuation row starts with `lead + 4` spaces, which already fill the row, and the loop never moves forward. The build then hangs instead of failing. The deck today never meets this: the narrowest panel (`motion.ts:22`, 2.98 in wide) fits 17 to 21 characters per row and its lines are short. A line indented 13 or more spaces past the panel's least-indented line, and longer than a row, would hang it. Until this is fixed, a run with only this `FAIL:` line counts as unchanged. Any other `FAIL:` line is new.

Real bug or check bug? Rerun the counterexample by hand:

```sh
bun -e 'const s=require("fs").readFileSync("build.js","utf8").match(/^function wrap\([\s\S]*?^}\n/m)[0]; const w=new Function("LIGHT",s+"\nreturn wrap;")("L"); const r=[]; w("a    a", [..."a    a"].map((_,i)=>i), 5, "  12 ", r); console.log(JSON.stringify(r))'
```

If the rows break the promise above, it is a bug in `wrap()`. If they look right, the check is wrong: fix `verify()` in `check.js`.

## Changing wrap() on purpose

1. Run `check.js`. A new `FAIL:` line means the change breaks the promise; fix the change, not the check.
2. If the promise itself changes (for example, continuation rows get a marker character), change `verify()` to match, then run `check.js --mutants`. Every mutant must print `caught`. A mutant counts only when it adds a kind of failure the real code lacks. If a mutant's text no longer appears in `wrap()`, update `MUTANTS` to break the new code the same way.
3. Run `verify-deck` to see the panels drawn.
4. Move the sync commit in this file forward.

If the open finding gets fixed, remove its paragraph from this file. `check.js` must then print `ok`.
