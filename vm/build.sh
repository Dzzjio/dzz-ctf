#!/usr/bin/env bash
# Builds the VM image into public/vm/. Needs Docker with BuildKit.
set -euo pipefail

cd "$(dirname "$0")"
out=../public/vm

mkdir -p "$out"
docker buildx build --platform linux/386 --output "type=local,dest=$out" .

ls -lh "$out"/vmlinuz "$out"/initrd.gz
