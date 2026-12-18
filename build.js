// Builds ummitos-how-it-works.pptx: bun install && bun run media && bun run build
// Needs the UmmItOS and Video repos beside this one, or UMMITOS_ROOT set to their parent folder.
const fs = require("fs"), path = require("path");
const { execFileSync } = require("child_process");
const pptxgen = require("pptxgenjs");
const JSZip = require("jszip");
const ROOT = process.env.UMMITOS_ROOT || path.join(__dirname, "..");
const OUT = path.join(__dirname, "ummitos-how-it-works.pptx");
const m = (f) => path.join(__dirname, f === "menu.png" ? "assets" : "media", f);
// Code is read from these commits, so the line numbers on the slides stay right when the repos move on.
const REV = { UmmItOS: "87796f5", Video: "6cc61c4" };
// Both families are embedded in the deck. SF Pro, the shell's own font, cannot be: Apple's licence restricts it.
const FONT = { head: "Inter", body: "Inter", mono: "JetBrains Mono" };
const EMBED = [
  { family: "Inter", regular: "Inter-Regular.ttf", bold: "Inter-Bold.ttf" },
  { family: "JetBrains Mono", regular: "JetBrainsMono-Regular.ttf" },
];
const cover = (f) => "image/png;base64," + fs.readFileSync(m(f)).toString("base64");

const THEME = { name: "UmmItOS", headFontFace: FONT.head, bodyFontFace: FONT.body, colors: {
  dk1: "0B0A14", lt1: "E8E8F0", dk2: "1A1730", lt2: "A9A9C0",
  accent1: "5003C0", accent2: "B27AF5", accent3: "6BDF9A", accent4: "FFC46B", accent5: "FF6B6B", accent6: "7C3AED",
  hlink: "B27AF5", folHlink: "CCA5FE" } };
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "How UmmItOS works";
const C = pres.SchemeColor, SH = pres.ShapeType;
const BG = C.text1, PANEL = C.text2, LIGHT = C.background1, DIM = C.background2;
const M = 0.6, CW = 12.13;

pres.defineSlideMaster({ title: "COVER", background: { color: BG }, objects: [
  { placeholder: { options: { name: "title", type: "title", x: M, y: 5.0, w: 9, h: 1.0, fontSize: 54, bold: true, color: LIGHT, align: "left", valign: "middle", margin: 0 }, text: "" } },
  { placeholder: { options: { name: "body", type: "body", x: M, y: 6.1, w: 9, h: 0.5, fontSize: 24, color: LIGHT, align: "left", valign: "middle", margin: 0 }, text: "" } } ] });
pres.defineSlideMaster({ title: "CONTENT", background: { color: BG }, objects: [
  { placeholder: { options: { name: "title", type: "title", x: M, y: 0.35, w: CW, h: 0.75, fontSize: 36, bold: true, color: LIGHT, align: "left", valign: "middle", margin: 0 }, text: "" } } ],
  slideNumber: { x: 12.18, y: 7.05, w: 0.55, h: 0.28, fontSize: 10, color: DIM, align: "right" } });

const T = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, color: LIGHT, fontSize: 16, valign: "top" }, o));

/* Syntax colour: comments, strings, numbers, keywords. Everything else stays light. */
const KW = /^(?:const|let|return|if|else|for|while|function|export|import|from|def|readonly|property|local|true|false|new|source|in|id|model)$/;
function tokens(line, lang, cont) {
  const cm = lang === "lua" ? "--.*" : /^(sh|py)$/.test(lang) ? "#.*" : lang === "json" ? "(?!)" : "\\/\\/.*|\\/\\*.*";
  // The comment alternative comes after strings so "#5003c0" stays a string.
  const re = new RegExp(`("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|(${cm})|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_]\\w*)|(\\s+|.)`, "g");
  return [...line.matchAll(re)].map((x) => [x[0], x[1] ? C.accent3 : x[2] ? DIM : x[3] ? C.accent4 : x[4] && KW.test(x[4]) ? C.accent2 : LIGHT]);
}
/* Splits one source line l (colour per character in cols) into rows of at most max characters.
   Continuation rows get no line number and are indented 4 past the line's own indent.
   Checked by .claude/skills/verify-code-wrap; keep it a top-level function. */
