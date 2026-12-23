// The talk, as data. build.ts draws each kind; the tests check every code range and picture exists.

// Code is read from this UmmItOS commit, so the line numbers on the slides stay right when the repo moves on.
export const REV = "54d43e8";

// A few lines of a file in the UmmItOS repo at REV, shown over a slide's picture.
export type Code = { file: string; from: number; to: number };

export type Slide =
  | { kind: "cover"; title: string; subtitle: string; shot: string; alt: string; notes: string }
  // Every slide shows a picture in assets/: the whole UmmItOS screen at 16:9.
  | { kind: "content"; section: string; title: string; points: string[]; shot: string; alt: string; code?: Code; notes: string }
  | { kind: "picture"; section: string; title: string; shot: string; alt: string; caption: string; notes: string };

// The notes are the script: the clock time to start and end each slide, what to say, and what to do in [brackets].
// It ends at 4:35; the rest of the five minutes is for switching to the demo and back.
export const slides: Slide[] = [
  { kind: "cover", title: "How UmmItOS works", subtitle: "Leon LAM, lamkin.me", shot: "desktop.jpg", alt: "The real UmmItOS desktop: the bar and the logo wallpaper",
    notes: "0:00 to 0:10. This is UmmItOS, the Linux desktop I build and use every day. I'll show you how it works, live." },
  { kind: "content", section: "Background", title: "Hi, I'm Leon LAM",
    points: ["HKMU year 3, InfoSec, PT1", "CTF: HeapUnderflow, ICEDTEA", "Web security, forensics, reversing, wireless", "Arch ricing, Linux ~~femboy~~, web dev, DevOps, self-host"],
    shot: "links.jpg", alt: "QR code for lamkin.me; ummit.dev is the same site, a CNAME",
    notes: "0:10 to 0:30. I'm Leon, a year 3 student at HKMU. My field is information security. I play CTF with HeapUnderflow and ICEDTEA, and I like forensics, reversing and wireless. I also like ricing Arch, and UmmItOS is where that went." },
  { kind: "content", section: "Why", title: "Why build my own distro?",
    points: ["Because it is fun", "Because no one had made the one I wanted", "Because it sounds cool", "Awesome to maintain what I use daily"],
    shot: "github.jpg", alt: "The UmmItOS organisation page on GitHub: the profile and the start of the README",
    notes: "0:30 to 0:50. Why build my own distro? Because it is fun. Because no one had made the one I wanted. Because it sounds cool. And it is awesome to maintain something I use every day." },
  { kind: "content", section: "What it is", title: "Arch, Hyprland and one shell",
    points: ["Arch Linux underneath, not a new base", "One Quickshell app replaced seven tools", "English, Cantonese, Taiwanese Mandarin"],
    shot: "fastfetch-kitty.jpg", alt: "The real kitty running fastfetch: Arch Linux, Hyprland 0.57, Quickshell, with the UmmItOS logo",
    notes: "0:50 to 1:25. Underneath, UmmItOS is Arch Linux. It is not a new base. Hyprland manages the windows. The part I wrote is the shell, one Quickshell application in QML. It draws the bar, the launcher, notifications, the wallpaper, the lock screen and the settings. Before, that was seven programs: waybar, swaync, rofi, wlogout, swww, hyprshot and hyprlock. Now one theme and one settings window cover all of that, in English, Cantonese or Taiwanese Mandarin." },
  { kind: "content", section: "How it works", title: "A shell key is one IPC call",
    points: ["shell() wraps qs ipc call", "Super+Enter calls launcher apps", "Super+M calls sao toggle"],
    shot: "launcher.jpg", alt: "The real application launcher, opened by Super+Enter",
    code: { file: "configs/hypr/hyprland/shortcuts.lua", from: 15, to: 17 },
    notes: "1:25 to 1:55. This is the idea to take home. Hyprland's config is Lua, so a key can run a function. shell() takes a target and a function name and runs qs ipc call. That sends a message to the shell, which is already running. So Super+Enter says launcher, apps, and Super+M says sao, toggle." },
  { kind: "content", section: "How it works", title: "Test it from a terminal",
    points: ["27 targets, 70 functions", "Same call as the key, typed by hand", "Some calls answer back", "A typo still exits 0: read the reply"],
    shot: "ipc.jpg", alt: "A terminal with example commands: qs -c ummitos ipc show; ipc call sao toggle, launcher apps, settings page 2 and fps set 1; ipc call lock isLocked answers false; ipc call sao nosuch answers Function not found",
    notes: "1:55 to 2:20. This is also how I test it. I write an IPC call for almost every part of the shell, so I can open a screen without pressing a key. ipc show lists them all. Some take a number, and some answer back. One trap: a typo still exits zero, so read the reply." },
  { kind: "content", section: "Demo", title: "Live demo",
    points: ["Super+M: the SAO menu", "Super+I: the GTA wheel", "Typed by hand: the intruder alarm"],
    shot: "demo.jpg", alt: "Three UmmItOS screens side by side: the SAO menu, the wheel that converts pictures, and the lock screen's red alarm",
    notes: "2:20 to 4:05. [Go to the empty workspace. Press Super+M.] This is the first call from the last slide. The buttons open real parts of the shell. [Click Profile.] HP is the battery. On a desktop it says On mains. MP is free memory, and my level is the days since the last reboot, plus one. [Super+M closes it. If you are late, skip the next key. Press Super+I. Only show the wheel, drop nothing.] Drop pictures on the wheel, click a format, and they are converted. [Super+I closes it. Go to the workspace where a terminal has this typed, and press Enter: qs -c ummitos ipc call lock alarm] No key this time, only the call. Type my password wrong twice and you get this. The siren plays, and if there is a camera, it records you. [Type nothing. Esc closes it. Go back to the slides. If the demo fails, stay on this slide and use the three pictures.]" },
  { kind: "content", section: "Questions", title: "Take a part, ask a question",
    points: ["github.com/UmmItOS/UmmItOS", "Borrow shell(), Theme.qml or install.sh", "Questions: ask now, or lamkin.me"],
    shot: "repo.jpg", alt: "QR code for github.com/UmmItOS/UmmItOS",
    notes: "4:05 to 4:35. Everything is on GitHub, and you do not need all of it. shell() is three lines. Theme.qml keeps every colour and size in one file. install.sh installs Arch after a few questions. If someone had to start from scratch with your setup, what would you give them first? Scan the code, take what you like, and ask me anything." },
];
