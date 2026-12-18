import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { challenges } from "../../challenges/index.ts";
import { startMachine } from "./machine.mjs";

test("every listed challenge has a setup script and a test", () => {
  for (const { id } of challenges) {
    assert.ok(existsSync(path.join(import.meta.dirname, `../challenges/${id}/setup.sh`)), id);
    assert.ok(existsSync(path.join(import.meta.dirname, `${id}.test.mjs`)), id);
  }
});

test("an unknown challenge stops the boot instead of giving a shell", async () => {
  const vm = startMachine({ challengeId: "no-such-challenge", flag: "FLAG{test}" });
  const output = await vm.waitFor("VM setup failed: unknown challenge", 120_000);
  assert.doesNotMatch(output, /player@/);
});
