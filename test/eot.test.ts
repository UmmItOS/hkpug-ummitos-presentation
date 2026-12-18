import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { eot, FONTS_DIR } from "../lib";

// The family each shipped font must announce, from its file name.
const FAMILY: Record<string, string> = { "Inter-Regular.ttf": "Inter", "Inter-Bold.ttf": "Inter", "JetBrainsMono-Regular.ttf": "JetBrains Mono" };
const fonts = readdirSync(FONTS_DIR).filter((f) => f.endsWith(".ttf"));

/* Where the table directory entry for tag sits, from the TrueType header. */
function entry(ttf: Buffer, tag: string): number {
  for (let i = 0; i < ttf.readUInt16BE(4); i++) if (ttf.toString("latin1", 12 + 16 * i, 16 + 16 * i) === tag) return 12 + 16 * i;
  throw new Error("no " + tag);
}

test("fonts/ holds the three embedded fonts", () => {
  expect(fonts.sort()).toEqual(Object.keys(FAMILY).sort());
});

describe.each(fonts)("eot(%s)", (name) => {
  const ttf = readFileSync(join(FONTS_DIR, name));
  const out = eot(ttf);

  test("header: total length, font data size, version and magic", () => {
    expect(out.readUInt32LE(0)).toBe(out.length);
    expect(out.readUInt32LE(4)).toBe(ttf.length);
    expect(out.readUInt32LE(8)).toBe(0x00020001);
    expect(out.readUInt16LE(34)).toBe(0x504c);
  });

  test("the TrueType bytes come last, unchanged", () => {
    expect(out.subarray(out.length - ttf.length).equals(ttf)).toBe(true);
  });

  test("the family name follows the fixed header", () => {
    const size = out.readUInt16LE(82);
    expect(out.subarray(84, 84 + size).toString("utf16le")).toBe(FAMILY[name] ?? "");
  });

  test("throws when fsType restricts embedding", () => {
    const copy = Buffer.from(ttf);
    copy.writeUInt16BE(0x0002, copy.readUInt32BE(entry(copy, "OS/2") + 8) + 8);
    expect(() => eot(copy)).toThrow(/fsType/);
  });

  test("throws when the font has no glyf table", () => {
    const copy = Buffer.from(ttf);
    copy.write("glyX", entry(copy, "glyf"), "latin1");
    expect(() => eot(copy)).toThrow(/glyf/);
  });
});
