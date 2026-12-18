// Super+I (configs/hypr/hyprland/shortcuts.lua:29): convert/ConvertWindow.qml's GTA-style wheel, open on the desktop with three
// pictures dropped and WebP picked. Every size and colour is Theme.qml's gta block; the state is one Convert.qml can hold.
import React from "react";
import { Img, staticFile } from "remotion";
import { Icon, SCREEN, TH, WALL } from "@video/film/ui";

export const base: [string, number] = ["displays", 1.25];

// Theme.qml gta, spacing, fontSize, weight
const G = {
  slot: "rgba(0,0,0,0.45)", slotLit: "rgba(255,255,255,0.3)", hub: "rgba(0,0,0,0.3)",
  text: "#ffffff", soft: "rgba(255,255,255,0.75)", outline: "#000000",
  outer: 360, inner: 160, gap: 4, icon: 44, name: 22, hint: 13, thumb: 88, lit: 1.1,
};
const SMALL = 8, XL = 32, NORMAL = 15, ICON_NORMAL = 24, BOLD = 700;

// Convert.qml's formats, in order
const FORMATS = [
  { ext: "png", icon: "image", hint: "Lossless", about: "Lossless, and keeps transparency." },
  { ext: "jpg", icon: "photo_camera", hint: "Photos", about: "Small photos. Transparency turns white." },
  { ext: "webp", icon: "language", hint: "Web", about: "Small, and keeps transparency and animation." },
  { ext: "avif", icon: "compress", hint: "Smallest", about: "The smallest files. Older apps cannot open it." },
  { ext: "gif", icon: "gif_box", hint: "Animation", about: "Animation, in 256 colours." },
  { ext: "bmp", icon: "grid_on", hint: "Uncompressed", about: "Uncompressed, for old programs." },
  { ext: "tiff", icon: "print", hint: "Print", about: "Lossless, for print and scans." },
  { ext: "ico", icon: "apps", hint: "Icon", about: "An app icon, at most 256 pixels a side." },
];

// The state drawn: three of UmmItOS's own wallpapers dropped from a file manager, the first shown, WebP picked.
const FILES = ["~/Pictures/UmmItOS.png", "~/Pictures/UmmItOS-Harbour.png", "~/Pictures/UmmItOS-Ridge.png"];
const INDEX = 0, CHOICE = 2;

const STEP = 360 / FORMATS.length;
const MIDDLE = (G.outer + G.inner) / 2;
const C = G.outer; // the wheel item's own centre
const X0 = SCREEN.w / 2 - G.outer, Y0 = SCREEN.h / 2 - G.outer; // anchors.centerIn the full-screen overlay
const gapAngle = (r: number) => (Math.asin(G.gap / 2 / r) * 180) / Math.PI;
const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(3)} ${(C + r * Math.sin(a)).toFixed(3)}`;
};
// ShapePath of one slot: the outer PathAngleArc clockwise, then the inner one back (Qt angles: 0 at three o'clock, clockwise)
const wedge = (i: number) => {
  const angle = i * STEP, og = gapAngle(G.outer), ig = gapAngle(G.inner);
  const o0 = angle - 90 - STEP / 2 + og, o1 = o0 + STEP - og * 2;
  const i0 = angle - 90 + STEP / 2 - ig, i1 = i0 - (STEP - ig * 2);
  return `M ${pt(G.outer, o0)} A ${G.outer} ${G.outer} 0 0 1 ${pt(G.outer, o1)} L ${pt(G.inner, i0)} A ${G.inner} ${G.inner} 0 0 0 ${pt(G.inner, i1)} Z`;
};
const HUB_R = G.inner - G.gap;

// Text.Outline: the glyphs ringed in styleColor
const OUT = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([x, y]) => `${x}px ${y}px 0 ${G.outline}`).join(", ");
const text = (size: number, color: string, weight = 400): React.CSSProperties => ({
  fontFamily: TH.font, fontSize: size, fontWeight: weight, color, lineHeight: "normal", textShadow: OUT, whiteSpace: "nowrap",
});
const icon = { width: "auto", height: "auto", lineHeight: "normal", overflow: "visible", textShadow: OUT } as const;
const fileName = (p: string) => p.slice(p.lastIndexOf("/") + 1);

const Convert: React.FC = () => {
  const current = FILES[INDEX]!;
  return (
    <div style={{ position: "absolute", left: X0, top: Y0, width: G.outer * 2, height: G.outer * 2 }}>
      {/* the slots and the hub, on Hyprland's blur (appearance.lua's ummitos-.* layer rule: blur, ignore_alpha 0.1) */}
      <svg width={G.outer * 2} height={G.outer * 2} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <clipPath id="convert-glass">
            {FORMATS.map((_, i) => <path key={i} d={wedge(i)} />)}
            <circle cx={C} cy={C} r={HUB_R} />
          </clipPath>
        </defs>
        <image href={staticFile("local/walls/UmmItOS-blur.jpg")} x={WALL.x - X0} y={WALL.y - Y0} width={WALL.w} height={WALL.h} clipPath="url(#convert-glass)" preserveAspectRatio="none" />
        {FORMATS.map((_, i) => <path key={i} d={wedge(i)} fill={i === CHOICE ? G.slotLit : G.slot} />)}
        <circle cx={C} cy={C} r={HUB_R} fill={G.hub} />
      </svg>

      {/* each slot's icon, name and hint, at the middle radius */}
      {FORMATS.map((f, i) => {
        const a = (i * STEP * Math.PI) / 180, lit = i === CHOICE;
        return (
          <div key={f.ext} style={{
            position: "absolute", left: C + MIDDLE * Math.sin(a), top: C - MIDDLE * Math.cos(a),
            transform: `translate(-50%, -50%) scale(${lit ? G.lit : 1})`, display: "flex", flexDirection: "column", alignItems: "center",
          }}>
            <Icon name={f.icon} size={G.icon} color={G.text} fill={lit ? 1 : 0} style={icon} />
            <div style={text(G.name, G.text, BOLD)}>{f.ext.toUpperCase()}</div>
            <div style={text(G.hint, G.soft)}>{f.hint}</div>
          </div>
        );
      })}

      {/* the hub: the picture, its name, the flipper and the picked format's note */}
      <div style={{
        position: "absolute", left: C, top: C, width: G.inner * 2 - XL * 2, transform: "translate(-50%, -50%)",
        display: "flex", flexDirection: "column", alignItems: "center", gap: SMALL,
      }}>
        <div style={{ width: G.thumb, height: G.thumb, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile("local/walls/UmmItOS.jpg")} style={{ maxWidth: G.thumb, maxHeight: G.thumb, objectFit: "contain" }} />
        </div>
        <div style={{ ...text(NORMAL, G.text, BOLD), width: "100%", textAlign: "center" }}>{fileName(current)}</div>
        <div style={{ display: "flex", alignItems: "center", gap: SMALL }}>
          <Icon name="chevron_left" size={ICON_NORMAL} color={G.text} style={icon} />
          <div style={{ ...text(NORMAL, G.text, BOLD), fontFeatureSettings: "'tnum' 1" }}>{`${INDEX + 1} / ${FILES.length}`}</div>
          <Icon name="chevron_right" size={ICON_NORMAL} color={G.text} style={icon} />
        </div>
        <div style={{ ...text(G.hint, G.soft), width: "100%", textAlign: "center", whiteSpace: "normal" }}>{FORMATS[CHOICE]!.about}</div>
      </div>
    </div>
  );
};

export default Convert;
