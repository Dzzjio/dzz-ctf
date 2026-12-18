// The virtual machine itself. Shared by the browser and by vm/test, so the tests
// boot the same machine the player gets.
import type { V86, V86Options } from "v86";

export const MACHINE = {
  memory_size: 256 * 1024 * 1024,
  cmdline: [
    "console=ttyS0",
    "quiet",
    // v86's clock source is stable, so skip the kernel's slow check of it.
    "tsc=reliable",
    // CPU side-channel mitigations only cost speed in an emulator with one user.
    "mitigations=off",
  ].join(" "),
  // An empty 9p filesystem, used to hand files to the guest. See powerOn.
  filesystem: {},
  // powerOn starts the machine once those files are in place.
  autostart: false,
} satisfies V86Options;

export type ChallengeInput = { challengeId: string; flag: string };

/**
 * Gives a loaded machine its challenge and flag, then starts it. vm/rootfs/init
 * picks the files up and deletes them before the player can log in.
 */
export async function powerOn(emulator: V86, { challengeId, flag }: ChallengeInput) {
  const encoder = new TextEncoder();
  await emulator.create_file("challenge", encoder.encode(challengeId));
  await emulator.create_file("flag", encoder.encode(`${flag}\n`));
  await emulator.run();
}
