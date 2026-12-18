import { beforeAll, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "../lib";
import { slides, type Slide } from "../slides";
import { box, buildDeck, related, shape, slideOrder, type Deck } from "./pptx";

// Positions are rounded to whole EMUs, so an edge at the slide's edge can fall a few short of it.
const TOL = 914400 / 100;
const content = (title: string, points: string[], more: Partial<Extract<Slide, { kind: "content" }>> = {}): Slide =>
  ({ kind: "content", section: "A", title, points, shot: "backdrop.jpg", alt: "a", notes: "n", ...more });
const LEFT = content("Points on the left", ["Packages, AMD GPU, laptop, zsh", "One failed step stops the rest"]);
const RIGHT = content("Points on the right of the screen", ["One point", "Two points"], { panel: "right" });
const PORTRAIT = content("A portrait picture still fills the slide", ["One point"], { shot: "menu.png" });
const CODE = content("Points beside code", ["One point"], { code: { file: "configs/quickshell/i18n/I18n.qml", from: 30, to: 32 } });
const PICTURE: Slide = { kind: "picture", section: "A", title: "A picture", shot: "displays.jpg", alt: "a", caption: "A caption", panel: "right", notes: "n" };
const COVER: Slide = { kind: "cover", title: "How UmmItOS works", subtitle: "A subtitle", shot: "desktop.jpg", alt: "a", notes: "n" };
const CJK = content("鎖機: a Cantonese title", ["Lock screen: 鎖機 (HK), 鎖定螢幕 (TW)", "English only"]);
const FIXTURE = [COVER, LEFT, RIGHT, PORTRAIT, CODE, PICTURE, CJK];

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

  // Every slide is the whole screen, with its title and points on a dark panel on one side and any code on the other.
  test("each picture covers the whole slide", async () => {
    const [cx = 0, cy = 0] = (/<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(await deck.part("ppt/presentation.xml")) ?? []).slice(1).map(Number);
    for (const [i, s] of list.entries()) {
      const b = box(shape(xml[i] ?? "", "Image " + s.shot));
      expect({ title: s.title, covers: b.x <= 0 && b.y <= 0 && b.x + b.w >= cx - TOL && b.y + b.h >= cy - TOL }).toEqual({ title: s.title, covers: true });
    }
  });

  test("the points or caption sit inside the text panel, on the slide's side, at 28pt or less", async () => {
    const [cx = 0] = (/<p:sldSz cx="(\d+)"/.exec(await deck.part("ppt/presentation.xml")) ?? []).slice(1).map(Number);
    for (const [i, s] of list.entries()) {
      if (s.kind === "cover") continue;
      const panel = box(shape(xml[i] ?? "", "Text panel")), text = box(shape(xml[i] ?? "", s.kind === "content" ? "Points" : "Caption"));
      const inside = text.x >= panel.x && text.x + text.w <= panel.x + panel.w;
      const side = panel.x + panel.w / 2 < cx / 2 ? "left" : "right";
      const small = s.kind === "picture" || points(xml[i] ?? "").size <= 28;
      expect({ title: s.title, inside, side, small }).toEqual({ title: s.title, inside: true, side: s.panel ?? "left", small: true });
    }
  });

  // The glass is the slide's own picture, blurred: it must show the part of the screen right behind its card.
  test("each glass card shows the part of the screen behind it, with the card's corners", async () => {
    const [cx = 0, cy = 0] = (/<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(await deck.part("ppt/presentation.xml")) ?? []).slice(1).map(Number);
    for (const x of xml) for (const [, name] of x.matchAll(/name="Glass ([^"]*)"/g)) {
      const pic = shape(x, "Glass " + name), card = box(shape(x, name ?? "")), at = box(pic);
      const [l = 0, r = 0, t = 0, b = 0] = ["l", "r", "t", "b"].map((k) => Number(new RegExp(`<a:srcRect\\b[^>]*\\b${k}="(\\d+)"`).exec(pic)?.[1] ?? 0) / 100000);
      const near = (a: number, e: number) => Math.abs(a - e) < 0.002;
      expect({ name, sameBox: at.x === card.x && at.y === card.y && at.w === card.w && at.h === card.h,
        lines: near(l, card.x / cx) && near(r, 1 - (card.x + card.w) / cx) && near(t, card.y / cy) && near(b, 1 - (card.y + card.h) / cy),
        round: /prst="roundRect"/.test(pic) })
        .toEqual({ name, sameBox: true, lines: true, round: true });
    }
  });

  test("a code panel stays off the text panel", () => {
    for (const [i, s] of list.entries()) {
      if (s.kind !== "content" || !s.code) continue;
      const panel = box(shape(xml[i] ?? "", "Text panel")), code = box(shape(xml[i] ?? "", `Code panel ${s.code.file}:${s.code.from}`));
      expect({ title: s.title, clear: code.x >= panel.x + panel.w }).toEqual({ title: s.title, clear: true });
    }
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
      const inside = (b: ReturnType<typeof box>) => b.y >= scrim.y && b.y + b.h <= scrim.y + scrim.h;
      expect({ logoClear: scrim.y >= 5.32 * IN, onSlide: scrim.y + scrim.h <= cy, title: inside(ph("title")), subtitle: inside(ph("body")) })
        .toEqual({ logoClear: true, onSlide: true, title: true, subtitle: true });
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
});
