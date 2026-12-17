---
name: gh-pages-deploy-loop
description: >-
  Deploy or refresh the live GitHub Pages site (gh-pages branch) for The Mandalay
  Bay resort. Manual or optional Actions workflow_dispatch only — there is no
  push/schedule publish. Use when the user asks to deploy, publish, sync, or
  update GitHub Pages; mentions gh-pages, exios66.github.io/degen-llms, or wants
  the live casino/RPG site refreshed. Invoke via /gh-pages-deploy-loop.
disable-model-invocation: true
---

# GitHub Pages deploy loop

Keep **https://exios66.github.io/degen-llms/** in sync with `main/docs/`.

| Mode | How it runs | Log `trigger=` |
|------|-------------|----------------|
| **Manual** | `bash scripts/deploy-gh-pages.sh` (or this skill's wrapper) | `manual_run` |
| **Actions tab** | Optional `workflow_dispatch` of [`deploy-gh-pages.yml`](../../../.github/workflows/deploy-gh-pages.yml) | `workflow_dispatch` |

The deploy workflow has no push or schedule trigger. Do not document one as live.

## Manual deploy (agent)

1. Ensure `main` is checked out and the working tree is clean (sync aborts on dirty tree).
2. Run:

   ```bash
   bash .cursor/skills/gh-pages-deploy-loop/scripts/run-manual.sh
   # same as: bash scripts/deploy-gh-pages.sh
   ```

3. Read the last lines of the local logs (paths are printed at the end of the run):
   - `.git/gh-pages-logs/gh-pages-sync.log` — `status`, `changed`, SHAs
   - `.git/gh-pages-logs/gh-pages-build-status.log` — `outcome`, `code`, `debug`
4. Confirm `trigger=manual_run` in both logs.
5. Report: synced vs up-to-date, changed file count, build code, live URL.

## What sync does

- Full replace of `gh-pages` branch `docs/` from `origin/main`, minus the guide sources (top-level `docs/*.md` / `*.qmd`), which are not part of the game site
- Bundles entry points (esbuild) and stamps `__ASSET_SHA__`
- Commits and pushes `gh-pages` only when the tree differs
- Verifies live HTTP/content checks
- Appends outcome lines to the **local-only** logs in `.git/gh-pages-logs/` (inside Actions, also to the job summary)
- Never writes git config and never commits to `main`. `COMMIT_DEPLOY_LOGS=1` opts in to committing a copy of the logs; do not use it unless the user asks.

## Pre-flight

| Check | Why |
|-------|-----|
| Clean working tree | Script checks out `gh-pages` |
| Push access to `gh-pages` | The branch is updated |
| Pages source = branch `gh-pages` / `/docs` | Not “GitHub Actions” artifact deploy |

## Troubleshooting

| Problem | Action |
|---------|--------|
| Dirty tree | Commit or stash, re-run |
| `GBP-010` (Actions job failed) | Read the Actions run log and job summary; deploy locally instead |
| Site stale after sync | Wait 1–3 minutes; run `scripts/verify-gh-pages-live.sh` |

## Related

- [`reference.md`](reference.md) — triggers, codes, Pages settings
- [`scripts/deploy-gh-pages.sh`](../../../scripts/deploy-gh-pages.sh) — entry point
- [`scripts/sync-gh-pages.sh`](../../../scripts/sync-gh-pages.sh) — core sync
- [`dev-notes/deploy-logs.md`](../../../dev-notes/deploy-logs.md) — log format and codes
