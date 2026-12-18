// Boots the built image in v86 under Node and talks to it over the serial port.
import path from "node:path";
import { V86 } from "v86";
import { MACHINE, powerOn } from "../../lib/vm/machine.ts";

const root = path.join(import.meta.dirname, "../..");
const PROMPT = "player@dzz-ctf:~$ ";
const BOOT_TIMEOUT_MS = 120_000;
const COMMAND_TIMEOUT_MS = 30_000;

export function startMachine(input) {
  const emulator = new V86({
    ...MACHINE,
    wasm_path: path.join(root, "node_modules/v86/build/v86.wasm"),
    bios: { url: path.join(root, "public/v86/seabios.bin") },
    vga_bios: { url: path.join(root, "public/v86/vgabios.bin") },
    bzimage: { url: path.join(root, "public/vm/vmlinuz") },
    initrd: { url: path.join(root, "public/vm/initrd.gz") },
  });

  let output = "";
  let onOutput;
  emulator.add_listener("serial0-output-byte", (byte) => {
    output += String.fromCharCode(byte);
    onOutput?.();
  });
  emulator.add_listener("emulator-loaded", () => powerOn(emulator, input));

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
        onOutput = undefined;
        const seen = output.slice(0, end + text.length);
        output = output.slice(end + text.length);
        resolve(seen);
      };
      onOutput();
    });
  }

  const send = (text) => emulator.serial0_send(text);

  return {
    send,
    waitFor,
    waitForLogin: () => waitFor(PROMPT, BOOT_TIMEOUT_MS),
    /** Runs a shell command as the player and resolves with what it printed. */
    run(command, timeoutMs) {
      send(`${command}\n`);
      return waitFor(PROMPT, timeoutMs);
    },
  };
}
