#!/bin/sh
# Vulnerability: a setuid root program that trusts the caller's PATH.
set -e

install -m 4755 backup-notes /usr/local/bin/backup-notes
install -d -m 700 /var/backups
install -d -o player -g player /home/player/notes
echo "Run backup-notes before the weekend. It saves this folder somewhere safe." \
  > /home/player/notes/todo.txt
chown player:player /home/player/notes/todo.txt
