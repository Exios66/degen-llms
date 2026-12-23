---
name: update-docs-parity
description: >-
  Refresh The Mandalay Bay documentation across docs/, wiki/, Quarto, README,
  and agent skills to current product accuracy. Use when the user asks to update
  all documentation, fix stale docs/wiki references, bring docs into wiki parity,
  refresh Quarto guides, or invokes /update-docs-parity. Removes outdated deploy,
  branding, and feature claims; publishes wiki and Posit when requested.
disable-model-invocation: true
---

# Update docs / wiki parity (degen-llms)

Keep every documentation surface aligned with the **live product** and with each other.

Invoke via **`/update-docs-parity`**.

## Documentation surfaces (all required)

| Surface | Path / URL | Role |
|---------|------------|------|
| Repo guides | [`docs/*.md`](../../../docs/), [`docs/rpg/GDD.md`](../../../docs/rpg/GDD.md) | Quarto source + in-repo guides |
| Quarto site | [`_quarto.yml`](../../../_quarto.yml), `index.qmd`, `play.qmd`, `rpg.qmd` | Project docs site on Posit Connect Cloud |
| GitHub Wiki source | [`wiki/`](../../../wiki/) | PR-reviewed wiki pages |
| Live wiki | https://github.com/Exios66/degen-llms/wiki | Published via `/sync-github-wiki` |
| Root README, credits, changelog | [`README.md`](../../../README.md), [`CREDITS.md`](../../../CREDITS.md), [`CHANGELOG.md`](../../../CHANGELOG.md) | What the project is, floor catalog, licenses, history |
| Package READMEs / manifests | [`mandalay_bay/README.md`](../../../mandalay_bay/README.md), [`mandalay-bay.toml`](../../../mandalay-bay.toml), [`pyproject.toml`](../../../pyproject.toml) | PyPI / monorepo blurbs |
| Agent skills | [`.cursor/skills/`](../) | Deploy/publish truth (no stale automation claims) |
| Developer notes | [`dev-notes/`](../../../dev-notes/) (`posit-publish.md`, `deploy-logs.md`, `design/`, `audits/`), [`scripts/README.md`](../../../scripts/README.md) | Design, deploy and publish notes; not published |
| Site metadata | `docs/index.html` and `docs/rpg/index.html` meta tags, [`docs/site.webmanifest`](../../../docs/site.webmanifest) | Search results and link previews |

**Parity rule:** Every player/dev topic on the wiki must have a matching `docs/*.md` page (or an intentional pointer), and that page must be listed in `_quarto.yml` (`project.render` + navbar + sidebar). Wiki links use `[[Wiki-Title]]`; docs/Quarto use relative Markdown links.

Topic map and stale-phrase greps: [`reference.md`](reference.md).

## Canonical product facts (do not regress)

Use these unless code proves otherwise:

