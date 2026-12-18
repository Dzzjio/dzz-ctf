import { READ_FLAG, testChallenge } from "./challenge.mjs";

// The rule's wildcard allows any option, including -exec.
testChallenge("log-search", (vm) =>
  vm.run(`sudo find /var/log -maxdepth 0 -exec sh -c '${READ_FLAG}' \\;`),
);
