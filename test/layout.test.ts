import { beforeAll, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "../lib";
import { slides, type Slide } from "../slides";
import { box, buildDeck, related, shape, slideOrder, type Deck } from "./pptx";

// Positions are rounded to whole EMUs, so an edge at the slide's edge can fall a few short of it.
const TOL = 914400 / 100;
const content = (title: string, points: string[], more: Partial<Extract<Slide, { kind: "content" }>> = {}): Slide =>
  ({ kind: "content", section: "A", title, points, shot: "desktop.jpg", alt: "a", notes: "n", ...more });
const POINTS = content("Points beside the screen", ["Packages, AMD GPU, laptop, zsh", "One failed step stops the rest"]);
const PORTRAIT = content("A portrait picture keeps its shape", ["One point"], { shot: "menu.png" });
const CODE = content("Points beside code", ["One point"], { code: { file: "configs/quickshell/i18n/I18n.qml", from: 30, to: 32 } });
const PICTURE: Slide = { kind: "picture", section: "A", title: "A picture", shot: "desktop.jpg", alt: "a", caption: "A caption", notes: "n" };
const COVER: Slide = { kind: "cover", title: "How UmmItOS works", subtitle: "A subtitle", shot: "desktop.jpg", alt: "a", notes: "n" };
const CJK = content("鎖機: a Cantonese title", ["Lock screen: 鎖機 (HK), 鎖定螢幕 (TW)", "English only"]);
const STRUCK = content("A struck word", ["Plain", "Linux ~~struck~~ out", "Ends ~~struck~~"]);
const FIXTURE = [COVER, POINTS, PORTRAIT, CODE, PICTURE, CJK, STRUCK];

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

  // Every slide but the cover: the screen blurred across the slide, the sharp screen whole beside the text, never under it.
  const size = async () => (/<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(await deck.part("ppt/presentation.xml")) ?? []).slice(1).map(Number);
  const inSlide = (b: ReturnType<typeof box>, cx: number, cy: number) => b.x >= 0 && b.y >= 0 && b.x + b.w <= cx + TOL && b.y + b.h <= cy + TOL;

  test("a blurred copy of the screen covers the whole slide behind everything", async () => {
    const [cx = 0, cy = 0] = await size();
    for (const [i, s] of list.entries()) {
      if (s.kind === "cover") continue;
      const b = box(shape(xml[i] ?? "", "Backdrop")), first = /<p:(?:sp|pic)>[\s\S]*?name="([^"]*)"/.exec((xml[i] ?? "").split("<p:spTree>")[1] ?? "")?.[1];
      expect({ title: s.title, covers: b.x <= 0 && b.y <= 0 && b.x + b.w >= cx - TOL && b.y + b.h >= cy - TOL, first })
        .toEqual({ title: s.title, covers: true, first: "Backdrop" });
    }
  });

  test("the screen is shown whole, uncropped, inside the slide and clear of the title and points", async () => {
    const [cx = 0, cy = 0] = await size();
    for (const [i, s] of list.entries()) {
      if (s.kind === "cover") continue;
      const pic = shape(xml[i] ?? "", "Image " + s.shot), b = box(pic);
      const text = box(shape(xml[i] ?? "", s.kind === "content" ? "Points" : "Caption"));
      const title = /<p:ph\b[^>]*type="title"/.test(xml[i] ?? "");
      const cropped = /<a:srcRect\b[^>]*\b[lrtb]="[1-9]/.test(pic);
      expect({ title: s.title, cropped, inSlide: inSlide(b, cx, cy), clear: b.x >= text.x + text.w, titled: title })
        .toEqual({ title: s.title, cropped: false, inSlide: true, clear: true, titled: true });
    }
  });

  test("each point is one paragraph, and a ~~struck~~ part is a struck-through run", () => {
    for (const [i, s] of list.entries()) {
      if (s.kind !== "content") continue;
      const el = shape(xml[i] ?? "", "Points");
      expect({ title: s.title, paragraphs: (el.match(/<a:p>/g) ?? []).length, struck: (el.match(/strike="sngStrike"/g) ?? []).length })
        .toEqual({ title: s.title, paragraphs: s.points.length, struck: (s.points.join("").match(/~~.+?~~/g) ?? []).length });
    }
  });

  test("points are 26pt or less", () => {
    for (const [i, s] of list.entries()) if (s.kind === "content") expect({ title: s.title, size: points(xml[i] ?? "").size <= 26 }).toEqual({ title: s.title, size: true });
  });

  // A picture with a shape named "<it> outline" takes that shape's rounded corners; glass also lines up with the screen behind it.
  test("each framed picture has its outline's rounded corners, and the cover's glass shows the part of the screen behind it", async () => {
    const [cx = 0, cy = 0] = await size();
    for (const x of xml) for (const [, name = ""] of x.matchAll(/<p:cNvPr\b[^>]*name="([^"]*) outline"/g)) {
      const pic = shape(x, name), card = box(shape(x, name + " outline")), at = box(pic);
      expect({ name, round: /prst="roundRect"/.test(pic) }).toEqual({ name, round: true });
      if (!/name="Title scrim"/.test(pic)) continue;
      const [l = 0, r = 0, t = 0, b = 0] = ["l", "r", "t", "b"].map((k) => Number(new RegExp(`<a:srcRect\\b[^>]*\\b${k}="(\\d+)"`).exec(pic)?.[1] ?? 0) / 100000);
      const near = (a: number, e: number) => Math.abs(a - e) < 0.002;
      expect({ sameBox: at.x === card.x && at.y === card.y && at.w === card.w && at.h === card.h,
        lines: near(l, at.x / cx) && near(r, 1 - (at.x + at.w) / cx) && near(t, at.y / cy) && near(b, 1 - (at.y + at.h) / cy) })
        .toEqual({ sameBox: true, lines: true });
    }
  });

  // Windows look like Hyprland's: its active_border gradient (appearance.lua:16) just outside the screen, the code card and the cover's title box.
  test("the screen, each code card and the cover's title box sit in a frame filled with Hyprland's active border gradient", () => {
    const want = ["A594F9", "CDC1FF", "24273A", "8AADF4"];
    for (const [i, s] of list.entries()) {
      const names = [s.kind === "cover" ? "Title scrim" : "Image " + s.shot, ...(s.kind === "content" && s.code ? [`Code panel ${s.code.file}:${s.code.from}`] : [])];
      for (const n of names) {
        const frame = shape(xml[i] ?? "", n + " frame"), inner = box(shape(xml[i] ?? "", n)), f = box(frame);
        const stops = [...frame.matchAll(/<a:gs pos="\d+"><a:srgbClr val="(\w+)"\/><\/a:gs>/g)].map(([, c]) => c);
        expect({ n, stops, around: f.x < inner.x && f.y < inner.y && f.x + f.w > inner.x + inner.w && f.y + f.h > inner.y + inner.h })
          .toEqual({ n, stops: want, around: true });
      }
    }
  });

  test("a code card keeps clear of the points and inside the slide", async () => {
    const [cx = 0, cy = 0] = await size();
    for (const [i, s] of list.entries()) {
      if (s.kind !== "content" || !s.code) continue;
      const pts = box(shape(xml[i] ?? "", "Points")), code = box(shape(xml[i] ?? "", `Code panel ${s.code.file}:${s.code.from}`));
      expect({ title: s.title, clear: code.x >= pts.x + pts.w, inSlide: inSlide(code, cx, cy) }).toEqual({ title: s.title, clear: true, inSlide: true });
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
