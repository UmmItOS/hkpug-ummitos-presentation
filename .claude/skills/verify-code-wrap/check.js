// Bounded exhaustive check of wrap() in build.js. Usage: bun check.js [--mutants]
// Every line over {"a", " "} up to LEN characters, every max from 1 to LEN.
const fs = require("fs"), path = require("path");
const LEN = 14;
const src = fs.readFileSync(path.join(__dirname, "../../../build.js"), "utf8").match(/^function wrap\([\s\S]*?^}\n/m);
if (!src) { console.log("FAIL: no top-level `function wrap(` in build.js"); process.exit(2); }
const INS = "inserted"; // stands for LIGHT, the colour of indent the wrap adds
const load = (code) => new Function("LIGHT", code + "\nreturn wrap;")(INS);

// Returns null, or why wrap(l, max) breaks the promise.
function verify(wrap, l, max) {
  const rows = [], cap = 2 * l.length + 2;
  rows.push = function (r) { if (this.length >= cap) throw new Error("loop"); return Array.prototype.push.call(this, r); };
  try { wrap(l, Array.from(l, (_, i) => i), max, "  12 ", rows); }
  catch (e) { return e.message === "loop" ? `never ends (over ${cap} rows)` : "throws " + e.message; }
  const lead = l.match(/^ */)[0].length;
  let next = 0;
  for (const [r, [n, text, cols]] of rows.entries()) {
    if (n !== (r === 0 ? "  12 " : "     ")) return `row ${r} has number "${n}"`;
    if (cols.length !== text.length) return `row ${r} has ${text.length} characters but ${cols.length} colours`;
    if (text.length > max && rows.length > 1) return `row ${r} is ${text.length} wide, max ${max}`;
    for (let k = 0; k < text.length; k++) {
      const c = cols[k];
      if (c === INS) {
        if (r === 0 || k >= lead + 4 || text[k] !== " ") return `row ${r} col ${k}: inserted "${text[k]}" outside the continuation indent`;
        continue;
      }
      if (c < next) return `row ${r} col ${k}: character ${c} shown again or out of order`;
      for (; next < c; next++) if (l[next] !== " ") return `character ${next} "${l[next]}" dropped`;
      if (text[k] !== l[c]) return `row ${r} col ${k}: shows "${text[k]}" in the colour of "${l[c]}" (character ${c})`;
      next = c + 1;
    }
  }
  for (; next < l.length; next++) if (l[next] !== " ") return `character ${next} "${l[next]}" dropped`;
  return null;
}
// One row is allowed to be wider than max only when the whole line already fits: wrap() never splits it then.

// Returns the first counterexample of each kind of failure, so one bug does not hide another.
function run(wrap) {
  let cases = 0; const found = new Map();
  for (let len = 0; len <= LEN; len++)
    for (let bits = 0; bits < 1 << len; bits++) {
      const l = Array.from({ length: len }, (_, i) => (bits >> i) & 1 ? "a" : " ").join("");
      for (let max = 1; max <= LEN; max++, cases++) {
        const why = verify(wrap, l, max);
        const kind = why && why.replace(/[0-9]+|"[^"]*"/g, "#");
        if (why && !found.has(kind)) found.set(kind, `wrap(${JSON.stringify(l)}, max ${max}): ${why}`);
      }
    }
  return { cases, fails: [...found.values()], kinds: new Set(found.keys()) };
}
const say = (r) => r.fails.length ? r.fails.map((f) => "FAIL: " + f).join("\n") : `ok: ${r.cases} cases`;

if (process.argv[2] !== "--mutants") {
  const r = run(load(src[0]));
  console.log(say(r));
  process.exit(r.fails.length ? 1 : 0);
}
// Each mutant breaks wrap() on purpose. It counts as caught only by a kind of failure the real wrap() does not already have.
const base = run(load(src[0])).kinds;
const MUTANTS = [
  ["drops a character at the cut", "rest.slice(k).trimStart()", "rest.slice(k + 1).trimStart()"],
  ["no hard cut when there is no space", " if (k <= lead + 4) k = max;", ""],
  ["colours shifted by one", "rc.slice(rest.length - tail.length)", "rc.slice(rest.length - tail.length + 1)"],
  ["cut at max+1", "rest.slice(0, k), rc.slice(0, k)", "rest.slice(0, k + 1), rc.slice(0, k + 1)"],
  ["no line number on first row", "first ? n :", "false ? n :"],
  ["indent 3, colours for 4", '" ".repeat(lead + 4)', '" ".repeat(lead + 3)'],
];
let missed = 0;
for (const [name, from, to] of MUTANTS) {
  if (!src[0].includes(from)) { console.log(`mutant "${name}": pattern not in wrap(), update MUTANTS`); missed++; continue; }
  const r = run(load(src[0].replace(from, to)));
  const fresh = r.fails.filter((f, i) => !base.has([...r.kinds][i]));
  console.log(`mutant "${name}": ${fresh.length ? "caught: " + fresh[0] : "MISSED"}`);
  if (!fresh.length) missed++;
}
process.exit(missed ? 1 : 0);
