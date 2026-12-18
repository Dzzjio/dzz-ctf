// Boots the built image in v86 under Node and checks that a player gets an
// unprivileged shell. Run with `npm run vm:test` after `npm run vm:build`.
import assert from "node:assert/strict";
import path from "node:path";
import { V86 } from "v86";
import { CMDLINE, MEMORY_SIZE } from "../lib/vm/config.ts";

const root = path.join(import.meta.dirname, "..");
const PROMPT = "player@dzz-ctf:~$ ";
const BOOT_TIMEOUT_MS = 120_000;
const COMMAND_TIMEOUT_MS = 15_000;

const emulator = new V86({
  wasm_path: path.join(root, "node_modules/v86/build/v86.wasm"),
  bios: { url: path.join(root, "public/v86/seabios.bin") },
  vga_bios: { url: path.join(root, "public/v86/vgabios.bin") },
  bzimage: { url: path.join(root, "public/vm/vmlinuz") },
  initrd: { url: path.join(root, "public/vm/initrd.gz") },
  cmdline: CMDLINE,
  memory_size: MEMORY_SIZE,
  autostart: true,
});

let output = "";
let onOutput = () => {};
emulator.add_listener("serial0-output-byte", (byte) => {
  output += String.fromCharCode(byte);
  onOutput();
});

/** Resolves with everything printed up to and including the next `text`. */
function waitFor(text, timeoutMs = COMMAND_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for ${JSON.stringify(text)}. Output:\n${output}`));
    }, timeoutMs);
    onOutput = () => {
      const end = output.indexOf(text);
      if (end === -1) return;
      clearTimeout(timer);
      onOutput = () => {};
      const seen = output.slice(0, end + text.length);
      output = output.slice(end + text.length);
      resolve(seen);
    };
    onOutput();
  });
}

async function run(command) {
  emulator.serial0_send(`${command}\n`);
  return waitFor(PROMPT);
}

let exitCode = 0;
try {
  const started = performance.now();
  const boot = await waitFor(PROMPT, BOOT_TIMEOUT_MS);
  console.log(boot);
  console.log(`Booted in ${((performance.now() - started) / 1000).toFixed(1)} s`);

  assert.match(await run("id"), /uid=1000\(player\) gid=1000\(player\)/);
  assert.match(await run("uname -m"), /i686/);
  assert.match(await run("ls /root"), /Permission denied/);
  assert.match(await run("tty"), /\/dev\/ttyS0/);
  // Job control only works if the shell owns its terminal.
  assert.doesNotMatch(boot, /job control/);

  // Alpine ships root with an empty password, and then "su" gives a root shell
  // without asking. It must be typed at the terminal: busybox su refuses empty
  // passwords when its input is redirected, which would hide the problem.
  emulator.serial0_send("su\n");
  await waitFor("Password: ");
  assert.match(await run(""), /incorrect password/);

  console.log("All checks passed");
} catch (error) {
  console.error(error);
  exitCode = 1;
}
process.exit(exitCode);
