import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { build, type Panel } from "../build";
import { imageSize } from "../lib";
import { REV, short, slides, type Slide } from "../slides";
import { linesOf, show } from "./git";

// Every layout slides.ts may not use yet: a portrait picture, the panel on the right, and code long enough to wrap.
const FIXTURE: Slide[] = [
  { kind: "content", section: "A", title: "A portrait picture", points: ["One point", "Two points"], shot: "menu.png", alt: "menu", notes: "n" },
  { kind: "content", section: "A", title: "Points on the right", points: ["Only points here"], shot: "desktop.jpg", alt: "a", notes: "n" },
  { kind: "content", section: "B", title: "Code that wraps", points: ["Long shell lines"], shot: "desktop.jpg", alt: "a", code: { file: "configs/quickshell/shell.qml", from: 40, to: 45 }, notes: "n" },
  { kind: "picture", section: "B", title: "A picture", shot: "menu.png", alt: "menu", caption: "A caption", notes: "n" },
];

const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/* The text of each paragraph in the shape named name on a slide. */
function paragraphs(xml: string, name: string): string[] {
  const shape = xml.split("<p:sp>").find((sp) => sp.includes(`name="${escape(name)}"`));
  if (!shape) throw new Error(`no shape named ${name}`);
  return [...shape.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map(([, p]) => decode([...(p ?? "").matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(([, t]) => t).join("")));
}

// The list, and how many of its code panels must wrap a line (the talk itself is not pinned: its content changes).
describe.each([["slides.ts", slides, null], ["the five minute talk", short, null], ["the layout fixture", FIXTURE, 1]] as const)("the deck built from %s", (_, list, wraps) => {
  let dir = "", zip: JSZip, panels: Panel[] = [];
  const part = async (name: string) => {
    const f = zip.file(name);
    if (!f) throw new Error("no " + name + " in the deck");
    return f.async("string");
  };

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), "deck-test-"));
    const out = join(dir, "deck.pptx");
    panels = await build(out, list);
    zip = await JSZip.loadAsync(readFileSync(out));
  }, 60_000);
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  test("one slide per entry in the list", () => {
    expect(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length).toBe(list.length);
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

  // DrawingML's CT_TextParagraph allows one a:pPr, before the runs; PowerPoint may offer to repair a file with more.
  test("every paragraph in every part has at most one a:pPr, and it comes first", async () => {
    const bad: string[] = [];
    for (const name of Object.keys(zip.files).filter((f) => /^ppt\/.*\.xml$/.test(f)))
      for (const [, p = ""] of (await part(name)).matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)) {
        const at = [...p.matchAll(/<a:pPr\b/g)].map((m) => m.index);
        if (at.length > 1 || (at.length === 1 && at[0] !== 0)) bad.push(`${name}: ${at.length} a:pPr in "${decode(p.replace(/<[^>]+>/g, ""))}"`);
      }
    expect(bad).toEqual([]);
  });

  test("every code panel shows its exact source lines, numbered from..to", async () => {
    for (const [i, s] of list.entries()) {
      if (s.kind !== "content" || !s.code) continue;
      const { file: code, from, to } = s.code;
      const xml = await part(`ppt/slides/slide${i + 1}.xml`);
      expect(paragraphs(xml, `Code source ${code}:${from}`)).toEqual([`${code}:${from === to ? from : `${from}-${to}`}`]);
      // A row that starts with a number opens a source line; the rows after it continue that line.
      const shown: { n: number; rows: string[] }[] = [];
      for (const row of paragraphs(xml, `Code ${code}:${from}-${to}`)) {
        const m = /^ *(\d+) (.*)$/.exec(row);
        const last = shown.at(-1);
        if (m) shown.push({ n: Number(m[1]), rows: [m[2] ?? ""] });
        else if (last) last.rows.push(row);
        else throw new Error("a continuation row before any numbered row: " + row);
      }
      // The lines, tabs as 4 spaces, less the indent they all share.
      const lines = linesOf(show(REV, code)).slice(from - 1, to).map((l) => l.replace(/\t/g, "    "));
      const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length));
      // A line on one row is shown exactly. Wrapping adds indent and drops spaces at a cut, so a wrapped line is compared without whitespace.
      const flat = (t: string) => t.replace(/\s/g, "");
      const wrapped = (k: number) => (shown[k]?.rows.length ?? 1) > 1;
      expect(shown.map(({ n, rows }, k) => ({ n, text: wrapped(k) ? flat(rows.join("")) : rows[0] })))
        .toEqual(lines.map((l, k) => ({ n: from + k, text: wrapped(k) ? flat(l) : l.slice(ind) })));
    }
  });

  test("pictures keep their aspect ratio", async () => {
    for (const i of list.keys()) {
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

  test.if(wraps !== null)(`${wraps} code panel(s) wrap a line`, () => {
    const ranges = list.flatMap((s) => (s.kind === "content" && s.code ? [s.code.to - s.code.from + 1] : []));
    expect(panels.filter((p, i) => p.rows > (ranges[i] ?? Infinity)).length).toBe(wraps!);
  });
});