function wrap(l, cols, max, n, rows) {
  const lead = l.match(/^ */)[0].length;
  let rest = l, rc = cols, first = true;
  while (rest.length > max) {
    let k = rest.lastIndexOf(" ", max); if (k <= lead + 4) k = max;
    rows.push([first ? n : "     ", rest.slice(0, k), rc.slice(0, k)]);
    const tail = rest.slice(k).trimStart();
    rc = [...Array(lead + 4).fill(LIGHT), ...rc.slice(rest.length - tail.length)];
    rest = " ".repeat(lead + 4) + tail; first = false;
  }
  rows.push([first ? n : "     ", rest, rc]);
}
/* Read exact lines, dedent, wrap only what is too long (continuations get no line number). */
function code(s, rel, a, b, x, y, w, h, opt = {}) {
  const [repo, ...rest] = rel.split("/");
  const all = execFileSync("git", ["-C", path.join(ROOT, repo), "show", `${REV[repo]}:${rest.join("/")}`], { encoding: "utf8" }).split("\n");
  if (b > all.length) throw new Error(rel + " is too short");
  let src = all.slice(a - 1, b).map((l) => l.replace(/\t/g, "    "));
  const ind = Math.min(...src.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  src = src.map((l) => l.slice(ind));
  const lang = path.extname(rel).slice(1), padX = 0.15, headH = 0.36;
  const layout = (fs_) => {
    const max = Math.floor(((w - 2 * padX - 0.05) * 72) / (fs_ * 0.602)) - 5, rows = [];
    src.forEach((l, i) => wrap(l, tokens(l, lang).flatMap(([t, c]) => Array.from(t, () => c)), max, String(a + i).padStart(4) + " ", rows));
    return rows;
  };
  let size = opt.max || 16, rows;
  for (; size >= 12; size -= 0.5) { rows = layout(size); if (rows.length * size * 1.2 / 72 <= h - headH - 0.2) break; }
  if (size < 12) throw new Error(`${rel}:${a}-${b} does not fit at 12pt (${rows.length} rows)`);
  s.addShape(SH.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: PANEL }, line: { color: C.accent6, width: 0.75 }, objectName: `Code panel ${rel}:${a}` });
  const label = rel.replace("UmmItOS/configs/", "configs/").replace("UmmItOS/.claude/skills/", "").replace(/^UmmItOS\//, "");
  T(s, `${label}:${a === b ? a : a + "-" + b}`, { x: x + padX, y: y + 0.06, w: w - 2 * padX, h: headH - 0.06, fontSize: 12, bold: true, color: C.accent2, valign: "middle", objectName: `Code source ${rel}:${a}` });
  const runs = [];
  rows.forEach(([n, l, rc], r) => {
    const tk = [[n, DIM]];
    [...l].forEach((ch, k) => { const p = tk[tk.length - 1]; if (tk.length > 1 && p[1] === rc[k]) p[0] += ch; else tk.push([ch, rc[k]]); });
    tk.forEach(([t, col], k) => runs.push({ text: t, options: { color: col, breakLine: k === tk.length - 1 && r < rows.length - 1 } }));
  });
  T(s, runs, { x: x + padX, y: y + headH + 0.06, w: w - 2 * padX + 0.1, h: h - headH - 0.12, fontFace: FONT.mono, fontSize: size, lineSpacing: size * 1.2, wrap: false, objectName: `Code ${rel}:${a}-${b}` });
  console.log(`${label}:${a}-${b} ${size}pt ${rows.length} rows`);
}
const video = (s, f, cov, x, y, w, h) => s.addMedia({ type: "video", path: m(f), cover: cover(cov), x, y, w, h, objectName: "Video " + f });
const pic = (s, f, x, y, w, h, altText) => s.addImage({ path: m(f), x, y, w, h, altText, objectName: "Image " + f });
const cap = (s, text, x, y, w, h = 0.75) => T(s, text, { x, y, w, h, fontSize: 16, color: DIM, objectName: "Caption" });
const slide = (title, section, notes) => { const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section }); s.addText(title, { placeholder: "title" }); s.addNotes(notes); return s; };

// Shared geometry: code on the left, 16:9 (or 16:10) media on the right.
const LX = M, LW = 6.5, RX = 7.3, RW = 5.43, TY = 1.3, RH = RW * 9 / 16, RH10 = RW * 10 / 16;

// Code on top; large media below it with the caption beside.
const under = (s, y, text, put) => { const h = 6.95 - y, w = h * 16 / 9; put(M, y, w, h); cap(s, text, M + w + 0.35, y + 0.1, CW - w - 0.35, 2); };
const HW = 5.94, HX = M + HW + 0.25;

