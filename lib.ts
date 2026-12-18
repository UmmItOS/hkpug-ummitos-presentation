// Pure helpers for build.ts: syntax colours, code wrapping, image sizes, font embedding and the zip clean-up.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import JSZip from "jszip";
import type PptxGenJS from "pptxgenjs";

type ThemeColor = PptxGenJS.ThemeColor;

// Scheme colours, so the deck follows the theme. tx1 is the dark background and bg1 the light text.
export const BG = "tx1", PANEL = "tx2", LIGHT = "bg1", DIM = "bg2";
export const SYNTAX = { string: "accent3", comment: DIM, number: "accent4", keyword: "accent2", plain: LIGHT } as const satisfies Record<string, ThemeColor>;

// Both families are embedded in the deck. SF Pro, the shell's own font, cannot be: Apple's licence restricts it.
export const FONT = { head: "Inter", body: "Inter", mono: "JetBrains Mono" };
const EMBED: { family: string; regular: string; bold?: string }[] = [
  { family: "Inter", regular: "Inter-Regular.ttf", bold: "Inter-Bold.ttf" },
  { family: "JetBrains Mono", regular: "JetBrainsMono-Regular.ttf" },
];
export const FONTS_DIR = join(import.meta.dir, "fonts");

// eastAsian names the theme's East Asian face; it is not embedded, so an app without it substitutes one for the run's language.
export type Theme = { name: string; colors: Record<string, string>; eastAsian: string };
export type Token = [text: string, color: ThemeColor];
export type Row<C> = { number: string; text: string; colors: C[] };

/* The UmmItOS checkout code is read from: $UMMITOS_REPO, or ../UmmItOS beside this repo. */
export const ummitosRepo = (): string => process.env.UMMITOS_REPO ?? join(import.meta.dir, "..", "UmmItOS");

/* The lines of file at rev in repo; a final newline ends the last line, it does not start another. */
export function gitShow(repo: string, rev: string, file: string): string[] {
  try {
    return execFileSync("git", ["-C", repo, "show", `${rev}:${file}`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).replace(/\n$/, "").split("\n");
  } catch (e) {
    const why = e instanceof Error ? e.message.split("\n")[0] : String(e);
    throw new Error(`cannot read ${file} at ${rev} from ${repo} (set UMMITOS_REPO to the UmmItOS checkout): ${why}`);
  }
}

/* Syntax colour: comments, strings, numbers, keywords. Everything else stays light. */
const KW = /^(?:const|let|return|if|else|for|while|function|export|import|from|def|readonly|property|local|true|false|new|source|in|id|model)$/;
export function tokens(line: string, lang: string): Token[] {
  const cm = lang === "lua" ? "--.*" : /^(sh|py)$/.test(lang) ? "#.*" : lang === "json" ? "(?!)" : "\\/\\/.*|\\/\\*.*";
  // The comment alternative comes after strings so "#5003c0" stays a string.
  const re = new RegExp(`("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|(${cm})|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_]\\w*)|(\\s+|.)`, "g");
  return [...line.matchAll(re)].map((x): Token => [
    x[0],
    x[1] ? SYNTAX.string : x[2] ? SYNTAX.comment : x[3] ? SYNTAX.number : x[4] && KW.test(x[4]) ? SYNTAX.keyword : SYNTAX.plain,
  ]);
}

/* Splits one source line (one colour per character in colors) into rows of at most max characters.
   Continuation rows get no line number and are indented 4 past the line's own indent, in colour pad,
   but never so far that the indent fills the row: a row must keep room to move the line on.
   A space whose colour inString accepts belongs to a string: it is never a break point and never dropped.
   Checked by test/wrap.test.ts; keep it a top-level function that uses no outer name. */
export function* wrap<C>(line: string, colors: C[], max: number, number: string, pad: C, inString: (c: C) => boolean): Generator<Row<C>> {
  const lead = line.search(/[^ ]|$/), indent = Math.min(lead + 4, max - 1);
  let rest = line, rc = colors, n = number;
  const gap = (i: number) => rest[i] === " " && !inString(rc[i] as C);
  while (rest.length > max) {
    let k = max;
    while (k > lead + 4 && !gap(k)) k--;
    // No space to break at: cut after the last bracket, comma or dot rather than inside a name.
    if (k <= lead + 4) k = Math.max(...["(", ",", "."].map((c) => rest.lastIndexOf(c, max - 1) + 1));
    if (k <= lead + 4) k = max;
    yield { number: n, text: rest.slice(0, k), colors: rc.slice(0, k) };
    let t = k;
    while (gap(t)) t++; // the spaces at the cut are dropped
    rc = [...Array<C>(indent).fill(pad), ...rc.slice(t)];
    rest = " ".repeat(indent) + rest.slice(t);
    n = " ".repeat(number.length);
  }
  yield { number: n, text: rest, colors: rc };
}

/* Width and height in pixels of a PNG or JPEG, read from its header. */
export function imageSize(buf: Buffer): { w: number; h: number } {
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47 && buf.toString("latin1", 12, 16) === "IHDR")
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf.length >= 4 && buf.readUInt16BE(0) === 0xffd8) {
    for (let p = 2; p + 9 <= buf.length; ) {
      if (buf[p] !== 0xff) break;
      const marker = buf[p + 1] ?? 0;
      if (marker === 0xff) { p++; continue; }
      // SOF0 to SOF15 hold the size, except DHT (C4), JPG (C8) and DAC (CC).
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
        return { w: buf.readUInt16BE(p + 7), h: buf.readUInt16BE(p + 5) };
      p += 2 + buf.readUInt16BE(p + 2);
    }
  }
  throw new Error("not a PNG or JPEG with a readable size");
}

