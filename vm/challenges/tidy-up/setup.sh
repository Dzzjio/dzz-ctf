#!/bin/sh
# Vulnerability: root's cron job runs a script that anyone can edit.
set -e

install -d /opt/tidy
install -d -m 1777 /var/spool/uploads
cat > /opt/tidy/tidy-uploads.sh <<'SCRIPT'
#!/bin/sh
# Deletes unfinished uploads. Started every minute by cron.
rm -f /var/spool/uploads/*.part
SCRIPT
chmod 777 /opt/tidy/tidy-uploads.sh

echo '* * * * * /opt/tidy/tidy-uploads.sh' > /etc/crontabs/root
chmod 644 /etc/crontabs/root
crond -b -L /var/log/cron.log
