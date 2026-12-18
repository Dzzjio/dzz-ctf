# Design: CTF practice platform with in-browser Linux VMs

Agreed on 2026-12-18, based on the source of v86 0.5.494 and the hosts' docs at that time. Phases 1 to 5 are done.

## What can't work as written
- **The flag can't be hidden from the player.** Their own browser receives it from the API, so DevTools shows it without solving anything. No client-side VM can fix this.
- Per-player flags still stop two things: extracting flags from the image, and submitting someone else's flag. The leaderboard is therefore honour-based, and the README and threat model will say so.
- **9p can't set permissions.** Files added with v86's `create_file` are world-readable in the guest. A root boot script must copy the flag to `/root/flag.txt` (mode 600), delete the original and unmount 9p before any login.

## What works
- **Boot:** v86 takes a kernel (`bzimage`) and `initrd` directly. The BIOS files aren't in the npm package, so they are copied from the v86 repo with their LGPL licence.
- **Bundling:** v86 is served as a static file. It detects Node by looking for `process`, which Turbopack adds to browser bundles, so a bundled v86 crashes.
- **Terminal:** v86 connects xterm.js to the serial port. Serial has no resize signal, so the terminal stays a fixed size in the MVP.
- **Flag injection:** load with `autostart: false`, write the flag and challenge ID to 9p, then call `run()`.
- **Later features:** v86 has save/restore and an `inbrowser` network between VMs. Snapshots must be taken before the flag goes in.

## Choices
- **Image: 32-bit Alpine, with the whole system in the initrd.** It's simpler than Buildroot and needs no disk. Booting from 9p would fetch many small files, which is bad on a hotspot. The kernel and initrd come to 11.4 MB, or about 14 MB with the emulator.
- **One image, three challenges.** Only the selected vulnerability is switched on at boot, so the easiest one can't unlock the others.
- **Database: Neon.** Supabase pauses free projects after about 7 quiet days until you restore them by hand, which is bad for a portfolio link. Neon sleeps and wakes by itself.
- **Login: Better Auth, run inside the app.** Neon's own auth is a hosted version of it, but its package is still in beta and can't be tested without their live service. Running it ourselves works with any Postgres.
- **Image hosting: Vercel.** The free plan has 100 GB of transfer a month, or about 5,000 first visits at 20 MB. Its 100 MB upload limit applies to CLI deploys.
- **Image delivery:** GitHub Actions builds the image and attaches it to a Release. The Vercel build downloads it and checks its SHA-256. Browsers keep it in their normal cache, and only ask whether it has changed. That made the Cache API and hashed filenames unnecessary.
- **Fallback: Cloudflare R2.** It's free up to 10 GB but has a checkout step, and users report it needs a card. Browsers reportedly can't fetch GitHub Releases directly (no CORS).
- **Rate limiting:** per-user counts in Postgres, because serverless functions share no memory, plus Vercel's one free firewall rule per IP.

## Repo structure
- `app/`: pages, plus `api/challenges/[id]/start` and `api/challenges/[id]/submit`
- `components/`: terminal, challenge list, leaderboard
- `lib/vm/`: v86 wrapper, image cache, flag injection
- `lib/server/`: flag HMAC, rate limit, database queries
- `challenges/`: title, points and description for each challenge
- `vm/`: Dockerfile, boot script, `challenges/<id>/setup.sh`, build script
- `db/migrations/`, `tests/`, `docs/THREAT_MODEL.md`, `.github/workflows/`

## Phases (each ends with exact local test steps)
1. **Boot:** Next.js skeleton with oxlint, the Alpine build, and one page with a working low-privilege shell.
2. **Challenges:** SUID binary, writable cron script and bad sudo rule, using a dummy flag. An automated test boots each one, solves it, and checks that the normal user can't read the flag.
3. **Accounts and flags:** Neon, GitHub login, start and submit routes, constant-time compare, rate limiting and unit tests. The HMAC input gets a separator between user and challenge IDs so two pairs can't collide.
4. **Site:** landing page, challenge list, leaderboard.
5. **Ship:** threat model, README, image pipeline, Vercel deploy.

## Sources
- v86: https://github.com/copy/v86 (`v86.d.ts`, `docs/filesystem.md`, `src/browser/starter.js`, `lib/filesystem.js`)
- Vercel: https://vercel.com/docs/limits, https://vercel.com/docs/plans/hobby, https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting
- Neon: https://neon.com/docs/introduction/plans, https://neon.com/docs/auth/overview
- Supabase: https://supabase.com/docs/guides/platform/free-project-pausing
- R2: https://developers.cloudflare.com/r2/get-started/, https://community.cloudflare.com/t/why-using-r2-free-tier-involves-giving-card-info/945179
- GitHub Releases and CORS: https://github.com/orgs/community/discussions/45446
