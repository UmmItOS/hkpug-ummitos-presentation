import { expect, test } from "bun:test";
import { wrap } from "../lib";
import { check, LEN } from "./wrap-check";

test(`wrap keeps every character in order and in its colour, for every line over {"a"," "} up to ${LEN} and every max`, () => {
  const { cases, fails } = check(wrap);
  // Lines of length 0..LEN over two letters, times LEN widths.
  expect(cases).toBe((2 ** (LEN + 1) - 1) * LEN);
  expect(fails).toEqual([]);
}, 60_000);

test("a line with no space to break at is cut after a dot or bracket, not inside a name", () => {
  const line = "root.script(root.restorePlan(x))", cols = [...line].map((_, i) => i);
  const rows = [...wrap(line, cols, 20, "  9 ", -1)];
  expect(rows.map((r) => r.text)).toEqual(["root.script(root.", "    restorePlan(x))"]);
  expect(rows[1]?.colors).toEqual([-1, -1, -1, -1, ...cols.slice(17)]);
});

test("a line that fits stays one numbered row", () => {
  expect([...wrap("ab", ["x", "y"], 5, "  7 ", "pad")]).toEqual([{ number: "  7 ", text: "ab", colors: ["x", "y"] }]);
});
