import { beforeAll, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "../lib";
import { slides, type Slide } from "../slides";
import { box, buildDeck, related, shape, slideOrder, type Deck } from "./pptx";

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
const COVER: Slide = { kind: "cover", title: "How UmmItOS works", subtitle: "A subtitle", shot: "desktop.jpg", alt: "a", notes: "n" };
const CJK = content("鎖機: a Cantonese title", ["Lock screen: 鎖機 (HK), 鎖定螢幕 (TW)", "English only"]);
const FIXTURE = [COVER, ALONE, LONG, SHOT, CODE, CJK];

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

  // The cover's logo ends 5.32in down the slide (assets/desktop.jpg, 1920x1080, row 766): the scrim must leave it whole.
  test("each cover's scrim starts below the logo, and its title and subtitle sit on the scrim inside the slide", async () => {
    const IN = 914400, order = await slideOrder(deck);
    const [, cy = 0] = (/<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(await deck.part("ppt/presentation.xml")) ?? []).slice(1).map(Number);
    for (const [i, s] of list.entries()) {
      if (s.kind !== "cover") continue;
      const scrim = box(shape(xml[i] ?? "", "Title scrim"));
      const layout = (await deck.part(await related(deck, order[i]?.part ?? "", { type: "slideLayout" }))).split("<p:sp>");
      const ph = (type: string) => box(layout.find((sp) => new RegExp(`<p:ph\\b[^>]*\\btype="${type}"`).test(sp)) ?? "");
      const inside = (b: ReturnType<typeof box>) => b.y >= scrim.y && b.y + b.h <= cy;
      expect({ logoClear: scrim.y >= 5.32 * IN, toBottom: scrim.y + scrim.h >= cy, title: inside(ph("title")), subtitle: inside(ph("body")) })
        .toEqual({ logoClear: true, toBottom: true, title: true, subtitle: true });
    }
  });

  // The run's language picks the glyph forms: without it, Han text renders in a Simplified Chinese face.
  test("every run with Han characters is in Hong Kong Chinese, and no other run is", () => {
    const runs = xml.flatMap((x) => [...x.matchAll(/<a:r><a:rPr\b[^>]*\blang="([^"]*)"[\s\S]*?<a:t>([^<]*)<\/a:t><\/a:r>/g)]
      .map(([, lang, t = ""]) => ({ t, lang, han: /\p{Script=Han}/u.test(t) })));
    if (list === FIXTURE) expect(runs.filter((r) => r.han).map((r) => r.t)).toEqual(["鎖機: a Cantonese title", "Lock screen: 鎖機 (HK), 鎖定螢幕 (TW)"]);
    expect(runs.filter((r) => (r.lang === "zh-HK") !== r.han)).toEqual([]);
  });

  // An app draws Han text in the theme's East Asian face; left empty, LibreOffice falls back to a Simplified one.
  test("the theme's heading and body East Asian faces are a Hong Kong or Traditional Chinese face", async () => {
    const faces = [...(await deck.part("ppt/theme/theme1.xml")).matchAll(/<a:(major|minor)Font>[\s\S]*?<a:ea typeface="([^"]*)"/g)].map(([, k, f]) => [k, f]);
    expect(faces).toEqual([["major", expect.stringMatching(/\b(HK|TC)\b/)], ["minor", expect.stringMatching(/\b(HK|TC)\b/)]]);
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
