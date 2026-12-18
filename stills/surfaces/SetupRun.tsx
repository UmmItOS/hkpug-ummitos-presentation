// setup.sh run in ~ on an Arch system that already has git and paru (check_git and check_paru print nothing then,
// setup.sh:26-63), answered y three times, at the moment it starts install-menu.sh (setup.sh:84-86); the menu's next
// frame switches kitty to the alternate screen (_tui.sh:62). Drawn like the film's kitty (ui2.tsx Kitty/Prompt/Cmd).
import React from "react";
import { TH } from "@video/film/ui";
import { NERD } from "@video/film/ui2";
import { HWin } from "@video/film/ui6";
import { HOME } from "./term";

export const base: [string, number] = ["update", 1.5]; // workspace 7, empty; the bar's clock reads 00:03

// tput setaf 2 (setup.sh:4) is kitty's color2, and plain text its foreground (configs/kitty/kitty.conf:37, :74)
const GREEN = "#A6E3A1", FG = "#FFFFFF";

// The repo's starship format (configs/starship.toml) in ~: the directory is "~", no git segment, separators kept.
const HomePrompt: React.FC<{ time: string }> = ({ time }) => (
  <div style={{ display: "flex", whiteSpace: "pre" }}>
    <span style={{ color: "#a3aed2" }}>░▒▓</span>
    <span style={{ background: "#a3aed2", color: "#090c0c" }}>{" \uf303  "}</span>
    <span style={{ color: "#a3aed2", background: "#769ff0" }}>{"\ue0b4"}</span>
    <span style={{ background: "#769ff0", color: "#e3e5e5" }}>{" ~ "}</span>
    <span style={{ color: "#769ff0", background: "#394260" }}>{"\ue0b4"}</span>
    <span style={{ color: "#394260", background: "#212736" }}>{"\ue0b4"}</span>
    <span style={{ color: "#212736", background: "#1d2230" }}>{"\ue0b4"}</span>
    <span style={{ background: "#1d2230", color: "#a0a9cb" }}>{` \uf43a ${time} `}</span>
    <span style={{ color: "#1d2230" }}>{"\ue0b4"}</span>
  </div>
);

// prompt_yna: read -rp "${COLOR_GREEN}<question> (Y/N): ${COLOR_RESET}", then the typed answer (setup.sh:17)
const Ask: React.FC<{ q: string }> = ({ q }) => <div><span style={{ color: GREEN }}>{q} (Y/N): </span>y</div>;
const Say: React.FC<{ t: string }> = ({ t }) => <div style={{ color: GREEN }}>{t}</div>;

const SIZE = 19, LH = Math.round(SIZE * 1.32); // the film's Term (Film.tsx)
const W = 1680, H = 1050, AREA = { x: 20, y: TH.barH + 20, w: W - 40, h: H - TH.barH - 40 }; // Film.tsx AREA
const CLONE = "configs/quickshell/resources"; // .gitmodules, the one submodule --recursive clones

const SetupRun: React.FC = () => (
  <HWin x={AREA.x} y={AREA.y} w={AREA.w} h={AREA.h} active angle={0} open={1}>
    <div style={{ position: "absolute", inset: 15, fontFamily: NERD, fontSize: SIZE, lineHeight: `${LH}px`, whiteSpace: "pre", color: FG }}>
      <HomePrompt time="00:03" />
      <div><span style={{ color: "#a6e3a1", fontWeight: 700 }}>❯ </span>bash setup.sh</div>
      <Ask q="Do you want to run the script?" />{/* setup.sh:68 */}
      <Say t="[+] Running setup script..." />{/* :69 */}
      <Ask q="Do you want to clone the repository?" />{/* :78 */}
      <Say t="[+] Cloning repository..." />{/* :79 */}
      {/* git clone --depth 1 --shallow-submodules --recursive (:80): git's own lines, its progress counters left out */}
      <div>Cloning into 'UmmItOS'...</div>
      <div>{`Submodule '${CLONE}' (https://github.com/UmmItOS/resources.git) registered for path '${CLONE}'`}</div>
      <div>{`Cloning into '${HOME}/UmmItOS/${CLONE}'...`}</div>
      <Say t="[+] Repository cloned successfully." />{/* :81 */}
      <Ask q="Do you want to run the install script?" />{/* :83 */}
      <Say t="[+] Running install script..." />{/* :85, then bash install-menu.sh */}
    </div>
  </HWin>
);
export default SetupRun;
