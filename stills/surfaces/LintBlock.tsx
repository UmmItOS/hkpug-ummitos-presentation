// A commit Claude Code makes in the UmmItOS repo, stopped by the repo's PreToolUse hook (.claude/settings.json runs
// `python3 "$CLAUDE_PROJECT_DIR/.claude/hooks/lint.py" --hook` before every Bash call). The two red lines are lint.py's
// stderr, word for word (lint.py:93 and :193, exit 2 at :194), captured by running the hook on this edit.
// The edit itself is made up: bar/FileWatch.qml:14 really reads `font.pixelSize: Theme.fontSize.smaller`.
import React from "react";
import { KittyWin, Line, Starship } from "./term";

export const base: [string, number] = ["net", 1];

const RED = "#ff6b80", GREEN = "#4eba65", DIM = "#999999";
const FILE = "configs/quickshell/bar/FileWatch.qml";
const LINT = [
  `${FILE}:14: font.pixelSize: 14 is a magic number; use a Theme token (configs/quickshell/Theme.qml), or add one`,
  "lint: 1 problem(s); fix them before committing (.claude/hooks/lint.py)",
];

const Tool: React.FC<{ dot: string; name: string; arg: string; children: React.ReactNode }> = ({ dot, name, arg, children }) => (
  <div style={{ marginTop: 22 }}>
    <div><span style={{ color: dot }}>● </span><span style={{ fontWeight: 700 }}>{name}</span>({arg})</div>
    <div style={{ display: "flex" }}>
      <span style={{ color: DIM }}>{"  ⎿  "}</span>
      <div style={{ whiteSpace: "pre-wrap", flex: 1 }}>{children}</div>
    </div>
  </div>
);

const Diff: React.FC<{ n: number; sign: " " | "-" | "+"; text: string }> = ({ n, sign, text }) => (
  <div style={{ background: sign === "-" ? "#5c2630" : sign === "+" ? "#24502e" : undefined, color: sign === " " ? DIM : "#ffffff" }}>
    {`${String(n).padStart(4)} ${sign}  ${text}`}
  </div>
);

const LintBlock: React.FC = () => (
  <KittyWin size={21}>
    <Starship time="00:00" branch="fix/filewatch-size" />
    <Line cmd="claude" />
    <div style={{ marginTop: 22, background: "#373737", color: "#ffffff" }}>{"> make the file-change line in the bar a little larger, then commit "}</div>
    <Tool dot={GREEN} name="Update" arg={FILE}>
      <div>Updated <span style={{ fontWeight: 700 }}>{FILE}</span> with 1 addition and 1 removal</div>
      <Diff n={13} sign=" " text="    font.family: Theme.font" />
      <Diff n={14} sign="-" text="    font.pixelSize: Theme.fontSize.smaller" />
      <Diff n={14} sign="+" text="    font.pixelSize: 14" />
      <Diff n={15} sign=" " text="    opacity: FileChanges.recent && Settings.watchShow ? 1 : 0" />
    </Tool>
    <Tool dot={RED} name="Bash" arg={`git add -A && git commit -m "fix(bar): a larger file-change line"`}>
      <div style={{ color: RED }}>{`Error: PreToolUse:Bash hook error: ${LINT[0]}\n${LINT[1]}`}</div>
    </Tool>
  </KittyWin>
);
export default LintBlock;
