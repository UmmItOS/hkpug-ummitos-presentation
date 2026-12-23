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
// It ends at 4:50; the rest of the five minutes is for switching to the demo and back.
export const slides: Slide[] = [
  { kind: "cover", title: "UmmItOS, my own Linux distro", subtitle: "Why I build it, how I build it, and how I test it  |  Leon LAM, lamkin.me", shot: "desktop.jpg", alt: "The real UmmItOS desktop: the bar and the logo wallpaper",
    notes: "0:00 to 0:10. This is UmmItOS, my own Linux distro. I'll show you why I build it, how I build it, and how I test it." },
  { kind: "content", section: "Background", title: "Hi, I'm Leon LAM, aka UmmItKin, hence UmmItOS",
    points: ["HKMU year 3, InfoSec, PT1", "CTF: HeapUnderflow, ICEDTEA", "Web security, forensics, reversing, wireless", "Arch ricing, Linux ~~femboy~~, web dev, DevOps, self-host"],
    shot: "links.jpg", alt: "QR code for lamkin.me; ummit.dev is the same site, a CNAME",
    notes: "0:10 to 0:30. I'm Leon. My nickname is UmmItKin, so my distro is called UmmItOS. I'm a year 3 InfoSec student at HKMU. I play CTF with HeapUnderflow and ICEDTEA. I also like ricing Arch, and UmmItOS is where that went." },
  { kind: "content", section: "Why", title: "Why build my own distro?",
    points: ["Because it is fun", "Because no one had made the one I wanted", "Because it sounds cool", "Awesome to maintain what I use daily"],
    shot: "github.jpg", alt: "The UmmItOS organisation page on GitHub: the profile and the start of the README",
    notes: "0:30 to 0:45. Why build my own distro? Because it is fun. Because no one had made the one I wanted. Because it sounds cool. And it is awesome to maintain something I use every day." },
  { kind: "content", section: "What it is", title: "Arch, Hyprland and one shell",
    points: ["Arch Linux underneath, not a new base", "One Quickshell app replaced seven tools", "English, Cantonese, Taiwanese Mandarin"],
    shot: "fastfetch-kitty.jpg", alt: "The real kitty running fastfetch: Arch Linux, Hyprland 0.57, Quickshell, with the UmmItOS logo",
    notes: "0:45 to 1:10. Underneath, UmmItOS is Arch Linux. Hyprland manages the windows. The part I wrote is the shell, one Quickshell application in QML. It draws the bar, the launcher, the lock screen and the settings. That used to be seven programs. Now one theme covers all of it, in English, Cantonese or Taiwanese Mandarin." },
  { kind: "content", section: "Installing it", title: "Install Arch, unattended",
    points: ["Boot the official Arch ISO", "Asks disk, user, password once", "Then archinstall --silent", "Option 2 encrypts with LUKS"],
    shot: "install-iso.jpg", alt: "A terminal on the Arch ISO: bash runs install/archinstall/install.sh from GitHub, asks Standard or Full encryption, the disk twice, a username and a password twice, then runs archinstall --silent",
    notes: "1:10 to 1:30. There are two ways to install it. On an empty machine, boot the Arch ISO and run one command. It asks for the disk, a user name and a password. Then archinstall runs in silent mode. Careful, it wipes that disk." },
  { kind: "content", section: "Installing it", title: "First boot finishes the job",
    points: ["A systemd unit starts by itself", "It clones the newest release", "Same installer, no questions", "Then reboots to the login screen"],
    shot: "vm-first-boot.jpg", alt: "The console of a QEMU VM at first boot: it waits for the network, clones UmmItOS, prints each setup step as a dry run, then reboots into the login screen",
    notes: "1:30 to 1:45. [If you are late, skip this slide.] On first boot, a systemd unit clones UmmItOS, runs the same installer with no questions, and reboots. This picture is a test run in a VM." },
  { kind: "content", section: "Installing it", title: "Already on Arch? One bash command",
    points: ["For Arch or EndeavourOS", "Offers to install git and paru", "Tick only the steps you want", "Asks before replacing configs"],
    shot: "install-arch.jpg", alt: "A terminal: bash runs setup.sh from GitHub, then a checklist with main packages, GPU packages, laptop packages, SF Pro font, oh-my-zsh, dotfiles and login screen",
    notes: "1:45 to 2:05. Already on Arch? Run one bash command as your normal user. You get a checklist. Take only the dotfiles if you like. It asks before it replaces your configs. One warning, there is no NVIDIA support." },
  { kind: "content", section: "How it works", title: "A shell key is one IPC call",
    points: ["shell() wraps qs ipc call", "Super+Enter calls launcher apps", "Super+M calls sao toggle"],
    shot: "launcher.jpg", alt: "The real application launcher, opened by Super+Enter",
    code: { file: "configs/hypr/hyprland/shortcuts.lua", from: 15, to: 17 },
    notes: "2:05 to 2:30. This is the idea to take home. Hyprland's config is Lua, so a key can run a function. shell() takes a target and a function name and runs qs ipc call. That sends a message to the shell, which is already running. So Super+Enter says launcher, apps, and Super+M says sao, toggle." },
  { kind: "content", section: "How it works", title: "Test it from a terminal",
    points: ["27 targets, 70 functions", "Same call as the key, typed by hand", "Some calls answer back", "A typo still exits 0: read the reply"],
    shot: "ipc.jpg", alt: "A terminal with example commands: qs -c ummitos ipc show; ipc call sao toggle, launcher apps, settings page 2 and fps set 1; ipc call lock isLocked answers false; ipc call sao nosuch answers Function not found",
    notes: "2:30 to 2:50. This is also how I test it. Almost every part of the shell has an IPC call, so I can open a screen without pressing a key. ipc show lists them all. One trap: a typo still exits zero, so read the reply." },
  { kind: "content", section: "How it works", title: "Test the whole system in a VM",
    points: ["Install: empty disk to login prompt", "Live ISO: boots to the desktop", "Shell: a second, hidden Hyprland", "Not covered: real hardware"],
    shot: "vm-tests.jpg", alt: "A terminal with lines from two test reports of 21 December 2026: archinstall-test.sh, 36 passed, 0 failed; iso-test.sh, 70 passed, 0 failed",
    notes: "2:50 to 3:10. The whole system, I test in QEMU. A script installs Arch on an empty disk, plain and encrypted, until the login prompt. Another boots the live ISO and checks the desktop. Shell changes run in a hidden second Hyprland. Real hardware is not covered." },
  { kind: "content", section: "Demo", title: "Live demo",
    points: ["Super+M: the SAO menu", "Super+I: the GTA wheel", "Typed by hand: the intruder alarm"],
    shot: "demo.jpg", alt: "Three UmmItOS screens side by side: the SAO menu, the wheel that converts pictures, and the lock screen's red alarm",
    notes: "3:10 to 4:25. [Go to the empty workspace. Press Super+M.] This is the sao toggle call you saw in the terminal. The buttons open real parts of the shell. [Click Profile.] HP is the battery. On a desktop it says On mains. MP is free memory, and my level is the days since the last reboot, plus one. [Super+M closes it. Skip the wheel unless you are early. Press Super+I. Only show it, drop nothing.] Drop pictures on the wheel, click a format, and they are converted. [Super+I closes it. Go to the workspace where a terminal has this typed, and press Enter: qs -c ummitos ipc call lock alarm] No key this time, only the call. Type my password wrong twice and you get this. The siren plays, and if there is a camera, it records you. [Type nothing. Esc closes it. Go back to the slides. If the demo fails, stay on this slide and use the three pictures.]" },
  { kind: "content", section: "Questions", title: "Take a part, ask a question",
    points: ["docs.ummit.dev/news/hkpug-2026", "github.com/UmmItOS/UmmItOS", "Borrow shell(), Theme.qml or install.sh", "Questions: ask now, or lamkin.me"],
    shot: "repo.jpg", alt: "Two QR codes: docs.ummit.dev/news/hkpug-2026 for these slides, and github.com/UmmItOS/UmmItOS",
    notes: "4:25 to 4:50. Everything is on GitHub, and you do not need all of it. shell() is three lines. If someone had to start from scratch with your setup, what would you give them first? Scan the left code for these slides, the right one for UmmItOS. Take what you like, and ask me anything." },
];
