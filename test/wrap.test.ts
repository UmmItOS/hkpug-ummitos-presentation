import { expect, test } from "bun:test";
import { wrap } from "../lib";
import { check, LEN } from "./wrap-check";

test(`wrap keeps every character in order and in its colour, for every line over {"a"," "} up to ${LEN} and every max`, () => {
  const { cases, fails } = check(wrap);
  // Lines of length 0..LEN over two letters, times LEN widths.
  expect(cases).toBe((2 ** (LEN + 1) - 1) * LEN);
  expect(fails).toEqual([]);
}, 60_000);

test("a line that fits stays one numbered row", () => {
  expect([...wrap("ab", ["x", "y"], 5, "  7 ", "pad")]).toEqual([{ number: "  7 ", text: "ab", colors: ["x", "y"] }]);
});