// PowerPoint's .fntdata is an EOT file: this header (version 0x00020001, no compression), then the whole TrueType font.
export function eot(ttf: Buffer): Buffer {
  const table = (tag: string) => {
    for (let i = 0, p = 12; i < ttf.readUInt16BE(4); i++, p += 16)
      if (ttf.toString("latin1", p, p + 4) === tag) return ttf.readUInt32BE(p + 8);
    throw new Error("font has no " + tag + " table");
  };
  table("glyf"); // embedding needs TrueType outlines, not CFF
  const os2 = table("OS/2"), head = table("head"), name = table("name");
  const fsType = ttf.readUInt16BE(os2 + 8);
  if (fsType & 0x0302) throw new Error("font does not allow full embedding, fsType " + fsType);
  const text = (id: number) => {
    const strings = name + ttf.readUInt16BE(name + 4);
    for (let i = 0, p = name + 6; i < ttf.readUInt16BE(name + 2); i++, p += 12)
      if (ttf.readUInt16BE(p) === 3 && ttf.readUInt16BE(p + 4) === 0x409 && ttf.readUInt16BE(p + 6) === id) {
        const at = strings + ttf.readUInt16BE(p + 10);
        return Buffer.from(ttf.subarray(at, at + ttf.readUInt16BE(p + 8))).swap16();
      }
    throw new Error("font has no name " + id);
  };
  const h = Buffer.alloc(82);
  h.writeUInt32LE(ttf.length, 4);
  h.writeUInt32LE(0x00020001, 8);
  ttf.copy(h, 16, os2 + 32, os2 + 42); // PANOSE
  h[26] = 1; // default charset
  h[27] = ttf.readUInt16BE(os2 + 62) & 1; // italic
  h.writeUInt32LE(ttf.readUInt16BE(os2 + 4), 28); // weight
  h.writeUInt16LE(fsType, 32);
  h.writeUInt16LE(0x504c, 34); // magic number
  [42, 46, 50, 54, 78, 82].forEach((o, i) => h.writeUInt32LE(ttf.readUInt32BE(os2 + o), 36 + i * 4)); // Unicode and code page ranges
  h.writeUInt32LE(ttf.readUInt32BE(head + 8), 60); // checkSumAdjustment; 64 to 81 stay zero
  const parts: Buffer[] = [h];
  [1, 2, 5, 4].forEach((id) => {
    const t = text(id), size = Buffer.alloc(2);
    size.writeUInt16LE(t.length);
    parts.push(size, t, Buffer.alloc(2));
  });
  parts.push(Buffer.alloc(2), ttf); // empty root string
  const out = Buffer.concat(parts);
  out.writeUInt32LE(out.length, 0);
  return out;
}

export async function embedFonts(zip: JSZip): Promise<void> {
  const edit = async (part: string, from: string, to: string) => {
    const file = zip.file(part);
    if (!file) throw new Error("no " + part + " in the deck");
    const xml = await file.async("string");
    if (xml.split(from).length !== 2) throw new Error(`expected one ${from} in ${part}`);
    zip.file(part, xml.replace(from, () => to));
  };
  let n = 0, rels = "", list = "";
  for (const f of EMBED) {
    list += `<p:embeddedFont><p:font typeface="${f.family}"/>`;
    for (const style of ["regular", "bold"] as const) {
      const ttf = f[style];
      if (!ttf) continue;
      n++;
      zip.file(`ppt/fonts/font${n}.fntdata`, eot(readFileSync(join(FONTS_DIR, ttf))));
      rels += `<Relationship Id="rIdFont${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font${n}.fntdata"/>`;
      list += `<p:${style} r:id="rIdFont${n}"/>`;
    }
    list += "</p:embeddedFont>";
  }
  await edit("ppt/_rels/presentation.xml.rels", "</Relationships>", rels + "</Relationships>");
  await edit("[Content_Types].xml", "</Types>", '<Default Extension="fntdata" ContentType="application/x-fontdata"/></Types>');
  // The schema wants the font list after notesSz and before defaultTextStyle.
  await edit("ppt/presentation.xml", "<p:defaultTextStyle>", `<p:embeddedFontLst>${list}</p:embeddedFontLst><p:defaultTextStyle>`);
  await edit("ppt/presentation.xml", ' saveSubsetFonts="1"', ' embedTrueTypeFonts="1"');
}

