import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import { describeRelease, installRelease } from "../vm/release.mjs";

const directory = await mkdtemp(path.join(os.tmpdir(), "dzz-ctf-release-"));
const realFetch = globalThis.fetch;
after(async () => {
  globalThis.fetch = realFetch;
  await rm(directory, { recursive: true });
});

let published;
let downloads;
beforeEach(async () => {
  for (const name of await readdir(directory)) await rm(path.join(directory, name));
  published = { vmlinuz: "kernel", "initrd.gz": "system" };
  downloads = [];
  globalThis.fetch = async (url) => {
    const [tag, name] = url.split("/").slice(-2);
    downloads.push(name);
    if (tag !== "vm-test") return new Response("Not Found", { status: 404 });
    return new Response(published[name]);
  };
});

test("installs a release, and downloads nothing the second time", async () => {
  const release = await describeRelease("vm-test");
  downloads = [];
  await installRelease(release, directory);
  await installRelease(release, directory);
  assert.deepEqual(downloads, ["vmlinuz", "initrd.gz"]);
  assert.equal(await readFile(path.join(directory, "vmlinuz"), "utf8"), "kernel");
});

test("replaces a different image that was there before", async () => {
  await writeFile(path.join(directory, "vmlinuz"), "old");
  await installRelease(await describeRelease("vm-test"), directory);
  assert.equal(await readFile(path.join(directory, "vmlinuz"), "utf8"), "kernel");
});

test("refuses a release that was changed after it was pinned", async () => {
  const release = await describeRelease("vm-test");
  published.vmlinuz = "backdoor";
  await assert.rejects(installRelease(release, directory), /vmlinuz of vm-test is not the file/);
  assert.deepEqual(await readdir(directory), []);
});

test("stops when the release does not exist", async () => {
  await assert.rejects(describeRelease("vm-missing"), /404/);
});
