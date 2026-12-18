// Builds ummitos-how-it-works.pptx from slides.ts: bun install && bun run build
// Code is read from the UmmItOS repo at REV: $UMMITOS_REPO, or ../UmmItOS beside this repo.
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import PptxGenJS from "pptxgenjs";
import { BG, DIM, FONT, LIGHT, PANEL, SYNTAX, finish, gitShow, imageSize, tokens, ummitosRepo, wrap, type Row, type Theme } from "./lib";
import { REV, slides, type Side, type Slide } from "./slides";

const THEME: Theme = { name: "UmmItOS", colors: {
  dk1: "0B0A14", lt1: "E8E8F0", dk2: "1A1730", lt2: "A9A9C0",
  accent1: "5003C0", accent2: "B27AF5", accent3: "6BDF9A", accent4: "FFC46B", accent5: "FF6B6B", accent6: "7C3AED",
  hlink: "B27AF5", folHlink: "CCA5FE" }, eastAsian: "Noto Sans CJK HK" };

// Slide geometry in inches. Every slide is a full-screen picture; the title and points sit on a dark panel at its left.
const W = 13.333, H = 7.5, M = 0.6, SCRIM = 5.45, POINTS_Y = 2.0;
// The text sits on a frosted-glass card floating over the screen, inset from the slide's edge, on the left or right.
const EDGE = 0.3, PAD = 0.3, CARD_W = 5.6, TEXT_W = CARD_W - 2 * PAD;
const cardX = (side: Side) => (side === "right" ? W - EDGE - CARD_W : EDGE);
const CODE_X = EDGE + CARD_W + 0.3, GLASS_R = 0.22;
const master = (side: Side) => (side === "right" ? "CONTENT_RIGHT" : "CONTENT");
const asset = (f: string) => join(import.meta.dir, "assets", f);

type Box = { x: number; y: number; w: number; h: number };
export type Panel = { label: string; size: number; rows: number };

/* Points as bullets, at the largest size from top down to 24pt whose estimated height fits the box. */
function pointsSize(points: string[], w: number, h: number, top: number): number {
  for (let size = top; size >= 24; size--) {
    const perLine = Math.floor(((w - 0.45) * 72) / (size * 0.56));
    const lines = points.reduce((n, p) => n + Math.ceil(p.length / perLine), 0);
    if (lines * size * 1.2 / 72 + (points.length - 1) * size * 0.6 / 72 <= h) return size;
  }
  throw new Error(`points do not fit at 24pt: ${points.join(" / ")}`);
}