/* A DrawingML paragraph holds at most one a:pPr, as its first child (CT_TextParagraph). pptxgenjs 4.0.1 writes one
   before every run of a paragraph, so a row of code in several colours has several. Keep the first; throw if they differ,
   except that a later run with no paragraph options gets a plain no-bullet one, which gives way to a bulleted first. */
export function onePPr(xml: string): string {
  const pPr = /<a:pPr\b(?:[^>]*\/>|[^>]*>[\s\S]*?<\/a:pPr>)/g;
  return xml.replace(/<a:p>([\s\S]*?)<\/a:p>/g, (p, body: string) => {
    const props = body.match(pPr) ?? [];
    if (!props[0]) return p;
    const plain = (x: string) => x.includes("<a:buNone/>");
    if (new Set(props).size > 1 && (plain(props[0]) || props.slice(1).some((x) => x !== props[0] && !plain(x)))) throw new Error("one paragraph's runs ask for different paragraph properties: " + props.join(" "));
    return `<a:p>${props[0]}${body.replace(pPr, "")}</a:p>`;
  });
}

/* A picture takes the outline of the shape named "<its name> outline" on the same slide, if there is one: pptxgenjs
   draws every picture as a plain rectangle, so a picture over a rounded card would show square corners past it. */
export function roundGlass(xml: string): string {
  const geom = (name: string) => xml.split("<p:sp>").find((sp) => sp.includes(`name="${name} outline"`))?.match(/<a:prstGeom\b[\s\S]*?<\/a:prstGeom>/)?.[0];
  return xml.replace(/<p:pic>[\s\S]*?<\/p:pic>/g, (pic) => {
    const g = geom(/<p:cNvPr\b[^>]*\bname="([^"]*)"/.exec(pic)?.[1] ?? "");
    return g ? pic.replace(/<a:prstGeom\b[\s\S]*?<\/a:prstGeom>/, g) : pic;
  });
}

// Hyprland's active_border (configs/hypr/hyprland/appearance.lua:16): four colours at 45 degrees.
export const WINDOW_BORDER = ["A594F9", "CDC1FF", "24273A", "8AADF4"];

/* A shape named "... frame" is a window's border: its fill becomes the WINDOW_BORDER gradient, which pptxgenjs cannot write. */
export function windowBorders(xml: string): string {
  const stops = WINDOW_BORDER.map((c, i) => `<a:gs pos="${Math.round((i * 100000) / (WINDOW_BORDER.length - 1))}"><a:srgbClr val="${c}"/></a:gs>`).join("");
  const grad = `<a:gradFill rotWithShape="1"><a:gsLst>${stops}</a:gsLst><a:lin ang="2700000" scaled="0"/></a:gradFill>`;
  return xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g, (sp) => {
    if (!/<p:cNvPr\b[^>]*\bname="[^"]* frame"/.test(sp)) return sp;
    if (!/<a:solidFill>[\s\S]*?<\/a:solidFill>/.test(sp)) throw new Error("a window frame without a fill to replace");
    return sp.replace(/<a:solidFill>[\s\S]*?<\/a:solidFill>/, grad);
  });
}

// pptxgenjs cannot set theme colours or embed fonts, and writes some paragraphs the schema rejects, so finish the saved file here.
export async function finish(file: string, theme: Theme): Promise<void> {
  const zip = await JSZip.loadAsync(readFileSync(file)), part = "ppt/theme/theme1.xml";
  for (const f of zip.file(/^ppt\/.*\.xml$/)) zip.file(f.name, windowBorders(roundGlass(onePPr(await f.async("string")))));
  const themeFile = zip.file(part);
  if (!themeFile) throw new Error("no " + part + " in the deck");
  const xml = await themeFile.async("string"), re = /<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/;
  if (!re.test(xml)) throw new Error("no colour scheme in " + part);
  const colors = Object.entries(theme.colors).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join("");
  // pptxgenjs leaves the heading and body East Asian faces empty, and LibreOffice then draws Han text in its default, Simplified face.
  const ea = /(<a:(?:major|minor)Font><a:latin [^>]*\/>)<a:ea typeface=""\/>/g;
  if (xml.match(ea)?.length !== 2) throw new Error("no empty East Asian heading and body faces in " + part);
  zip.file(part, xml.replace(re, `<a:clrScheme name="${theme.name}">${colors}</a:clrScheme>`).replace(ea, `$1<a:ea typeface="${theme.eastAsian}"/>`));
  await embedFonts(zip);
  // Folder entries can stop some cloud services opening the file.
  const clean = new JSZip();
  for (const f of Object.values(zip.files)) if (!f.dir) clean.file(f.name, await f.async("nodebuffer"), { createFolders: false });
  writeFileSync(file, await clean.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}
