# dzz-ctf

A practice platform for Linux privilege escalation. Every challenge is a real
32-bit Linux machine that boots inside your browser, using the
[v86](https://github.com/copy/v86) emulator. There are no servers running VMs,
so the whole site can be hosted for free.

**Status:** the site works locally, with three challenges, GitHub login and a
leaderboard. It is not online yet. See [docs/DESIGN.md](docs/DESIGN.md).

## What this can't prevent

This is a practice platform, not a competition platform. The VM runs on the
player's own computer, so the player controls all of it. Each player gets
their own flag, which stops people from copying flags from each other or finding
them in the VM image. It does not stop a player from reading their own flag in
the browser's developer tools without solving the challenge. No platform that
runs its VMs in the browser can prevent that, so the leaderboard is based on
honesty.

## Run it locally

You need Node.js 22.18 or newer, and Docker with BuildKit.

```sh
npm install
npm run vm:build               # builds the VM image into public/vm/
cp .env.example .env.local     # then fill in the two secrets
docker compose up -d --wait    # starts the local database
npm run db:migrate
npm run dev                    # http://localhost:3000
```

Signing in also needs a GitHub OAuth app; `.env.example` says how to fill it in.
Everything else works without one.

| Command | What it does |
| --- | --- |
| `npm run vm:test` | Boots every challenge under Node, checks the flag is protected, and solves it |
| `npm test` | Tests the flags, the login, the scores and the API. Needs the database and `npm run build` |
| `npm run db:migrate` | Applies new files from `db/migrations` |
| `npm run lint` | oxlint |
| `npm run typecheck` | TypeScript |
| `npm run build` | Production build |

## How it boots

1. `vm/Dockerfile` builds two files from 32-bit Alpine: the kernel, and an
   initrd holding the whole system. There is no disk. The machine lives in
   memory and disappears when the tab closes.
2. `lib/vm/boot.ts` starts v86 with those files and connects the machine's
   serial port to xterm.js.
3. `lib/vm/machine.ts` puts the challenge name and the flag on a 9p filesystem
   shared with the machine. The image itself contains no flag.
4. `vm/rootfs/init` moves the flag to `/root/flag.txt`, readable only by root, and
   disconnects the shared filesystem. It then sets up the chosen challenge and
   deletes the others. If any step fails, the boot stops.
5. busybox init logs in the unprivileged `player` user.

## Accounts and flags

- **Login:** [Better Auth](https://better-auth.com) with GitHub. The site asks
  GitHub for no permissions. It stores the player's username and GitHub id, but
  no email address and no GitHub token. Each session also records the IP address
  and browser it came from.
- **Flags:** `lib/server/flag.ts` derives each flag from a server secret, the
  player's id and the challenge, using HMAC-SHA256. Flags are never stored.
- **Submitting:** the server derives the flag again and compares the two in
  constant time. Players get 10 submissions a minute, counted in Postgres.
- **Leaderboard:** shows GitHub usernames. Points are added up from the solves each
  time, using the values in `challenges/index.ts`, so changing a challenge's points
  also changes past scores.
- **Guests** can play without an account. Their VM holds a fixed flag that scores
  nothing.

## Add a challenge

**Spoilers:** the files below show how each challenge is solved.

1. Add its title, points and briefing to `challenges/index.ts`.
2. Create `vm/challenges/<id>/setup.sh`. It runs as root in that directory, once,
   before the player logs in.
3. Create `vm/test/<id>.test.mjs` with the solution, and add a check for the
   vulnerability to `vm/test/challenge.mjs`.
4. Run `npm run vm:build` and `npm run vm:test`.

## Third-party files

`public/v86/seabios.bin` and `vgabios.bin` come from v86 commit
[`3d290f2`](https://github.com/copy/v86/tree/3d290f2fcdde31e41a70374fc87fc6ba19bc6849/bios),
because the v86 npm package does not include them. They are licensed under the
LGPL v3 (`public/v86/COPYING.LESSER`).
