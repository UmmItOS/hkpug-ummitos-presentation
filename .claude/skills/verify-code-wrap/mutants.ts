// Shows the exhaustive wrap() check catches broken versions of wrap(). Usage: bun .claude/skills/verify-code-wrap/mutants.ts
// Each mutant edits wrap()'s source text in lib.ts, strips the types with Bun.Transpiler and runs test/wrap-check.ts on it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check, type Wrap } from "../../../test/wrap-check";

const lib = readFileSync(join(import.meta.dir, "../../../lib.ts"), "utf8");
const src = /^export function\* wrap<[\s\S]*?^}\n/m.exec(lib)?.[0];
if (!src) throw new Error("no top-level `export function* wrap<` in lib.ts");
const transpiler = new Bun.Transpiler({ loader: "ts" });
const load = (ts: string): Wrap => new Function(transpiler.transformSync(ts).replace(/^export /m, "") + "\nreturn wrap;")();

const MUTANTS: [name: string, from: string, to: string][] = [
  ["the indent may fill the row (the old hang)", "Math.min(lead + 4, max - 1)", "lead + 4"],
  ["drops a character at the cut", "rest.slice(k).trimStart()", "rest.slice(k + 1).trimStart()"],
  ["no hard cut when there is no space", "if (k <= lead + 4) k = max;", ""],
  ["colours shifted by one", "rc.slice(rest.length - tail.length)", "rc.slice(rest.length - tail.length + 1)"],
  ["cut at max+1", "rest.slice(0, k), colors: rc.slice(0, k)", "rest.slice(0, k + 1), colors: rc.slice(0, k + 1)"],
  ["no line number on the first row", "n = number;", 'n = "     ";'],
  ["indent one short of its colours", '" ".repeat(indent)', '" ".repeat(indent).slice(1)'],
];

const base = check(load(src));
console.log(base.fails.length ? base.fails.map((f) => "FAIL: real wrap(): " + f).join("\n") : `real wrap(): ok, ${base.cases} cases`);
let missed = base.fails.length ? 1 : 0;
for (const [name, from, to] of MUTANTS) {
  if (!src.includes(from)) { console.log(`mutant "${name}": pattern not in wrap(), update MUTANTS`); missed++; continue; }
  const { fails } = check(load(src.replace(from, to)));
  console.log(`mutant "${name}": ${fails[0] ? "caught: " + fails[0] : "MISSED"}`);
  if (!fails[0]) missed++;
}
process.exit(missed ? 1 : 0);
