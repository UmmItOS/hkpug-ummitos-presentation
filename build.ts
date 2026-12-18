// Builds ummitos-how-it-works.pptx from slides.ts: bun install && bun run build
// Code is read from the UmmItOS repo at REV: $UMMITOS_REPO, or ../UmmItOS beside this repo.
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import PptxGenJS from "pptxgenjs";
import { BG, DIM, FONT, LIGHT, PANEL, SYNTAX, finish, gitShow, imageSize, tokens, ummitosRepo, wrap, type Row, type Theme } from "./lib";
import { REV, slides, type Slide } from "./slides";

const THEME: Theme = { name: "UmmItOS", colors: {
  dk1: "0B0A14", lt1: "E8E8F0", dk2: "1A1730", lt2: "A9A9C0",
  accent1: "5003C0", accent2: "B27AF5", accent3: "6BDF9A", accent4: "FFC46B", accent5: "FF6B6B", accent6: "7C3AED",
  hlink: "B27AF5", folHlink: "CCA5FE" }, eastAsian: "Noto Sans CJK HK" };

// Slide geometry in inches: margins, the title band, and the body area below it.
const W = 13.333, H = 7.5, M = 0.6, CW = W - 2 * M, TOP = 1.4, BODY_H = 6.95 - TOP, SCRIM = 5.45;
// Points take less width beside code, so the code panel can use a readable size.
const POINTS_W = 5.6, CODE_POINTS_W = 4.4, GAP = 0.4;
const asset = (f: string) => join(import.meta.dir, "assets", f);

type Box = { x: number; y: number; w: number; h: number };
export type Panel = { label: string; size: number; rows: number };

/* The largest size, with its aspect kept, that fits inside box, centred in it. */
function fitImage(file: string, box: Box): Box {
  const { w: iw, h: ih } = imageSize(readFileSync(asset(file)));
  const k = Math.min(box.w / iw, box.h / ih), w = iw * k, h = ih * k;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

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
  pres.defineSlideMaster({ title: "CONTENT", background: { color: BG }, objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.35, w: CW, h: 0.75, fontSize: 36, bold: true, color: LIGHT, align: "left", valign: "middle", margin: 0 }, text: "" } } ],
    slideNumber: { x: 12.18, y: 7.05, w: 0.55, h: 0.28, fontSize: 10, color: DIM, align: "right" } });

  type S = PptxGenJS.Slide;
  // Han text is tagged Hong Kong Chinese, so PowerPoint and LibreOffice pick a Traditional face, not a Simplified one.
  const zh = (text: string) => (/\p{Script=Han}/u.test(text) ? { lang: "zh-HK" } : {});
  const T = (s: S, text: string | PptxGenJS.TextProps[], o: PptxGenJS.TextPropsOptions) =>
    s.addText(typeof text === "string" ? text : text.map((r) => ({ ...r, options: { ...r.options, ...zh(r.text ?? "") } })),
      { isTextBox: true, margin: 0, color: LIGHT, fontSize: 16, valign: "top", ...o, ...(typeof text === "string" ? zh(text) : {}) });
  const pic = (s: S, file: string, alt: string, box: Box) =>
    s.addImage({ path: asset(file), ...fitImage(file, box), altText: alt, objectName: "Image " + file });

  // Sections run in slide order; a cover opens its own, named after its title.
  const sections: string[] = [];
  const slide = (master: "COVER" | "CONTENT", section: string, notes: string) => {
    if (sections.at(-1) !== section) {
      if (sections.includes(section)) throw new Error(`section "${section}" comes back after another section`);
      sections.push(section);
      pres.addSection({ title: section });
    }
    const s = pres.addSlide({ masterName: master, sectionTitle: section });
    s.addNotes(notes);
    return s;
  };

  /* Exact lines from..to of file at REV, dedented, wrapped only where too long, in a panel at the top of box. */
  function code(s: S, file: string, from: number, to: number, box: Box) {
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
    s.addShape(SH.roundRect, { ...box, h, rectRadius: 0.08, fill: { color: PANEL }, line: { color: "accent6", width: 0.75 }, objectName: `Code panel ${file}:${from}` });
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
        // Full-bleed: scaled to cover the slide, aspect kept, the overflow cropped.
        const { w: iw, h: ih } = imageSize(readFileSync(asset(d.shot)));
        const k = Math.max(W / iw, H / ih);
        s.addImage({ path: asset(d.shot), x: 0, y: 0, w: iw * k, h: ih * k, sizing: { type: "cover", w: W, h: H }, altText: d.alt, objectName: "Image " + d.shot });
        // Below the cover's logo (its base is 5.32in down), behind the title and subtitle.
        s.addShape(SH.rect, { x: 0, y: SCRIM, w: W, h: H - SCRIM, fill: { color: BG, transparency: 25 }, objectName: "Title scrim" });
        s.addText(d.title, { placeholder: "title", ...zh(d.title) });
        s.addText(d.subtitle, { placeholder: "body", ...zh(d.subtitle) });
        return;
      }
      case "content": {
        const s = slide("CONTENT", d.section, d.notes);
        s.addText(d.title, { placeholder: "title", ...zh(d.title) });
        const w = !d.visual ? CW : "code" in d.visual ? CODE_POINTS_W : POINTS_W;
        // Alone, points start larger and sit in the middle of the body; beside a visual they start at 28pt, at its top.
        const size = pointsSize(d.points, w, BODY_H, d.visual ? 28 : 36);
        T(s, d.points.map((p, i) => ({ text: p, options: { bullet: { indent: 24 }, breakLine: i < d.points.length - 1 } })),
          { x: M, y: TOP, w, h: BODY_H, fontSize: size, paraSpaceAfter: size * 0.6, valign: d.visual ? "top" : "middle", objectName: "Points" });
        const box = { x: M + w + GAP, y: TOP, w: CW - w - GAP, h: BODY_H };
        if (!d.visual) return;
        if ("code" in d.visual) code(s, d.visual.code, d.visual.from, d.visual.to, box);
        else pic(s, d.visual.shot, d.visual.alt, { ...fitImage(d.visual.shot, box), y: box.y }); // top-aligned with the points
        return;
      }
      case "picture": {
        const s = slide("CONTENT", d.section, d.notes);
        s.addText(d.title, { placeholder: "title", ...zh(d.title) });
        // Caption beside a tall picture, below a wide one: whichever leaves the picture larger.
        const capW = 3.6, capH = 0.8;
        const beside = fitImage(d.shot, { x: 0, y: TOP, w: CW - capW - GAP, h: BODY_H });
        const below = fitImage(d.shot, { x: M, y: TOP, w: CW, h: BODY_H - capH - 0.2 });
        const cap = { fontSize: 20, color: DIM, objectName: "Caption" };
        if (beside.w * beside.h >= below.w * below.h) {
          const x = M + (CW - beside.w - GAP - capW) / 2;
          pic(s, d.shot, d.alt, { ...beside, x });
          T(s, d.caption, { ...cap, x: x + beside.w + GAP, y: TOP, w: capW, h: BODY_H, valign: "middle" });
        } else {
          pic(s, d.shot, d.alt, { ...below, y: TOP });
          T(s, d.caption, { ...cap, x: M, y: TOP + below.h + 0.2, w: CW, h: capH, align: "center" });
        }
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
