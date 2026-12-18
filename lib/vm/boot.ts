import type { Terminal } from "@xterm/xterm";
import type { V86 } from "v86";
import { type ChallengeInput, MACHINE, powerOn } from "./machine";

// v86 is served as a static file (npm run v86:copy) instead of being bundled.
// It decides whether it runs under Node by looking for a global `process`, and
// Turbopack adds one to every bundle, so a bundled v86 crashes in the browser.
const V86_MODULE: string = "/v86/libv86.mjs";

export type BootCallbacks = {
  /** Total bytes downloaded so far, across all files. */
  onDownload: (bytes: number) => void;
  /** The guest printed something for the first time. */
  onFirstOutput: () => void;
  onError: (message: string) => void;
};

/**
 * Boots a VM and connects its first serial port to the terminal. Returns a
 * function that shuts the VM down.
 */
export async function bootVm(
  terminal: Terminal,
  input: ChallengeInput,
  callbacks: BootCallbacks,
): Promise<() => void> {
  const { V86 } = (await import(/* turbopackIgnore: true */ V86_MODULE)) as typeof import("v86");

  const emulator: V86 = new V86({
    ...MACHINE,
    wasm_path: "/v86/v86.wasm",
    bios: { url: "/v86/seabios.bin" },
    vga_bios: { url: "/v86/vgabios.bin" },
    bzimage: { url: "/vm/vmlinuz" },
    initrd: { url: "/vm/initrd.gz" },
    // The player types into xterm.js. Without these, v86 would also listen to
    // keyboard and mouse events on the whole page.
    disable_keyboard: true,
    disable_mouse: true,
    disable_speaker: true,
  });

  const loadedByFile = new Map<string, number>();
  emulator.add_listener("download-progress", ({ file_name, loaded }) => {
    loadedByFile.set(file_name, loaded);
    callbacks.onDownload([...loadedByFile.values()].reduce((sum, bytes) => sum + bytes, 0));
  });
  emulator.add_listener("download-error", ({ file_name }) => {
    callbacks.onError(`Could not download ${file_name}.`);
  });

  // v86 can't be destroyed while it is still downloading, so remember the request.
  let loaded = false;
  let stopped = false;
  emulator.add_listener("emulator-loaded", () => {
    loaded = true;
    if (stopped) {
      void emulator.destroy();
      return;
    }
    powerOn(emulator, input).catch((error: unknown) => {
      console.error(error);
      callbacks.onError("The VM could not start.");
    });
  });

  let hasOutput = false;
  emulator.add_listener("serial0-output-byte", (byte) => {
    if (!hasOutput) {
      hasOutput = true;
      callbacks.onFirstOutput();
    }
    // Pass raw bytes: xterm.js joins UTF-8 sequences split across writes.
    terminal.write(Uint8Array.of(byte));
  });

  const encoder = new TextEncoder();
  terminal.onData((text) => emulator.serial_send_bytes(0, encoder.encode(text)));

  return () => {
    stopped = true;
    if (loaded) void emulator.destroy();
  };
}
