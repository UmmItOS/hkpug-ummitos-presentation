// Bounded exhaustive check of wrap(): every line over {"a", " "} up to LEN characters, every max from 1 to LEN.
// Each character's colour is its own index, so a colour that lands on the wrong character is caught.
import type { Row } from "../lib";

export const LEN = 14;
const PAD = -1; // the colour wrap() gives the indent it inserts
// No colour here is a string's, so every space may be a break point; test/wrap.test.ts checks the string rule.
export type Wrap = (line: string, colors: number[], max: number, number: string, pad: number, inString: (c: number) => boolean) => Iterable<Row<number>>;

/* Null, or why wrap(l, max) breaks the promise. */
export function verify(wrap: Wrap, l: string, max: number): string | null {
  const cap = 2 * l.length + 2, rows: Row<number>[] = [];
  try {
    for (const row of wrap(l, Array.from(l, (_, i) => i), max, "  12 ", PAD, () => false)) {
      if (rows.length >= cap) return `never ends (over ${cap} rows)`;
      rows.push(row);
    }
  } catch (e) {
    return "throws " + (e instanceof Error ? e.message : String(e));
  }
  const lead = l.search(/[^ ]|$/);
  let next = 0;
  const dropped = (to: number) => {
    for (; next < to; next++) if (l[next] !== " ") return `character ${next} "${l[next]}" dropped`;
    return null;
  };
  for (const [r, { number, text, colors }] of rows.entries()) {
    if (number !== (r === 0 ? "  12 " : "     ")) return `row ${r} has number "${number}"`;
    if (colors.length !== text.length) return `row ${r} has ${text.length} characters but ${colors.length} colours`;
    // A row may be wider than max only when the whole line already fits: wrap() never splits it then.
    if (text.length > max && rows.length > 1) return `row ${r} is ${text.length} wide, max ${max}`;
    for (let k = 0; k < text.length; k++) {
      const c = colors[k] ?? PAD;
      if (c === PAD) {
        if (r === 0 || k >= lead + 4 || text[k] !== " ") return `row ${r} col ${k}: inserted "${text[k]}" outside the continuation indent`;
        continue;
      }
      if (c < next) return `row ${r} col ${k}: character ${c} shown again or out of order`;
      const gap = dropped(c);
      if (gap) return gap;
      if (text[k] !== l[c]) return `row ${r} col ${k}: shows "${text[k]}" in the colour of "${l[c]}" (character ${c})`;
      next = c + 1;
    }
  }
  return dropped(l.length);
}

/* The first counterexample of each kind of failure, so one bug does not hide another. */
export function check(wrap: Wrap): { cases: number; fails: string[] } {
  let cases = 0;
  const found = new Map<string, string>();
  for (let len = 0; len <= LEN; len++)
    for (let bits = 0; bits < 1 << len; bits++) {
      const l = Array.from({ length: len }, (_, i) => ((bits >> i) & 1 ? "a" : " ")).join("");
      for (let max = 1; max <= LEN; max++, cases++) {
        const why = verify(wrap, l, max);
        const kind = why?.replace(/[0-9]+|"[^"]*"/g, "#");
        if (why && kind && !found.has(kind)) found.set(kind, `wrap(${JSON.stringify(l)}, max ${max}): ${why}`);
      }
    }
  return { cases, fails: [...found.values()] };
}
