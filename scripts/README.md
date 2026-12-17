# scripts/

Run everything from the repository root. **CI** marks what the Checks workflow (`.github/workflows/checks.yml`) runs on every push to `main` and every pull request.

## Tests and smokes

| Script | What it checks | CI |
|--------|----------------|----|
| `python3 -m pytest -q` (not a script) | Python CLI, engines, saves, and Python/JS parity (`tests/`) on 3.11–3.13 | CI |
| `ruff check .` (not a script) | Lint, rules and excludes in `pyproject.toml` | CI |
| `validate-docs-imports.mjs` | Every `docs/` ES module import resolves; flags non-cosmetic `Math.random` | CI |
| `smoke-test-*.mjs` | Node smokes for game logic, RPG world data, overlays, CSS contracts (one file per area) | CI (glob) |
| `test-*-regressions.mjs` | Node regression suites (tables, economy, markets, arcade/slots, runtime perf, CSPRNG helper) | CI (glob) |
| `smoke-test-web.py` | Playwright boot + walk of the web terminal and RPG | CI |
| `test-terminal-browser-regressions.py` | Playwright: real terminal wagers, keyboard isolation | CI |
| `test-web-interaction-gaps.py` | Playwright: launch params, deep links, keys, guide, credits, 404 pages | CI |
| `test-rpg-browser-regressions.py` | Playwright: RPG title disclaimer, wardrobe/Trainer Card, perks, rhythm game, exit confirm, HUD clock (needs the Phaser CDN) | CI |
| `smoke-test-site-bundle.py` | Builds the esbuild bundles into a temp copy and boots both pages from them | CI |
| `smoke-test-packages.py` | Builds wheels from `pyproject.toml` and `mandalay-bay.toml` and imports them outside the checkout (needs `build`, `setuptools>=77`) | CI |
| `audit-site.py` | Long full-site audit: every page, link, terminal view, phone and RPG room (`--stage` for bundles, `--base-url` for the live site) | manual |
| `perf-runtime-check.py` | Prints a JSON report of HUD, phone, ticker and save costs in Chromium | manual |
| `smoke_test_helpers.py` | Static-server helpers imported by the browser scripts | — |

The Playwright scripts serve `docs/` themselves on a free local port and need `pip install playwright` plus `python -m playwright install chromium`. The RPG loads Phaser from cdn.jsdelivr.net, so those pages need network access.

## Deploy and publish (manual)

| Script | Purpose |
|--------|---------|
| `deploy-gh-pages.sh` | **Entry point** for publishing the game: syncs `main/docs/` to the `gh-pages` branch (`trigger=manual_run`) |
| `sync-gh-pages.sh` | The sync itself: stage, prune guide sources, bundle, stamp, push `gh-pages`, verify. Logs go to `.git/gh-pages-logs/` (local-only; see `dev-notes/deploy-logs.md`) |
| `build-site-bundles.sh` | esbuild bundles for a staged docs tree (`npx esbuild`) |
| `generate-docs-importmap.py`, `stamp-docs-asset-sha.sh` | Cache-busting import map and `__ASSET_SHA__` stamping for a staged docs tree |
| `verify-gh-pages-live.sh` | HTTP/content checks against the live site |
| `log-gh-pages-workflow-failure.sh`, `lib/gh-pages-build-log.sh` | Build-status logging helpers (the workflow's failure step writes to the job summary) |
| `sync-github-wiki.sh` | Mirrors `wiki/` to the GitHub wiki |
| `publish_posit_degen_llms.py` | Renders and publishes the Quarto docs site to Posit Connect Cloud (allowlisted content id only; see `dev-notes/posit-publish.md`) |
| `build_mandalay_bay_package.sh` | Builds the `mandalay-bay` wheel + sdist into `dist/mandalay-bay/` |

None of these write git config. Inside GitHub Actions, commits use the `github-actions[bot]` identity per command; locally your own identity is used.

## Content authoring (run when changing the generated data)

The generators are deterministic: edit the generator, rerun it, and commit the regenerated files with it. CI reruns the `_author_*.py` scripts and `export_slots_catalog.mjs` and fails if the committed data differs.

| Script | Writes |
|--------|--------|
| `_author_maps.py` | `docs/rpg/js/data/maps/*.json`, `npcs.json` (deterministic; this script is the source for those files, so edit it and regenerate instead of hand-editing the JSON) |
| `_author_dialogue.py` | Merges its dialogue nodes into `docs/rpg/js/data/dialogues.json` (idempotent and deterministic; nodes it defines are overwritten on every run, so change them here) |
| `_author_market_scenarios.py` | Sports, prediction and trading catalogs in both `docs/data/` and `mandalay_bay/data/` |
| `export_slots_catalog.mjs` | `mandalay_bay/data/slots_catalog.json` from `docs/js/slots.js` (overwrites in place; `--check` exits 1 without writing if the JSON is stale) |
| `generate-horse-sprite-frames.mjs` | `docs/js/horse-sprite-frames.js` |
| `refresh_pr_graph_data.py` | `docs/assets/pr-graph/pr-data.json` for the Development Graph page (gh CLI, or the public REST API) |

## Local tooling

| Script | Purpose |
|--------|---------|
| `dev-stamp-docs.sh` | Stamps the working `docs/` in place like a deploy does (import map + asset sha). Leaves `docs/` modified; undo with `git checkout -- docs` |
| `rpg-screenshot.py`, `rpg-art-shots.py`, `rpg-art-walkthrough.py` | Playwright captures of the RPG for art review (`rpg-screenshot.py` writes `/tmp/rpg-shots`; `rpg-art-shots.py TAG [OUT]`; `rpg-art-walkthrough.py [OUT.webm]`, default in the system temp dir) |
