# Docs / wiki parity — reference

## Topic parity map

| Wiki page | Repo / Quarto page |
|-----------|-------------------|
| `Home.md` | `README.md`, `index.qmd`, `docs/README.md` |
| `About-The-Mandalay-Bay.md` | `docs/about.md` |
| `Access-Points.md` | `docs/access-points.md` |
| `Casino-Offerings.md` | `docs/casino-offerings.md` |
| `Getting-Started.md` | `docs/getting-started.md` |
| `Player-Guide.md` | `docs/player-guide.md` |
| `Chip-Economy.md` | `docs/chip-economy.md` |
| `Save-Slots.md` | `docs/saves.md` |
| `Blackjack.md` | `docs/blackjack.md` |
| `Table-Games.md` | `docs/table-games.md` |
| `Slot-Machines.md` | `docs/slots.md` |
| `Lottery-Counter.md` | `docs/lottery.md` |
| `Sports-Book-and-Prediction-Markets.md` | `docs/sportsbook.md` |
| `Trading-Floor.md` | `docs/trading-floor.md` |
| `Arcade-Alley.md` | `docs/arcade.md` |
| `Racing-and-Equestrian.md` | `docs/racing.md` |
| `Resort-Hotel.md` | `docs/hotel.md` |
| `Strip-Ride.md` | `docs/strip-ride.md` |
| `Resort-Dining.md` | `docs/dining.md` |
| `Pool-Complex.md` | `docs/pool-complex.md` |
| `MGM-Rewards.md` | `docs/mgm-rewards.md` |
| `Resort-Walk.md` | `docs/resort-walk.md` + `docs/rpg/GDD.md` + `rpg.qmd` |
| `Architecture.md` | `docs/architecture.md` |
| `Developer-Guide.md` | `docs/adding-activities.md` + `docs/testing.md` + deploy sections |
| `RNG-and-Fairness.md` | `docs/rng.md` |
| `Screenshots-Gallery.md` | Wiki-only (pictures from `docs/assets/screenshots/`) |
| `_Sidebar.md` / `_Footer.md` | Wiki chrome — keep in sync with topic set |

## Floor catalog (canonical)

Authoritative source: `mandalay_bay/activities/registry.py` (`FLOOR_ORDER`, `ALL_ACTIVITIES`).

Eight floors, twelve activities, one chip wallet:

| Floor | Activities |
|-------|------------|
| Table Games | Blackjack, Texas Hold'em, roulette, craps |
| Slot Machines | 37 machines, including linked progressives |
| Lottery Counter | Pick 3, Pick 4, Mega draw, scratch tickets |
| Sports Book | Games, parlays, futures, fight night, prediction markets |
| Trading Floor | Futures and options on shares, commodities and crypto |
| Arcade Alley | Strip Cross, Neon Invaders, High-Roller Breakout, Showgirl Beat |
| Racing Pavilion | Thoroughbred racing |
| Equestrian Arena | Dressage, show jumping |

Minimum bets follow the stake tier (`mandalay_bay/stakes.py`, `docs/js/stakes.js`); read them there.

## Numbers to compute, not remember

```bash
node scripts/smoke-test-rpg.mjs | tail -1        # rooms, people, dialogue, quests, secrets
node scripts/check-rooms.mjs                     # rooms furnished, things to use
node scripts/export_slots_catalog.mjs --check    # slot machines
python3 -m pytest -q --collect-only | tail -1    # Python tests
ls scripts/smoke-test-*.mjs scripts/test-*-regressions.mjs | wc -l
node -e 'import("./docs/js/achievements.js").then((m) => console.log(m.ACHIEVEMENTS.length))'
node -e 'import("./docs/js/odds/index.js").then((m) => console.log(Object.keys(m.ODDS_MODULES).length))'
head -c 60 docs/vendor/three.bundle.js           # three.js release
```

## Deploy truths

| Channel | Truth |
|---------|-------|
| GitHub Pages | `main/docs/` → `gh-pages` branch `/docs`; Pages setting **Deploy from branch**; no push/schedule trigger; `bash scripts/deploy-gh-pages.sh` (`gh-pages-deploy-loop`) |
| GitHub Wiki | `wiki/` → `.wiki.git` via `sync-github-wiki` (manual, no Actions) |
| Posit Connect | Quarto `_site/` → allowlisted content id in `_publish.yml` |

## Stale phrases to reject

These should not appear as *current* guidance. Past CHANGELOG entries, `dev-notes/audits/`, old deploy logs and the pull request titles in `docs/assets/pr-graph/` are history and stay as written.

| Phrase / claim | Replace with |
|----------------|--------------|
| digital casino CLI (as sole identity) | resort simulator: the casino, the resort walk and the Python CLI |
| Five/six/seven-floor catalogs that omit Arcade Alley | Eight floors, twelve activities (match `FLOOR_ORDER`) |
| pixel RPG, pixel-art, 16-bit, Pokémon-style | the resort walk |
| web terminal, terminal casino, CRT (for the browser) | the casino |
| Phaser, TextureFactory, sprite sheets, tiles | three.js, `docs/js/gfx/` props, `docs/rpg/js/world3d/` |
| Kenney cards; Press Start 2P, JetBrains Mono, Google Fonts | Cards drawn in code; Marcellus, Figtree and Yellowtail served from `docs/assets/fonts/` |
| Phaser or fonts “from a CDN” | Everything is served with the site |
| `pixel-rpg.md`, `Pixel-RPG-Simulator` | `resort-walk.md`, `Resort-Walk` |
| `.png` screenshots in `docs/assets/screenshots/` | The `.jpg` set (`title.jpg`, `lobby.jpg`, `walk-*.jpg`, one per game, `phone-*.jpg`) |
| Ongoing — Craps, lottery… | Phase 5 shipped; Ongoing = unshipped polish only |
| Source: GitHub Actions (Pages) | Deploy from branch → `gh-pages` → `/docs` |
| hourly / 12-hour Pages cron as live | Disabled; manual + optional `workflow_dispatch` |
| sync-gh-pages skill / `.cursor` deploy paths in public docs | `bash scripts/deploy-gh-pages.sh` |
| 180+ / 200+ / 490+ tests | Live count from `pytest -q` |
| PSYCH 755, course ids, Posit account ids, Cursor dashboard URLs | Remove (personal infrastructure) |
| “manuscript” for the Quarto site | Project docs site |

## Quarto wiring checklist (new `docs/*.md`)

1. Add file under `docs/`.
2. Append path to `project.render` in `_quarto.yml`.
3. Add navbar menu entry (Resort / Player Guides / Developer).
4. Add sidebar section entry. When renaming a page, add the old address to `aliases:` in its front matter.
5. Link from `docs/README.md`.
6. Add or update matching `wiki/*.md` + `_Sidebar.md` if new topic.
7. Mention in root `README.md` docs table when user-facing.