export async function build(out: string, list: readonly Slide[] = slides): Promise<Panel[]> {
  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_WIDE";
  pres.theme = { headFontFace: FONT.head, bodyFontFace: FONT.body };
  pres.title = "How UmmItOS works";
  const SH = pres.ShapeType, panels: Panel[] = [], repo = ummitosRepo();

  pres.defineSlideMaster({ title: "COVER", background: { color: BG }, objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 5.55, w: 9, h: 0.95, fontSize: 54, bold: true, color: LIGHT, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 6.55, w: 9, h: 0.5, fontSize: 24, color: LIGHT, align: "left", valign: "middle", margin: 0 }, text: "" } } ] });
  // One master per side of the text panel, so the title placeholder sits on the panel.
  for (const side of ["left", "right"] as const)
    pres.defineSlideMaster({ title: master(side), background: { color: BG }, objects: [
      { placeholder: { options: { name: "title", type: "title", x: cardX(side) + PAD, y: 0.6, w: TEXT_W, h: 1.3, fontSize: 28, bold: true, color: LIGHT, align: "left", valign: "top", margin: 0 }, text: "" } } ],
      slideNumber: { x: 12.18, y: 7.05, w: 0.55, h: 0.28, fontSize: 10, color: DIM, align: "right" } });

  type S = PptxGenJS.Slide;
  // Han text is tagged Hong Kong Chinese, so PowerPoint and LibreOffice pick a Traditional face, not a Simplified one.
  const zh = (text: string) => (/\p{Script=Han}/u.test(text) ? { lang: "zh-HK" } : {});
  const T = (s: S, text: string | PptxGenJS.TextProps[], o: PptxGenJS.TextPropsOptions) =>
    s.addText(typeof text === "string" ? text : text.map((r) => ({ ...r, options: { ...r.options, ...zh(r.text ?? "") } })),
      { isTextBox: true, margin: 0, color: LIGHT, fontSize: 16, valign: "top", ...o, ...(typeof text === "string" ? zh(text) : {}) });
  // Full-bleed: scaled to cover the slide, aspect kept, the overflow cropped.
  const bleed = (s: S, file: string, alt: string) => {
    const { w: iw, h: ih } = imageSize(readFileSync(asset(file)));
    const k = Math.max(W / iw, H / ih);
    s.addImage({ path: asset(file), x: 0, y: 0, w: iw * k, h: ih * k, sizing: { type: "cover", w: W, h: H }, altText: alt, objectName: "Image " + file });
  };
  // The picture under its title and points: dimmed on the left only, so the rest of the screen stays bright.
  // Frosted glass: the blurred, dimmed copy of the slide's picture (stills/blur.sh), cropped to the card so it lines up
  // with the screen behind it, under a faint edge. finish() rounds its corners.
  const glass = (s: S, shot: string, b: Box, name: string, tint?: PptxGenJS.ShapeFillProps) => {
    const blur = join(import.meta.dir, "assets", "blur", shot.replace(/\.\w+$/, ".jpg"));
    s.addImage({ path: blur, x: b.x, y: b.y, w: W, h: H, sizing: { type: "crop", x: b.x, y: b.y, w: b.w, h: b.h }, altText: "Decorative: the picture behind, blurred", objectName: "Glass " + name });
    s.addShape(SH.roundRect, { ...b, rectRadius: GLASS_R, fill: tint ?? { type: "none" }, line: { color: "FFFFFF", transparency: 78, width: 1 }, objectName: name });
  };
  const full = (d: { section: string; title: string; shot: string; alt: string; panel?: Side; notes: string }) => {
    const side = d.panel ?? "left", s = slide(master(side), d.section, d.notes), x0 = cardX(side);
    bleed(s, d.shot, d.alt);
    glass(s, d.shot, { x: x0, y: EDGE, w: CARD_W, h: H - 2 * EDGE }, "Text panel");
    s.addText(d.title, { placeholder: "title", ...zh(d.title) });
    return { s, x: x0 + PAD };
  };

  // Sections run in slide order; a cover opens its own, named after its title.
  const sections: string[] = [];
  const slide = (name: string, section: string, notes: string) => {
    if (sections.at(-1) !== section) {
      if (sections.includes(section)) throw new Error(`section "${section}" comes back after another section`);
      sections.push(section);
      pres.addSection({ title: section });
    }
    const s = pres.addSlide({ masterName: name, sectionTitle: section });
    s.addNotes(notes);
    return s;
  };

  /* Exact lines from..to of file at REV, dedented, wrapped only where too long, in a panel at the top of box. */
  function code(s: S, shot: string, file: string, from: number, to: number, box: Box) {
    const all = gitShow(repo, REV, file);
    if (from < 1 || to < from || to > all.length) throw new Error(`${file}:${from}-${to} is not inside its ${all.length} lines`);
    let src = all.slice(from - 1, to).map((l) => l.replace(/\t/g, "    "));
    const ind = Math.min(...src.filter((l) => l.trim()).map((l) => l.search(/[^ ]/)));
    src = src.map((l) => l.slice(ind));
    const lang = extname(file).slice(1), padX = 0.15, headH = 0.46;
    const layout = (size: number): Row<string>[] => {
      const max = Math.floor(((box.w - 2 * padX - 0.05) * 72) / (size * 0.602)) - 5;
      return src.flatMap((l, i) => [...wrap(l, tokens(l, lang).flatMap(([t, c]) => Array.from(t, () => c)), max, String(from + i).padStart(4) + " ", LIGHT, (c) => c === SYNTAX.string)]);
    };
    // Fewest rows at 16pt or more, then the largest size; under 16pt only when nothing fits at 16pt or more.
    const fit = (size: number) => { const rows = layout(size); return rows.length * size * 1.2 / 72 <= box.h - headH - 0.2 ? rows : undefined; };
    let best: { size: number; rows: Row<string>[] } | undefined;
    for (let size = 20; size >= 12; size -= 0.5) {
      const rows = fit(size);
      if (rows && (!best || (best.size < 16 === size < 16 && rows.length < best.rows.length))) best = { size, rows };
    }
    if (!best) throw new Error(`${file}:${from}-${to} does not fit at 12pt (${layout(12).length} rows)`);
    const { size, rows } = best, lineH = size * 1.2 / 72, h = headH + 0.2 + rows.length * lineH;
    const label = `${file}:${from === to ? from : from + "-" + to}`;
    glass(s, shot, { ...box, h }, `Code panel ${file}:${from}`, { color: PANEL, transparency: 35 });
    T(s, label, { x: box.x + padX, y: box.y + 0.06, w: box.w - 2 * padX, h: headH - 0.06, fontSize: 16, bold: true, color: "accent2", valign: "middle", objectName: `Code source ${file}:${from}` });
    const runs: PptxGenJS.TextProps[] = [];
    rows.forEach(({ number, text, colors }, r) => {
      const tk: [string, string][] = [[number, DIM]];
      [...text].forEach((ch, k) => {
        const p = tk[tk.length - 1];
        if (p && tk.length > 1 && p[1] === colors[k]) p[0] += ch; else tk.push([ch, colors[k] ?? LIGHT]);
      });
      tk.forEach(([t, color], k) => runs.push({ text: t, options: { color, breakLine: k === tk.length - 1 && r < rows.length - 1 } }));
    });
    T(s, runs, { x: box.x + padX, y: box.y + headH + 0.06, w: box.w - 2 * padX + 0.1, h: h - headH - 0.12, fontFace: FONT.mono, fontSize: size, lineSpacing: size * 1.2, wrap: false, objectName: `Code ${file}:${from}-${to}` });
    panels.push({ label, size, rows: rows.length });
  }

  function draw(d: Slide) {
    switch (d.kind) {
      case "cover": {
        const s = slide("COVER", d.title, d.notes);
        bleed(s, d.shot, d.alt);
        // Below the cover's logo (its base is 5.32in down), behind the title and subtitle.
        glass(s, d.shot, { x: EDGE, y: SCRIM, w: 9.8, h: H - SCRIM - EDGE }, "Title scrim");
        s.addText(d.title, { placeholder: "title", ...zh(d.title) });
        s.addText(d.subtitle, { placeholder: "body", ...zh(d.subtitle) });
        return;
      }
      case "content": {
        const { s, x } = full(d), h = H - EDGE - PAD - POINTS_Y, size = pointsSize(d.points, TEXT_W, h, 28);
        T(s, d.points.map((p, i) => ({ text: p, options: { bullet: { indent: 24 }, breakLine: i < d.points.length - 1 } })),
          { x, y: POINTS_Y, w: TEXT_W, h, fontSize: size, paraSpaceAfter: size * 0.6, objectName: "Points" });
        if (d.code && d.panel === "right") throw new Error(`${d.title}: code sits right of the points, so its panel must be left`);
        if (d.code) code(s, d.shot, d.code.file, d.code.from, d.code.to, { x: CODE_X, y: 0.9, w: W - CODE_X - EDGE, h: H - 1.5 });
        return;
      }
      case "picture": {
        const { s, x } = full(d);
        T(s, d.caption, { x, y: POINTS_Y, w: TEXT_W, h: H - EDGE - PAD - POINTS_Y, fontSize: 28, objectName: "Caption" });
        return;
      }
      default: {
        const _exhaustive: never = d;
        throw new Error("unknown slide " + JSON.stringify(_exhaustive));
      }
    }
  }

  list.forEach(draw);
  await pres.writeFile({ fileName: out });
  await finish(out, THEME);
  return panels;
}

if (import.meta.main) {
  const out = join(import.meta.dir, "ummitos-how-it-works.pptx");
  try {
    for (const p of await build(out)) console.log(`${p.label} ${p.size}pt ${p.rows} rows`);
    console.log("built");
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}