1. **Names:** the project is a **resort simulator** with three parts: **the casino** (`docs/index.html`), **the resort walk** (`docs/rpg/`) and **the Python CLI** (`mandalay_bay/`). Use those names in everything a reader sees. The casino and the walk share browser saves; the CLI keeps its own.
2. **Casino floor:** match [`mandalay_bay/activities/registry.py`](../../../mandalay_bay/activities/registry.py) `FLOOR_ORDER` / `ALL_ACTIVITIES`. Current: **eight floors, twelve activities**. Table Games (blackjack, Hold'em, roulette, craps), slots, lottery, sports book with prediction markets, Trading Floor, Arcade Alley, racing, and the Equestrian Arena (dressage, show jumping).
3. **Off the floor:** hotel (with the balcony), dining, bars, pool, shops, spa, MGM Rewards phone, Strip rides, and the venues with a rope: High Limit Salon, Foundation Room, the Velvet Ledger.
4. **The resort walk:** 33 rooms drawn live in 3D with three.js. Floor plans, people and quests are JSON in `docs/rpg/js/data/`; furniture is data in `docs/rpg/js/world3d/rooms/`; props and people are modelled in code in `docs/js/gfx/`. Without WebGL, `FlatView.js` draws a flat map. Table games open the casino's own screens.
5. **Art, type and libraries:** three.js is in `docs/vendor/`, the fonts (Marcellus, Figtree, Yellowtail) in `docs/assets/fonts/`. Nothing loads from a CDN. The casino's look is `docs/css/casino.css` plus `docs/css/screens/*.css`. Its pictures in `docs/assets/venues/` are stills of the 3D rooms. Odds cards and the odds room come from `docs/js/odds/`. When a dependency changes, update `CREDITS.md` from the license file itself.
6. **GitHub Pages:** Source = **Deploy from branch → `gh-pages` → `/docs`**. There is no push/schedule deploy. Publish with `bash scripts/deploy-gh-pages.sh` ([`gh-pages-deploy-loop`](../gh-pages-deploy-loop/)); deploy logs are local-only (`.git/gh-pages-logs/`).
7. **Wiki publish:** Manual only — [`sync-github-wiki`](../sync-github-wiki/).
8. **Posit:** Separate project docs site — [`posit-connect-publish`](../posit-connect-publish/). The publish script only updates the allowlisted content id in `_publish.yml`. Keep course, account and personal-infrastructure details out of public docs.
9. **Numbers:** compute every number before quoting it, with the commands in [`reference.md`](reference.md). Do not reuse old counts.
10. **History:** Craps, lottery, Hold'em, prediction markets, Trading Floor, dining, Arcade Alley, Gentleman's Club, and balcony POV are **shipped** (Phases 5–8+). “Ongoing” must not list shipped games.

## Workflow

### 1. Audit

```bash
bash .cursor/skills/update-docs-parity/scripts/audit-docs-staleness.sh
```

Also compare:

- Live activity list: `mandalay_bay/activities/registry.py` / `docs/js/` modules
- Wiki sidebar vs `docs/README.md` vs `_quarto.yml` render/navbar
- Resort walk claims vs `docs/rpg/GDD.md`, `docs/rpg/js/world3d/` and `docs/js/gfx/`

### 2. Fix content (full parity default)

Unless the user narrows scope:

1. Update or add **`docs/*.md`** for every wiki topic gap.
2. Mirror factual fixes into **`wiki/*.md`** (pictures come from `docs/assets/screenshots/` by raw URL).
3. Wire new docs pages into **`_quarto.yml`** (`project.render`, navbar menus, sidebar).
4. Refresh **`docs/README.md`**, root **`README.md`**, **`index.qmd` / `play.qmd` / `rpg.qmd`**.
5. Fix stale claims in **skills**, **dev-notes/**, **scripts/README.md**, package manifests.
6. Keep **link style** correct per surface (wiki `[[Page]]` vs docs relative `.md`).

When adding a game/activity elsewhere in the repo, documentation step is mandatory: `docs/your-game.md` + `docs/README.md` + `_quarto.yml` + `wiki/` page (see `docs/adding-activities.md`).

### 3. Verify

```bash
# Stale phrases should be empty. Past CHANGELOG entries and dev-notes/audits/ stay as written.
bash .cursor/skills/update-docs-parity/scripts/audit-docs-staleness.sh

# Quarto (needs Quarto ≥ 1.10, venv with jupyter)
source .venv/bin/activate
export PATH="$HOME/.local/bin:$PATH" PYTHONPATH="$PWD"
quarto render
```

Confirm new HTML appears under `_site/docs/`.

### 4. Publish (when user asks to publish, or “publish all”)

| Step | Skill / command |
|------|-----------------|
| GitHub Wiki | `bash .cursor/skills/sync-github-wiki/scripts/run-sync.sh` |
| Posit Connect | Follow [`posit-connect-publish`](../posit-connect-publish/) |
| GitHub Pages (game) | Only if interactive `docs/` HTML/JS changed — [`gh-pages-deploy-loop`](../gh-pages-deploy-loop/) |

Report each surface URL and whether publish succeeded. If Posit needs device OAuth, print the URL/code and wait; do not invent tokens.

## Done checklist

- [ ] No stale deploy/branding/feature phrases (audit script clean)
- [ ] Wiki sidebar topics ⊆ docs + Quarto navbar
- [ ] Floor catalog matches registry (`FLOOR_ORDER` / activity count) everywhere it appears
- [ ] The three names (the casino, the resort walk, the Python CLI) are used throughout
- [ ] Quoted numbers recomputed; screenshots exist in `docs/assets/screenshots/`
- [ ] `quarto render` succeeds if Quarto pages changed
- [ ] Wiki synced if `wiki/` changed and publish requested
- [ ] Posit republished if Quarto changed and publish requested

## Related skills

- [`sync-github-wiki`](../sync-github-wiki/) — push `wiki/` live
- [`posit-connect-publish`](../posit-connect-publish/) — Quarto → Connect Cloud
- [`gh-pages-deploy-loop`](../gh-pages-deploy-loop/) — interactive game site
