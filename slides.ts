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
  { kind: "cover", title: "How UmmItOS works", subtitle: "Arch, Hyprland and a desktop written in QML", shot: "desktop.jpg", alt: "The real UmmItOS desktop: the bar and the logo wallpaper",
    notes: "UmmItOS v1.13.0, commit 54d43e8. Every code panel in this talk is read from that commit. Most pictures are screenshots of the running shell; the slide before Try it says which and how." },

  { kind: "content", section: "Background", title: "Hi, I'm Leon LAM",
    points: ["HKMU year 3, InfoSec, PT1", "CTF: HeapUnderflow, ICEDTEA", "Web security, forensics, reversing, wireless", "Arch ricing, Linux ~~femboy~~, web dev, DevOps, self-host"],
    shot: "links.jpg", alt: "QR code for lamkin.me; ummit.dev is the same site, a CNAME",
    notes: "Leon LAM. A year 3 student at HKMU. InfoSec, including web security. Plays CTF with HeapUnderflow CTF and ICEDTEA CTF. Holds the PT1 certificate. Likes computer forensics, Arch ricing and Linux (femboy is struck through on the slide, on purpose), reverse engineering, wireless attacks, web development, DevOps and self-hosting servers. The QR code opens lamkin.me; ummit.dev is the same site, only a CNAME (stills/qr.sh makes the picture). UmmItOS is where the Linux and ricing side went." },
  { kind: "content", section: "Why", title: "Why build my own distro?",
    points: ["Because it is fun", "Because no one had made one", "Because it sounds cool", "Awesome to maintain what I use daily"],
    shot: "github.jpg", alt: "The UmmItOS organisation page on GitHub: the profile and the start of the README",
    notes: "Three reasons, in this order. It is fun. No one had made one: UmmItOS is billed as the first Hong Kong Linux distribution (CLAUDE.md:7). It sounds cool. And it is awesome to maintain something I use every day. The picture is the top of the UmmItOS page on GitHub (stills/github.sh crops the author's own screenshot to 16:9)." },
  { kind: "content", section: "What it is", title: "Arch plus Hyprland, plus a shell",
    points: ["Arch Linux underneath, not a new base", "A bash installer and a dotfiles bundle", "A Quickshell desktop shell, in QML", "English, Cantonese, Taiwanese Mandarin"],
    shot: "fastfetch-kitty.jpg", alt: "The real kitty running fastfetch: Arch Linux, Hyprland 0.57, Quickshell, with the UmmItOS logo",
    notes: "It is billed as the first Hong Kong Linux distribution, but the OS underneath is Arch (CLAUDE.md:7). The shell runs on Quickshell and speaks English, written Cantonese and Taiwanese Mandarin (README.md:6). The licence is AGPLv3." },
  { kind: "content", section: "What it is", title: "One shell replaced seven tools",
    points: ["In: bar, launcher, notifications, lock, settings", "Out: waybar, swaync, rofi, wlogout", "Out: swww, hyprshot, hyprlock", "hypridle stays and locks through the shell"],
    shot: "lock.jpg", alt: "The real lock screen: clock, weather and the password prompt",
    notes: "One Quickshell application draws the bar, notifications, wallpaper, launcher, dashboard, lock screen and settings (CLAUDE.md:10). hypridle is still separate; its lock command asks the shell to lock over IPC (configs/hypr/hypridle.conf:2, script/hypr/lock/lock.sh)." },

  { kind: "content", section: "Installing it", title: "Install from the Arch ISO, unattended",
    points: ["Boot the official Arch ISO, run install.sh", "Standard, or Full encryption with LUKS", "It asks disk, username, password once", "Then archinstall --silent does the rest"],
    shot: "vm-archinstall.jpg", alt: "The console of a QEMU VM at the end of an unattended archinstall: the custom commands, fstab and Installation completed without any errors",
    code: { file: "install/archinstall/install.sh", from: 48, to: 49 },
    notes: "install/archinstall/install.sh is the front door on the Arch ISO. It asks for Standard or Full encryption (install.sh:23-25). Standard downloads a generator, checked against a fixed sha256 (install.sh:38), and the package lists. The generator asks the disk (listed with lsblk, typed again to confirm), a username (default ummitos) and a password twice, writes config.json and creds.json (mode 0600) to a temporary folder, and archinstall runs from them with --silent (install.sh:48-49). Full encryption first wipes the disk it names, builds LUKS2 and LVM with luks-disk.sh, and runs archinstall with --skip-boot (install.sh:90) before luks-grub.sh installs GRUB. config.json holds what is the same for everyone: hostname arch, GRUB, pipewire, NetworkManager, git, base-devel and curl. The picture is the console of a real run: UmmItOS's own VM test (verify-ummitos, commit 54d43e8) installing into a QEMU disk with this config, shot with the QEMU monitor's screendump (stills/vm-shots.sh). The URLs on 10.0.2.2 are the test's host, which serves the config and the repo in place of GitHub." },
  { kind: "content", section: "Installing it", title: "First boot finishes the install",
    points: ["archinstall leaves a first-boot unit enabled", "It clones UmmItOS: a pinned commit or newest tag", "It runs install-menu.sh with no terminal", "Then it reboots to the login screen"],
    shot: "vm-first-boot.jpg", alt: "The VM console at the first boot of the installed system: wait for the network, clone UmmItOS, run the setup steps as a dry run, reboot",
    notes: "config.json downloads first-boot.sh and its systemd unit, checks their sha256 and enables the unit (config.json, custom_commands). On the first boot it waits up to five minutes for the network (first-boot.sh:27-35), clones the pinned 40-hex commit, or the newest vX.Y.Z tag when nothing is pinned (first-boot.sh:37-54), writes a temporary passwordless sudo rule (:61-63) and runs UMMITOS_UNATTENDED=1 ./install-menu.sh as the user (:65-67): main packages, oh-my-zsh, dotfiles, login screen (the GPU and laptop steps drop out when there is no AMD GPU or battery). Then it writes the done mark, disables itself and reboots (:76-83). The greetd and getty@tty1 units wait for that mark, so no login prompt appears before the install ends. The picture is the VM's console at that first boot (stills/vm-shots.sh). It is the repo's dry run (UMMITOS_DRY_RUN=1): each step prints '(dry run) step_...' and installs nothing, and the ref is the test's e2e. If a step fails, /etc/issue.d shows a notice above the login prompt and the unit retries at the next boot. On an existing Arch system, setup.sh does the same job from a terminal (setup.sh:26-86)." },
  { kind: "content", section: "Hyprland", title: "Hyprland's config is Lua",
    points: ["hyprland.lua requires 13 modules", "Autostart: the shell, hypridle, fcitx5", "One tiled window per workspace, by default", "Bind names feed the cheat sheet"],
    shot: "cheat-sheet.jpg", alt: "The Super+/ cheat sheet: Shell, Apps, Window, Workspace, Utilities and Media binds",
    notes: "hyprland.lua requires 13 modules, from env to windowrules (configs/hypr/hyprland.lua:5-17). Autostart runs qs -c ummitos, the clipboard watcher, hypridle and fcitx5 (autostart.lua:1-8). The window rule's default is one tiled window per workspace, two when desktop.conf says perworkspace=0 (windowrules.lua:63-92); the rule file says two, the code says one. Each bind's description carries its group, which the Super+/ cheat sheet reads (shortcuts.lua:4-8)." },
  { kind: "content", section: "Hyprland", title: "A shell key is one IPC call",
    points: ["shell() wraps qs ipc call", "Super+Enter calls launcher apps", "Super+M calls sao toggle", "A missing app becomes a notice"],
    shot: "launcher.jpg", alt: "The real application launcher, opened by Super+Enter",
    code: { file: "configs/hypr/hyprland/shortcuts.lua", from: 15, to: 17 },
    notes: "shell() turns a target and a function into qs -c ummitos ipc call (shortcuts.lua:15-17); Super+Enter (Return in the code, Enter on the cheat sheet) is the launcher's apps and Super+M is the SAO menu's toggle (shortcuts.lua:21-22). Every run() goes through launch.sh, which turns 'command not found' into a notice with an Open Packages button (script/misc/launch.sh:6-17). Alt+Tab is the exception: a global shortcut (shortcuts.lua:46-51)." },

  { kind: "content", section: "The QML shell", title: "Each surface: a singleton and a window",
    points: ["shell.qml declares every window once", "A Variants block: one bar per screen", "The singleton holds state and IPC", "168 QML files, 27 IPC targets"],
    shot: "dashboard.jpg", alt: "The dashboard: clock, calendar and now playing",
    notes: "shell.qml is one ShellRoot; Variants over Quickshell.screens makes a bar per screen (configs/quickshell/shell.qml:47-51). Each surface has a singleton with its state and IpcHandler, and a window that draws it (.claude/rules/shell.md:23). qs -c ummitos ipc show lists every target. Counted at 54d43e8: 168 QML files, 31,365 lines, 27 IPC targets." },
  { kind: "content", section: "The QML shell", title: "Every size is a Theme token",
    points: ["Theme.qml: colours, sizes, motion", "Few borders: three shades give depth", "The accent derives from one colour", "A lint hook rejects magic numbers"],
    shot: "settings-bar.jpg", alt: "The real Settings window on the Bar page",
    code: { file: "configs/quickshell/Theme.qml", from: 36, to: 43 },
    notes: "Theme.qml (815 lines) is the one source of colour, rounding, spacing, font size, duration and curves (.claude/rules/shell.md:42). Depth comes from bg, bgAlt and bgTray; the cheat sheet's ring and the SAO buttons are the deliberate borders (shell.md:44-46). The accent defaults to #5003c0 and accentText and accent2 derive from it (Theme.qml:17-21). .claude/hooks/lint.py rejects a bare number other than 0 or 1 on listed size, spacing, radius and duration properties outside Theme.qml (lint.py:87-93)." },
  { kind: "content", section: "The QML shell", title: "English text is the translation key",
    points: ["I18n.t(\"English text\")", "No translation? English shows", "750 keys in zh-HK and zh-TW", "Lock screen: 鎖機 (HK), 鎖定螢幕 (TW)"],
    shot: "settings-language.jpg", alt: "The real Settings window on the Language page: English, Cantonese, Taiwanese Mandarin",
    code: { file: "configs/quickshell/i18n/I18n.qml", from: 30, to: 32 },
    notes: "t() returns the translation, or the English text itself when there is none (I18n.qml:30-32). zh-HK and zh-TW have 750 keys each and 469 differ: 'Lock screen' is 鎖機 in Cantonese and 鎖定螢幕 in Taiwanese Mandarin (zh-HK.json:270, zh-TW.json:270). The lint fails a commit when a literal key is missing from any language file." },

  { kind: "content", section: "The fun parts", title: "Super+M: a Sword Art Online menu",
    points: ["HP is battery, MP is free RAM", "Level is days of uptime plus one", "Buttons open real shell surfaces", "Or drag down from the left edge"],
    shot: "sao-menu.jpg", alt: "The SAO menu: a column of round buttons down the left edge, Profile highlighted",
    notes: "Super+M calls sao toggle (shortcuts.lua:22); a strip on the left edge opens it after an 80 px drag (sao/SaoEdge.qml:47-51, Theme.qml:718). HP is the battery and MP the free share of RAM (sao/SaoWindow.qml:16-19); the level is uptime in days plus one (SaoWindow.qml:551). Party opens the overview, Items the launcher, Option the settings (sao/Sao.qml:163-173). The picture is the menu before Profile is clicked, so the card with HP, MP and the level is not in it." },
  { kind: "content", section: "The fun parts", title: "Super+I: a GTA wheel converts pictures",
    points: ["Drop pictures, then click a slot", "PNG, JPG, WebP, AVIF, GIF, BMP, TIFF, ICO", "Success: MISSION PASSED", "Game sounds: symlinks to /dev/null"],
    shot: "convert.jpg", alt: "The Super+I wheel: eight format slots around the words Drop pictures here, JPG highlighted",
    notes: "Super+I opens it (shortcuts.lua:29, 'Convert pictures'). A drop anywhere on the wheel adds the files, and a click on a slot picks the format and converts (convert/ConvertWindow.qml:127-151, Convert.qml:15-64). The window covers the screen but takes input only on the wheel, so pictures come from the windows around it. The mission sounds are symlinks to /dev/null because the game's audio is not the project's to ship." },
  { kind: "picture", section: "The fun parts", title: "Super+P: a Win+P display chooser", shot: "displays.jpg", alt: "The real Super+P display chooser with four modes",
    caption: "Four modes. With one monitor connected, the chooser says so.",
    notes: "Super+P opens a Win+P style chooser with four modes: this screen only, duplicate, extend, second screen only (displays/DisplaysWindow.qml). It changes monitors at runtime only, through hyprctl eval, and never writes a config file." },
  { kind: "content", section: "The fun parts", title: "A wrong display layout undoes itself",
    points: ["Runtime only, never written down", "The undo is armed before the change", "Reverts in 15 s unless you keep it", "Survives the shell dying"],
    shot: "displays.jpg", alt: "The real Super+P display chooser",
    code: { file: "configs/quickshell/displays/Displays.qml", from: 137, to: 142 },
    notes: "Before apply() runs the change it saves a snapshot, writes the undo script and starts rescue() (Displays.qml:137-142), a detached sh that runs the undo file if it is still there when the time is up (Displays.qml:122-124). The wait is 15 s (Theme.qml:558). A shell that starts runs a stale undo file (Displays.qml:165-169). A TLA+ model checks every order of pick, keep, timer, reload and watchdog, within small bounds." },

  { kind: "content", section: "The fun parts", title: "The lock screen has an intruder alarm",
    points: ["Typing the password wrong twice triggers it", "A 30 s camera clip is saved, mode 700", "The siren unmutes and holds 60% volume", "A reload while locked fails closed"],
    shot: "lock-alarm.jpg", alt: "The real alarm on the lock screen: red flashing edges, Unauthorised access, You are being recorded, and the time",
    code: { file: "configs/quickshell/lock/Lock.qml", from: 125, to: 130 },
    notes: "The password goes through a PamContext whose stack lives in the shell (lock/pam/password, pam_unix), so no /etc/pam.d file is needed (Lock.qml:207-235). On the second wrong password fail() sets intruder, stamps the time and starts intruder.sh (Lock.qml:117-131). intruder.sh makes ~/.local/state/ummitos/intruders (mode 700) and names a .mp4 by the date (script/misc/intruder.sh:3-7); the camera records it for Theme.lock.clipLength, 30 s (Lock.qml:280-291, :315-321; Theme.qml:612). The alarm screen flashes red edges and shows the camera as a CCTV-style view with 'Recorded at HH:MM:SS' (lock/LockContent.qml:431-540, :701). While the alarm shows, a loop unmutes the default sink and lifts it to Theme.lock.sirenVolume, 0.6, when it is lower, every second, under pw-play of intruder.ogg (Lock.qml:264-271, :27, :137). A right password clears the count and stops the clip (Lock.qml:217-228). Settings, Anti-forensics lists these clips so they can be wiped (settings/WipePage.qml:40-43). qs -c ummitos ipc call lock alarm shows the alarm without locking (Lock.qml:250-259). The lock fails closed: the WlSessionLock has no reloadableId on purpose, so a hot reload while locked destroys the old lock still locked, an empty lock screen you recover from a TTY, and never releases it (.claude/rules/shell-features.md, Lock screen). hypridle's lock_cmd goes through script/hypr/lock/lock.sh, which starts the shell if needed and waits for isLocked, and inhibit_sleep = 3 holds suspend until the lock is up. The picture is the real alarm, started with ipc call lock alarm (no lock needed) on a machine with no camera, so the camera frame is empty; the user name is blurred." },
  { kind: "content", section: "How it is tested", title: "Tested in a nested Hyprland",
    points: ["Own D-Bus, fake HOME, headless output", "The live shell is never touched", "25 feature recipes, most driven by IPC", "Screenshots and logs as evidence"],
    shot: "nested-test.jpg", alt: "A kitty running the test stack: up.sh, doctor.sh with its ok lines, and the shell's bar captured on a black headless screen",
    notes: "verify-ummitos runs the repo's shell as qs -c ummitos-test inside a nested Hyprland with its own D-Bus, runtime folder, fake HOME and a 1920x1080 headless output (.claude/skills/verify-ummitos/SKILL.md:8-13). A second qs -c ummitos would take the live one down with it (CLAUDE.md:65). The parent Hyprland only gets a window rule that hides the nested window. Most recipes open their surface through IPC, as a keybind does (features/README.md:14); 17 of the 25 call ipc.sh." },
  { kind: "content", section: "How it is tested", title: "No CI: a lint hook guards agent commits",
    points: ["Blocks with the file, line and fix", "29 check scripts, most without Qt", "TLA+ models: the lock and displays", "Bug ledger: 280 fixes, 14 with regression checks"],
    shot: "lint-block.jpg", alt: "Claude Code: a commit that puts font.pixelSize: 14 in a QML file is blocked by the lint hook, which names the file, line and fix",
    notes: "There is no CI apart from a review bot (CLAUDE.md:63). lint.py runs as a Claude Code PreToolUse hook on the Bash tool, so it checks the commits an agent makes, not a person's own git commit (.claude/settings.json:3-12, CLAUDE.md:85). The .mjs checks lift functions out of the QML and run them in node; two scripts run the real shell in the stack. The lock model checks nothing unlocks without a password that passed PAM. A ledger row is 'proven' when its check passes now and fails on the code before the fix." },

  { kind: "content", section: "Borrow it", title: "Parts you could borrow",
    points: ["One Hyprland module, such as keybinds", "The shell() helper: one IPC call per key", "Theme.qml: colours and sizes in one file", "install.sh: an unattended Arch install"],
    shot: "desktop.jpg", alt: "The UmmItOS desktop, the whole result of those parts",
    notes: "Everything is published, so each part can be lifted on its own. hyprland.lua requires 13 small modules (configs/hypr/hyprland.lua:5-17), so one of them, keybinds.lua say, can go into another Hyprland setup. shell() in shortcuts.lua:15 turns a key into one qs ipc call. Theme.qml keeps every colour, size and motion value in one file (configs/quickshell/Theme.qml). install/archinstall/install.sh is the unattended install from the Arch ISO. Nothing here needs the rest of UmmItOS." },
  { kind: "content", section: "About these pictures", title: "Pictures: real screenshots, a few drawn",
    points: ["Taken from the live 2560x1440 shell", "qs ipc opens each surface, grim shoots", "Account cards and names are painted out", "Install pictures: a real QEMU VM console"],
    shot: "dashboard.jpg", alt: "The real dashboard: date, calendar and now playing",
    notes: "Twelve pictures are screenshots of the running shell on a 2560x1440 screen. stills/capture.sh opens each surface through the shell's own IPC (qs -c ummitos ipc call), or starts a kitty, shoots with grim, and paints over what is private: the desktop's account cards, the lock screen's user name, the monitor serial, and fastfetch's user, host and VPN address. Two are the console of a QEMU VM running UmmItOS's own unattended install (stills/vm-shots.sh, 54d43e8). One is the live ISO in QEMU, shot by UmmItOS's iso-test (stills/iso.sh). Two are drawn, not shot, from the UmmItOS film's code (stills/surfaces): the nested test and the lint block." },

  { kind: "content", section: "Try it", title: "Try it live, then update by release tag",
    points: ["github.com/UmmItOS/UmmItOS", "The live ISO boots into the desktop", "No installer on it, on purpose", "Your clone updates to the newest vX.Y.Z tag"],
    shot: "live-iso.jpg", alt: "The live ISO booted in QEMU: the Ridge wallpaper, the bar, no installer",
    notes: "The repo is github.com/UmmItOS/UmmItOS (setup.sh:65), with every version on its releases page. The live ISO starts straight into Hyprland and the shell and installs nothing (iso/README.md:3,17); iso/build.sh builds it with mkarchiso in a container, AUR packages included. The picture is the ISO booted in QEMU by UmmItOS's own iso-test (2026-12-17). A user's clone updates to the newest release tag through release.sh update; a developer's branch keeps git pull --ff-only (settings/UpdatePage.qml:157)." },
  { kind: "content", section: "Questions", title: "What would you package?",
    points: ["You spent an evening on your keybindings", "Someone else has to start from scratch", "What do you hand them?", "Tell me on Slido, next slide"],
    shot: "cheat-sheet.jpg", alt: "The Super+/ cheat sheet: the keybindings one evening of work becomes",
    notes: "For the room. If you have spent an evening getting your keybindings just right, bring that experience. What would you package if someone else had to start from scratch? Your keybinds, a theme, an install script, a lock screen? UmmItOS is one answer to that question; the Slido page on the next slide is for yours." },
  { kind: "content", section: "Questions", title: "Ask me anything",
    points: ["Scan the QR code", "Or open slido.com and enter #1438 610", "Ask now, or any time during the talk"],
    shot: "slido.jpg", alt: "QR code to ask questions on Slido, with the join code 1438 610",
    notes: "Questions go through Slido, so people can ask without speaking up. The QR code opens the event page (app.sli.do/event/fg4YJrJVPG6PsXzrWV5WzJ). The join code is 1438 610 at slido.com. stills/qr.sh makes the picture." },
];

