# dzz-ctf

A practice platform for Linux privilege escalation. Every challenge is a real
32-bit Linux machine that boots inside your browser, using the
[v86](https://github.com/copy/v86) emulator. There are no servers running VMs,
so the whole site can be hosted for free.

**Status:** the VM boots and gives you a shell. Challenges, accounts, flags and
the leaderboard are not built yet. See [docs/DESIGN.md](docs/DESIGN.md).

## What this can't prevent

This is a practice platform, not a competition platform. The VM runs on the
player's own computer, so the player controls all of it. Each player will get
their own flag, which stops people from copying flags from each other or finding
them in the VM image. It does not stop a player from reading their own flag in
the browser's developer tools without solving the challenge. No platform that
runs its VMs in the browser can prevent that, so the leaderboard is based on
honesty.

## Run it locally

You need Node.js 22.18 or newer, and Docker with BuildKit.

```sh
npm install
npm run vm:build   # builds the VM image into public/vm/
npm run dev        # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run vm:test` | Boots the image under Node and checks the player's shell |
| `npm run lint` | oxlint |
| `npm run typecheck` | TypeScript |
| `npm run build` | Production build |

## How it boots

1. `vm/Dockerfile` builds two files from 32-bit Alpine: the kernel, and an
   initrd holding the whole system. There is no disk. The machine lives in
   memory and disappears when the tab closes.
2. `lib/vm/boot.ts` starts v86 with those files and connects the machine's
   serial port to xterm.js.
3. `vm/rootfs/init` mounts the kernel filesystems, then busybox init logs in the
   unprivileged `player` user.

## Third-party files

`public/v86/seabios.bin` and `vgabios.bin` come from v86 commit
[`3d290f2`](https://github.com/copy/v86/tree/3d290f2fcdde31e41a70374fc87fc6ba19bc6849/bios),
because the v86 npm package does not include them. They are licensed under the
LGPL v3 (`public/v86/COPYING.LESSER`).
