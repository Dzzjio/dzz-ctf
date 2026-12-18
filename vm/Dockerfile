# syntax=docker/dockerfile:1
#
# Builds the two files v86 needs to boot: a 32-bit Linux kernel and an initrd
# that contains the whole system. There is no disk: the root filesystem lives in
# RAM and is thrown away when the tab closes.
#
# Run it through build.sh, not directly.

FROM alpine:3.25.1@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS build

# GNU cpio, for --reproducible (busybox cpio does not have it). kmod works out
# which kernel modules are needed, and gcc builds the challenge programs.
RUN apk add --no-cache cpio kmod gcc musl-dev

# The guest's root filesystem, installed into its own directory so that nothing
# from this build container leaks into the image.
RUN mkdir -p /rootfs/etc/apk \
 && cp -r /etc/apk/keys /etc/apk/repositories /rootfs/etc/apk/ \
 && apk add --root /rootfs --initdb --arch x86 --no-cache \
      alpine-baselayout busybox busybox-suid musl-utils bash sudo

# The kernel. --no-scripts skips building Alpine's own initramfs, which we replace.
RUN mkdir -p /kernel/etc/apk \
 && cp -r /etc/apk/keys /etc/apk/repositories /kernel/etc/apk/ \
 && apk add --root /kernel --initdb --arch x86 --no-cache --no-scripts linux-virt

# Copy only the modules needed to mount v86's 9p filesystem. They are unpacked
# because the initrd is compressed as a whole anyway.
RUN set -e; \
    version=$(ls /kernel/lib/modules); \
    depmod -b /kernel "$version"; \
    for module in 9p 9pnet_virtio; do \
      modprobe -d /kernel -S "$version" --show-depends "$module"; \
    done | awk '{ print $2 }' | sort -u > /tmp/modules; \
    mkdir -p "/rootfs/lib/modules/$version"; \
    while read -r file; do \
      gunzip -c "$file" > "/rootfs/lib/modules/$version/$(basename "$file" .gz)"; \
    done < /tmp/modules; \
    depmod -b /rootfs "$version"

# Set the modes here rather than trusting the checkout, whose modes depend on the
# umask of whoever cloned the repo.
COPY rootfs/ /overlay/
RUN chmod -R u=rwX,go=rX /overlay && cp -a /overlay/. /rootfs/

# Every challenge is in the image. init sets up the chosen one, then deletes them
# all before the player logs in.
COPY challenges/ /rootfs/challenges/
RUN cd /rootfs/challenges \
 && chmod -R u=rwX,go= . \
 && gcc -Os -s -Wall -Werror -o backup-notes/backup-notes backup-notes/backup-notes.c \
 && rm backup-notes/backup-notes.c

RUN chroot /rootfs /bin/busybox --install -s \
 && chroot /rootfs /usr/sbin/adduser -D -s /bin/bash player \
 && chmod 700 /rootfs/root \
 && rm -rf /rootfs/var/cache/apk /rootfs/etc/apk /rootfs/lib/apk /rootfs/usr/lib/apk

# Alpine's root account has an empty password. Lock it, or "su" is a free win.
RUN sed -i 's/^root::/root:*:/' /rootfs/etc/shadow \
 && grep -q '^root:\*:' /rootfs/etc/shadow

# Remove the build date from the image, so the same packages always produce the
# same bytes: apk logs when it ran, and adduser records the day in /etc/shadow.
RUN rm -f /rootfs/var/log/apk.log \
 && sed -i 's/^\(player:[^:]*\):[0-9]*:/\1::/' /rootfs/etc/shadow

# The kernel opens /dev/console for init before init can mount /dev.
RUN rm -rf /rootfs/dev && mkdir /rootfs/dev && mknod -m 600 /rootfs/dev/console c 5 1

ARG SOURCE_DATE_EPOCH=0
RUN mkdir /out \
 && cp /kernel/boot/vmlinuz-virt /out/vmlinuz \
 && cd /rootfs \
 && find . -exec touch -h -d "@${SOURCE_DATE_EPOCH}" {} + \
 && find . -print0 | LC_ALL=C sort -z \
    | cpio --null --create --format=newc --reproducible --quiet \
    | gzip -9 -n > /out/initrd.gz

FROM scratch
COPY --from=build /out/ /
