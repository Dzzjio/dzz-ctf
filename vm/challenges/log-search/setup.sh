#!/bin/sh
# Vulnerability: a sudo rule whose wildcard also allows find's -exec option.
set -e

install -d -m 700 /var/log/app
echo "2026-12-18 09:00:00 app started" > /var/log/app/app.log
chmod 600 /var/log/app/app.log

echo 'player ALL=(root) NOPASSWD: /usr/bin/find /var/log *' > /etc/sudoers.d/log-search
chmod 440 /etc/sudoers.d/log-search
visudo -cq
