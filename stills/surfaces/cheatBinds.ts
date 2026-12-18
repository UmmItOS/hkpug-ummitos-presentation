// The binds of UmmItOS 54d43e8 as `hyprctl binds -j` lists them (registration order: hyprland.lua requires keybinds,
// then shortcuts, then media-keys), and Cheatsheet.qml's own split / keysOf / build, so the rows are derived, not typed.
type Bind = { description: string; modmask: number; key: string; release?: boolean };
export type Row = { keys: string[]; description: string };
export type Group = { title: string; rows: Row[] };

const SUPER = 64, ALT = 8, SHIFT = 1;
const b = (group: string, modmask: number, key: string, text: string, release = false): Bind => ({ description: `${group}: ${text}`, modmask, key, release });

// configs/hypr/hyprland/keybinds.lua:57-111
const keybinds: Bind[] = [
  b("Window", SUPER, "C", "Close active window"),
  b("Window", SUPER, "V", "Toggle window floating"),
  b("Window", SUPER, "J", "Swap with next window"),
  b("Window", SUPER, "left", "Focus window to the left"),
  b("Window", SUPER, "right", "Focus window to the right"),
  b("Window", SUPER, "up", "Focus window above"),
  b("Window", SUPER, "down", "Focus window below"),
  ...Array.from({ length: 10 }, (_, i) => [
    b("Workspace", SUPER, String((i + 1) % 10), `Switch to workspace ${i + 1}`),
    b("Workspace", SUPER | SHIFT, String((i + 1) % 10), `Move active window to workspace ${i + 1}`),
  ]).flat(),
  b("Workspace", SUPER, "S", "Toggle special workspace"),
  b("Workspace", SUPER | SHIFT, "S", "Move active window to special workspace"),
  b("Workspace", SUPER, "mouse_down", "Next workspace"),
  b("Workspace", SUPER, "mouse_up", "Previous workspace"),
  b("Window", SUPER, "mouse:272", "Drag to move window"),
  b("Window", SUPER, "mouse:273", "Drag to resize window"),
  b("Window", ALT, "right", "Resize window right"),
  b("Window", ALT, "left", "Resize window left"),
  b("Window", ALT, "up", "Resize window up"),
  b("Window", ALT, "down", "Resize window down"),
];

// configs/hypr/hyprland/shortcuts.lua:19-51
const shortcuts: Bind[] = [
  b("Apps", SUPER, "T", "Launch terminal (kitty)"),
  b("Apps", SUPER, "E", "Launch file manager (yazi)"),
  b("Shell", SUPER, "Return", "Application launcher"),
  b("Shell", SUPER, "M", "SAO menu"),
  b("Shell", SUPER, "X", "Session menu"),
  b("Shell", SUPER, "slash", "Keybind cheat sheet"),
  b("Shell", SUPER, "D", "Draw on the screen"),
  b("Shell", SUPER, "F", "Screenshot gallery"),
  b("Shell", SUPER, "B", "Battery usage"),
  b("Shell", SUPER, "H", "Health check"),
  b("Shell", SUPER, "I", "Convert pictures"),
  b("Shell", SUPER, "P", "Displays"),
  b("Shell", SUPER, "L", "Lock screen"),
  b("Shell", ALT, "V", "Clipboard manager"),
  b("Shell", ALT, "W", "Wallpaper picker"),
  b("Utilities", ALT, "E", "Emoji picker (Smile)"),
  b("Utilities", ALT, "P", "Color picker (Hyprpicker)"),
  b("Utilities", ALT, "O", "Screen magnifier (woomer)"),
  b("Utilities", SUPER | SHIFT, "R", "Start/stop screen recording"),
  b("Apps", SUPER | SHIFT, "Return", "Upgrade UmmItOS"),
  b("Utilities", SUPER, "Print", "Screenshot active window"),
  b("Utilities", 0, "Print", "Screenshot full screen"),
  b("Utilities", SHIFT, "Print", "Screenshot region"),
  b("Utilities", SUPER | SHIFT, "W", "Screenshot a window"),
  b("Utilities", SUPER | SHIFT, "Q", "Scan a QR code on screen"),
  b("Shell", ALT, "Tab", "Window switcher (next)"),
  b("Shell", ALT | SHIFT, "Tab", "Window switcher (previous)"),
  b("Shell", ALT, "Alt_L", "Release Alt to pick the switcher window", true),
  b("Shell", ALT, "Alt_R", "Release the right Alt to pick the switcher window", true),
];

