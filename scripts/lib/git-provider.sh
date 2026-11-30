#!/usr/bin/env bash
# Git provider detection for GRAPES Hub.
#
# Source this file from other scripts to get provider-neutral repository
# metadata, whether you are running in GitHub Actions, GitLab CI or locally:
#
#   . "$(dirname "${BASH_SOURCE[0]}")/lib/git-provider.sh"
#   echo "$GIT_PROVIDER $REPO_SLUG $REPO_URL"
#
# Exported variables
#   GIT_PROVIDER   github | gitlab | unknown
#   GIT_HOST       e.g. github.com, gitlab.com, gitlab.example.com
#   REPO_SLUG      namespace/project  (GitLab subgroups are preserved)
#   REPO_URL       https://<host>/<slug>
#   ISSUES_URL     provider-specific issue tracker URL
#   WIKI_GIT_URL   clone URL of the project wiki repository
#   COMMIT_SHA     commit being built (or HEAD locally)
#
# Everything can be overridden by exporting the variable beforehand. This is
# the escape hatch for self-hosted instances whose hostname does not contain
# "github" or "gitlab": set GIT_PROVIDER (and optionally GIT_HOST/REPO_SLUG).

# Parse a git remote URL into _GP_HOST and _GP_PATH.
# Handles https://, ssh:// and scp-style (git@host:path) remotes and strips
# embedded credentials and ports.
_gp_parse_remote() {
    local url="${1%.git}" rest authority
    _GP_HOST=""
    _GP_PATH=""
    case "$url" in
        *://*)
            rest="${url#*://}"
            authority="${rest%%/*}"
            _GP_PATH="${rest#*/}"
            _GP_HOST="${authority##*@}"
            ;;
        *@*:*)
            rest="${url#*@}"
            _GP_HOST="${rest%%:*}"
            _GP_PATH="${rest#*:}"
            ;;
        *)
            return 1
            ;;
    esac
    _GP_HOST="${_GP_HOST%%:*}"
    _GP_PATH="${_GP_PATH#/}"
}

_gp_detect() {
    local remote_url=""
    _GP_HOST=""
    _GP_PATH=""

    if git rev-parse --git-dir >/dev/null 2>&1; then
        remote_url="$(git remote get-url origin 2>/dev/null || true)"
        if [ -n "$remote_url" ]; then
            _gp_parse_remote "$remote_url" || true
        fi
    fi

    # --- provider -----------------------------------------------------------
    if [ -z "${GIT_PROVIDER:-}" ]; then
        if [ "${GITHUB_ACTIONS:-}" = "true" ]; then
            GIT_PROVIDER="github"
        elif [ "${GITLAB_CI:-}" = "true" ]; then
            GIT_PROVIDER="gitlab"
        else
            case "$_GP_HOST" in
                *github*) GIT_PROVIDER="github" ;;
                *gitlab*) GIT_PROVIDER="gitlab" ;;
                *)        GIT_PROVIDER="unknown" ;;
            esac
        fi
    fi

    # --- host ---------------------------------------------------------------
    if [ -z "${GIT_HOST:-}" ]; then
        if [ "$GIT_PROVIDER" = "github" ] && [ -n "${GITHUB_SERVER_URL:-}" ]; then
            GIT_HOST="${GITHUB_SERVER_URL#*://}"
        elif [ "$GIT_PROVIDER" = "gitlab" ] && [ -n "${CI_SERVER_HOST:-}" ]; then
            GIT_HOST="$CI_SERVER_HOST"
        elif [ -n "$_GP_HOST" ]; then
            GIT_HOST="$_GP_HOST"
        elif [ "$GIT_PROVIDER" = "gitlab" ]; then
            GIT_HOST="gitlab.com"
        else
            GIT_HOST="github.com"
        fi
    fi

    # --- slug ---------------------------------------------------------------
    if [ -z "${REPO_SLUG:-}" ]; then
        if [ "$GIT_PROVIDER" = "github" ] && [ -n "${GITHUB_REPOSITORY:-}" ]; then
            REPO_SLUG="$GITHUB_REPOSITORY"
        elif [ "$GIT_PROVIDER" = "gitlab" ] && [ -n "${CI_PROJECT_PATH:-}" ]; then
            REPO_SLUG="$CI_PROJECT_PATH"
        else
            REPO_SLUG="$_GP_PATH"
        fi
    fi

    REPO_URL="${REPO_URL:-}"
    if [ -z "$REPO_URL" ] && [ -n "$REPO_SLUG" ]; then
        REPO_URL="https://${GIT_HOST}/${REPO_SLUG}"
    fi

    case "$GIT_PROVIDER" in
        gitlab) ISSUES_URL="${ISSUES_URL:-${REPO_URL}/-/issues}" ;;
        *)      ISSUES_URL="${ISSUES_URL:-${REPO_URL}/issues}" ;;
    esac

    WIKI_GIT_URL="${WIKI_GIT_URL:-${REPO_URL}.wiki.git}"

    COMMIT_SHA="${COMMIT_SHA:-${GITHUB_SHA:-${CI_COMMIT_SHA:-$(git rev-parse HEAD 2>/dev/null || echo manual)}}}"

    export GIT_PROVIDER GIT_HOST REPO_SLUG REPO_URL ISSUES_URL WIKI_GIT_URL COMMIT_SHA
    unset _GP_HOST _GP_PATH
}

# Print the URL with an access token embedded, using the username each
# provider expects for token authentication. Prints the URL unchanged when
# no token is supplied. Never log the result.
#   git_provider_auth_url <url> [token]
git_provider_auth_url() {
    local url="$1" token="${2:-}" user
    if [ -z "$token" ]; then
        printf '%s' "$url"
        return 0
    fi
    case "$GIT_PROVIDER" in
        gitlab) user="oauth2" ;;
        *)      user="x-access-token" ;;
    esac
    printf '%s' "${url/https:\/\//https://${user}:${token}@}"
}

_gp_detect
