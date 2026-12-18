import { expect, test } from "bun:test";
import { SYNTAX, tokens } from "../lib";

const colourOf = (line: string, lang: string, text: string) => tokens(line, lang).find(([t]) => t === text)?.[1];

test("tokens cover the whole line, in order", () => {
  const line = 'property color accent: "#5003c0" // purple, 12';
  expect(tokens(line, "qml").map(([t]) => t).join("")).toBe(line);
});

test('"#5003c0" inside a string stays one string token, in every language', () => {
  for (const lang of ["qml", "sh", "py", "lua", "json", "ts"]) expect(colourOf('x = "#5003c0"', lang, '"#5003c0"')).toBe(SYNTAX.string);
  expect(colourOf("x = 'a # b'", "sh", "'a # b'")).toBe(SYNTAX.string);
});

test("each language's comments", () => {
  expect(colourOf("width: 2 // half", "qml", "// half")).toBe(SYNTAX.comment);
  expect(colourOf("a /* note", "ts", "/* note")).toBe(SYNTAX.comment);
  expect(colourOf("echo hi # note", "sh", "# note")).toBe(SYNTAX.comment);
  expect(colourOf("x = 1  # note", "py", "# note")).toBe(SYNTAX.comment);
  expect(colourOf("local x = 1 -- note", "lua", "-- note")).toBe(SYNTAX.comment);
  expect(tokens('{"a": 1} // no', "json").some(([, c]) => c === SYNTAX.comment)).toBe(false);
  expect(tokens("x = 1 # no", "qml").some(([, c]) => c === SYNTAX.comment)).toBe(false);
});

test("numbers and keywords", () => {
  expect(colourOf("radius: 12.5", "qml", "12.5")).toBe(SYNTAX.number);
  expect(colourOf("local n = 3", "lua", "3")).toBe(SYNTAX.number);
  expect(colourOf("readonly property int x", "qml", "readonly")).toBe(SYNTAX.keyword);
  expect(colourOf("def pop():", "py", "def")).toBe(SYNTAX.keyword);
  expect(colourOf("const a = b", "ts", "b")).toBe(SYNTAX.plain);
  expect(colourOf("x2 = 1", "py", "x2")).toBe(SYNTAX.plain);
});
