# Threat model

dzz-ctf is a practice platform. This page says what it protects, how, and what it
cannot protect.

## The main limit

**A player can read their own flag without solving the challenge.** The VM runs in
the player's browser, so the flag has to be sent there. The developer tools show
it in the answer of `/api/challenges/<id>/start`. A player can also read or change
the VM's memory, or run different code altogether.

Encrypting or hiding the flag would only slow this down, because everything needed
to undo it is in the browser too. Preventing it takes VMs on a server, which costs
money and brings the much bigger risk of running strangers' code. So the
leaderboard runs on trust, and the site says so.

## What is worth protecting

| What | Why |
| --- | --- |
| `FLAG_SECRET` | With it, anyone can create every player's flags |
| `BETTER_AUTH_SECRET`, sessions | With them, someone can act as another player |
| The database | Holds usernames, solves and sessions |
| The VM image and the site's code | Run in every visitor's browser |

## Who is trusted

- **The player's browser and the VM in it:** not trusted. The server treats a flag
  as text from a stranger.
- **The server code, Vercel, Neon and GitHub:** trusted. If one of them is taken
  over, so is the site.

## Threats and answers

| Threat | Answer | Tested in |
| --- | --- | --- |
| Finding a flag in the VM image | The image contains none. The browser hands the flag over at boot | `vm/test` |
| Submitting someone else's flag, or another challenge's | Each flag is an HMAC-SHA256 of the player's id and the challenge, 128 bits long | `tests/api`, `tests/flag` |
| Two players getting the same flag because their ids look alike when joined | The ids are encoded as a JSON list before hashing | `tests/flag` |
| Guessing a flag, or measuring how long the check takes | 10 submissions a minute per player, and a constant-time comparison | `tests/api` |
| Scoring twice by submitting many times at once | One row per player and challenge, enforced by the database | `tests/api` |
| Reading the flag in the VM without the exploit | It is readable by root only, root's password is locked, and the filesystem that delivered it is gone before login. If any step fails, the VM doesn't start | `vm/test` |
| Using an easy challenge to solve a harder one | Only the chosen challenge is set up. The others are deleted before login | `vm/test` |
| Forging or stealing a session | Signed cookies that scripts can't read | `tests/api`, `tests/login` |
| Another website submitting flags for a player | Session cookies are `SameSite=Lax`, so they are not sent along | `tests/login` |
| Logging someone in to the wrong account | The login's `state` is tied to the browser that started it | `tests/login` |
| SQL injection | Every query uses parameters | |
| Script injection, or showing the site inside another one | React escapes names, and a Content Security Policy blocks other sites' code and framing | `tests/api` |
| A replaced VM image | The site's build checks both files against the SHA-256 hashes in `vm/release.json` | `tests/release` |
| A changed GitHub Action | Actions are pinned to exact commits. Only the release job can write to the repository, and it runs no code from the repository or npm | |

## The VM

The VM is an emulator written in JavaScript and WebAssembly. It has no network
connection and no access to files on the player's computer. Root inside the VM is
still only code in a browser tab. Leaving the tab requires a bug in the browser
itself.

## Accepted risks

- **Several accounts:** one person can score once with every GitHub account they have.
- **Inline scripts:** the Content Security Policy allows them, because the pages are
  built ahead of time and can't carry a fresh nonce. It would therefore not stop a
  script that someone managed to inject into a page.
- **Too much traffic:** the API limits are per player. Guests are only limited by a
  firewall rule at Vercel. On free plans, a flood takes the site offline but costs
  nothing.
- **Package updates:** the VM build installs the newest packages of its Alpine
  version, so two builds made months apart differ. A published release stays the same.

## Personal data

- **Stored:** GitHub username and id, solves, and the IP address and browser of each
  session. Usernames and scores are public on the leaderboard.
- **Not stored:** email address, real name, profile picture and GitHub token.
- **Deleting a player:** `delete from "user" where name = '<username>';` also removes
  their sessions and solves.

## If a secret leaks

- **`FLAG_SECRET`:** replace it and deploy again. Every flag changes. Solves are kept.
- **`BETTER_AUTH_SECRET`:** replace it and deploy again. Everyone is signed out.
- **`DATABASE_URL`:** reset the password in Neon and empty the `session` table.
- **`GITHUB_CLIENT_SECRET`:** create a new one in the GitHub OAuth app and delete the old one.
