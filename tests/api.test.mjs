// Attacks the API and checks the pages of the production build. Needs `npm run build`.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { after, before, test } from "node:test";
import { createPlayer, createTestDatabase, root, signCookie } from "./setup.mjs";

const PORT = 3987;
const BASE = `http://127.0.0.1:${PORT}`;
const db = await createTestDatabase("dzz_ctf_test_api", BASE);
const { createFlag } = await import("../lib/server/flag.ts");
let server;

before(async () => {
  server = spawn(
    "node",
    [path.join(root, "node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", PORT],
    { cwd: root, stdio: ["ignore", "pipe", "inherit"] },
  );
  await new Promise((resolve, reject) => {
    server.stdout.on("data", (data) => String(data).includes("Ready") && resolve());
    server.on("exit", (code) => reject(new Error(`next start stopped with code ${code}`)));
  });
});
after(async () => {
  server.kill();
  await db.end();
});

function post(action, { challenge = "tidy-up", cookie = "", body = {} } = {}) {
  return fetch(`${BASE}/api/challenges/${challenge}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const getPage = async (url, cookie = "") =>
  (await fetch(BASE + url, { headers: { Cookie: cookie } })).text();
const submit = (cookie, flag, challenge) => post("submit", { cookie, challenge, body: { flag } });
const solvesOf = async (id) =>
  (await db.query("select challenge_id from solves where user_id = $1", [id])).rows;

test("guests get no flag and can't submit", async () => {
  assert.equal((await post("start")).status, 401);
  assert.equal((await submit("", "FLAG{x}")).status, 401);
});

test("forged and expired sessions are refused", async () => {
  const forged = signCookie(randomUUID(), process.env.BETTER_AUTH_SECRET);
  assert.equal((await post("start", { cookie: forged })).status, 401, "unknown token");

  const player = await createPlayer(db);
  const token = decodeURIComponent(player.cookie.split("=")[1]).split(".")[0];
  const wrongKey = signCookie(token, "some-other-secret-0123456789abcdef0");
  assert.equal((await post("start", { cookie: wrongKey })).status, 401, "wrong signature");
  assert.equal((await post("start", { cookie: player.cookie })).status, 200, "the real one works");

  const expired = await createPlayer(db, { expiresIn: "-1 minute" });
  assert.equal((await post("start", { cookie: expired.cookie })).status, 401, "expired");
});

test("players get their own flag, which is never cached", async () => {
  const [a, b] = [await createPlayer(db), await createPlayer(db)];
  const response = await post("start", { cookie: a.cookie });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { flag: createFlag(a.id, "tidy-up") });
  const other = await (await post("start", { cookie: b.cookie })).json();
  assert.notEqual(other.flag, createFlag(a.id, "tidy-up"));
});

test("someone else's flag and another challenge's flag don't count", async () => {
  const [a, b] = [await createPlayer(db), await createPlayer(db)];
  for (const flag of [createFlag(b.id, "tidy-up"), createFlag(a.id, "log-search"), "FLAG{no}"]) {
    const response = await submit(a.cookie, flag);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { correct: false });
  }
  assert.deepEqual(await solvesOf(a.id), []);
});

test("a flag counts once, even when sent many times at once", async () => {
  const player = await createPlayer(db);
  const flag = `  ${createFlag(player.id, "tidy-up")}\n`;
  const results = await Promise.all(
    Array.from({ length: 8 }, async () => (await submit(player.cookie, flag)).json()),
  );
  assert.ok(results.every((result) => result.correct));
  assert.equal(results.filter((result) => result.firstSolve).length, 1);
  assert.deepEqual(await solvesOf(player.id), [{ challenge_id: "tidy-up" }]);
});

test("broken requests are refused", async () => {
  const player = await createPlayer(db);
  const bodies = ["not json", "null", "[]", {}, { flag: 1 }, { flag: " " }, { flag: "x".repeat(201) }];
  for (const body of bodies) {
    const response = await post("submit", { cookie: player.cookie, body });
    assert.equal(response.status, 400, JSON.stringify(body));
  }
  for (const challenge of ["nope", "__proto__", "tidy-up%00"]) {
    const response = await post("start", { cookie: player.cookie, challenge });
    assert.ok([400, 404].includes(response.status), challenge);
  }
  assert.equal((await fetch(`${BASE}/api/challenges/tidy-up/start`)).status, 405, "GET");
});

test("submissions are limited per player, until the minute is over", async () => {
  const [player, other] = [await createPlayer(db), await createPlayer(db)];
  const statuses = await Promise.all(
    Array.from({ length: 14 }, async () => (await submit(player.cookie, "FLAG{no}")).status),
  );
  assert.equal(statuses.filter((status) => status === 200).length, 10);
  assert.equal(statuses.filter((status) => status === 429).length, 4);

  // The right flag is refused as well, or the limit would reveal it.
  const limited = await submit(player.cookie, createFlag(player.id, "tidy-up"));
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  assert.deepEqual(await solvesOf(player.id), []);
  assert.equal((await submit(other.cookie, "FLAG{no}")).status, 200, "others are not affected");

  await db.query("update rate_limits set window_start = now() - interval '61 seconds' where key = $1", [
    `submit:${player.id}`,
  ]);
  assert.equal((await submit(player.cookie, "FLAG{no}")).status, 200, "allowed again");
});

test("the menu marks what you solved, and only for you", async () => {
  const [player, other] = [await createPlayer(db), await createPlayer(db)];
  await submit(player.cookie, createFlag(player.id, "tidy-up"));
  for (const [cookie, marks] of [[player.cookie, 1], [other.cookie, 0], ["", 0]]) {
    assert.equal((await getPage("/", cookie)).match(/>Solved</g)?.length ?? 0, marks);
  }
});

test("the leaderboard shows a new solve at once", async () => {
  const player = await createPlayer(db);
  assert.ok(!(await getPage("/leaderboard")).includes(player.id));
  await submit(player.cookie, createFlag(player.id, "tidy-up"));
  assert.ok((await getPage("/leaderboard")).includes(`>${player.id}<`));
});

test("an unknown challenge page answers 404", async () => {
  assert.equal((await fetch(`${BASE}/challenges/tidy-up`)).status, 200);
  assert.equal((await fetch(`${BASE}/challenges/nope`)).status, 404);
  assert.equal((await fetch(`${BASE}/challenges/nope`)).status, 404, "the second time too");
});

test("pages can't be framed or load code from other sites", async () => {
  const { headers } = await fetch(BASE);
  assert.match(headers.get("content-security-policy"), /default-src 'self'.*frame-ancestors 'none'/);
  assert.doesNotMatch(headers.get("content-security-policy"), /unsafe-eval' |http/);
  // v86 can't boot without these two.
  assert.match(headers.get("content-security-policy"), /'wasm-unsafe-eval'.*worker-src 'self' blob:/);
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-powered-by"), null);
});
