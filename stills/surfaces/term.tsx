// Shared by the terminal surfaces: one kitty tiled over the whole work area, as the film draws a lone window.
import React from "react";
import { TH } from "@video/film/ui";
import { NERD } from "@video/film/ui2";
import { HWin } from "@video/film/ui6";

// Film.tsx's AREA: Hyprland's 20 px outer gap under the 44 px bar.
// The film's made-up user, and the home directory it would have. Nobody's real account.
export const FILM_USER = "UmmIt";
export const HOME = ["", "home", FILM_USER].join("/");
export const AREA = { x: 20, y: TH.barH + 20, w: 1680 - 40, h: 1050 - TH.barH - 40 };

export const KittyWin: React.FC<{ size: number; children: React.ReactNode }> = ({ size, children }) => (
  <HWin x={AREA.x} y={AREA.y} w={AREA.w} h={AREA.h} active angle={0} open={1}>
    <div style={{ position: "absolute", inset: 15, overflow: "hidden", fontFamily: NERD, fontSize: size, lineHeight: `${Math.round(size * 1.32)}px`, color: "#FFFFFF", whiteSpace: "pre" }}>
      {children}
    </div>
  </HWin>
);

/** The film's starship Prompt (ui2.tsx) with the branch as a parameter: the film's is fixed to master. */
export const Starship: React.FC<{ time: string; branch: string }> = ({ time, branch }) => (
  <div style={{ display: "flex", whiteSpace: "pre" }}>
    <span style={{ color: "#a3aed2" }}>░▒▓</span>
    <span style={{ background: "#a3aed2", color: "#090c0c" }}>{"   "}</span>
    <span style={{ color: "#a3aed2", background: "#769ff0" }}>{""}</span>
    <span style={{ background: "#769ff0", color: "#e3e5e5" }}>{" …/UmmIt/UmmItOS/UmmItOS "}</span>
    <span style={{ color: "#769ff0", background: "#394260" }}>{""}</span>
    <span style={{ background: "#394260", color: "#769ff0" }}>{`  ${branch} `}</span>
    <span style={{ color: "#394260", background: "#212736" }}>{""}</span>
    <span style={{ color: "#212736", background: "#1d2230" }}>{""}</span>
    <span style={{ background: "#1d2230", color: "#a0a9cb" }}>{`  ${time} `}</span>
    <span style={{ color: "#1d2230" }}>{""}</span>
  </div>
);

export const Line: React.FC<{ cmd: string }> = ({ cmd }) => (
  <div>
    <span style={{ color: "#a6e3a1", fontWeight: 700 }}>❯ </span>
    <span>{cmd}</span>
  </div>
);

