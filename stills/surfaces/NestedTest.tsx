// The verify-ummitos stack (.claude/skills/verify-ummitos) as its user sees it. The nested Hyprland's window never shows on
// the desktop: up.sh:14 sends class aquamarine to special:verify silent and up.sh:44 disables WAYLAND-1, its window output.
// The test shell renders only to the headless VERIFY output (1920x1080, up.sh:43), seen through grim (shot.sh:4). So this is
// a kitty running up.sh, doctor.sh and shot.sh with their own printed lines, and the shot shown with kitty's icat.
// Made up: the run id, the instance signature, and the icat step (the deck's way to show the PNG).
import React from "react";
import { Bar, TH, Icon, T, lighter } from "@video/film/ui";
import { ActivateLinux } from "@video/film/ui4";
import { accentFamily, css, hex } from "@video/film/motion";
import { HOME, KittyWin, Line, Starship } from "./term";

export const base: [string, number] = ["net", 1];

const RUN = "20261026-000031";
const EVIDENCE = `${HOME}/.local/state/verify-ummitos/runs/${RUN}`;
const REPO = `${HOME}/Git/UmmIt/UmmItOS/UmmItOS`;
const SIG = "4c3a3a6e9b1f0d7e2a5c8b4f6d1e9a0c3b7f2e5d_1761408031_1804289383";
const SKILL = ".claude/skills/verify-ummitos/scripts";
// doctor.sh:6-17, with env.sh's CONFIG_ID and up.sh's VERIFY output
const DOCTOR = [
  "nested session alive",
  "test qs -c ummitos-test alive",
  `nested Hyprland ${SIG} answers`,
  `shell under test is ${REPO}/configs/quickshell`,
  "headless output VERIFY renders",
  "test shell reaches Hyprland IPC (socket2)",
  "IPC targets reachable",
  "last load clean",
];

// ---------------------------------------------------------------- the shot: VERIFY, 1920x1080, the shell in a fresh fake HOME
// The film's Bar lays itself out for 1680; at 1920 the left side stays, the clock is on the centre line (+120) and the right
// side is Bar.qml's right cluster redrawn for what this stack has.
const SW = 1920, SH = 1080, SHIFT = (SW - 1680) / 2;
const ACCENT = accentFamily(hex("#5003c0")); // Theme.qml:17 defaultAccent, no accent.txt in the fake HOME
const Clip: React.FC<{ from: number; to: number; dx: number }> = ({ from, to, dx }) => (
  <div style={{ position: "absolute", left: from + dx, top: 0, width: to - from, height: TH.barH, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: -from, top: 0 }}>
      <Bar s={{
        accent: ACCENT, reveal: () => 1, bgIn: 0, time: "00:00:34", date: "Mon 26 Oct", wsFocus: 0,
        toolsOpen: 0, toggleTurn: 0, press: () => 1, hot: () => 0, tray: [], wsList: [{ id: 1, focus: 1, exist: 1 }],
      }} />
    </div>
  </div>
);
const Pill: React.FC<{ x: number; w: number }> = ({ x, w }) => (
  <div style={{ position: "absolute", left: x, top: 6, width: w, height: 32, borderRadius: 16, background: `linear-gradient(180deg, ${css(lighter(TH.bgTray, 1.22), TH.bgTrayA)} 0%, ${css(TH.bgTray, TH.bgTrayA)} 60%)` }} />
);
const Btn: React.FC<{ cx: number; name: string; color?: string }> = ({ cx, name, color = TH.fg }) => (
  <div style={{ position: "absolute", left: cx - 12, top: 10 }}><Icon name={name} size={24} color={color} /></div>
);
// Bar.qml: margins and spacing Theme.spacing.large (16). Right to left: power, settings, then the cluster (inner padding 16):
// Tray (no items: autostart is removed, up.sh:13), Network, Bluetooth (no BlueZ: bluetooth_disabled in dim, Bluetooth.qml:50-55),
// the bell, Volume (no PipeWire: glyph and readout hidden, Volume.qml:69,76, its slot kept), Battery (glyph, 8, "79 %").
const R = { power: SW - 16 - 12, settings: SW - 16 - 24 - 16 - 12, pillR: SW - 16 - 24 - 16 - 24 - 16 };
const BATT_W = 24 + 8 + 32, INNER = 0 + 16 + 24 + 16 + 24 + 16 + 24 + 16 + 0 + 16 + BATT_W, PILL = INNER + 32, X0 = R.pillR - PILL + 16;
const Shot: React.FC<{ w: number }> = ({ w }) => (
  <div style={{ position: "relative", width: w, height: (w * SH) / SW, overflow: "hidden" }}>
    {/* Background.qml:30: black, as the fake HOME has no ~/.wallpaper (Wallpapers.qml:10) */}
    <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH, background: "#000", transform: `scale(${w / SW})`, transformOrigin: "0 0", fontFamily: TH.font }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: SW, height: TH.barH, background: `linear-gradient(180deg, ${css(TH.bg, TH.bgA)} 0%, ${css(TH.bg, TH.bgA)} 60%)` }} />
      <Clip from={0} to={720} dx={0} />
      <Clip from={720} to={960} dx={SHIFT} />
      <Pill x={R.pillR - PILL} w={PILL} />
      <Btn cx={X0 + 16 + 12} name="wifi" />
      <Btn cx={X0 + 16 + 24 + 16 + 12} name="bluetooth_disabled" color={TH.dim} />
      <Btn cx={X0 + 16 + 2 * 40 + 12} name="notifications" />
      <Btn cx={X0 + 16 + 3 * 40 + 16 + 12} name="battery_5_bar" />
      <T x={X0 + 16 + 3 * 40 + 16 + 24 + 8} y={12} size={15}>79 %</T>
      <Btn cx={R.settings} name="settings" />
      <Btn cx={R.power} name="power_settings_new" />
      <ActivateLinux />
    </div>
  </div>
);

const NestedTest: React.FC = () => (
  <KittyWin size={17}>
    <Starship time="00:00" branch="master" />
    <Line cmd={`${SKILL}/up.sh`} />
    <div>{`up: run ${RUN}, evidence in ${EVIDENCE}`}</div>
    <div style={{ height: 14 }} />
    <Starship time="00:00" branch="master" />
    <Line cmd={`${SKILL}/doctor.sh`} />
    {DOCTOR.map((d) => <div key={d}>{`ok   ${d}`}</div>)}
    <div>{`evidence: ${EVIDENCE}`}</div>
    <div style={{ height: 14 }} />
    <Starship time="00:00" branch="master" />
    <Line cmd={`kitten icat "$(${SKILL}/shot.sh bar)"`} />
    <div style={{ marginTop: 4 }}><Shot w={860} /></div>
    <div style={{ height: 14 }} />
    <Starship time="00:00" branch="master" />
    <div><span style={{ color: "#a6e3a1", fontWeight: 700 }}>❯ </span><span style={{ background: "#F5E0DC", color: "#1E1E2E" }}> </span></div>
  </KittyWin>
);
export default NestedTest;
