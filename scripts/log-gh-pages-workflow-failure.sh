#!/usr/bin/env bash
# Record a GitHub Actions workflow failure when sync-gh-pages.sh never completes.
#
# Appends a GBP-010 line to the local build-status log and, inside GitHub
# Actions, to the job summary ($GITHUB_STEP_SUMMARY). It does not commit,
# push, or write git config.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# shellcheck source=scripts/lib/gh-pages-build-log.sh
source "$ROOT/scripts/lib/gh-pages-build-log.sh"

TRIGGER="${GITHUB_EVENT_NAME:-workflow_dispatch}"
RUN_ID="${GITHUB_RUN_ID:-local}"
RUN_ATTEMPT="${GITHUB_RUN_ATTEMPT:-1}"
JOB_STATUS="${1:-failure}"
ERROR_MSG="${2:-GitHub Actions job did not complete sync-gh-pages.sh}"

gh_pages_build_log_set "trigger" "$TRIGGER"
gh_pages_build_log_set "workflow_run_id" "$RUN_ID"
gh_pages_build_log_set "workflow_attempt" "$RUN_ATTEMPT"
gh_pages_build_log_set "job_status" "$JOB_STATUS"
gh_pages_build_log_set "deploy_method" "gh-pages-branch-docs"

MAIN_SHA="unknown"
if git rev-parse "origin/main" >/dev/null 2>&1; then
  MAIN_SHA="$(git rev-parse "origin/main" | cut -c1-7)"
fi
gh_pages_build_log_set "main" "$MAIN_SHA"

if [[ -n "$RUN_ID" && "$RUN_ID" != "local" && -f "$GBP_BUILD_LOG_FILE" ]]; then
  if grep -q "workflow_run_id=${RUN_ID}" "$GBP_BUILD_LOG_FILE" 2>/dev/null; then
    echo "Build status already logged for workflow run ${RUN_ID}; skipping duplicate."
    exit 0
  fi
fi

LINE="$(gh_pages_build_log_append "failure" "$GBP_CODE_WORKFLOW_FAILED" "$GBP_DEBUG_FAIL_WORKFLOW" "$ERROR_MSG")"
echo "$LINE"
gh_pages_step_summary "gh-pages deploy failed (${GBP_CODE_WORKFLOW_FAILED})" "$LINE"