// configs/hypr/hyprland/media-keys.lua:8-17
const media: Bind[] = [
  ["XF86MonBrightnessUp", "Increase screen brightness"], ["XF86MonBrightnessDown", "Decrease screen brightness"],
  ["XF86AudioRaiseVolume", "Increase volume"], ["XF86AudioLowerVolume", "Decrease volume"], ["XF86AudioMute", "Toggle audio mute"],
  ["XF86AudioPlay", "Media play/pause"], ["XF86AudioPrev", "Previous track"], ["XF86AudioNext", "Next track"],
].map(([k, d]) => b("Media", 0, k!, d!));

export const BINDS: Bind[] = [...keybinds, ...shortcuts, ...media];

// ---- configs/quickshell/cheatsheet/Cheatsheet.qml:13-100, ported line for line
const order = ["Shell", "Apps", "Window", "Workspace", "Utilities", "Media"];

function split(bind: Bind) {
  const m = bind.description.match(/^(\w+):\s*(.*)$/);
  if (m && order.includes(m[1]!)) return { group: m[1]!, text: m[2]! };
  return { group: "Window", text: bind.description };
}

function keysOf(bind: Bind): string[] {
  const mods = ([[64, "Super"], [4, "Ctrl"], [8, "Alt"], [1, "Shift"]] as const).filter((m) => bind.modmask & m[0]).map((m) => m[1] as string);
  const named: Record<string, string> = {
    "mouse:272": "LMB", "mouse:273": "RMB", mouse_down: "Scroll ↓", mouse_up: "Scroll ↑",
    left: "←", right: "→", up: "↑", down: "↓", Alt_L: "Alt", Return: "Enter", slash: "/",
  };
  let key = named[bind.key] ?? bind.key;
  const mediaKeys: Record<string, string> = {
    XF86MonBrightnessUp: "Bright +", XF86MonBrightnessDown: "Bright −", XF86AudioRaiseVolume: "Vol +", XF86AudioLowerVolume: "Vol −",
    XF86AudioMute: "Mute", XF86AudioPlay: "Play", XF86AudioPrev: "Prev", XF86AudioNext: "Next",
  };
  if (mediaKeys[key]) key = mediaKeys[key]!;
  else if (key.startsWith("XF86")) key = key.slice(4).replace(/([a-z])([A-Z])/g, "$1 $2");
  else if (key.length === 1) key = key.toUpperCase();
  return mods.includes(key) ? mods : [...mods, key];
}

type Built = Row & { stem?: string; prefix?: string; first?: string; last?: string };
export function build(binds: Bind[]): Group[] {
  const byGroup: Record<string, Built[]> = {};
  for (const bd of binds.filter((x) => !x.release)) {
    const { group: g, text: description } = split(bd);
    const keys = keysOf(bd);
    const n = description.match(/^(.*?)\s*(\d+)$/);
    const rows = byGroup[g] ?? (byGroup[g] = []);
    if (n) {
      const stem = n[1]!, prefix = keys.slice(0, -1).join("+");
      const same = rows.find((r) => r.stem === stem && r.prefix === prefix);
      if (same) {
        same.last = keys[keys.length - 1];
        same.description = `${stem} 1–${n[2]}`;
        same.keys = [...keys.slice(0, -1), `${same.first}…${same.last}`];
        continue;
      }
      rows.push({ stem, prefix, first: keys[keys.length - 1], keys, description });
      continue;
    }
    rows.push({ keys, description });
  }
  return order.filter((g) => byGroup[g]).map((g) => ({ title: g, rows: byGroup[g]! }));
}
