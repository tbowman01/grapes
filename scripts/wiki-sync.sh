#!/usr/bin/env bash
# Wiki Sync Script for GRAPES Hub
#
# Synchronizes documentation from docs/ to the project wiki on GitHub or GitLab.
# The provider is auto-detected (see scripts/lib/git-provider.sh).
#
# Usage: bash scripts/wiki-sync.sh
#
# Environment:
#   GIT_PUSH_TOKEN   Token with write access to the wiki. Falls back to
#                    GITHUB_TOKEN, then GITLAB_TOKEN. Not needed if your git
#                    credentials already allow pushing (e.g. SSH or helper).
#   DOCS_SITE_URL    Published docs site, used in sidebar/footer links.
#   GIT_PROVIDER, GIT_HOST, REPO_SLUG   Override auto-detection.

set -euo pipefail

# Always operate from the repository root so relative paths are stable.
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# shellcheck source=scripts/lib/git-provider.sh
. "$REPO_ROOT/scripts/lib/git-provider.sh"

# Configuration
WIKI_DIR="$REPO_ROOT/.wiki"
WIKI_TOKEN="${GIT_PUSH_TOKEN:-${GITHUB_TOKEN:-${GITLAB_TOKEN:-}}}"
WIKI_URL="$(git_provider_auth_url "$WIKI_GIT_URL" "$WIKI_TOKEN")"

# Derive the published docs site if not supplied (GitHub/GitLab Pages layout).
if [ -z "${DOCS_SITE_URL:-}" ]; then
    _owner="${REPO_SLUG%%/*}"
    _project="${REPO_SLUG##*/}"
    case "$GIT_PROVIDER" in
        github) DOCS_SITE_URL="https://${_owner}.github.io/${_project}/" ;;
        gitlab) DOCS_SITE_URL="https://${_owner}.gitlab.io/${_project}/" ;;
        *)      DOCS_SITE_URL="$REPO_URL" ;;
    esac
fi

case "$GIT_PROVIDER" in
    gitlab) PROVIDER_LABEL="GitLab" ;;
    github) PROVIDER_LABEL="GitHub" ;;
    *)      PROVIDER_LABEL="Repository" ;;
esac

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Cleanup function
cleanup() {
    if [ -d "$WIKI_DIR" ]; then
        log_info "Cleaning up wiki directory..."
        rm -rf "$WIKI_DIR"
    fi
}

# Register cleanup on exit
trap cleanup EXIT

# Main sync function
sync_wiki() {
    log_info "Starting wiki sync..."

    # Check if wiki exists (never print $WIKI_URL: it may embed a token)
    if ! git ls-remote "$WIKI_URL" >/dev/null 2>&1; then
        log_error "Wiki repository not reachable: $WIKI_GIT_URL"
        log_info "Enable the Wiki in project settings, create its first page"
        log_info "(GitLab only creates the wiki repo after the first page), and"
        log_info "make sure GIT_PUSH_TOKEN has wiki write access."
        exit 1
    fi

    # Clone wiki repository
    log_info "Cloning wiki repository..."
    if ! git clone "$WIKI_URL" "$WIKI_DIR" 2>/dev/null; then
        log_error "Failed to clone wiki repository"
        exit 1
    fi

    cd "$WIKI_DIR"

    # Sync documentation files
    log_info "Syncing documentation files..."

    # Home page (from README.md)
    if [ -f "../README.md" ]; then
        cp "../README.md" "Home.md"
        log_info "Synced: Home.md (from README.md)"
    fi

    # Getting Started
    if [ -f "../docs/docs/getting-started/installation.md" ]; then
        cp "../docs/docs/getting-started/installation.md" "Installation.md"
        log_info "Synced: Installation.md"
    fi

    if [ -f "../docs/docs/getting-started/quick-start.md" ]; then
        cp "../docs/docs/getting-started/quick-start.md" "Quick-Start.md"
        log_info "Synced: Quick-Start.md"
    fi

    if [ -f "../docs/docs/getting-started/configuration.md" ]; then
        cp "../docs/docs/getting-started/configuration.md" "Configuration.md"
        log_info "Synced: Configuration.md"
    fi

    # Evaluation
    if [ -f "../docs/docs/evaluation/overview.md" ]; then
        cp "../docs/docs/evaluation/overview.md" "Evaluation.md"
        log_info "Synced: Evaluation.md"
    fi

    # Roadmap
    if [ -f "../docs/docs/roadmap.md" ]; then
        cp "../docs/docs/roadmap.md" "Roadmap.md"
        log_info "Synced: Roadmap.md"
    fi

    # Contributing
    if [ -f "../CONTRIBUTING.md" ]; then
        cp "../CONTRIBUTING.md" "Contributing.md"
        log_info "Synced: Contributing.md"
    fi

    # ADR Index
    if [ -f "../.adr/README.md" ]; then
        cp "../.adr/README.md" "Architecture-Decision-Records.md"
        log_info "Synced: Architecture-Decision-Records.md"
    fi

    # Create sidebar
    log_info "Creating wiki sidebar..."
    cat > "_Sidebar.md" <<EOF
## 🍇 GRAPES Hub

### Getting Started
- [Home](Home)
- [Installation](Installation)
- [Quick Start](Quick-Start)
- [Configuration](Configuration)

### Documentation
- [Evaluation](Evaluation)
- [Roadmap](Roadmap)

### Development
- [Contributing](Contributing)
- [Architecture Decision Records](Architecture-Decision-Records)

### Links
- [${PROVIDER_LABEL} Repository](${REPO_URL})
- [Documentation Site](${DOCS_SITE_URL})
- [Issues](${ISSUES_URL})
EOF

    log_info "Created: _Sidebar.md"

    # Create footer
    cat > "_Footer.md" <<EOF
---
**GRAPES Hub** | [Documentation](${DOCS_SITE_URL}) | [${PROVIDER_LABEL}](${REPO_URL})

*Last synced: $(date -u +"%Y-%m-%d %H:%M UTC")*
EOF

    log_info "Created: _Footer.md"

    # Check for changes
    if [ -z "$(git status --porcelain)" ]; then
        log_info "No changes to sync"
        cd "$REPO_ROOT"
        return 0
    fi

    # Commit and push changes
    log_info "Committing changes..."
    git config user.name "${GIT_AUTHOR_NAME:-grapes-hub[bot]}"
    git config user.email "${GIT_AUTHOR_EMAIL:-grapes-hub-bot@users.noreply.${GIT_HOST}}"

    git add .
    git commit -m "docs: sync from main repository

Synced documentation from main repository
- Updated: $(date -u +"%Y-%m-%d %H:%M UTC")
- Source: ${COMMIT_SHA}
"

    log_info "Pushing to wiki..."
    # Push whatever the wiki's default branch is (master or main).
    if git push origin HEAD; then
        log_info "Wiki sync completed successfully!"
    else
        log_error "Failed to push to wiki"
        exit 1
    fi

    cd "$REPO_ROOT"
}

# Main execution
main() {
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "📚 GRAPES Wiki Sync"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""

    sync_wiki

    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
}

main "$@"