// A slide of the long talk, with a script for the five minute one as its notes.
const again = (title: string, notes: string) => ({ ...(slides.find((s) => s.title === title) as Extract<Slide, { kind: "content" }>), notes });

// The five minute talk, built to ummitos-5min.pptx. The notes are the script: the clock time to start and end each slide,
// what to say, and what to do in [brackets]. It ends at 4:25; the rest is for switching to the demo and back.
export const short: Slide[] = [
  { kind: "cover", title: "How UmmItOS works", subtitle: "Leon LAM, lamkin.me", shot: "desktop.jpg", alt: "The real UmmItOS desktop: the bar and the logo wallpaper",
    notes: "0:00 to 0:10. This is UmmItOS, the Linux desktop I build and use every day. I'll show you how it works, live." },
  again("Hi, I'm Leon LAM", "0:10 to 0:30. I'm Leon, a year 3 student at HKMU. My field is information security. I play CTF with HeapUnderflow and ICEDTEA, and I like forensics, reversing and wireless. I also like ricing Arch, and UmmItOS is where that went."),
  { ...again("Why build my own distro?", "0:30 to 0:50. Why build my own distro? Because it is fun. Because no one had made the one I wanted. Because it sounds cool. And it is awesome to maintain something I use every day."),
    points: ["Because it is fun", "Because no one had made the one I wanted", "Because it sounds cool", "Awesome to maintain what I use daily"] },
  { kind: "content", section: "What it is", title: "Arch, Hyprland and one shell",
    points: ["Arch Linux underneath, not a new base", "One Quickshell app replaced seven tools", "English, Cantonese, Taiwanese Mandarin"],
    shot: "fastfetch-kitty.jpg", alt: "The real kitty running fastfetch: Arch Linux, Hyprland 0.57, Quickshell, with the UmmItOS logo",
    notes: "0:50 to 1:25. Underneath, UmmItOS is Arch Linux. It is not a new base. Hyprland manages the windows. The part I wrote is the shell, one Quickshell application in QML. It draws the bar, the launcher, notifications, the wallpaper, the lock screen and the settings. Before, that was seven programs: waybar, swaync, rofi, wlogout, swww, hyprshot and hyprlock. Now one theme and one settings window cover all of that, in English, Cantonese or Taiwanese Mandarin." },
  { kind: "content", section: "How it works", title: "A shell key is one IPC call",
    points: ["shell() wraps qs ipc call", "Super+Enter calls launcher apps", "Super+M calls sao toggle"],
    shot: "launcher.jpg", alt: "The real application launcher, opened by Super+Enter",
    code: { file: "configs/hypr/hyprland/shortcuts.lua", from: 15, to: 17 },
    notes: "1:25 to 2:00. This is the idea to take home. Hyprland's config is Lua, so a key can run a function. shell() takes a target and a function name and runs qs ipc call. That sends a message to the shell, which is already running. So Super+Enter says launcher, apps, and Super+M says sao, toggle. A script can send the same message, so my tests open most screens the same way a key does." },
  { kind: "content", section: "Demo", title: "Live demo",
    points: ["Super+M: the SAO menu", "Super+I: the GTA wheel", "Typed by hand: the intruder alarm"],
    shot: "demo.jpg", alt: "Three UmmItOS screens side by side: the SAO menu, the wheel that converts pictures, and the lock screen's red alarm",
    notes: "2:00 to 3:55. [Go to the empty workspace. Press Super+M.] This is the call from the last slide. The buttons open real parts of the shell. [Click Profile.] HP is the battery. On a desktop it says On mains. MP is free memory, and my level is the days since the last reboot, plus one. [Super+M closes it. If you are late, skip the next key. Press Super+I. Only show the wheel, drop nothing.] Drop pictures on the wheel, click a format, and they are converted. [Super+I closes it. Go to the workspace where a terminal has this typed, and press Enter: qs -c ummitos ipc call lock alarm] No key this time, only the call. Type my password wrong twice and you get this. The siren plays, and if there is a camera, it records you. [Type nothing. Esc closes it. Go back to the slides. If the demo fails, stay on this slide and use the three pictures.]" },
  { kind: "content", section: "Questions", title: "Take a part, ask a question",
    points: ["github.com/UmmItOS/UmmItOS", "Borrow shell(), Theme.qml or install.sh", "Questions: ask now, or lamkin.me"],
    shot: "repo.jpg", alt: "QR code for github.com/UmmItOS/UmmItOS",
    notes: "3:55 to 4:25. Everything is on GitHub, and you do not need all of it. shell() is three lines. Theme.qml keeps every colour and size in one file. install.sh installs Arch after a few questions. If someone had to start from scratch with your setup, what would you give them first? Scan the code, take what you like, and ask me anything." },
];
