// The published VM images: GitHub Releases, built by .github/workflows/ci.yml.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const RELEASES = "https://github.com/Dzzjio/dzz-ctf/releases/download";
const FILES = ["vmlinuz", "initrd.gz"];

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function download(tag, name) {
  const response = await fetch(`${RELEASES}/${tag}/${name}`);
  if (!response.ok) throw new Error(`Could not download ${name} of ${tag}: ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Puts a release's files into `directory`. Refuses a file whose hash is not the
 * one in `release`, and skips files that are already there.
 */
export async function installRelease(release, directory) {
  await mkdir(directory, { recursive: true });
  for (const name of FILES) {
    const file = path.join(directory, name);
    const expected = release.sha256[name];
    const current = await readFile(file).catch(() => undefined);
    if (current && sha256(current) === expected) continue;

    const bytes = await download(release.tag, name);
    if (sha256(bytes) !== expected) {
      throw new Error(`${name} of ${release.tag} is not the file that vm/release.json expects`);
    }
    await writeFile(file, bytes);
  }
}

/** Describes a published release, for vm/release.json. */
export async function describeRelease(tag) {
  const hashes = {};
  for (const name of FILES) hashes[name] = sha256(await download(tag, name));
  return { tag, sha256: hashes };
}
