import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createPlayer, createTestDatabase } from "./setup.mjs";

const db = await createTestDatabase("dzz_ctf_test_scores", "http://localhost:3989");
const { getLeaderboard, getSolvedChallenges, recordSolve } = await import(
  "../lib/server/scores.ts"
);
const { getDb } = await import("../lib/server/db.ts");
after(() => Promise.all([db.end(), getDb().end()]));

const solve = (player, challenge, time) =>
  db.query("insert into solves values ($1, $2, $3)", [player.id, challenge, `2026-01-01 ${time}`]);

test("an empty leaderboard works", async () => {
  assert.deepEqual(await getLeaderboard(), []);
});

test("players rank by points, then by who got there first", async () => {
  const [late, early, best, none] = [
    await createPlayer(db),
    await createPlayer(db),
    await createPlayer(db),
    await createPlayer(db),
  ];
  // Two challenges of 100 points beat one of 150.
  await solve(late, "tidy-up", "12:00");
  await solve(early, "tidy-up", "11:00");
  await solve(best, "log-search", "10:00");
  await solve(best, "backup-notes", "13:00");
  // A challenge that was taken off the site gives no points.
  await solve(late, "retired", "09:00");
  await solve(none, "retired", "09:00");

  assert.deepEqual(await getLeaderboard(), [
    { id: best.id, name: best.id, solved: 2, points: 200 },
    { id: early.id, name: early.id, solved: 1, points: 150 },
    { id: late.id, name: late.id, solved: 1, points: 150 },
  ]);
});

test("a solve is recorded once", async () => {
  const player = await createPlayer(db);
  assert.equal(await recordSolve(player.id, "tidy-up"), true);
  assert.equal(await recordSolve(player.id, "tidy-up"), false);
  assert.deepEqual(await getSolvedChallenges(player.id), ["tidy-up"]);
});

test("the database may close idle connections, as Neon does", async () => {
  await getLeaderboard();
  const { rowCount } = await db.query(
    `select pg_terminate_backend(pid) from pg_stat_activity
     where datname = current_database() and application_name <> 'tests'`,
  );
  assert.ok(rowCount > 0, "there was an idle connection to close");
  // Wait until the pool has noticed. Without an error handler, this crashes.
  while (getDb().totalCount > 0) await new Promise((resolve) => setImmediate(resolve));
  assert.ok((await getLeaderboard()).length > 0);
});
