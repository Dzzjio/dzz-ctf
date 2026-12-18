# syntax=docker/dockerfile:1
#
# Builds the two files v86 needs to boot: a 32-bit Linux kernel and an initrd
# that contains the whole system. There is no disk: the root filesystem lives in
# RAM and is thrown away when the tab closes.
#
# Run it through build.sh, not directly.

FROM alpine:3.25.1@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS build

# GNU cpio, for --reproducible (busybox cpio does not have it).
RUN apk add --no-cache cpio

# The guest's root filesystem, installed into its own directory so that nothing
# from this build container leaks into the image.
RUN mkdir -p /rootfs/etc/apk \
 && cp -r /etc/apk/keys /etc/apk/repositories /rootfs/etc/apk/ \
 && apk add --root /rootfs --initdb --arch x86 --no-cache \
      alpine-baselayout busybox busybox-suid musl-utils bash

# Only the kernel itself is needed for now. --no-scripts skips building
# Alpine's own initramfs, which we replace.
RUN mkdir -p /kernel/etc/apk \
 && cp -r /etc/apk/keys /etc/apk/repositories /kernel/etc/apk/ \
 && apk add --root /kernel --initdb --arch x86 --no-cache --no-scripts linux-virt

# Set the modes here rather than trusting the checkout, whose modes depend on the
# umask of whoever cloned the repo.
COPY rootfs/ /overlay/
RUN chmod -R u=rwX,go=rX /overlay && cp -a /overlay/. /rootfs/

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
