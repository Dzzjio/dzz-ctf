import assert from "node:assert/strict";
import { test } from "node:test";
import { getPlayerId } from "../lib/server/auth.ts";

process.env.FLAG_SECRET = "test-only-flag-secret-0123456789abc";
const { createFlag, isCorrectFlag } = await import("../lib/server/flag.ts");

test("a flag is stable, and has the expected form", () => {
  assert.match(createFlag("player", "tidy-up"), /^FLAG\{[0-9a-f]{32}\}$/);
  assert.equal(createFlag("player", "tidy-up"), createFlag("player", "tidy-up"));
});

test("flags differ per player, per challenge and per secret", () => {
  const flag = createFlag("player", "tidy-up");
  assert.notEqual(flag, createFlag("other", "tidy-up"));
  assert.notEqual(flag, createFlag("player", "log-search"));

  const secret = process.env.FLAG_SECRET;
  process.env.FLAG_SECRET = "another-flag-secret-0123456789abcdef";
  assert.notEqual(flag, createFlag("player", "tidy-up"));
  process.env.FLAG_SECRET = secret;
});

test("ids that look the same when joined get different flags", () => {
  assert.notEqual(createFlag("ab", "c"), createFlag("a", "bc"));
  assert.notEqual(createFlag('a","b', "c"), createFlag("a", 'b","c'));
});

test("only the exact flag is correct", () => {
  const flag = createFlag("player", "tidy-up");
  assert.ok(isCorrectFlag(flag, "player", "tidy-up"));
  for (const wrong of ["", "FLAG{}", flag.slice(0, -1), `${flag} `, flag.toUpperCase()]) {
    assert.ok(!isCorrectFlag(wrong, "player", "tidy-up"), wrong);
  }
});

test("a missing or short secret is refused", () => {
  const secret = process.env.FLAG_SECRET;
  process.env.FLAG_SECRET = "short";
  assert.throws(() => createFlag("player", "tidy-up"), /FLAG_SECRET/);
  process.env.FLAG_SECRET = secret;
});

test("a guest is recognised without any other settings or a database", async () => {
  assert.equal(process.env.DATABASE_URL, undefined);
  assert.equal(await getPlayerId(new Headers()), undefined);
});
