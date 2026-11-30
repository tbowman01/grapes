#!/bin/sh
# Smoke-test the automation-runner image: it must start, report its versions,
# and run a real (offline) Promptfoo evaluation, both as the image's default
# nonroot user and as an arbitrary host UID (the way `make eval` runs it).
#
# Usage: scripts/smoke-test-image.sh <image>
#
# POSIX sh so it runs on the GitLab docker:cli image as well as GitHub runners.
# Uses `docker create` + `docker cp` rather than bind mounts, which don't work
# with GitLab's Docker-in-Docker service.
set -eu

IMAGE="${1:?usage: smoke-test-image.sh <image>}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
fail() { echo "❌ smoke test: $*" >&2; exit 1; }

echo "🔎 Smoke-testing $IMAGE"

# 1. Default command prints versions and exits 0.
out="$(docker run --rm --network none "$IMAGE")" || fail "default command exited non-zero"
echo "$out"
echo "$out" | grep -q '^node v[0-9]' || fail "no Node version in output"
echo "$out" | grep -q '^promptfoo [0-9]' || fail "Promptfoo is not installed in the image"

# 2. Unknown commands fail clearly (no shell to fall back to).
rc=0; docker run --rm --network none "$IMAGE" bash -c true >/dev/null 2>&1 || rc=$?
[ "$rc" -eq 64 ] || fail "unknown command should exit 64, got $rc"

# 3. A real evaluation with the offline `echo` provider.
cat > "$WORK/smoke.yaml" <<'EOF'
description: automation-runner smoke test
prompts:
  - 'Say {{word}}'
providers:
  - echo
tests:
  - vars:
      word: grapes
    assert:
      - type: contains
        value: grapes
EOF

run_eval() { # $1 = label, $2 = output path in container, rest = extra docker args
  label="$1"; outpath="$2"; shift 2
  cid="$(docker create --network none "$@" "$IMAGE" \
    promptfoo eval -c /work/smoke.yaml -o "$outpath" --no-progress-bar --no-cache)"
  docker cp "$WORK/smoke.yaml" "$cid:/work/smoke.yaml"
  rc=0; docker start -a "$cid" || rc=$?
  if [ "$rc" -eq 0 ]; then docker cp "$cid:$outpath" "$WORK/out.json" >/dev/null || rc=1; fi
  docker rm -f "$cid" >/dev/null
  [ "$rc" -eq 0 ] || fail "evaluation as $label failed (exit $rc)"
  [ -s "$WORK/out.json" ] || fail "evaluation as $label wrote no results"
  rm -f "$WORK/out.json"
  echo "✅ evaluation as $label"
}

run_eval "default nonroot user" /work/smoke-results.json
run_eval "host UID 1000 (make eval)" /tmp/smoke-results.json --user 1000:1000 -e HOME=/tmp

echo "✅ $IMAGE passed the smoke test"
