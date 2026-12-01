#!/bin/sh
# Anchore supply-chain checks, shared by GitHub Actions and GitLab CI:
#   Syft  - SBOM (syft-json, CycloneDX, SPDX)
#   Grype - vulnerability scan of the SBOM
#   Grant - license policy check (.grant.yaml) of the npm packages we ship
#
# Usage:
#   scripts/anchore-scan.sh install               # download pinned, checksum-verified tools
#   scripts/anchore-scan.sh sbom     <source>     # full SBOM of an image/dir
#   scripts/anchore-scan.sh vulns    <sbom-file>  # Grype; fails per GRYPE_FAIL_ON
#   scripts/anchore-scan.sh licenses <source>     # Grant on npm packages; fails on violations
#   scripts/anchore-scan.sh all      <source>     # install + sbom + vulns + licenses
#
# <source> is anything Syft accepts, e.g. an image name (from the local Docker
# daemon), registry:<image> (pulled directly, no Docker needed) or dir:<path>.
#
# Environment:
#   ANCHORE_BIN        where tools are installed      (default: .anchore/bin)
#   ANCHORE_OUT        where reports are written      (default: anchore-results)
#   GRYPE_FAIL_ON      fail at/above this severity: negligible|low|medium|high|critical,
#                      or "none" to report only        (default: critical)
#   GRYPE_ONLY_FIXED   only fail on vulns with a fix  (default: true)
#   GRANT_CONFIG       license policy                 (default: .grant.yaml)
#   GRANT_DRY_RUN      "true" = report violations without failing (default: false)
#   Registry auth for registry:<image> sources: SYFT_REGISTRY_AUTH_AUTHORITY,
#   SYFT_REGISTRY_AUTH_USERNAME, SYFT_REGISTRY_AUTH_PASSWORD (read by Syft).
#
# POSIX sh: runs on Alpine/busybox (GitLab) and Ubuntu (GitHub runners).
set -eu

# --- pinned tool versions and release-asset SHA-256s (linux) -----------------
# Bump together: version + both checksums from the release's *_checksums.txt.
SYFT_VERSION=1.57.2
SYFT_SHA256_amd64=ad92bd3ec1b94a3df01d4d0aec199afa9c42b72e86da436ff5f837914d32706b
SYFT_SHA256_arm64=8efe605309c98798e1ee0cffdcf8c05ca26819b4cd44c0b03650f1e963e9bdb6
GRYPE_VERSION=0.122.1
GRYPE_SHA256_amd64=f1ba7e2917ee1395618de20a98da0aa7c0fb1788927797651047c50502a37538
GRYPE_SHA256_arm64=819e5be3d9516432fedb7b6b56df7306c3a16607606dfc05826eefbb00e471da
GRANT_VERSION=0.8.0
GRANT_SHA256_amd64=d0e545dd4ce42566c1a0fc97c355777a4ad0375f67508359ade40d1d80a11074
GRANT_SHA256_arm64=be8f254217797aeedbc2211fbf9f6160b3f871891a511b2fddb1b2326fed44d6
# ------------------------------------------------------------------------------

ANCHORE_BIN="${ANCHORE_BIN:-.anchore/bin}"
ANCHORE_OUT="${ANCHORE_OUT:-anchore-results}"
GRYPE_FAIL_ON="${GRYPE_FAIL_ON:-critical}"
GRYPE_ONLY_FIXED="${GRYPE_ONLY_FIXED:-true}"
GRANT_CONFIG="${GRANT_CONFIG:-.grant.yaml}"
GRANT_DRY_RUN="${GRANT_DRY_RUN:-false}"
export GRYPE_CHECK_FOR_APP_UPDATE=false SYFT_CHECK_FOR_APP_UPDATE=false

log() { printf '%s\n' "$*" >&2; }
die() { log "❌ anchore-scan: $*"; exit 2; }

arch() {
  case "$(uname -m)" in
    x86_64 | amd64) echo amd64 ;;
    aarch64 | arm64) echo arm64 ;;
    *) die "unsupported architecture $(uname -m)" ;;
  esac
}

fetch() { # url dest
  if command -v curl >/dev/null 2>&1; then curl -fsSL --retry 3 -o "$2" "$1"
  elif command -v wget >/dev/null 2>&1; then wget -q -O "$2" "$1"
  else die "need curl or wget"; fi
}

