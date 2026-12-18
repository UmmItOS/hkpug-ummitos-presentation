import { expect, test } from "bun:test";
import { SYNTAX, tokens, wrap } from "../lib";
import { check, LEN } from "./wrap-check";

const none = () => false;

test(`wrap keeps every character in order and in its colour, for every line over {"a"," "} up to ${LEN} and every max`, () => {
  const { cases, fails } = check(wrap);
  // Lines of length 0..LEN over two letters, times LEN widths.
  expect(cases).toBe((2 ** (LEN + 1) - 1) * LEN);
  expect(fails).toEqual([]);
}, 60_000);

test("a line with no space to break at is cut after a dot or bracket, not inside a name", () => {
  const line = "root.script(root.restorePlan(x))", cols = [...line].map((_, i) => i);
  const rows = [...wrap(line, cols, 20, "  9 ", -1, none)];
  expect(rows.map((r) => r.text)).toEqual(["root.script(root.", "    restorePlan(x))"]);
  expect(rows[1]?.colors).toEqual([-1, -1, -1, -1, ...cols.slice(17)]);
});

test("a line that fits stays one numbered row", () => {
  expect([...wrap("ab", ["x", "y"], 5, "  7 ", "pad", none)]).toEqual([{ number: "  7 ", text: "ab", colors: ["x", "y"] }]);
});

// shortcuts.lua:16 as its panel shows it. Cut at a space inside the string, a row would start with a lone quote and lose the string's last space.
const LUA = '    return run("qs -c ummitos ipc call " .. target .. " " .. fn)', STRING = '"qs -c ummitos ipc call "';
const luaRows = (max: number) =>
  [...wrap(LUA, tokens(LUA, "lua").flatMap(([t, c]) => Array.from(t, () => c)), max, "  16 ", SYNTAX.plain, (c) => c === SYNTAX.string)];

test("a string with spaces is never cut at one of them when a row can hold it whole", () => {
  // From a continuation row's indent (8) plus the string's 25 characters, a row can hold the whole string.
  for (let max = 8 + STRING.length; max < LUA.length; max++)
    expect({ max, rows: luaRows(max).filter((r) => r.text.includes(STRING)).length }).toEqual({ max, rows: 1 });
});

test("every character of a string, its spaces too, is shown at every width", () => {
  const strings = (rows: ReturnType<typeof luaRows>) => rows.flatMap((r) => [...r.text].filter((_, k) => r.colors[k] === SYNTAX.string)).join("");
  for (let max = 1; max < LUA.length; max++) expect({ max, strings: strings(luaRows(max)) }).toEqual({ max, strings: STRING + '" "' });
});
