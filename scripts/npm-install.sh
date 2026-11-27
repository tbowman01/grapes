#!/usr/bin/env bash
# Install npm dependencies reproducibly when a lockfile exists, and fall back
# to `npm install` when it does not. Usable from any CI system or locally.
#
# Usage: bash scripts/npm-install.sh [dir] [extra npm args...]
set -euo pipefail

dir="${1:-.}"
shift || true

cd "$dir"
if [ -f package-lock.json ] || [ -f npm-shrinkwrap.json ]; then
    npm ci --no-audit --no-fund "$@"
else
    echo "[WARN] No package-lock.json in $(pwd); falling back to 'npm install'." >&2
    echo "[WARN] Commit a lockfile for reproducible CI builds." >&2
    npm install --no-audit --no-fund "$@"
fi
