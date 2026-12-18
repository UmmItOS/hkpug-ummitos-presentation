// The Super+/ cheat sheet of UmmItOS 54d43e8 (configs/quickshell/cheatsheet/CheatsheetWindow.qml), open and settled,
// with rows built by Cheatsheet.qml's own logic from the real bind list (cheatBinds.ts). Sizes are Theme.qml tokens.
import React from "react";
import { Icon, TH, lighter } from "@video/film/ui";
import { css } from "@video/film/motion";
import { BINDS, build } from "./cheatBinds";

export const base: [string, number] = ["cheat", 0.2]; // the calm desktop just before the film opens its sheet

const GROUPS = build(BINDS);
const SP = { xs: 4, s: 8, m: 12, l: 16, xl: 32 }; // Theme.spacing
const BORDER = ["#A594F9", "#CDC1FF", "#24273A", "#8aadf4"]; // Theme.hyprBorder.active, stops 0, 1/3, 2/3, 1
const RING = 3, RADIUS = 32, WIDTH = 1400; // Theme.cheatsheet.ring, rounding.extraLarge, cheatsheet.width
// The deck's pictures are the top 1680x945 of the film's 1680x1050 screen, a 16:9 screen. The sheet is about 970 high, so
// it is drawn as the 1050 screen would (CheatsheetWindow.qml:77-79) and scaled to FIT, centred in the 945: a real 16:9
// screen would scroll it instead, and a still must show every row.
const W = 1680, H = 1050, VIEW = 945, FIT = 0.9;
const SIDE = Math.hypot(WIDTH + RING * 2, 1000); // the turning square, hypot of ringFill's size (height is close enough)
const turn = `linear-gradient(90deg, ${BORDER[0]} 0%, ${BORDER[1]} 33.33%, ${BORDER[2]} 66.67%, ${BORDER[3]} 100%)`;

const Keycap: React.FC<{ label: string }> = ({ label }) => (
  <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", height: 24, minWidth: 24, padding: `0 ${SP.s}px`,
    borderRadius: 4, background: css(TH.bgTray, TH.bgTrayA), color: TH.fg, fontFamily: TH.font, fontSize: 13, fontWeight: 500, lineHeight: "16px", whiteSpace: "nowrap" }}>{label}</span>
);

/** ringFill: Theme.hyprBorder.active as a horizontal gradient on a square turned about the sheet's centre (angle 0: just opened). */
const Turning: React.FC = () => (
  <div style={{ position: "absolute", left: "50%", top: "50%", width: SIDE, height: SIDE, marginLeft: -SIDE / 2, marginTop: -SIDE / 2, background: turn }} />
);

const CheatSheet: React.FC = () => (
  <div style={{ position: "absolute", inset: 0 }}>
    {/* OverlayWindow: full screen, scrim Theme.scrim(shade.normal); Hyprland blurs the layer (appearance.lua: size 3, passes 2, brightness 0.5) */}
    <div style={{ position: "absolute", inset: 0, backdropFilter: "blur(9px) brightness(0.5)", background: css(TH.bg, 0.5) }} />
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: VIEW, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative", width: Math.min(WIDTH, W - SP.xl * 2), maxHeight: H - SP.xl * 2, transform: `scale(${FIT})` }}>
        {/* the glow: the ring line blurred over glowPad 48, brightness 0.45, saturation 0.4, behind everything */}
        <div style={{ position: "absolute", inset: 0, filter: "blur(24px) brightness(1.45) saturate(0.4)" }}>
          <div style={{ position: "absolute", inset: -RING, borderRadius: RADIUS + RING, padding: RING, overflow: "hidden",
            WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)" }}><Turning /></div>
        </div>
        {/* the ring line, 3 px, full strength */}
        <div style={{ position: "absolute", inset: -RING, borderRadius: RADIUS + RING, padding: RING, overflow: "hidden",
          WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)" }}><Turning /></div>
        {/* the same gradient under the sheet at ringOpacity 0.5 */}
        <div style={{ position: "absolute", inset: 0, borderRadius: RADIUS, overflow: "hidden", opacity: 0.5 }}><Turning /></div>
        {/* Surface: tone Theme.bg, lift sheet 1.1 to reach 0.6 */}
        <div style={{ position: "relative", borderRadius: RADIUS, overflow: "hidden", padding: SP.xl,
          background: `linear-gradient(180deg, ${css(lighter(TH.bg, 1.1), TH.bgA)} 0%, ${css(TH.bg, TH.bgA)} 60%)` }}>
          <div style={{ display: "flex", flexDirection: "column", gap: SP.l }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <div style={{ flex: 1, fontFamily: TH.display, fontSize: 32, fontWeight: 700, lineHeight: "38px", color: TH.fg }}>Cheat sheet</div>
              <Icon name="close" size={20} color="rgba(255,255,255,0.7)" />
            </div>
            {/* GridLayout: floor((1400 - 64) / column 440) = 3 columns, spacing 32; columns take their natural width, then share the rest */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", columnGap: SP.xl, rowGap: SP.xl, alignItems: "start" }}>
              {GROUPS.map((g) => (
                <div key={g.title} style={{ display: "flex", flexDirection: "column", gap: SP.s }}>
                  <div style={{ fontFamily: TH.display, fontSize: 21, fontWeight: 700, lineHeight: "25px", color: TH.fg }}>{g.title}</div>
                  {g.rows.map((r) => (
                    <div key={r.description} style={{ display: "flex", alignItems: "center", gap: SP.m }}>
                      <div style={{ width: 180, flex: "none", display: "flex", gap: SP.xs }}>{r.keys.map((k) => <Keycap key={k} label={k} />)}</div>
                      <div style={{ flex: 1, fontFamily: TH.font, fontSize: 15, lineHeight: "18px", color: TH.fg }}>{r.description}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default CheatSheet;
