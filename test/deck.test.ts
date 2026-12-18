import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { build } from "../build";
import { imageSize } from "../lib";
import { REV, slides } from "../slides";
import { linesOf, show } from "./git";

let dir = "", zip: JSZip;
const part = async (name: string) => {
  const f = zip.file(name);
  if (!f) throw new Error("no " + name + " in the deck");
  return f.async("string");
};
const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/* The text of each paragraph in the shape named name on a slide. */
function paragraphs(xml: string, name: string): string[] {
  const shape = xml.split("<p:sp>").find((sp) => sp.includes(`name="${escape(name)}"`));
  if (!shape) throw new Error(`no shape named ${name}`);
  return [...shape.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map(([, p]) => decode([...(p ?? "").matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(([, t]) => t).join("")));
}

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "deck-test-"));
  const out = join(dir, "deck.pptx");
  await build(out);
  zip = await JSZip.loadAsync(readFileSync(out));
}, 60_000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test("one slide per entry in slides.ts", () => {
  expect(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length).toBe(slides.length);
});

test("three embedded fonts, switched on", async () => {
  expect(Object.keys(zip.files).filter((f) => f.endsWith(".fntdata")).length).toBe(3);
  expect(await part("ppt/presentation.xml")).toContain('embedTrueTypeFonts="1"');
});

test("no home or temp path and no email address in any XML part", async () => {
  const leaks: string[] = [];
  for (const name of Object.keys(zip.files).filter((f) => /\.(xml|rels)$/.test(f))) {
    const hit = (await part(name)).match(/\/home\/|\/tmp\/|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/);
    if (hit) leaks.push(`${name}: ${hit[0]}`);
  }
  expect(leaks).toEqual([]);
});

test("every code panel shows its exact source lines, numbered from..to", async () => {
  for (const [i, s] of slides.entries()) {
    if (s.kind !== "content" || !s.visual || !("code" in s.visual)) continue;
    const { code, from, to } = s.visual;
    const xml = await part(`ppt/slides/slide${i + 1}.xml`);
    expect(paragraphs(xml, `Code source ${code}:${from}`)).toEqual([`${code}:${from === to ? from : `${from}-${to}`}`]);
    // A row that starts with a number opens a source line; the rows after it continue that line.
    const shown: { n: number; text: string }[] = [];
    for (const row of paragraphs(xml, `Code ${code}:${from}-${to}`)) {
      const m = /^ *(\d+) (.*)$/.exec(row);
      const last = shown.at(-1);
      if (m) shown.push({ n: Number(m[1]), text: m[2] ?? "" });
      else if (last) last.text += row;
      else throw new Error("a continuation row before any numbered row: " + row);
    }
    // Wrapping may add indent and drop spaces at a cut, so compare everything but whitespace.
    const want = linesOf(show(REV, code)).slice(from - 1, to).map((l, k) => ({ n: from + k, text: l.replace(/\s/g, "") }));
    expect(shown.map(({ n, text }) => ({ n, text: text.replace(/\s/g, "") }))).toEqual(want);
  }
});

test("pictures keep their aspect ratio", async () => {
  for (const i of slides.keys()) {
    const xml = await part(`ppt/slides/slide${i + 1}.xml`);
    for (const pic of xml.split("<p:pic>").slice(1)) {
      if (pic.includes("<a:srcRect")) continue; // cropped to cover, so its box need not match the picture
      const file = /name="Image ([^"]+)"/.exec(pic)?.[1] ?? "";
      const ext = /<a:ext cx="(\d+)" cy="(\d+)"/.exec(pic);
      const { w, h } = imageSize(readFileSync(join(import.meta.dir, "../assets", file)));
      expect({ file, ratio: Number(ext?.[1]) / Number(ext?.[2]) }).toEqual({ file, ratio: expect.closeTo(w / h, 2) });
    }
  }
});
