#!/usr/bin/env bash
# Publish docs/ from main to the gh-pages branch (GitHub Pages).
# Usage: bash scripts/deploy-gh-pages.sh [source-branch]
# Delegates to scripts/sync-gh-pages.sh; logs trigger=manual_run.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SOURCE_BRANCH="${1:-main}"
export SOURCE_BRANCH
export SYNC_TRIGGER="${SYNC_TRIGGER:-manual_run}"
exec bash "$ROOT/scripts/sync-gh-pages.sh"
