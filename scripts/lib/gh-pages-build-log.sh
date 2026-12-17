#!/usr/bin/env bash
# Shared build-status logging for gh-pages branch deploys.
#
# Logs are local-only and append-only. They default to
#   "$(git rev-parse --git-common-dir)/gh-pages-logs/"
# (normally .git/gh-pages-logs/), which no branch checkout can overwrite or
# delete. sync-gh-pages.sh checks out gh-pages in the same working tree, so a
# path inside the worktree would be clobbered on every sync.
#
# Overrides:
#   GBP_LOG_DIR          directory for both logs
#   GBP_BUILD_LOG_FILE   build-status log path
#   COMMIT_DEPLOY_LOGS=1 opt in to committing a copy of the logs (see
#                        gh_pages_logs_commit); off by default.
#
# This file never writes git config. Bot identity is applied per command, and
# only inside GitHub Actions (see gbp_git_commit).

# Outcome codes (code= field)
export GBP_CODE_SUCCESS="GBP-000"
export GBP_CODE_FETCH_FAILED="GBP-001"
export GBP_CODE_CHECKOUT_BLOCKED="GBP-002"
export GBP_CODE_PUSH_REJECTED="GBP-003"
export GBP_CODE_ARCHIVE_FAILED="GBP-004"
export GBP_CODE_COMMIT_FAILED="GBP-005"
export GBP_CODE_VERIFY_FAILED="GBP-006"
export GBP_CODE_SITE_UNREACHABLE="GBP-007"
export GBP_CODE_ASSET_INVALID="GBP-008"
export GBP_CODE_SCRIPT_ERROR="GBP-009"
export GBP_CODE_WORKFLOW_FAILED="GBP-010"

# Debug codes (debug= field, comma-separated)
export GBP_DEBUG_SYNC_UP_TO_DATE="GBP-SYNC-001"
export GBP_DEBUG_SYNC_PUSHED="GBP-SYNC-002"
export GBP_DEBUG_SYNC_FETCH_PARTIAL="GBP-SYNC-003"
export GBP_DEBUG_VERIFY_INDEX="GBP-VERIFY-001"
export GBP_DEBUG_VERIFY_APP_JS="GBP-VERIFY-002"
export GBP_DEBUG_VERIFY_HORSE_SPRITES="GBP-VERIFY-003"
export GBP_DEBUG_VERIFY_CACHE_BUST="GBP-VERIFY-004"
export GBP_DEBUG_VERIFY_NO_MERGE_MARKERS="GBP-VERIFY-005"
export GBP_DEBUG_VERIFY_CSS="GBP-VERIFY-006"
export GBP_DEBUG_FAIL_PUSH_NFF="GBP-FAIL-PUSH-001"
export GBP_DEBUG_FAIL_TRAP="GBP-FAIL-TRAP-001"
export GBP_DEBUG_FAIL_WORKFLOW="GBP-FAIL-WF-001"
export GBP_DEBUG_FAIL_VERIFY="GBP-FAIL-VERIFY-001"

# Absolute default log directory: inside the git dir when we are in a
# repository (worktrees share the common dir), otherwise under $TMPDIR.
gh_pages_default_log_dir() {
  local git_dir
  if git_dir="$(git rev-parse --git-common-dir 2>/dev/null)" && [[ -n "$git_dir" ]]; then
    (cd "$git_dir" && printf '%s/gh-pages-logs\n' "$(pwd)")
  else
    printf '%s/degen-llms-gh-pages-logs\n' "${TMPDIR:-/tmp}"
  fi
}

GBP_LOG_DIR="${GBP_LOG_DIR:-$(gh_pages_default_log_dir)}"
GBP_BUILD_LOG_FILE="${GBP_BUILD_LOG_FILE:-$GBP_LOG_DIR/gh-pages-build-status.log}"
GBP_BUILD_LOG_CONTEXT=()

gh_pages_build_log_set() {
  local key="$1"
  local value="$2"
  GBP_BUILD_LOG_CONTEXT+=("${key}=${value}")
}

