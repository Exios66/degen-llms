# The Mandalay Bay

**A satirical Las Vegas resort sim you can play three ways: a pixel-art RPG, a browser terminal casino, and a Python CLI, all running one set of game rules.**

[![Play in the browser](https://img.shields.io/badge/Play-Web_terminal-2088FF?style=flat&logo=github&logoColor=white)](https://exios66.github.io/degen-llms/)
[![Pixel RPG](https://img.shields.io/badge/Play-Pixel_RPG-f0c040?style=flat)](https://exios66.github.io/degen-llms/rpg/)
[![pages-build-deployment](https://github.com/Exios66/degen-llms/actions/workflows/pages/pages-build-deployment/badge.svg?branch=gh-pages)](https://github.com/Exios66/degen-llms/actions/workflows/pages/pages-build-deployment)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey.svg)](LICENSE)
<!-- Add once the Checks workflow is re-enabled and green on main:
[![Checks](https://github.com/Exios66/degen-llms/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Exios66/degen-llms/actions/workflows/checks.yml)
-->

You check into a parody Mandalay Bay with a pile of chips and no plan. Play eight casino floors, rent a room, work the pool and the bars, climb a loyalty program, and walk the whole property as a top-down pixel RPG. I built it as a side project to see how far one rules engine could stretch. The rules are implemented twice, in Python for the CLI and in vanilla JS for the browser, and kept in step by cross-engine parity tests; a Phaser 3 overworld reuses the browser's casino screens instead of rebuilding them.

<sub>The repository is named `degen-llms`; the project is a game and contains no LLM or AI code.</sub>

## Play it

| | Where | Notes |
|---|---|---|
| **Pixel RPG** | [exios66.github.io/degen-llms/rpg/](https://exios66.github.io/degen-llms/rpg/) | Keyboard, mouse or touch. Works on phones. |
| **Web terminal** | [exios66.github.io/degen-llms/](https://exios66.github.io/degen-llms/) | Number keys pick menu options, Esc goes back, P opens the rewards phone. |
| **Python CLI** | `pip install "git+https://github.com/Exios66/degen-llms.git"` then `mandalay-bay` | Python 3.11+, standard library only. |

The web terminal and the pixel RPG share save slots in browser `localStorage`, so you can switch between them mid-visit. The CLI keeps its own JSON saves in `~/.mandalay_bay/saves/` and cannot load browser saves.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/rpg-overworld.png" alt="Pixel RPG: the player in a tuxedo stands in the casino lobby between the blackjack pit, slot rows and the front desk, with a HUD showing chips, day and time"></td>
    <td width="50%"><img src="docs/assets/screenshots/rpg-dialogue.png" alt="Pixel RPG: dealer Jennifer Lawless offers a blackjack table in a dialogue box with two choices"></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/terminal-title.png" alt="Web terminal title screen: a cabinet-style felt oval reading Welcome to The Mandalay Bay, with the parody disclaimer below"></td>
    <td><img src="docs/assets/screenshots/blackjack-table.png" alt="Web terminal blackjack table with the dealer, two simulated players and the player's seat, with Hit, Stand, Double and Surrender buttons"></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/hotel-rewards-phone.png" alt="Web terminal hotel screen with a reservation, the resort day line and completion progress, with the MGM Rewards phone open on the right"></td>
    <td><img src="docs/assets/screenshots/rpg-character-creator.png" alt="Pixel RPG character creator: a live sprite preview, four guest types with their perks, and skin, hair and outfit swatches"></td>
  </tr>
</table>

<p align="center">
  <img src="docs/assets/screenshots/phone-rpg.png" width="260" alt="Pixel RPG on a phone: the pool deck with a lifeguard, a thumb pad and A/B buttons">
  &nbsp;&nbsp;
  <img src="docs/assets/screenshots/phone-terminal.png" width="260" alt="Web terminal on a phone: the casino hub with chip balance and numbered floor menu">
</p>

More captures: [`docs/assets/screenshots/`](docs/assets/screenshots/) and the [wiki gallery](https://github.com/Exios66/degen-llms/wiki/Screenshots-Gallery).

## Highlights

- **One rule set, three front ends.** The rules exist twice: in Python for the CLI ([`mandalay_bay/`](mandalay_bay/), [`blackjack/`](blackjack/), [`poker/`](poker/)) and as vanilla ES modules for the browser ([`docs/js/`](docs/js/)). Neither is a mirror of the other: the slot catalog, for example, is authored in JS and exported to Python. A cross-engine test loads the JS in Node and checks activities, slot machines, rewards tiers, stake tiers, comps and payout constants against Python, and the shared JSON/CSV data files must stay byte-identical.
- **The RPG reuses the terminal's screens.** Walk up to a cage, a slot bank or the front desk in the Phaser 3 overworld and the web terminal's own renderer mounts inside an encounter panel. Rules and UI code are shared, so the two surfaces cannot drift. Blackjack, hold'em, roulette and a rhythm minigame get their own in-world "battle" screens.
- **All pixel art is drawn in code.** Tiles, furniture and character sprites (with faces and a three-frame walk) are pixel grids in [`TextureFactory.js`](docs/rpg/js/systems/TextureFactory.js), drawn at runtime. The RPG ships no sprite sheets. Maps, NPCs and dialogue are JSON produced by deterministic Python generators.
- **Honest randomness.** Every roll that moves chips uses an OS-backed CSPRNG: `secrets.SystemRandom` in Python and `crypto.getRandomValues` in the browser. A lint step limits `Math.random` to an allowlist of cosmetic effects such as particles and screen shake.
- **A real save system.** Five slots with a most-recent-first library, autosave after every activity and on Ctrl+C, interrupted wagers settled or refunded instead of lost, and refusal (not a crash) when the CLI is handed a browser save.
- **Tested like a product.** 490+ pytest tests (including scripted walks through the real CLI menus), 18 Node smoke and regression suites (the RPG world check alone runs 6,000+ assertions), and Playwright suites that click through the terminal, the RPG and the production bundle.
- **No runtime dependencies.** The CLI uses only the Python standard library. The web terminal is plain HTML, CSS and JS with no framework, bundled with esbuild for GitHub Pages. The RPG adds Phaser from a CDN.

Roughly 16k lines of Python, 44k lines of browser JavaScript across 130+ modules, and 6k lines of tests.

## What's inside

### Casino floor: 8 floors, 12 games, one chip wallet

| Floor | Games |
|-------|-------|
| Table Games | Blackjack (solo or a full table with simulated players), No-Limit Hold'em vs 4 AI opponents, single-zero roulette, craps |
| Slot Machines | 37 three-reel and video cabinets, from penny slots to linked progressives (Megabucks, Monte Carlo, Super Spin), plus a High Limit salon |
| Lottery Counter | Pick 3/4, Mega/Powerball-style draws, scratchers |
| Sports Book | Scenario boards, parlays and futures, prediction markets |
| Trading Floor | Futures and call/put options on equities, commodities and crypto contracts |
| Arcade Alley | Four playable cabinets: Strip Cross, Neon Invaders, Breakout, Showgirl Beat |
| Racing Pavilion | Thoroughbred racing |
| Equestrian Arena | Dressage and show jumping |

Stake tiers scale every table and machine from penny play up to High Roller / No Limit, and progressive jackpots persist in your save. A cashier, an offshore bank account, an editable dealer roster and an in-game Casino Guide round out the floor.

### The resort

- **Hotel**: a front desk with reservations, folios, upgrades and checkout; a hallway mini-game; in-room TV, minibar, phone and balcony vignettes; a lobby guest book.
- **Resort clock**: 2 real hours equal 1 resort day. Daily room, resort and parking charges post on rollover, and unpaid balances lock your room.
- **Pool complex**: wave pool, hot tubs, cabanas, a Shark Reef species collection and a beach club, each with unlockable vignettes.
- **Dining and nightlife**: three restaurants, several bars with intoxication tracking, and the Velvet Ledger lounge with tip storms and minigames.
- **MGM Rewards parody**: lifetime wagering moves you from Sapphire to Chairman and unlocks comps, perks and VIP doors. Press **P** for the rewards phone (comps, contacts and call trees). In the web terminal it can also hail a limo or rideshare to themed away casinos.

### Pixel RPG

- **33 rooms, 78 NPCs, 325 dialogue nodes**: the Strip out front, valet and registration, two casino floors, the sports book, High Limit salon, shops and sky bridge, bars, the hotel tower and your room, the pool zones, Shark Reef, a concert hall and the back of house.
- **10 quests and 22 hidden secrets**, a three-part dex, a bag, line-of-sight challengers, and NPCs who move with the resort clock.
- **Four guest types with real perks** (Weekend Warrior, High Roller, Convention Goer, Local), chosen in a character creator. A Trainer Card wardrobe lets you change your look later.
- **Plays on a phone**: full-bleed framing, a thumb pad, tap-to-walk and tap-to-advance dialogue.
- **Web Audio** music and sound effects, a cabinet bezel, room placards, and at least one well-known cheat code.

Design notes: [`docs/rpg/GDD.md`](docs/rpg/GDD.md).

## Architecture

```mermaid
flowchart LR
    subgraph PY["Python CLI rules"]
        CLI["mandalay-bay CLI<br/>mandalay_bay/ hub + activities"]
        ENG["blackjack/ and poker/ engines"]
        CLI --> ENG
    end
    subgraph WEB["Browser (GitHub Pages)"]
        RULES["docs/js/ rules<br/>(ES modules)"]
        UI["docs/js/ui/ screen renderers"]
        TERM["Web terminal<br/>app.js"]
        RPG["Pixel RPG<br/>Phaser 3 overworld"]
        RULES --> UI
        UI --> TERM
        UI -->|"encounter panel"| RPG
    end
    DATA[("Shared JSON / CSV data<br/>byte-identical twins")]
    DATA --> CLI
    DATA --> RULES
    CLI -.->|"cross-engine parity tests"| RULES
    CLI --> FS[("~/.mandalay_bay/saves/")]
    TERM --> LS[("localStorage save slots")]
    RPG --> LS
```

More detail in [`docs/architecture.md`](docs/architecture.md).

## Quick start

```bash
git clone https://github.com/Exios66/degen-llms.git
cd degen-llms

python3 -m mandalay_bay                     # save library, then the casino floor
python3 -m mandalay_bay --slot 1 --new-save --name "Ace"
python3 -m mandalay_bay --no-save --chips 5000
python3 -m blackjack --quick --bots 3       # standalone blackjack table

python3 -m http.server 8000 -d docs         # web terminal at http://localhost:8000/
                                            # pixel RPG at http://localhost:8000/rpg/
```

Useful CLI flags: `--slot N` (1–5), `--new-save`, `--no-save`, `--list-saves`, `--save-dir DIR` (or `MANDALAY_BAY_SAVE_DIR`), `--ascii` (turned on automatically when the terminal is not UTF-8), `--no-color`, `--no-intro`. `blackjack --rounds N` auto-plays N hands of basic strategy. See [Getting Started](docs/getting-started.md) for the rest.

## Project structure

```
degen-llms/
├── mandalay_bay/        # Python CLI: hub, resort systems, activities, saves, data/
├── blackjack/           # Blackjack engine (standalone CLI + casino mode)
├── poker/               # Texas Hold'em table and hand evaluation
├── tests/               # pytest suite, incl. CLI menu walks and Python/JS parity
├── docs/                # GitHub Pages site and player/developer guides
│   ├── js/              # Browser rules engine (ES modules) and ui/ renderers
│   ├── css/  data/      # Terminal styling; data twins of mandalay_bay/data
│   ├── rpg/             # Phaser 3 pixel RPG: scenes, systems, JSON world data
│   └── assets/          # Card sprites, social images, screenshots
├── scripts/             # Test suites, smokes, deploy and authoring tools (see scripts/README.md)
├── wiki/                # GitHub wiki source
├── dev-notes/           # Maintainer notes: deploy logs, docs-site publishing, audits
├── index.qmd, play.qmd, rpg.qmd, _quarto.yml   # Quarto project-docs site
├── .github/workflows/   # CI checks (push/PR) + manual gh-pages deploy
├── CHANGELOG.md  CREDITS.md  LICENSE
└── pyproject.toml       # Package: degen-llms (console scripts mandalay-bay, blackjack)
```

## Documentation

- **Guides** in [`docs/`](docs/README.md): [Player Guide](docs/player-guide.md), [Getting Started](docs/getting-started.md), [Casino Offerings](docs/casino-offerings.md), [Save Slots](docs/saves.md), [Pixel RPG](docs/pixel-rpg.md), [Architecture](docs/architecture.md), [Adding Activities](docs/adding-activities.md), [Testing](docs/testing.md), [RNG](docs/rng.md), and one page per game.
- **[GitHub Wiki](https://github.com/Exios66/degen-llms/wiki)**: the same material as a browsable wiki (source in [`wiki/`](wiki/)).
- **[Project docs site](https://019f9a67-d5c9-226b-b6b1-a86d1655be69.share.connect.posit.cloud/)**: the guides rendered with Quarto, plus an interactive development graph of the project's pull requests.

## Development

```bash
python3 -m pip install -e ".[dev]"          # pytest + ruff
python3 -m pytest -q
ruff check .

node scripts/validate-docs-imports.mjs
for f in scripts/smoke-test-*.mjs scripts/test-*-regressions.mjs; do node "$f" || break; done

pip install playwright && python -m playwright install chromium
python3 scripts/smoke-test-web.py           # plus the other browser suites in scripts/README.md
```

[`scripts/README.md`](scripts/README.md) lists every suite and tool and marks what CI runs. The Checks workflow lints, runs pytest on Python 3.11–3.13, builds both packages, checks that the generated game data is current, and runs the Node and Playwright suites. The live site is the `docs/` folder mirrored to the `gh-pages` branch by `bash scripts/deploy-gh-pages.sh`. Maintainer notes on deploys and the docs site are in [`dev-notes/`](dev-notes/README.md). Besides the custom `404.html`, the site ships `maintenance.html` and `offline.html` for manual use (nothing switches to them automatically).

## Disclaimer

The Mandalay Bay is an **unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named.** Resort, restaurant, rideshare and loyalty-program names only set the scene, and all trademarks belong to their owners.

It is satire for adults (18+), with gambling, drinking and a gentlemen's club among its jokes. No real money is involved, and chips cannot be bought, won or cashed out for anything real.

## License and credits

Code is [MIT](LICENSE). Third-party assets, libraries and fonts (Kenney playing cards, Phaser, Google Fonts) are listed in [CREDITS.md](CREDITS.md). Release history is in [CHANGELOG.md](CHANGELOG.md).
