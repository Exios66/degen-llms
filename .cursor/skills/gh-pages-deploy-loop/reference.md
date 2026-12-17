# GitHub Pages deploy loop — reference

## Live site

- **URL:** https://exios66.github.io/degen-llms/
- **Source:** `gh-pages` branch, `/docs` folder
- **Content origin:** `main/docs/` (runtime files only; top-level guide `.md`/`.qmd` sources are pruned)

## Workflow triggers

| Event | Status | `trigger` in logs |
|-------|--------|-------------------|
| `scripts/deploy-gh-pages.sh` / skill wrapper | **Active** | `manual_run` |
| `workflow_dispatch` | **Active** (optional) | `workflow_dispatch` |
| `schedule` | **Removed** | `schedule` (historical log lines only) |
| `push` | **Removed** | `push` (historical log lines only) |

## Manual commands

```bash
# Preferred
bash scripts/deploy-gh-pages.sh

# Skill wrapper (same thing)
bash .cursor/skills/gh-pages-deploy-loop/scripts/run-manual.sh

# Actions UI alternative
gh workflow run deploy-gh-pages.yml
```

## Logs

Local-only, in `$(git rev-parse --git-common-dir)/gh-pages-logs/` (normally `.git/gh-pages-logs/`), so the `gh-pages` checkout cannot clobber them. Override with `GBP_LOG_DIR`. Nothing is committed unless `COMMIT_DEPLOY_LOGS=1`.

## Outcome codes (summary)

| Code | Meaning |
|------|---------|
| `GBP-000` | Success |
| `GBP-002` | Dirty working tree |
| `GBP-003` | Push rejected |
| `GBP-006`–`007` | Live verification failed |
| `GBP-010` | Actions job failed before the sync finished |

See [`dev-notes/deploy-logs.md`](../../../dev-notes/deploy-logs.md) for the full table.

## Verify without syncing

```bash
bash scripts/verify-gh-pages-live.sh
```

## Pages settings (one-time)

Repository **Settings → Pages → Deploy from branch → `gh-pages` → `/docs`**.
