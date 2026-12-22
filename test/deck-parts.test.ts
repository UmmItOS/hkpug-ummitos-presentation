import { beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "../lib";
import { REV, short, slides, type Slide } from "../slides";
import { show } from "./git";
import { box, buildDeck, decode, paragraphs, related, shape, slideOrder, type Deck } from "./pptx";

// Two covers, a tall picture to crop, sections that change, and notes with characters XML must escape.
const FIXTURE: Slide[] = [
  { kind: "cover", title: "Opening", subtitle: "s", shot: "menu.png", alt: "a tall picture", notes: `Say "hi" & <wave>; it's 1:1` },
  { kind: "content", section: "A", title: "One", points: ["p"], shot: "menu.png", alt: "a", notes: "Notes for one" },
  { kind: "content", section: "A", title: "Two", points: ["p"], shot: "menu.png", alt: "a", notes: "Notes for two" },
  { kind: "picture", section: "B", title: "Three", shot: "menu.png", alt: "a", caption: "c", notes: "Notes for three" },
  { kind: "cover", title: "Closing", subtitle: "s", shot: "menu.png", alt: "a", notes: "Notes for the closing" },
  { kind: "content", section: "C", title: "Four", points: ["p"], shot: "menu.png", alt: "a", notes: "Notes for four" },
];

describe.each([["slides.ts", slides], ["the five minute talk", short], ["the parts fixture", FIXTURE]] as const)("the deck built from %s", (_, list) => {
  let deck: Deck;
  beforeAll(async () => {
    deck = await buildDeck(list);
  }, 60_000);

  test("each cover picture fills the slide edge to edge, cropped to fit, not stretched or boxed", async () => {
    const [, cx, cy] = (/<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(await deck.part("ppt/presentation.xml")) ?? []).map(Number);
    if (!cx || !cy) throw new Error("no slide size");
    const near = (emu: number) => Math.abs(emu) <= cx / 3840 / 2; // within half a pixel on a 4K screen
    const order = await slideOrder(deck);
    for (const [i, s] of list.entries()) {
      if (s.kind !== "cover") continue;
      const pic = shape(await deck.part(order[i]?.part ?? ""), "Image " + s.shot), b = box(pic);
      const [l, t, r, bt] = ["l", "t", "r", "b"].map((k) => Number(new RegExp(`<a:srcRect\\b[^>]*\\b${k}="(-?\\d+)"`).exec(pic)?.[1] ?? 0) / 100000) as [number, number, number, number];
      const { w, h } = imageSize(readFileSync(join(import.meta.dir, "../assets", s.shot)));
      expect({ shot: s.shot, edges: [b.x, b.y, cx - b.x - b.w, cy - b.y - b.h].every(near), cropped: Math.min(l, t, r, bt) >= 0, aspect: (w * (1 - l - r)) / (h * (1 - t - bt)) })
        .toEqual({ shot: s.shot, edges: true, cropped: true, aspect: expect.closeTo(b.w / b.h, 2) });
    }
  });

  test("each slide's speaker notes hold that slide's notes, and point back to it", async () => {
    const got = [];
    for (const { part } of await slideOrder(deck)) {
      const notes = await related(deck, part, { type: "notesSlide" });
      const body = (await deck.part(notes)).split("<p:sp>").find((sp) => sp.includes('<p:ph type="body"')) ?? "";
      got.push({ notes: paragraphs(body).join("\n"), back: (await related(deck, notes, { type: "slide" })) === part });
    }
    expect(got).toEqual(list.map((s) => ({ notes: s.notes, back: true })));
  });

  test("sections run in slide order, and a cover opens one named after its title", async () => {
    const ids = (await slideOrder(deck)).map((s) => s.id);
    const got = [...(await deck.part("ppt/presentation.xml")).matchAll(/<p14:section name="([^"]*)"[^>]*>([\s\S]*?)<\/p14:section>/g)]
      .map(([, name, body]) => ({ name: decode(name ?? ""), slides: [...(body ?? "").matchAll(/<p14:sldId id="(\d+)"\/>/g)].map(([, id]) => ids.indexOf(id ?? "")) }));
    const want: { name: string; slides: number[] }[] = [];
    for (const [i, s] of list.entries()) {
      const name = s.kind === "cover" ? s.title : s.section, last = want.at(-1);
      if (last?.name === name) last.slides.push(i);
      else want.push({ name, slides: [i] });
    }
    expect(got).toEqual(want);
  });

  test("the theme's colour scheme is complete, in schema order, and uses the shell's own colours from Theme.qml at REV", async () => {
    const scheme = /<a:clrScheme name="([^"]*)">([\s\S]*?)<\/a:clrScheme>/.exec(await deck.part("ppt/theme/theme1.xml"));
    const slots = [...(scheme?.[2] ?? "").matchAll(/<a:(\w+)>([\s\S]*?)<\/a:\1>/g)].map(([, slot, v]) => [slot, /^<a:srgbClr val="([0-9A-F]{6})"\/>$/i.exec(v ?? "")?.[1]?.toUpperCase() ?? v]);
    expect({ name: scheme?.[1], slots: slots.map(([s]) => s), srgb: slots.filter(([, v]) => !/^[0-9A-F]{6}$/.test(v ?? "")) })
      .toEqual({ name: "UmmItOS", slots: ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"], srgb: [] });
    // Text is lt1; the shell's accent, and its good, warn and urgent colours, are accents 1, 3, 4 and 5.
    const qml = Object.fromEntries([...show(REV, "configs/quickshell/Theme.qml").matchAll(/readonly property color (\w+): "#([0-9a-fA-F]{6})"/g)].map(([, k, v]) => [k, v?.toUpperCase()]));
    const theme = Object.fromEntries(slots);
    expect({ lt1: theme.lt1, accent1: theme.accent1, accent3: theme.accent3, accent4: theme.accent4, accent5: theme.accent5 })
      .toEqual({ lt1: qml.fg, accent1: qml.defaultAccent, accent3: qml.good, accent4: qml.warn, accent5: qml.urgent });
  });
});

test("a section that comes back after another stops the build", async () => {
  const at = (section: string, title: string): Slide => ({ kind: "content", section, title, points: ["p"], shot: "menu.png", alt: "a", notes: "n" });
  await expect(buildDeck([at("A", "1"), at("B", "2"), at("A", "3")])).rejects.toThrow(/comes back/);
});
