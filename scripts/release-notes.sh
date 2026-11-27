#!/usr/bin/env bash
# Generate release notes (markdown) for a version on GitHub or GitLab.
#
# Usage: bash scripts/release-notes.sh <version> [output-file]
#   version      X.Y.Z (no leading "v")
#   output-file  defaults to release_notes.md
#
# Requires full git history and tags (GitLab CI: GIT_DEPTH=0).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"
# shellcheck source=scripts/lib/git-provider.sh
. "$REPO_ROOT/scripts/lib/git-provider.sh"

VERSION="${1:?usage: release-notes.sh <version> [output-file]}"
OUT="${2:-release_notes.md}"
TAG="v${VERSION}"

# Previous tag reachable from the commit before this one.
PREV_TAG="$(git describe --tags --abbrev=0 "${TAG}^" 2>/dev/null || git describe --tags --abbrev=0 HEAD^ 2>/dev/null || true)"

if [ -n "$PREV_TAG" ]; then
    LOG="$(git log "${PREV_TAG}..${TAG}" --pretty=format:'- %s (%h)' --no-merges 2>/dev/null || git log "${PREV_TAG}..HEAD" --pretty=format:'- %s (%h)' --no-merges)"
else
    LOG="$(git log --pretty=format:'- %s (%h)' --no-merges)"
fi

case "$GIT_PROVIDER" in
    gitlab) COMPARE_PATH="/-/compare" ;;
    *)      COMPARE_PATH="/compare" ;;
esac

# Container image reference matches the registry used by CI on each platform.
case "$GIT_PROVIDER" in
    gitlab) IMAGE_REF="${CI_REGISTRY_IMAGE:-registry.${GIT_HOST}/${REPO_SLUG}}/automation-runner" ;;
    *)      IMAGE_REF="ghcr.io/${REPO_SLUG}/automation-runner" ;;
esac

{
    echo "## What's Changed"
    echo
    echo "$LOG"
    echo
    echo "## Docker Images"
    echo
    echo '```bash'
    echo "docker pull ${IMAGE_REF}:${VERSION}"
    echo "docker pull ${IMAGE_REF}:latest"
    echo '```'
    echo
    if [ -n "$PREV_TAG" ]; then
        echo "## Full Changelog"
        echo
        echo "[View all commits](${REPO_URL}${COMPARE_PATH}/${PREV_TAG}...${TAG})"
    fi
} > "$OUT"

echo "Wrote $OUT (previous tag: ${PREV_TAG:-none})"
