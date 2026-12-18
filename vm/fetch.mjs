// npm run vm:fetch          downloads the VM image named in vm/release.json
// npm run vm:pin -- <tag>   makes vm/release.json name another release
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { describeRelease, installRelease } from "./release.mjs";

const manifest = path.join(import.meta.dirname, "release.json");
const [option, tag] = process.argv.slice(2);

if (option === "--pin") {
  if (!tag) throw new Error("Name the release, for example: npm run vm:pin -- vm-v2");
  await writeFile(manifest, `${JSON.stringify(await describeRelease(tag), null, 2)}\n`);
  console.log(`vm/release.json now names ${tag}`);
} else {
  const release = JSON.parse(await readFile(manifest, "utf8"));
  await installRelease(release, path.join(import.meta.dirname, "../public/vm"));
  console.log(`public/vm holds the image of ${release.tag}`);
}
