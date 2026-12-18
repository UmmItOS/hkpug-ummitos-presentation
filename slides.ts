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

export const slides: Slide[] = [
  { kind: "cover", title: "How UmmItOS works", subtitle: "Arch, Hyprland and a desktop written in QML", shot: "desktop.jpg", alt: "The UmmItOS desktop with the UmmItOS logo wallpaper",
    notes: "UmmItOS v1.13.0, commit 54d43e8. Every code panel in this talk is read from that commit. Every picture is drawn by the UmmItOS film's code; the slide before Try it says how." },

  { kind: "content", section: "What it is", title: "Arch plus Hyprland, plus a shell",
    points: ["Arch Linux underneath, not a new base", "A bash installer and a dotfiles bundle", "A desktop shell written in QML", "English, Cantonese, Taiwanese Mandarin"],
    shot: "fastfetch-kitty.jpg", alt: "fastfetch in kitty: Arch Linux, Hyprland, Quickshell",
    notes: "It is billed as the first Hong Kong Linux distribution, but the OS underneath is Arch (CLAUDE.md:7). The shell runs on Quickshell and speaks English, written Cantonese and Taiwanese Mandarin (README.md:6). The licence is AGPLv3." },
  { kind: "content", section: "What it is", title: "One shell replaced seven tools",
    points: ["In: bar, launcher, notifications, lock, settings", "Out: waybar, swaync, rofi, wlogout", "Out: swww, hyprshot, hyprlock", "hypridle stays and locks through the shell"],
    shot: "lock-screen.jpg", alt: "The UmmItOS lock screen, drawn by the shell instead of hyprlock",
    notes: "One Quickshell application draws the bar, notifications, wallpaper, launcher, dashboard, lock screen and settings (CLAUDE.md:10). hypridle is still separate; its lock command asks the shell to lock over IPC (configs/hypr/hypridle.conf:2, script/hypr/lock/lock.sh)." },

  { kind: "content", section: "Installing it", title: "Two ways to install",
    points: ["On Arch: setup.sh clones and runs the menu", "From the Arch ISO: Standard, or Full with LUKS", "First boot installs the newest release", "Then it reboots into the desktop"],
    shot: "setup-run.jpg", alt: "A kitty terminal: bash setup.sh asks three questions, clones UmmItOS and starts the install menu",
    notes: "On an existing Arch system, setup.sh installs git, builds paru-bin at a fixed AUR commit, clones with --recursive and runs install-menu.sh (setup.sh:26-86). In setup.sh, pacman runs only before paru exists. From the Arch ISO, install/archinstall/install.sh asks for Standard or Full encryption and checks the two scripts it downloads against fixed sha256 sums (install.sh:38, :71). On first boot, first-boot.sh clones the newest vX.Y.Z tag, runs install-menu.sh with UMMITOS_UNATTENDED=1 under a temporary sudo rule it deletes on exit (first-boot.sh:18-67), then disables itself and reboots (first-boot.sh:76-83)." },
  { kind: "content", section: "Installing it", title: "A six-step terminal checklist",
    points: ["Packages, AMD GPU, laptop, zsh, dotfiles, login", "AMD GPU and laptop steps untick when absent", "One failed step stops the rest", "Needs /etc/arch-release, refuses root"],
    shot: "install-menu.jpg", alt: "The install menu: six steps, with GPU and laptop unticked as not applicable",
    notes: "define_steps builds the checklist (lib/install-flow.sh:56-77); the GPU step is AMD only and unticks when there is no AMD GPU. stop_on_fail ends the run at the first failure (lib/install-flow.sh:24), because a login screen without its packages would lock you out. It refuses root and any system without /etc/arch-release, so Arch-based systems pass (lib/install-flow.sh:116-123). install/packages_main lists 72 packages, 5 from the AUR." },

  { kind: "content", section: "Hyprland", title: "Hyprland's config is Lua",
    points: ["hyprland.lua requires 13 modules", "Autostart: the shell, hypridle, fcitx5", "One tiled window per workspace, by default", "Bind names feed the cheat sheet"],
    shot: "cheat-sheet.jpg", alt: "The Super+/ cheat sheet: Shell, Apps, Window, Workspace, Utilities and Media binds",
    notes: "hyprland.lua requires 13 modules, from env to windowrules (configs/hypr/hyprland.lua:5-17). Autostart runs qs -c ummitos, the clipboard watcher, hypridle and fcitx5 (autostart.lua:1-8). The window rule's default is one tiled window per workspace, two when desktop.conf says perworkspace=0 (windowrules.lua:63-92); the rule file says two, the code says one. Each bind's description carries its group, which the Super+/ cheat sheet reads (shortcuts.lua:4-8). The film's cheat sheet predates the Super+I and Super+P rows." },
  { kind: "content", section: "Hyprland", title: "A shell key is one IPC call",
    points: ["shell() wraps qs ipc call", "Super+Enter calls launcher apps", "Super+M calls sao toggle", "A missing app becomes a notice"],
    shot: "packages-missing.jpg", alt: "Settings, Packages: one package missing, opened from a missing app's notice",
    code: { file: "configs/hypr/hyprland/shortcuts.lua", from: 15, to: 17 },
    notes: "shell() turns a target and a function into qs -c ummitos ipc call (shortcuts.lua:15-17); Super+Enter (Return in the code, Enter on the cheat sheet) is the launcher's apps and Super+M is the SAO menu's toggle (shortcuts.lua:21-22). Every run() goes through launch.sh, which turns 'command not found' into a notice with an Open Packages button (script/misc/launch.sh:6-17). Alt+Tab is the exception: a global shortcut (shortcuts.lua:46-51)." },

  { kind: "content", section: "The QML shell", title: "Each surface: a singleton and a window",
    points: ["shell.qml declares every window once", "A Variants block: one bar per screen", "The singleton holds state and IPC", "168 QML files, 27 IPC targets"],
    shot: "dashboard.jpg", alt: "The dashboard: clock, calendar and now playing",
    notes: "shell.qml is one ShellRoot; Variants over Quickshell.screens makes a bar per screen (configs/quickshell/shell.qml:47-51). Each surface has a singleton with its state and IpcHandler, and a window that draws it (.claude/rules/shell.md:23). qs -c ummitos ipc show lists every target. Counted at 54d43e8: 168 QML files, 31,365 lines, 27 IPC targets." },
  { kind: "content", section: "The QML shell", title: "Every size is a Theme token",
    points: ["Theme.qml: colours, sizes, motion", "Few borders: three shades give depth", "The accent derives from one colour", "A lint hook rejects magic numbers"],
    shot: "accent.jpg", alt: "The accent picker: twelve presets and a hex field",
    code: { file: "configs/quickshell/Theme.qml", from: 36, to: 43 },
    notes: "Theme.qml (815 lines) is the one source of colour, rounding, spacing, font size, duration and curves (.claude/rules/shell.md:42). Depth comes from bg, bgAlt and bgTray; the cheat sheet's ring and the SAO buttons are the deliberate borders (shell.md:44-46). The accent defaults to #5003c0 and accentText and accent2 derive from it (Theme.qml:17-21). .claude/hooks/lint.py rejects a bare number other than 0 or 1 on listed size, spacing, radius and duration properties outside Theme.qml (lint.py:87-93)." },
  { kind: "content", section: "The QML shell", title: "English text is the translation key",
    points: ["I18n.t(\"English text\")", "No translation? English shows", "750 keys in zh-HK and zh-TW", "Lock screen: 鎖機 (HK), 鎖定螢幕 (TW)"],
    shot: "settings-cantonese.jpg", alt: "Settings switched to Cantonese",
    code: { file: "configs/quickshell/i18n/I18n.qml", from: 30, to: 32 },
    notes: "t() returns the translation, or the English text itself when there is none (I18n.qml:30-32). zh-HK and zh-TW have 750 keys each and 469 differ: 'Lock screen' is 鎖機 in Cantonese and 鎖定螢幕 in Taiwanese Mandarin (zh-HK.json:270, zh-TW.json:270). The lint fails a commit when a literal key is missing from any language file." },

  { kind: "content", section: "The fun parts", title: "Super+M: a Sword Art Online menu",
    points: ["HP is battery, MP is free RAM", "Level is days of uptime plus one", "Buttons open real shell surfaces", "Or drag down from the left edge"],
    shot: "sao-menu.jpg", alt: "The SAO menu with its Profile card: HP and MP bars",
    notes: "Super+M calls sao toggle (shortcuts.lua:22); a strip on the left edge opens it after an 80 px drag (sao/SaoEdge.qml:47-51, Theme.qml:718). HP is the battery and MP the free share of RAM (sao/SaoWindow.qml:16-19); the level is uptime in days plus one (SaoWindow.qml:551). Party opens the overview, Items the launcher, Option the settings (sao/Sao.qml:163-173). The film's card shows a fixed Lv. 13." },
  { kind: "content", section: "The fun parts", title: "Super+I: a GTA wheel converts pictures",
    points: ["Drop pictures, then click a slot", "PNG, JPG, WebP, AVIF, GIF, BMP, TIFF, ICO", "Success: MISSION PASSED", "Game sounds: symlinks to /dev/null"],
    shot: "convert.jpg", alt: "The Super+I wheel: eight format slots around the first dropped picture, WebP picked",
    notes: "Super+I opens it (shortcuts.lua:29, 'Convert pictures'). A drop anywhere on the wheel adds the files, and a click on a slot picks the format and converts (convert/ConvertWindow.qml:127-151, Convert.qml:15-64). The window covers the screen but takes input only on the wheel, so pictures come from the windows around it. The mission sounds are symlinks to /dev/null because the game's audio is not the project's to ship. The film never drew this surface, so its picture is drawn from convert/ConvertWindow.qml (stills/surfaces/Convert.tsx)." },
  { kind: "picture", section: "The fun parts", title: "Keep these display settings?", shot: "displays.jpg", alt: "The Super+P display chooser on Extend, asking to keep the settings",
    caption: "Extend is picked. Unless you press Keep, it reverts.",
    notes: "Super+P opens a Win+P style chooser with four modes: this screen only, duplicate, extend, second screen only (displays/DisplaysWindow.qml). It changes monitors at runtime only, through hyprctl eval, and never writes a config file." },
  { kind: "content", section: "The fun parts", title: "A wrong display layout undoes itself",
    points: ["Runtime only, never written down", "The undo is armed before the change", "Reverts in 15 s unless you keep it", "Survives the shell dying"],
    shot: "displays-chooser.jpg", alt: "The Super+P display chooser with Extend picked",
    code: { file: "configs/quickshell/displays/Displays.qml", from: 137, to: 142 },
    notes: "Before apply() runs the change it saves a snapshot, writes the undo script and starts rescue() (Displays.qml:137-142), a detached sh that runs the undo file if it is still there when the time is up (Displays.qml:122-124). The wait is 15 s (Theme.qml:558). A shell that starts runs a stale undo file (Displays.qml:165-169). A TLA+ model checks every order of pick, keep, timer, reload and watchdog, within small bounds." },

  { kind: "content", section: "How it is tested", title: "Tested in a nested Hyprland",
    points: ["Own D-Bus, fake HOME, headless output", "The live shell is never touched", "25 feature recipes, most driven by IPC", "Screenshots and logs as evidence"],
    shot: "nested-test.jpg", alt: "A kitty running the test stack: up.sh, doctor.sh with its ok lines, and the shell's bar captured on a black headless screen",
    notes: "verify-ummitos runs the repo's shell as qs -c ummitos-test inside a nested Hyprland with its own D-Bus, runtime folder, fake HOME and a 1920x1080 headless output (.claude/skills/verify-ummitos/SKILL.md:8-13). A second qs -c ummitos would take the live one down with it (CLAUDE.md:65). The parent Hyprland only gets a window rule that hides the nested window. Most recipes open their surface through IPC, as a keybind does (features/README.md:14); 17 of the 25 call ipc.sh." },
  { kind: "content", section: "How it is tested", title: "No CI: a lint hook guards agent commits",
    points: ["Blocks with the file, line and fix", "29 check scripts, most without Qt", "TLA+ models: the lock and displays", "Bug ledger: 280 fixes, 14 with regression checks"],
    shot: "lint-block.jpg", alt: "Claude Code: a commit that puts font.pixelSize: 14 in a QML file is blocked by the lint hook, which names the file, line and fix",
    notes: "There is no CI apart from a review bot (CLAUDE.md:63). lint.py runs as a Claude Code PreToolUse hook on the Bash tool, so it checks the commits an agent makes, not a person's own git commit (.claude/settings.json:3-12, CLAUDE.md:85). The .mjs checks lift functions out of the QML and run them in node; two scripts run the real shell in the stack. The lock model checks nothing unlocks without a password that passed PAM. A ledger row is 'proven' when its check passes now and fails on the code before the fix." },

  { kind: "content", section: "About these pictures", title: "Every picture here was code",
    points: ["No screen capture behind any picture", "React redraws the shell's surfaces", "Remotion renders each frame headless", "The bar clock is the film's timecode"],
    shot: "timecode.jpg", alt: "The bar's clock reading 00:01:51, the film's own time, above the UmmItOS logo",
    notes: "The pictures in this talk are stills drawn by the UmmItOS film's code (UmmItOS/Video, commit c5e3aa2): its screen-only WebClip and FastfetchStill components. src/film/ui*.tsx rebuild the surfaces from configs/quickshell, motion.ts copies Theme.qml's durations and curves, and Remotion renders each frame in a headless browser. An earlier cut recorded the real screen with wl-screenrec (scripts/record.sh); the film replaced it. The film was drawn against older shell versions, so a surface can differ in detail from v1.13.0. For this talk every still uses UmmItOS.png, the film's opening wallpaper, and hides the pointer; stills/ in this repo makes them again." },

  { kind: "content", section: "Try it", title: "Try it live, then update by release tag",
    points: ["github.com/UmmItOS/UmmItOS", "The live ISO boots into the desktop", "No installer on it, on purpose", "Your clone updates to the newest vX.Y.Z tag"],
    shot: "docs-site.jpg", alt: "docs.ummit.dev: install guides, docs and the changelog",
    notes: "The repo is github.com/UmmItOS/UmmItOS (setup.sh:65), with every version on its releases page. The live ISO starts straight into Hyprland and the shell and installs nothing (iso/README.md:3,17); iso/build.sh builds it with mkarchiso in a container, AUR packages included. A user's clone updates to the newest release tag through release.sh update; a developer's branch keeps git pull --ff-only (settings/UpdatePage.qml:157)." },
];
