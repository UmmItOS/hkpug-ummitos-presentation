// install-menu.sh's checklist (lib/install-flow.sh run_installer → script/misc/_tui.sh tui_draw_select), as kitty shows it
// before anything runs, on a desktop PC: no AMD GPU and no battery, so define_steps unticks those two (install-flow.sh:68-77).
// Drawn like the film's update TUI (ui5.tsx UpdateTui): kitty filling the work area, 19 px JetBrains Mono, 140 columns.
import React from "react";
import { TH } from "@video/film/ui";
import { NERD } from "@video/film/ui2";
import { HWin } from "@video/film/ui6";

export const base: [string, number] = ["update", 1.5]; // workspace 7, empty, just before the film's own update kitty opens

// _tui.sh:5-12, the 256-colour palette as xterm draws it
const C = { accent: "#af87ff" /* 141 */, ok: "#87d787" /* 114 */, warn: "#ffd75f" /* 221 */, text: "#d0d0d0" /* 252 */, mute: "#8a8a8a" /* 245 */, sel: "#5f0087" /* 54 */ };
const GRAD = ["#875fff", "#87afff", "#87ffff"]; // gradient[i * 2 % 5] for i = 0..2: 99, 111, 123 (_tui.sh:12, :142)

// install-flow.sh:11-18
const BANNER = ["╦ ╦╔╦╗╔╦╗╦╔╦╗╔═╗╔═╗", "║ ║║║║║║║║ ║ ║ ║╚═╗", "╚═╝╩ ╩╩ ╩╩ ╩ ╚═╝╚═╝"];
const TITLE = "What should be installed?", BOX = "Install", HINT = "↑/↓ move · space tick · a all/none · enter install · q quit";
// define_steps (install-flow.sh:55-78) on a machine where has_amdgpu and is_laptop both fail
const STEPS: { label: string; desc: string; picked: boolean; tag: string }[] = [
  { label: "Main packages", desc: "Hyprland, Quickshell, the apps", picked: true, tag: "" },
  { label: "GPU packages", desc: "No AMD GPU here", picked: false, tag: "n/a" },
  { label: "Laptop packages", desc: "Not a laptop", picked: false, tag: "n/a" },
  { label: "oh-my-zsh", desc: "zsh framework and plugins", picked: true, tag: "" },
  { label: "Dotfiles", desc: "Configs and scripts, asks first", picked: true, tag: "" },
  { label: "Login screen", desc: "greetd and the UmmItOS greeter", picked: true, tag: "" },
];

const SIZE = 19, LH = Math.round(SIZE * 1.33), COLS = 140; // the film's kitty at full work area (Film.tsx KittyUpdate)
const W = 1680, H = 1050, AREA = { x: 20, y: TH.barH + 20, w: W - 40, h: H - TH.barH - 40 }; // Film.tsx AREA

// ✔ and ❯ fall back to a wider font; a terminal still gives each one cell
const Cell: React.FC<{ c: string }> = ({ c }) => <span style={{ display: "inline-block", width: "1ch", textAlign: "center" }}>{c}</span>;

const InstallMenu: React.FC = () => {
  const width = Math.min(72, Math.max(44, COLS - 4)), inner = width - 2; // tui_measure (_tui.sh:95-97)
  const lead = " ".repeat(Math.floor((COLS - width) / 2)); // tui_margin
  const labw = Math.max(...STEPS.map((s) => s.label.length)), descw = inner - 18 - labw; // tui_draw_select (_tui.sh:233-237)
  const cursor = 0;
  const a = (s: string, bold = false) => <span style={{ color: C.accent, fontWeight: bold ? 700 : 400 }}>{s}</span>;
  const blank = <div>{lead}{a("│")}{" ".repeat(inner)}{a("│")}</div>; // tui_blank, and tui_more with nothing hidden
  return (
    <HWin x={AREA.x} y={AREA.y} w={AREA.w} h={AREA.h} active angle={0} open={1}>
      <div style={{ position: "absolute", inset: 15, fontFamily: NERD, fontSize: SIZE, lineHeight: `${LH}px`, whiteSpace: "pre", color: C.text }}>
        {/* tui_banner: clear, one empty line, the banner centred and bold in the gradient, one empty line */}
        <div> </div>
        {BANNER.map((b, i) => <div key={b} style={{ color: GRAD[i], fontWeight: 700 }}>{" ".repeat(Math.floor((COLS - b.length) / 2))}{b}</div>)}
        <div> </div>
        <div style={{ fontWeight: 700 }}>{lead}{TITLE}</div>
        <div> </div>
        {/* tui_top: "┌─ " bold title, then the rule to width */}
        <div>{lead}{a("┌─ ")}{a(BOX, true)}{a(" " + "─".repeat(width - 5 - BOX.length) + "┐")}</div>
        {blank}
        {STEPS.map((s, i) => {
          const name = s.label.padEnd(labw).slice(0, labw), desc = s.desc.padEnd(descw).slice(0, descw), tag = s.tag.padEnd(9);
          const box = <span style={{ color: s.picked ? C.ok : C.mute }}>[<Cell c={s.picked ? "✔" : " "} />]</span>;
          // the cursor row: bg_sel and bold are never reset before tui_row's closing │, so they run through it (_tui.sh:106, :266)
          if (i === cursor) return (
            <div key={s.label}>{lead}{a("│")}<span style={{ background: C.sel, fontWeight: 700 }}><span style={{ color: C.accent }}> <Cell c="❯" /> </span>{box}{a(` ${name}  `, true)}<span style={{ color: C.text }}>{desc}</span><span style={{ color: C.warn }}>{tag}</span>{a("│", true)}</span></div>
          );
          return <div key={s.label}>{lead}{a("│")}{"   "}{box} <span style={{ color: C.text }}>{name}</span>{"  "}<span style={{ color: C.mute }}>{desc}</span><span style={{ color: C.warn }}>{tag}</span>{a("│")}</div>;
        })}
        {blank}
        <div>{lead}{a("└" + "─".repeat(inner) + "┘")}</div>
        <div> </div>
        <div> </div>{/* the empty note line (fg_warn, empty until "Tick at least one first.") */}
        <div style={{ color: C.mute }}>{lead}{HINT}</div>
      </div>
    </HWin>
  );
};
export default InstallMenu;
