import { beforeAll, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "../lib";
import { slides, type Slide } from "../slides";
import { box, buildDeck, shape, slideOrder, type Deck } from "./pptx";

const ASSETS = join(import.meta.dir, "../assets");
// The widest picture: centred in the box beside points it would sit lower than the points, so top alignment shows.
const WIDE = readdirSync(ASSETS).filter((f) => /\.(jpe?g|png)$/.test(f))
  .map((f) => ({ f, ...imageSize(readFileSync(join(ASSETS, f))) })).sort((a, b) => b.w / b.h - a.w / a.h)[0];
if (!WIDE || WIDE.w / WIDE.h < 1.3) throw new Error("no picture in assets/ wider than 1.3:1");

const content = (title: string, points: string[], visual?: Extract<Slide, { kind: "content" }>["visual"]): Slide =>
  ({ kind: "content", section: "A", title, points, visual, notes: "n" });
const ALONE = content("Short points alone", ["Packages, AMD GPU, laptop, zsh", "One failed step stops the rest"]);
const LONG = content("Long points alone", Array(5).fill("A point long enough to wrap across the whole width of the slide at 36pt"));
const SHOT = content("Points beside a picture", ["One point", "Two points"], { shot: WIDE.f, alt: "a" });
const CODE = content("Points beside code", ["One point"], { code: "configs/quickshell/i18n/I18n.qml", from: 30, to: 32 });
const FIXTURE = [ALONE, LONG, SHOT, CODE];

type Points = { size: number; anchor: string; box: ReturnType<typeof box> };
const points = (xml: string): Points => {
  const el = shape(xml, "Points"), sizes = [...new Set([...el.matchAll(/<a:rPr\b[^>]* sz="(\d+)"/g)].map(([, sz]) => Number(sz) / 100))];
  if (sizes.length !== 1) throw new Error("points in sizes " + sizes.join(", "));
  return { size: sizes[0] ?? 0, anchor: /<a:bodyPr\b[^>]* anchor="(\w+)"/.exec(el)?.[1] ?? "t", box: box(el) };
};

describe.each([["slides.ts", slides], ["the layout fixture", FIXTURE]] as const)("the deck built from %s", (_, list) => {
  let deck: Deck, xml: string[] = [];
  beforeAll(async () => {
    deck = await buildDeck(list);
    xml = await Promise.all((await slideOrder(deck)).map(({ part }) => deck.part(part)));
  }, 60_000);

  test("points beside a visual are at most 28pt and at the top; points alone sit in the middle", () => {
    const got = list.flatMap((s, i) => (s.kind === "content" ? [{ title: s.title, ...points(xml[i] ?? "") }] : []));
    expect(got.map(({ title, size, anchor }) => ({ title, beside: size <= 28 && anchor === "t", alone: anchor === "ctr" })))
      .toEqual(list.flatMap((s) => (s.kind === "content" ? [{ title: s.title, beside: !!s.visual, alone: !s.visual }] : [])));
  });

  test("a picture beside points starts at the points' top", () => {
    for (const [i, s] of list.entries()) {
      if (s.kind !== "content" || !s.visual || !("shot" in s.visual)) continue;
      expect({ title: s.title, top: box(shape(xml[i] ?? "", "Image " + s.visual.shot)).y }).toEqual({ title: s.title, top: points(xml[i] ?? "").box.y });
    }
  });
});

describe("points alone", () => {
  let deck: Deck;
  beforeAll(async () => {
    deck = await buildDeck([ALONE, LONG]);
  }, 60_000);
  const at = async (i: number) => points(await deck.part((await slideOrder(deck))[i]?.part ?? ""));

  test("are 36pt when they fit", async () => {
    expect((await at(0)).size).toBe(36);
  });

  test("shrink, down to 24pt, when they do not fit at 36pt", async () => {
    const { size } = await at(1);
    expect(size >= 24 && size < 36).toBe(true);
  });
});