gh_pages_build_log_append() {
  local outcome="$1"
  local code="$2"
  local debug="${3:-}"
  local error_msg="${4:-}"

  mkdir -p "$(dirname "$GBP_BUILD_LOG_FILE")"
  touch "$GBP_BUILD_LOG_FILE"

  local timestamp
  timestamp="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

  local parts=("timestamp=${timestamp}" "outcome=${outcome}" "code=${code}")
  if [[ -n "$debug" ]]; then
    parts+=("debug=${debug}")
  fi
  if [[ -n "$error_msg" ]]; then
    local escaped="${error_msg//\"/\"\"}"
    parts+=("error=\"${escaped}\"")
  fi
  if ((${#GBP_BUILD_LOG_CONTEXT[@]})); then
    parts+=("${GBP_BUILD_LOG_CONTEXT[@]}")
  fi

  local line=""
  local item
  for item in "${parts[@]}"; do
    if [[ -z "$line" ]]; then
      line="$item"
    else
      line="${line} | ${item}"
    fi
  done

  echo "$line" >> "$GBP_BUILD_LOG_FILE"
  echo "$line"
}

# Append a markdown block to the GitHub Actions job summary, if there is one.
# Usage: gh_pages_step_summary "Heading" "line" ["line" ...]
gh_pages_step_summary() {
  [[ -n "${GITHUB_STEP_SUMMARY:-}" ]] || return 0
  local heading="$1"
  shift
  {
    echo "### ${heading}"
    echo
    echo '```'
    printf '%s\n' "$@"
    echo '```'
  } >> "$GITHUB_STEP_SUMMARY"
}

# git commit with the github-actions[bot] identity applied per command inside
# GitHub Actions (where no identity is configured). Locally the user's own
# identity is used. GIT_USER_NAME / GIT_USER_EMAIL override both cases.
# Never writes git config.
gbp_git_commit() {
  local id_args=()
  local name="${GIT_USER_NAME:-}"
  local email="${GIT_USER_EMAIL:-}"
  if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
    name="${name:-github-actions[bot]}"
    email="${email:-41898282+github-actions[bot]@users.noreply.github.com}"
  fi
  [[ -n "$name" ]] && id_args+=(-c "user.name=${name}")
  [[ -n "$email" ]] && id_args+=(-c "user.email=${email}")
  # ${arr[@]+...} keeps bash 3.2 (macOS) happy under set -u with an empty array.
  git ${id_args[@]+"${id_args[@]}"} commit "$@"
}

# Opt-in only (COMMIT_DEPLOY_LOGS=1): copy the given log files into logs/ in
# the working tree, force-add them (logs/*.log is gitignored), commit, and push
# to the given branch. Without the opt-in this is a no-op that returns 0, so
# deploys never create commits on main.
# Usage: gh_pages_logs_commit <branch> <log file> [<log file> ...]
gh_pages_logs_commit() {
  local branch="$1"
  shift
  if [[ "${COMMIT_DEPLOY_LOGS:-0}" != "1" ]]; then
    echo "Deploy logs kept local in ${GBP_LOG_DIR} (set COMMIT_DEPLOY_LOGS=1 to commit a copy)."
    return 0
  fi
  local root
  root="$(git rev-parse --show-toplevel)"
  mkdir -p "$root/logs"
  local file dest added=()
  for file in "$@"; do
    [[ -f "$file" ]] || continue
    dest="$root/logs/$(basename "$file")"
    if [[ "$(cd "$(dirname "$file")" && pwd)/$(basename "$file")" != "$dest" ]]; then
      cp "$file" "$dest"
    fi
    added+=("logs/$(basename "$file")")
  done
  ((${#added[@]})) || return 0
  (cd "$root" && git add -f -- "${added[@]}")
  if (cd "$root" && git diff --cached --quiet -- "${added[@]}"); then
    echo "Log files unchanged (already recorded)."
    return 0
  fi
  local timestamp
  timestamp="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  (cd "$root" && gbp_git_commit -m "Log gh-pages sync and build status ($timestamp)" -- "${added[@]}")
  if [[ "${COMMIT_DEPLOY_LOGS_PUSH:-1}" == "1" ]]; then
    (cd "$root" && git push origin "$branch")
  fi
}