install_tool() { # name version sha256
  name="$1"; ver="$2"; want="$3"
  if [ -x "$ANCHORE_BIN/$name" ] && "$ANCHORE_BIN/$name" version 2>/dev/null | grep -q "$ver"; then
    return 0
  fi
  tarball="${name}_${ver}_linux_$(arch).tar.gz"
  tmp="$(mktemp -d)"
  fetch "https://github.com/anchore/$name/releases/download/v$ver/$tarball" "$tmp/$tarball"
  got="$(sha256sum "$tmp/$tarball" | cut -d' ' -f1)"
  [ "$got" = "$want" ] || { rm -rf "$tmp"; die "$tarball checksum mismatch (got $got, want $want)"; }
  tar -xzf "$tmp/$tarball" -C "$tmp" "$name"
  mkdir -p "$ANCHORE_BIN"
  mv "$tmp/$name" "$ANCHORE_BIN/$name"
  chmod +x "$ANCHORE_BIN/$name"
  rm -rf "$tmp"
  log "✔ $name $ver (sha256 verified)"
}

cmd_install() {
  a="$(arch)"
  eval "s1=\$SYFT_SHA256_$a s2=\$GRYPE_SHA256_$a s3=\$GRANT_SHA256_$a"
  install_tool syft "$SYFT_VERSION" "$s1"
  install_tool grype "$GRYPE_VERSION" "$s2"
  install_tool grant "$GRANT_VERSION" "$s3"
}

cmd_sbom() { # source
  mkdir -p "$ANCHORE_OUT"
  log "📦 Syft SBOM of $1"
  "$ANCHORE_BIN/syft" scan "$1" -q \
    -o "syft-json=$ANCHORE_OUT/sbom.syft.json" \
    -o "cyclonedx-json=$ANCHORE_OUT/sbom.cyclonedx.json" \
    -o "spdx-json=$ANCHORE_OUT/sbom.spdx.json"
  log "   wrote $ANCHORE_OUT/sbom.{syft,cyclonedx,spdx}.json"
}

cmd_vulns() { # sbom-file
  mkdir -p "$ANCHORE_OUT"
  # 1. Full report: every match, including OS packages with no fix. Never fails.
  log "🛡  Grype: all matches (report only)"
  "$ANCHORE_BIN/grype" "sbom:$1" -q -o table -o "json=$ANCHORE_OUT/grype-results.json"
  # 2. Gate: actionable findings only (fixable, unless GRYPE_ONLY_FIXED=false).
  #    Its SARIF is what goes to code scanning, so alerts are things you can fix.
  set -- "sbom:$1" -q -o "sarif=$ANCHORE_OUT/grype-results.sarif"
  [ "$GRYPE_ONLY_FIXED" = true ] && set -- "$@" --only-fixed
  [ "$GRYPE_FAIL_ON" != none ] && set -- "$@" --fail-on "$GRYPE_FAIL_ON"
  log "🛡  Grype gate (fail-on: $GRYPE_FAIL_ON, only-fixed: $GRYPE_ONLY_FIXED)"
  "$ANCHORE_BIN/grype" "$@" || { log "❌ Grype: $GRYPE_FAIL_ON-or-higher vulnerabilities with a fix (see grype-results.sarif)"; return 1; }
  log "✔ Grype gate passed"
}

cmd_licenses() { # source
  mkdir -p "$ANCHORE_OUT"
  [ -f "$GRANT_CONFIG" ] || die "license policy $GRANT_CONFIG not found"
  # Only the npm packages we add. The OS packages come from the distroless
  # base image (glibc, libstdc++, ...) and are licensed upstream.
  log "📜 Grant license check of npm packages in $1 (policy: $GRANT_CONFIG)"
  # Name the installed-package cataloger explicitly: --select-catalogers only
  # narrows the per-source defaults (dir: sources would get the lockfile
  # cataloger, which ignores node_modules).
  "$ANCHORE_BIN/syft" scan "$1" -q --override-default-catalogers javascript-package-cataloger \
    -o "syft-json=$ANCHORE_OUT/sbom.npm.syft.json"
  set -- check "$ANCHORE_OUT/sbom.npm.syft.json" -c "$GRANT_CONFIG" -f "$ANCHORE_OUT/grant-results.json"
  [ "$GRANT_DRY_RUN" = true ] && set -- "$@" --dry-run
  "$ANCHORE_BIN/grant" "$@"
}

cmd_all() { # source: run every check, then fail if any failed
  cmd_install
  cmd_sbom "$1"
  rc=0
  cmd_vulns "$ANCHORE_OUT/sbom.syft.json" || rc=1
  cmd_licenses "$1" || rc=1
  [ "$rc" -eq 0 ] && log "✅ Grype and Grant passed" || log "❌ Grype and/or Grant reported failures (see above)"
  return "$rc"
}

sub="${1:-}"; [ $# -gt 0 ] && shift
case "$sub" in
  install) cmd_install ;;
  sbom) cmd_sbom "${1:?source required}" ;;
  vulns) cmd_vulns "${1:?sbom file required}" ;;
  licenses) cmd_licenses "${1:?source required}" ;;
  all) cmd_all "${1:?source required}" ;;
  *) sed -n '2,26p' "$0" | sed 's/^# \{0,1\}//'; exit 64 ;;
esac
