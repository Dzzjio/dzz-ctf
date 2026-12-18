import type { Terminal } from "@xterm/xterm";
import type { V86 } from "v86";
import { CMDLINE, MEMORY_SIZE } from "./config";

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

/** Boots a VM and connects its first serial port to the terminal. */
export async function bootVm(terminal: Terminal, callbacks: BootCallbacks): Promise<V86> {
  const { V86 } = (await import(/* turbopackIgnore: true */ V86_MODULE)) as typeof import("v86");

  const emulator = new V86({
    wasm_path: "/v86/v86.wasm",
    bios: { url: "/v86/seabios.bin" },
    vga_bios: { url: "/v86/vgabios.bin" },
    bzimage: { url: "/vm/vmlinuz" },
    initrd: { url: "/vm/initrd.gz" },
    cmdline: CMDLINE,
    memory_size: MEMORY_SIZE,
    autostart: true,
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

  return emulator;
}
