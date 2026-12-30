# scripts/

Run everything from the repository root. **CI** marks what the Checks workflow (`.github/workflows/checks.yml`) runs on every push to `main` and every pull request.

## Tests and smokes

| Script | What it checks | CI |
|--------|----------------|----|
| `python3 -m pytest -q` (not a script) | The Python CLI, engines, saves, and Python/JavaScript parity (`tests/`) on 3.11 to 3.13 | CI |
| `ruff check .` (not a script) | Lint, with rules and excludes in `pyproject.toml` | CI |
| `validate-docs-imports.mjs` | Every `docs/` ES module import resolves, and `Math.random` appears only where it is cosmetic | CI |
| `check-rooms.mjs` | Every room of the resort walk can be played: doors, people and furniture are reachable on foot, and everything a room names exists. Pass map ids to check only those rooms | CI |
| `smoke-test-*.mjs` | Node checks of game logic, world data, overlays and layout rules, one file per area | CI (glob) |
| `smoke-test-odds.mjs`, `smoke-test-venue-odds.mjs` | Each odds report against the engine it describes, with one module per game in `odds-checks/` | CI (glob) |
| `test-*-regressions.mjs` | Node regressions: tables, economy, money screens, the hotel stay, markets, arcade and slots, runtime cost, secure random | CI (glob) |
| `smoke-test-web.py` | Playwright: opens every casino screen and boots the resort walk (`--terminal-only` or `--rpg-only` for one of them) | CI |
| `test-terminal-browser-regressions.py` | Playwright: real wagers in the casino, and keys that stay inside their own screen | CI |
| `test-web-interaction-gaps.py` | Playwright: launch parameters, deep links, keys, guide, credits, 404 pages | CI |
| `test-rpg-browser-regressions.py` | Playwright: the walk's title, clock, wardrobe, guest perks, House of Blues, Strip Drive, title cards, overheard chatter, photo mode and leaving. Runs on the flat map, with a 3D section for photo mode; `--webgl` uses the 3D view throughout | CI |
| `test-resort-browser-regressions.py` | Playwright: hotel, cashier, stats, guide and Strip screens, including small screens | CI |
| `test-markets-ui.py` | Playwright: the lottery counter and trading floor, by mouse, keyboard and touch | CI |
| `test-sports-ui.py` | Playwright: the sports book, prediction markets and fight night | CI |
| `test-sound-places.py` | Playwright: listens to every place on an offline audio clock, then goes in and out of rooms and screens. Nothing carries over, and only the beach sounds like waves (`--listen` or `--pages` for one half) | CI |
| `smoke-test-site-bundle.py` | Builds the esbuild bundles into a temporary copy and boots both pages from them | CI |
| `smoke-test-packages.py` | Builds wheels from `pyproject.toml` and `mandalay-bay.toml` and imports them outside the checkout (needs `build` and `setuptools>=77`) | CI |
| `audit-site.py` | A long audit of the whole site: every page, link, casino screen, phone panel and room (`--stage` for bundles, `--base-url` for the live site) | manual |
| `perf-runtime-check.py` | Prints a JSON report of what the status bar, phone, people, ticker and saves cost in Chromium | manual |
| `smoke_test_helpers.py` | Static-server helpers imported by the browser scripts | |

The Playwright scripts serve `docs/` themselves on a free local port. They need `pip install playwright` and `python -m playwright install chromium`. Some script names keep the older words "terminal" (the casino) and "rpg" (the resort walk).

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
| `_author_maps.py` | The walk's floor plans and people: `docs/rpg/js/data/maps/*.json`, `npcs.json`. Furniture is not here; it is written by hand in `docs/rpg/js/world3d/rooms/` (see `dev-notes/design/room-dressing-guide.md`) |
| `_author_dialogue.py` | Merges its dialogue nodes into `docs/rpg/js/data/dialogues.json` (idempotent and deterministic; nodes it defines are overwritten on every run, so change them here) |
| `_author_market_scenarios.py` | Sports slates and prediction questions, in both `docs/data/` and `mandalay_bay/data/` |
| `export_slots_catalog.mjs` | `mandalay_bay/data/slots_catalog.json` from `docs/js/slots.js` (overwrites in place; `--check` exits 1 without writing if the JSON is stale) |
| `refresh_pr_graph_data.py` | `docs/assets/pr-graph/pr-data.json` for the Development Graph page (gh CLI, or the public REST API) |

## Art and vendored code

| Script | Purpose |
|--------|---------|
| `capture-venue-art.cjs` | Takes the stills in `docs/assets/venues/` from the 3D rooms, using the camera positions in `venue-shots.json`. Needs a local server and the Playwright npm package |
| `capture-venue-sets.cjs` | Takes the close-up scenes and cut-outs in `docs/assets/venues/sets/`: bars, dining rooms, the pool deck, the club and the reef. The scenes are built in `venue-sets.js`. Same needs as above |
| `capture-table-stills.cjs` | Takes the plates, glasses and bottles in `docs/assets/venues/table/`, on a clear ground. The models are in `table/`. Same needs as above |
| `capture-share-images.cjs` | Makes the link preview pictures and app icons in `docs/assets/social/`. Same needs as above |
| `capture-city-stills.cjs` | Takes the stills of the balcony and of the limousine's stops from the city's pictures. Needs Playwright |
| `build-vegas-skyline.py` | Buildings, roads and standpoints of Las Vegas from open map data: writes `docs/js/gfx/vegas/data.js` |
| `skyline/` | Models Las Vegas and ray-traces the views in `docs/assets/skyline/`. Run by hand; see its README |
| `realism/` | Models and lights the walk's rooms, things and people in Blender and writes `docs/assets/world/` and `docs/assets/people/`. Run by hand; see its README |
| `vendor/build-three.sh` | Rebuilds `docs/vendor/three.bundle.js` from the pinned three.js release and the exports listed in `vendor/three-entry.js` |

## Local tooling

| Script | Purpose |
|--------|---------|
| `dev-stamp-docs.sh` | Stamps the working `docs/` in place like a deploy does (import map + asset sha). Leaves `docs/` modified; undo with `git checkout -- docs` |
| `rpg-screenshot.py`, `rpg-art-shots.py`, `rpg-art-walkthrough.py` | Playwright captures of the resort walk for art review (`rpg-screenshot.py` writes `/tmp/rpg-shots`; `rpg-art-shots.py TAG [OUT]`; `rpg-art-walkthrough.py [OUT.webm]`, default in the system temp dir) |
