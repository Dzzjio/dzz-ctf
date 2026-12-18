/* Deliberately vulnerable: runs as root and finds "tar" through the caller's
 * PATH, so the caller decides which program root runs. */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int main(void) {
  if (setgid(0) != 0 || setuid(0) != 0) {
    perror("backup-notes");
    return 1;
  }
  puts("Backing up /home/player/notes ...");
  return system("tar -czf /var/backups/notes.tgz -C /home/player notes") == 0 ? 0 : 1;
}
