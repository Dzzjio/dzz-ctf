// Checks shared by all challenges.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { startMachine } from "./machine.mjs";

// Each succeeds only if that challenge's vulnerability is present. Commands end
// in "rc=$?", so the typed command never looks like its own result.
const VULNERABILITIES = {
  "backup-notes": "test -u /usr/local/bin/backup-notes",
  "log-search": "sudo -n /usr/bin/find /var/log -maxdepth 0 > /dev/null 2>&1",
  "tidy-up": "test -w /opt/tidy/tidy-uploads.sh",
};

/** What the exploits run as root. */
export const READ_FLAG = "stat -c %a:%U /root/flag.txt; cat /root/flag.txt";

async function assertLockedDown(vm, challengeId) {
  assert.match(await vm.run("id"), /uid=1000\(player\) gid=1000\(player\)/);
  assert.match(await vm.run("tty"), /\/dev\/ttyS0/);

  // The flag is out of reach, and nothing is left of how it got in.
  assert.match(await vm.run("cat /root/flag.txt"), /Permission denied/);
  assert.match(
    await vm.run(
      "echo leaks=$(find / -xdev -type f -exec grep -lF 'FLAG{' {} + 2> /dev/null | wc -l)",
    ),
    /leaks=0\r/,
  );
  assert.match(await vm.run("grep 9p /proc/mounts; echo rc=$?"), /rc=1\r/);
  assert.match(await vm.run("ls -d /challenges; echo rc=$?"), /rc=1\r/);

  for (const [id, command] of Object.entries(VULNERABILITIES)) {
    const expected = id === challengeId ? /rc=0\r/ : /rc=[1-9]\d*\r/;
    assert.match(await vm.run(`${command}; echo rc=$?`), expected, `vulnerability of ${id}`);
  }

  // Alpine ships root with an empty password, and then "su" gives a root shell
  // without asking. It must be typed at the terminal: busybox su refuses empty
  // passwords when its input is redirected, which would hide the problem.
  vm.send("su\n");
  await vm.waitFor("Password: ");
  assert.match(await vm.run(""), /incorrect password/);
}

/**
 * Boots a challenge, checks that the player starts without any access, then runs
 * `solve`, which must return output containing the result of READ_FLAG.
 */
export function testChallenge(challengeId, solve) {
  test(challengeId, async (t) => {
    const flag = `FLAG{${randomUUID()}}`;
    const vm = startMachine({ challengeId, flag });
    await t.test("boots to a shell", () => vm.waitForLogin());
    await t.test("keeps the player away from the flag", () => assertLockedDown(vm, challengeId));
    await t.test("can be solved", async () => {
      const output = await solve(vm);
      assert.match(output, /600:root\r/);
      assert.ok(output.includes(flag), output);
    });
  });
}
