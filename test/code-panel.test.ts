import { beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FONTS_DIR } from "../lib";
import { slides, type Slide } from "../slides";
import { box, buildDeck, paragraphs, shape, slideOrder, type Box, type Deck } from "./pptx";

const EMU_PER_PT = 12700;
const code = (file: string, from: number, to: number): Extract<Slide, { kind: "content" }> =>
  ({ kind: "content", section: "A", title: `${file}:${from}-${to}`, points: ["A point"], visual: { code: file, from, to }, notes: "n" });

// Each range lands one case of the size rule, as measured at REV 54d43e8 in the 7.33 in panel beside points.
const SHORT = code("configs/quickshell/shell.qml", 47, 51); // 5 lines of at most 29 characters
const WIDE = code("configs/quickshell/displays/Displays.qml", 215, 217); // a 40-character line: with its number, wider than the panel at 20pt
const LONG = code("configs/quickshell/shell.qml", 40, 45); // shell lines up to 103 characters wrap at every size
const TALL = code("configs/quickshell/shell.qml", 4, 24); // 21 short imports: too tall for the body at 16pt
const TOO_TALL = code("configs/quickshell/shell.qml", 4, 30); // 27 short imports: too tall even at 12pt

/* The widest character of the code font, as a share of the font size, from its hhea and head tables. */
const WIDEST = (() => {
  const f = readFileSync(join(FONTS_DIR, "JetBrainsMono-Regular.ttf"));
  const table = (tag: string) => {
    for (let i = 0; i < f.readUInt16BE(4); i++) if (f.toString("latin1", 12 + 16 * i, 16 + 16 * i) === tag) return f.readUInt32BE(20 + 16 * i);
    throw new Error("no " + tag);
  };
  return f.readUInt16BE(table("hhea") + 10) / f.readUInt16BE(table("head") + 18);
})();

/* A code panel as the presenter sees it: its label, text size, rows, and the boxes they sit in. */
type Seen = { label: string; size: number; rows: string[]; rowH: number; panel: Box; text: Box; body: Box; source: { sizes: number[]; box: Box } };

async function codePanels(deck: Deck, list: readonly Slide[]): Promise<Seen[]> {
  const order = await slideOrder(deck), seen: Seen[] = [];
  for (const [i, s] of list.entries()) {
    if (s.kind !== "content" || !s.visual || !("code" in s.visual)) continue;
    const { code: file, from, to } = s.visual, xml = await deck.part(order[i]?.part ?? "");
    const text = shape(xml, `Code ${file}:${from}-${to}`);
    const sizes = [...new Set([...text.matchAll(/<a:rPr\b[^>]* sz="(\d+)"/g)].map(([, sz]) => Number(sz) / 100))];
    if (sizes.length !== 1) throw new Error(`${file}:${from}-${to} has text sizes ${sizes.join(", ")}`);
    const spacing = /<a:lnSpc><a:spcPts val="(\d+)"\/><\/a:lnSpc>/.exec(text)?.[1];
    if (!spacing) throw new Error(`${file}:${from}-${to} has no exact line spacing`);
    const source = shape(xml, `Code source ${file}:${from}`);
    seen.push({
      label: `${file}:${from}-${to}`, size: sizes[0] ?? 0, rows: paragraphs(text), rowH: (Number(spacing) / 100) * EMU_PER_PT,
      panel: box(shape(xml, `Code panel ${file}:${from}`)), text: box(text), body: box(shape(xml, "Points")),
      source: { sizes: [...source.matchAll(/<a:rPr\b[^>]* sz="(\d+)"/g)].map(([, sz]) => Number(sz) / 100), box: box(source) },
    });
  }
  return seen;
}

const lines = (s: Slide) => (s.kind === "content" && s.visual && "code" in s.visual ? s.visual.to - s.visual.from + 1 : 0);

describe("the code panel size", () => {
  // Each fixture is built on its own, so one that cannot build fails only the tests that need it.
  const FIXTURE: Slide[] = [SHORT, WIDE, LONG, TALL];
  let talk: Seen[] = [], built: (Seen | Error)[] = [];
  const of = (s: Slide): Seen => {
    const p = built[FIXTURE.indexOf(s)];
    if (!p || p instanceof Error) throw p ?? new Error("not built");
    return p;
  };
  const fixture = () => FIXTURE.map(of);

  beforeAll(async () => {
    talk = await codePanels(await buildDeck(slides), slides);
    built = await Promise.all(FIXTURE.map((s) => buildDeck([s]).then((d) => codePanels(d, [s])).then(([p]) => p ?? new Error("no panel"), (e: Error) => e)));
  }, 60_000);

  test("every code panel in the talk is 16pt or larger", () => {
    expect(talk.length).toBeGreaterThan(0);
    expect(talk.filter((p) => p.size < 16).map(({ label, size }) => ({ label, size }))).toEqual([]);
  });

  test("code that fits one row per line at 20pt is shown at 20pt", () => {
    expect({ size: of(SHORT).size, rows: of(SHORT).rows.length }).toEqual({ size: 20, rows: lines(SHORT) });
  });

  test("code too wide for the panel at 20pt but not at 16pt keeps one row per line, at 16pt or more", () => {
    expect(of(WIDE).rows.length).toBe(lines(WIDE));
    expect(of(WIDE).size).toBeGreaterThanOrEqual(16);
  });

  test("lines that wrap at every size stay at 16pt or more, though a smaller size would wrap them less", () => {
    expect(of(LONG).rows.length).toBeGreaterThan(lines(LONG));
    expect(of(LONG).size).toBeGreaterThanOrEqual(16);
  });

  test("code too tall for 16pt is shown smaller, at 12pt or more, one row per line", () => {
    expect(of(TALL).rows.length).toBe(lines(TALL));
    expect(of(TALL).size).toBeGreaterThanOrEqual(12);
  });

  test("code too tall for 12pt stops the build", async () => {
    await expect(buildDeck([TOO_TALL])).rejects.toThrow(/12pt/);
  });

  test("every row ends inside its panel, measured at the code font's widest character", () => {
    const over = [...talk, ...fixture()].flatMap(({ label, size, rows, panel, text }) =>
      rows.filter((row) => text.x + [...row].length * WIDEST * size * EMU_PER_PT > panel.x + panel.w).map((row) => ({ label, row })));
    expect(over).toEqual([]);
  });

  test("every file label is 16pt or larger, tall enough for its line, inside its panel and above the code", () => {
    const bad = [...talk, ...fixture()].filter(({ source: { sizes, box: b }, panel, text }) =>
      !sizes.length || sizes.some((sz) => sz < 16) || b.h < Math.max(...sizes) * 1.2 * EMU_PER_PT || b.x < panel.x || b.x + b.w > panel.x + panel.w || b.y < panel.y || b.y + b.h > text.y);
    expect(bad.map((p) => ({ label: p.label, sizes: p.source.sizes }))).toEqual([]);
  });

  test("every row sits inside its panel, and the panel ends inside the body", () => {
    const out = [...talk, ...fixture()].filter(({ rows, rowH, panel, text, body }) =>
      text.y < panel.y || text.y + rows.length * rowH > panel.y + panel.h || panel.y + panel.h > body.y + body.h);
    expect(out.map((p) => p.label)).toEqual([]);
  });
});

test("points that do not fit at 24pt stop the build", async () => {
  const long = "A point long enough to need several lines in the narrow column beside code";
  const slide: Slide = { ...code("configs/quickshell/i18n/I18n.qml", 30, 32), points: [long, long, long, long, long] };
  await expect(buildDeck([slide])).rejects.toThrow(/24pt/);
});
