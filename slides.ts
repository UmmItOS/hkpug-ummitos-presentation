// The talk, as data. build.ts draws each kind; the tests check every code range and picture exists.

// Code is read from this UmmItOS commit, so the line numbers on the slides stay right when the repo moves on.
export const REV = "54d43e8";

// A picture in assets/, or a few lines of a file in the UmmItOS repo at REV.
export type Visual = { shot: string; alt: string } | { code: string; from: number; to: number };

export type Slide =
  | { kind: "cover"; title: string; subtitle: string; shot: string; alt: string; notes: string }
  | { kind: "content"; section: string; title: string; points: string[]; visual?: Visual; notes: string }
  | { kind: "picture"; section: string; title: string; shot: string; alt: string; caption: string; notes: string };

export const slides: Slide[] = [
  { kind: "cover", title: "How UmmItOS works", subtitle: "Arch, Hyprland and a desktop written in QML", shot: "menu.png", alt: "The UmmItOS desktop menu", notes: "Placeholder cover." },
  { kind: "content", section: "The desktop", title: "One bar for every screen", points: ["Variants makes one Bar per screen", "Plug in a monitor, get a bar"], visual: { code: "configs/quickshell/shell.qml", from: 47, to: 52 }, notes: "Placeholder." },
  { kind: "picture", section: "The desktop", title: "The real shell, in a test stack", shot: "menu.png", alt: "The UmmItOS desktop menu", caption: "Captured in a nested Hyprland.", notes: "Placeholder." },
];