// PowerPoint's .fntdata is an EOT file: this header (version 0x00020001, no compression), then the whole TrueType font.
function eot(ttf) {
  const table = (tag) => {
    for (let i = 0, p = 12; i < ttf.readUInt16BE(4); i++, p += 16)
      if (ttf.toString("latin1", p, p + 4) === tag) return ttf.readUInt32BE(p + 8);
    throw new Error("font has no " + tag + " table");
  };
  table("glyf"); // embedding needs TrueType outlines, not CFF
  const os2 = table("OS/2"), head = table("head"), name = table("name");
  const fsType = ttf.readUInt16BE(os2 + 8);
  if (fsType & 0x0302) throw new Error("font does not allow full embedding, fsType " + fsType);
  const text = (id) => {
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
  const parts = [h];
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

async function embedFonts(zip) {
  const edit = async (part, from, to) => {
    const xml = await zip.file(part).async("string");
    if (xml.split(from).length !== 2) throw new Error(`expected one ${from} in ${part}`);
    zip.file(part, xml.replace(from, () => to));
  };
  let n = 0, rels = "", list = "";
  for (const f of EMBED) {
    list += `<p:embeddedFont><p:font typeface="${f.family}"/>`;
    for (const style of ["regular", "bold"]) {
      if (!f[style]) continue;
      n++;
      zip.file(`ppt/fonts/font${n}.fntdata`, eot(fs.readFileSync(path.join(__dirname, "fonts", f[style]))));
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

// pptxgenjs cannot set theme colours or embed fonts, so finish the saved file here.
async function finish(file, theme) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file)), part = "ppt/theme/theme1.xml";
  const xml = await zip.file(part).async("string"), re = /<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/;
  if (!re.test(xml)) throw new Error("no colour scheme in " + part);
  const colors = Object.entries(theme.colors).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join("");
  zip.file(part, xml.replace(re, `<a:clrScheme name="${theme.name}">${colors}</a:clrScheme>`));
  await embedFonts(zip);
  // Folder entries can stop some cloud services opening the file.
  const clean = new JSZip();
  for (const f of Object.values(zip.files)) if (!f.dir) clean.file(f.name, await f.async("nodebuffer"), { createFolders: false });
  fs.writeFileSync(file, await clean.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

(async () => {
  let s;
  pres.addSection({ title: "Watch" });
  s = pres.addSlide({ masterName: "COVER", sectionTitle: "Watch" });
  pic(s, "title.png", 0, 0, 13.333, 7.5, "The UmmItOS desktop with a purple concert wallpaper");
  s.addShape(SH.rect, { x: 0, y: 4.7, w: 13.333, h: 2.8, fill: { color: BG, transparency: 25 }, objectName: "Title scrim" });
  s.addText("How UmmItOS works", { placeholder: "title" });
  s.addText("The desktop is code. So is its film.", { placeholder: "body" });
  s.addNotes("The background is a frame of the docs-site displays clip. The whole talk is code next to what it makes.");

  s = slide("The film, 2 min 58 s", "Watch", "Click to play. This is Video/out/ummitos-film.mp4, re-encoded to 720p so the deck stays small. The original is 1080p at 60 fps. It was rendered on 2026-10-16, 13 minutes after the last change to the film code (4eb7658). The frames checked for privacy show no SSID, email or system login. The fastfetch scene shows the PC's hardware.");
  video(s, "film.mp4", "film-cover.png", 1.6, 1.2, 10.13, 5.7);

  s = slide("The film gives it away at 2:38", "Watch", "A frame from the scene at 2:38. The scene is named 'code' in scenes.json and runs from 158 to 160 s. The text on screen is from the shell's Theme.qml. The rest of the talk shows how both halves work.");
  pic(s, "code.png", 1.6, 1.2, 10.13, 5.7, "Film frame showing Theme.qml code with the caption Everything you just watched was code");

  pres.addSection({ title: "The desktop" });
  s = slide("The installer is bash arrays", "The desktop", "define_steps builds the checklist: labels, the functions to run, and descriptions. The lines shown untick the GPU step when there is no AMD GPU. Lines 77 to 81 do the same for the laptop step. The screenshot is from the docs site.");
  code(s, "UmmItOS/lib/install-flow.sh", 59, 76, LX, TY, LW, 5.5);
  pic(s, "install.png", RX, TY, RW, RW * 470 / 860, "The UmmItOS installer checklist with six steps in a terminal");
  cap(s, "The arrays draw this checklist. Here the laptop step is n/a.", RX, TY + RW * 470 / 860 + 0.2, RW);

  s = slide("Super+P runs a command. QML answers", "The desktop", "shell() builds the command qs -c ummitos ipc call displays toggle. The QML IpcHandler named displays receives it and flips root.open. The clip is from the docs site (www/public/ummitos-displays.mp4). It appears to be rendered like the film, so do not call it a recording of the real desktop.");
  code(s, "UmmItOS/configs/hypr/hyprland/shortcuts.lua", 18, 20, LX, TY, LW, 1.4);
  code(s, "UmmItOS/configs/hypr/hyprland/shortcuts.lua", 33, 33, LX, 2.85, LW, 1.05);
  code(s, "UmmItOS/configs/quickshell/displays/Displays.qml", 308, 318, LX, 4.05, LW, 2.9);
  video(s, "displays.mp4", "displays-cover.png", RX, TY, RW, RH10);
  cap(s, "Docs-site clip. One key, one IPC call, one changed property.", RX, TY + RH10 + 0.2, RW);

  s = slide("One bar for every screen", "The desktop", "Variants makes one Bar for each entry in Quickshell.screens, so plugging in a monitor adds a bar. The other surfaces are declared below it in the same ShellRoot. The clip is from the docs site and appears to be rendered like the film.");
  code(s, "UmmItOS/configs/quickshell/shell.qml", 51, 68, LX, TY, LW, 5.5);
  video(s, "bar.mp4", "bar-cover.png", RX, TY, RW, RH10);
  cap(s, "Docs-site clip. Variants makes a Bar for each connected screen.", RX, TY + RH10 + 0.2, RW);

  s = slide("Screenshots from a second, hidden desktop", "The desktop", "up.sh starts a nested Hyprland with its own D-Bus, runtime directory and fake HOME. These lines create the headless VERIFY output, and shot.sh captures it with grim. This screenshot is the real QML shell in that test stack, cropped, taken on 2026-11-27. The background is black because the test stack starts with no wallpaper. Lock and battery screenshots were left out: one shows a login name, the other app usage.");
  code(s, "UmmItOS/.claude/skills/verify-ummitos/scripts/up.sh", 52, 55, LX, TY, LW, 2.95);
  code(s, "UmmItOS/.claude/skills/verify-ummitos/scripts/shot.sh", 4, 6, LX, 4.4, LW, 1.95);
  pic(s, "menu.png", RX, TY, 4.75 * 330 / 575, 4.75, "The real UmmItOS desktop menu, captured in the isolated test stack");
  cap(s, "The real QML shell, captured without touching the live desktop.", RX + 3.0, TY + 0.1, RW - 3.0, 2.5);

  pres.addSection({ title: "The film" });
  s = slide("One JSON file plans every scene", "The film", "Each entry is a scene name and its length in beats. Chapter 6 is shown. The grid has one frame from each of the 48 scenes. The whole plan is 356 beats, or 178 s. Film.tsx and music.py both read this file.");
  code(s, "Video/src/film/scenes.json", 9, 9, M, 1.25, CW, 1.15, { max: 14 });
  pic(s, "grid.jpg", (13.333 - 4.4 * 2608 / 1116) / 2, 2.6, 4.4 * 2608 / 1116, 4.4, "One frame from each of the film's 48 scenes");

  s = slide("Time is a number: S(scene, beat)", "The film", "BPM and FPS fix a beat at 30 frames. S() turns a scene name and a beat into a frame number, and the cursor, keys, sounds and animations use it. The clip is the timecode scene at 62 to 64 s, where the clock in the bar shows the film's own time.");
  code(s, "Video/src/film/motion.ts", 4, 7, M, TY, HW, 1.9, { max: 14 });
  code(s, "Video/src/film/Film.tsx", 36, 39, HX, TY, HW, 1.9, { max: 14 });
  under(s, 3.4, "The clock in the bar shows the film's own time.", (x, y, w, h) => video(s, "timecode.mp4", "timecode-cover.png", x, y, w, h));

  s = slide("Same curve: QML left, React right", "The film", "Both functions draw the purple screenshot threads. The maths is the same. The film puts theme values straight into the code, such as 1.6 for Theme.screenshot.waves, and uses shorter names: phase for t0, root for rootWidth and tip for tipWidth. The QML is tendril() in ScreenshotWindow.qml, and the React port is tendril() in ui6.tsx. The frame is from 108 s.");
  code(s, "UmmItOS/configs/quickshell/screenshot/ScreenshotWindow.qml", 93, 96, M, TY, HW, 2.0, { max: 14 });
  code(s, "Video/src/film/ui6.tsx", 28, 31, HX, TY, HW, 2.0, { max: 14 });
  under(s, 3.5, "tendril() draws the purple threads. This is the React version, in the film at 1:48.", (x, y, w, h) => pic(s, "threads.png", x, y, w, h, "Film frame: purple threads reach from the screen corners to the pointer"));

  s = slide("The cursor is four lines of data", "The film", "Each waypoint gives the frame when the cursor arrives, its position, how many frames the move takes, and the pointer shape. The scene starts at 107 s, so beat 2.5 is at 108.25 s, when the button goes down. It is released at beat 5.5, at 109.75 s. The hold itself is set at Film.tsx line 282.");
  code(s, "Video/src/film/Film.tsx", 212, 215, M, TY, CW, 1.6, { max: 15 });
  under(s, 3.1, "Click to play. The pointer moves, drags and lets go. The clip has sound.", (x, y, w, h) => video(s, "shot.mp4", "shot-cover.png", x, y, w, h));

  s = slide("Change one colour and the film follows", "The film", "The accent list changes the colour at beats 3 and 5.8 of the accent scene. accentFamily() derives the related colours with the same numbers as the shell's Theme.qml lines 21 to 24: lightness 0.72 and 0.82, and a luminance limit of 0.17. The clip runs from 26 to 30 s.");
  code(s, "Video/src/film/Film.tsx", 327, 327, LX, TY, LW, 1.4, { max: 14 });
  code(s, "Video/src/film/motion.ts", 115, 124, LX, 2.85, LW, 4.05);
  video(s, "accent.mp4", "accent-cover.png", RX, TY, RW, RH);
  cap(s, "A blue swatch recolours the accent, then it turns purple again.", RX, TY + RH + 0.2, RW);

  s = slide("Even the tiling is arithmetic", "The film", "tiles() copies Hyprland's master layout. The newest window takes 55 percent of the width, and the others stack beside it with 10 px gaps. The clip runs from 73 to 77 s: Super+T three times.");
  code(s, "Video/src/film/Film.tsx", 119, 128, LX, TY, LW, 5.6, { max: 13 });
  video(s, "tile.mp4", "tile-cover.png", RX, TY, RW, RH);
  cap(s, "Each Super+T reruns the layout with one more window.", RX, TY + RH + 0.2, RW);

  s = slide("The sounds are Python", "The film", "ui_pop() makes a sine wave with a rising pitch and a short decay, with no samples. Film.tsx plays it at beat 6.8 of the screenshot scene, after the shutter and the snap. The waveform is drawn from the generated public/film/pop.wav. Click Play pop to hear that file.");
  code(s, "Video/scripts/music.py", 134, 137, M, TY, 7.4, 1.9);
  code(s, "Video/src/film/Film.tsx", 1097, 1097, 8.25, TY, 4.48, 1.9, { max: 14 });
  pic(s, "wave.png", M, 3.5, 3.3 * 1280 / 500, 3.3, "Waveform of pop.wav: a fast attack, then a decay");
  s.addMedia({ type: "audio", path: m("pop.wav"), cover: cover("play.png"), x: 9.4, y: 3.6, w: 2.4, h: 0.9, objectName: "Audio pop.wav" });
  cap(s, "The waveform is the real pop.wav. Click Play pop to hear it.", 9.4, 4.75, 3.3, 1.5);

  s = slide("Seven letters, 40 ms apart", "The film", "Every letter of the wordmark calls the same rise() function, delayed by its index times D.stagger. D.stagger is 40 ms, as in the shell's Theme.qml. The clip runs from 172 to 178 s. To render the film, run npx remotion render Film, then run two-pass loudnorm. The full command is in Video/CLAUDE.md lines 12 to 16. Do not use npm run render, which renders the old Main composition. Nothing was rendered for this talk.");
  code(s, "Video/src/film/Film.tsx", 1057, 1060, M, TY, 8.9, 2.2, { max: 14 });
  code(s, "Video/src/film/motion.ts", 22, 22, 9.75, TY, 2.98, 1.0, { max: 14 });
  under(s, 3.7, "React runs on every frame. Remotion turns the frames into a video.", (x, y, w, h) => video(s, "end.mp4", "end-cover.png", x, y, w, h));

  await pres.writeFile({ fileName: OUT });
  await finish(OUT, THEME);
  console.log("built");
})().catch((e) => { console.error(e); process.exit(1); });
