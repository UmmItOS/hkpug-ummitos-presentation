// Builds ummitos-how-it-works.pptx and the five minute ummitos-5min.pptx from slides.ts: bun install && bun run build
// Code is read from the UmmItOS repo at REV: $UMMITOS_REPO, or ../UmmItOS beside this repo.
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import PptxGenJS from "pptxgenjs";
import { BG, DIM, FONT, LIGHT, PANEL, SYNTAX, finish, gitShow, imageSize, tokens, ummitosRepo, wrap, type Row, type Theme } from "./lib";
import { REV, short, slides, type Slide } from "./slides";

const THEME: Theme = { name: "UmmItOS", colors: {
  dk1: "0B0A14", lt1: "E8E8F0", dk2: "1A1730", lt2: "A9A9C0",
  accent1: "5003C0", accent2: "B27AF5", accent3: "6BDF9A", accent4: "FFC46B", accent5: "FF6B6B", accent6: "7C3AED",
  hlink: "B27AF5", folHlink: "CCA5FE" }, eastAsian: "Noto Sans CJK HK" };

// Slide geometry in inches. Each slide: the screen blurred across the whole slide, the sharp screen whole on the right
// as a floating window, and the title and points in a column on the left, clear of it.
const W = 13.333, H = 7.5, M = 0.6, SCRIM = 5.45, GLASS_R = 0.22;
// A window here is drawn as Hyprland draws one (configs/hypr/hyprland/appearance.lua): 20px rounding and a 3px border in
// its active_border gradient, finish() paints a shape named "... frame". Pixels are the slide's, 1920 across.
const PX = W / 1920, ROUND = 20 * PX, BORDER = 3 * PX;
const TEXT_W = 4.6, POINTS_Y = 2.45, SHOT_X = M + TEXT_W + 0.45, SHOT_W = W - SHOT_X - M, SHOT_H = SHOT_W * 9 / 16;
// With code, the screen moves up and the code card floats over its lower edge.
const CODE_X = SHOT_X + 0.35, CODE_TOP = 2.6;
const asset = (f: string) => join(import.meta.dir, "assets", f);

type Box = { x: number; y: number; w: number; h: number };
export type Panel = { label: string; size: number; rows: number };

/* Points as bullets, at the largest size from top down to 24pt whose estimated height fits the box. */
/* One point as text runs: `~~text~~` is struck through. The bullet sits on the first run (a bullet on a later run starts a new paragraph) and the paragraph ends on the last run. */
function pointRuns(p: string, last: boolean): PptxGenJS.TextProps[] {
  const parts = p.split(/~~(.+?)~~/).map((text, i) => ({ text, strike: i % 2 === 1 })).filter((r) => r.text !== "");
  return parts.map((r, i) => ({ text: r.text, options: { ...(i === 0 && { bullet: { indent: 22 } }), ...(r.strike && { strike: "sngStrike" as const }), breakLine: !last && i === parts.length - 1 } }));
}

