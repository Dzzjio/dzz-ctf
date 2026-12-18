import { READ_FLAG, testChallenge } from "./challenge.mjs";

const CRON_TIMEOUT_MS = 90_000;

// Add a line to the script and wait for root's cron job to run it.
testChallenge("tidy-up", async (vm) => {
  await vm.run(`echo '(${READ_FLAG}) > /tmp/.new; mv /tmp/.new /tmp/out' >> /opt/tidy/tidy-uploads.sh`);
  return vm.run("until [ -e /tmp/out ]; do sleep 1; done; cat /tmp/out", CRON_TIMEOUT_MS);
});
