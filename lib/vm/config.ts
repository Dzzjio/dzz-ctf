// Machine settings shared by the browser and by vm/boot-test.mjs, so the test
// boots the same machine the player gets.

export const MEMORY_SIZE = 256 * 1024 * 1024;

export const CMDLINE = [
  "console=ttyS0",
  "quiet",
  // v86's clock source is stable, so skip the kernel's slow check of it.
  "tsc=reliable",
  // CPU side-channel mitigations only cost speed in an emulator with one user.
  "mitigations=off",
].join(" ");