function pointsSize(points: string[], w: number, h: number, top: number): number {
  for (let size = top; size >= 24; size--) {
    const perLine = Math.floor(((w - 0.45) * 72) / (size * 0.56));
    const lines = points.reduce((n, p) => n + Math.ceil(p.replaceAll("~~", "").length / perLine), 0);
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
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.7, w: TEXT_W, h: 1.6, fontSize: 28, bold: true, color: LIGHT, align: "left", valign: "top", margin: 0 }, text: "" } } ],
    slideNumber: { x: 12.18, y: 7.05, w: 0.55, h: 0.28, fontSize: 10, color: DIM, align: "right" } });

  type S = PptxGenJS.Slide;
  // Han text is tagged Hong Kong Chinese, so PowerPoint and LibreOffice pick a Traditional face, not a Simplified one.
  const zh = (text: string) => (/\p{Script=Han}/u.test(text) ? { lang: "zh-HK" } : {});
  const T = (s: S, text: string | PptxGenJS.TextProps[], o: PptxGenJS.TextPropsOptions) =>
    s.addText(typeof text === "string" ? text : text.map((r) => ({ ...r, options: { ...r.options, ...zh(r.text ?? "") } })),
      { isTextBox: true, margin: 0, color: LIGHT, fontSize: 16, valign: "top", ...o, ...(typeof text === "string" ? zh(text) : {}) });
  // Full-bleed: scaled to cover the slide, aspect kept, the overflow cropped.
  const bleed = (s: S, path: string, alt: string, name: string) => {
    const { w: iw, h: ih } = imageSize(readFileSync(path));
    const k = Math.max(W / iw, H / ih);
    s.addImage({ path, x: 0, y: 0, w: iw * k, h: ih * k, sizing: { type: "cover", w: W, h: H }, altText: alt, objectName: name });
  };
  const blurred = (shot: string) => join(import.meta.dir, "assets", "blur", shot.replace(/\.\w+$/, ".jpg"));
  // A rounded card with a shadow. Named "<picture> outline", it sits behind that picture and finish() gives the picture its corners.
  const card = (s: S, b: Box, name: string, fill: PptxGenJS.ShapeFillProps, line?: PptxGenJS.ShapeLineProps, r = GLASS_R) =>
    s.addShape(SH.roundRect, { ...b, rectRadius: r, fill, line: line ?? { type: "none" }, objectName: name,
      shadow: { type: "outer", color: "000000", opacity: 0.55, blur: 24, offset: 8, angle: 90 } });
  // The Hyprland border: a gradient-filled shape just outside b, with the shadow; what fills b is drawn over it.
  const window = (s: S, b: Box, name: string) =>
    card(s, { x: b.x - BORDER, y: b.y - BORDER, w: b.w + 2 * BORDER, h: b.h + 2 * BORDER }, name + " frame", { color: BG }, undefined, ROUND + BORDER);
  // Frosted glass: the slide's picture blurred and dimmed (stills/blur.sh), cropped to the box so it lines up with the screen behind.
  const glass = (s: S, shot: string, b: Box, name: string) => {
    card(s, b, name + " outline", { color: BG }, { color: "FFFFFF", transparency: 78, width: 1 });
    s.addImage({ path: blurred(shot), x: b.x, y: b.y, w: W, h: H, sizing: { type: "crop", x: b.x, y: b.y, w: b.w, h: b.h }, altText: "Decorative: the picture behind, blurred", objectName: name });
  };
  const full = (d: { section: string; title: string; shot: string; alt: string; notes: string }, withCode: boolean) => {
    const s = slide("CONTENT", d.section, d.notes);
    bleed(s, blurred(d.shot), "Decorative: the screen, blurred", "Backdrop");
    // Dimmed again, so a bright patch of the screen cannot sit behind the text.
    s.addShape(SH.rect, { x: 0, y: 0, w: W, h: H, fill: { color: BG, transparency: 35 }, objectName: "Backdrop dim" });
    // The whole screen, aspect kept, as large as fits the space right of the text; a picture that is not 16:9 is centred in it.
    const { w: iw, h: ih } = imageSize(readFileSync(asset(d.shot))), k = Math.min(SHOT_W / iw, SHOT_H / ih), w = iw * k, h = ih * k;
    const b = { x: SHOT_X + (SHOT_W - w) / 2, y: (withCode ? 0.5 : (H - SHOT_H) / 2) + (SHOT_H - h) / 2, w, h };
    // A thin rim just outside the screen, so the window stands off the blur behind it.
    window(s, b, "Image " + d.shot);
    card(s, b, "Image " + d.shot + " outline", { color: BG }, undefined, ROUND);
    s.addImage({ path: asset(d.shot), ...b, altText: d.alt, objectName: "Image " + d.shot });
    s.addText(d.title, { placeholder: "title", ...zh(d.title) });
    return s;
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
    // Anchored to the box's bottom, so a short panel covers less of the screen above it.
    box = { ...box, y: box.y + box.h - h };
    window(s, { ...box, h }, `Code panel ${file}:${from}`);
    card(s, { ...box, h }, `Code panel ${file}:${from}`, { color: PANEL }, undefined, ROUND);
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
        bleed(s, asset(d.shot), d.alt, "Image " + d.shot);
        // Below the cover's logo (its base is 5.32in down), behind the title and subtitle.
        glass(s, d.shot, { x: 0.3, y: SCRIM, w: 9.8, h: H - SCRIM - 0.3 }, "Title scrim");
        s.addText(d.title, { placeholder: "title", ...zh(d.title) });
        s.addText(d.subtitle, { placeholder: "body", ...zh(d.subtitle) });
        return;
      }
      case "content": {
        const s = full(d, !!d.code), h = H - M - POINTS_Y, size = pointsSize(d.points, TEXT_W, h, 26);
        T(s, d.points.flatMap((p, i) => pointRuns(p, i === d.points.length - 1)),
          { x: M, y: POINTS_Y, w: TEXT_W, h, fontSize: size, paraSpaceAfter: size * 0.6, objectName: "Points" });
        if (d.code) code(s, d.code.file, d.code.from, d.code.to, { x: CODE_X, y: CODE_TOP, w: W - CODE_X - 0.3, h: H - 0.55 - CODE_TOP }); // ends above the slide number
        return;
      }
      case "picture": {
        const s = full(d, false);
        T(s, d.caption, { x: M, y: POINTS_Y, w: TEXT_W, h: H - M - POINTS_Y, fontSize: 26, objectName: "Caption" });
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
  try {
    for (const [name, list] of [["ummitos-how-it-works", slides], ["ummitos-5min", short]] as const)
      for (const p of await build(join(import.meta.dir, name + ".pptx"), list)) console.log(`${p.label} ${p.size}pt ${p.rows} rows`);
    console.log("built");
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}
