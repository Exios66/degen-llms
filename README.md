# The Mandalay Bay

**A satirical Las Vegas resort you can play in the browser or the terminal. Bet in the casino, walk the building in 3D, or run the whole thing from a Python CLI.**

[![Play: the casino](https://img.shields.io/badge/Play-The_casino-e2ac4a?style=flat&logo=github&logoColor=white)](https://exios66.github.io/degen-llms/)
[![Play: the resort walk](https://img.shields.io/badge/Play-The_resort_walk-34c3bf?style=flat)](https://exios66.github.io/degen-llms/rpg/)
[![pages-build-deployment](https://github.com/Exios66/degen-llms/actions/workflows/pages/pages-build-deployment/badge.svg?branch=gh-pages)](https://github.com/Exios66/degen-llms/actions/workflows/pages/pages-build-deployment)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey.svg)](LICENSE)
<!-- Add once the Checks workflow is re-enabled and green on main:
[![Checks](https://github.com/Exios66/degen-llms/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Exios66/degen-llms/actions/workflows/checks.yml)
-->

You check into a parody Mandalay Bay with a pile of chips and no plan. There are eight casino floors, a room upstairs, a wave pool, bars, restaurants, a shark tunnel and a players' club that notices how much you lose. I built it as a side project to see how far one set of game rules could stretch, and as a love letter to nights at the real place.

Every room, person, card, chip and sound is made in code. The games run on tested engines, and the odds you see are worked out from those same engines.

<sub>The repository is named `degen-llms`; the project is a game and contains no LLM or AI code.</sub>

<p align="center">
  <img src="docs/assets/screenshots/title.jpg" width="100%" alt="The casino's title screen: the gold resort seen from the Strip at dusk, with the name The Mandalay Bay over it">
</p>

## Play it

| | Where | How it plays |
|---|---|---|
| **The casino** | [exios66.github.io/degen-llms](https://exios66.github.io/degen-llms/) | Click, tap or use the keyboard. Number keys choose, Esc goes back, P opens your phone, O opens the options. |
| **The resort walk** | [exios66.github.io/degen-llms/rpg](https://exios66.github.io/degen-llms/rpg/) | Walk with the arrow keys or WASD, or click where you want to go. E talks and sits down, M opens the map. |
| **The Python CLI** | `pip install "git+https://github.com/Exios66/degen-llms.git"`, then `mandalay-bay` | Text menus in a terminal. Python 3.11 or newer, standard library only. |

Nothing to install for the first two. Both work on a phone and with a gamepad, and they share five save slots in your browser, so you can walk away from a table in one and find your chips in the other. The CLI keeps its own saves in `~/.mandalay_bay/saves/` and cannot open browser saves.

It is all play money. Chips cannot be bought, sold or cashed out.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/walk-casino.jpg" alt="The resort walk: a guest in a tuxedo stands on the main casino floor in 3D, below the poker and roulette tables"></td>
    <td width="50%"><img src="docs/assets/screenshots/walk-beach.jpg" alt="The resort walk: Mandalay Beach in 3D at dusk, with the wave pool, umbrellas and a volleyball net"></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/lobby.jpg" alt="The casino lobby: a picture card for each floor of the casino, with the player's chips at the top of the screen"></td>
    <td><img src="docs/assets/screenshots/blackjack.jpg" alt="A blackjack hand on green felt in the casino, with cards, chips and the buttons for each decision"></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/roulette.jpg" alt="Roulette in the casino: the single-zero wheel and the full betting layout"></td>
    <td><img src="docs/assets/screenshots/craps.jpg" alt="Craps in the casino: the dice and the full betting layout"></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/odds.jpg" alt="The odds room: a bar for each game showing the share of every bet the casino keeps"></td>
    <td><img src="docs/assets/screenshots/racing.jpg" alt="Horse racing in the casino: the field on the track during a race"></td>
  </tr>
</table>

<details>
<summary>More screenshots</summary>

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/slots.jpg" alt="A slot machine in the casino, with its reels, bet controls and paytable button"></td>
    <td width="50%"><img src="docs/assets/screenshots/sportsbook.jpg" alt="The sports book: the board of games with prices, and the bet slip"></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/trading.jpg" alt="The trading floor: a live price chart beside the ticket for a trade"></td>
    <td><img src="docs/assets/screenshots/hotel.jpg" alt="The hotel page in the casino: your room key, tonight's bill, and picture cards for the front desk, spa, pool and more"></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/walk-dialogue.jpg" alt="The resort walk: a conversation with someone in the resort, with replies to choose from"></td>
    <td><img src="docs/assets/screenshots/walk-creator.jpg" alt="Creating a guest for the resort walk: a preview of the character beside guest types, skin, hair and outfit choices"></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/walk-pixel.jpg" alt="The resort walk in the pixel art style: the same casino floor in big square pixels"></td>
    <td><img src="docs/assets/screenshots/walk-photo.jpg" alt="Photo mode: the Luxor boulevard at dusk beside controls for the finish, hour, camera and lens"></td>
  </tr>
</table>

</details>

<p align="center">
  <img src="docs/assets/screenshots/phone-walk.jpg" width="260" alt="The resort walk on a phone, with a thumb pad and buttons over the 3D room">
  &nbsp;&nbsp;
  <img src="docs/assets/screenshots/phone-casino.jpg" width="260" alt="The casino on a phone: the welcome panel, with the floor cards two across below it">
</p>

The [wiki gallery](https://github.com/Exios66/degen-llms/wiki/Screenshots-Gallery) has more.

## Highlights

- **A resort built in code.** The resort walk has 33 furnished rooms drawn live with three.js. About 500 props, from chandeliers to slot cabinets, are modelled in [`docs/js/gfx/`](docs/js/gfx/), and so are the people, who walk, sit, deal and dance. Polished floors reflect the room, light falls in shafts, and the skyline moves behind the Strip. There are no downloaded models or textures. The pictures on the casino's lobby cards are stills of these same rooms, and the bars and restaurants are close-up sets built the same way.
- **A pixel art mode and a photo mode.** One option redraws the whole walk in big square pixels, after the game's first version. Press C to stop, frame a shot, pick a finish and save it.
- **Honest odds.** Eleven games have an odds card that shows what each bet pays, how often it wins and what it costs. The figures come from the game's own rules and paytables ([`docs/js/odds/`](docs/js/odds/)), and a test suite plays the real engines to confirm them.
- **An odds room.** It ranks the games by house edge, simulates hundreds of nights with a budget you choose, and compares your own results with what the odds predict.
- **One set of screens for two games.** Sit down at a table on the walk and the casino's own screen opens over the room. Each game is written once and played in both places.
- **Two engines kept in step.** The rules exist in Python for the CLI ([`mandalay_bay/`](mandalay_bay/), [`blackjack/`](blackjack/), [`poker/`](poker/)) and in plain JavaScript for the browser ([`docs/js/`](docs/js/)). Parity tests load the JavaScript in Node and compare tables, slots, craps and roulette bets, tiers and prices with Python. The shared data files must match byte for byte.
- **Fair dice.** Every roll that moves chips uses the operating system's secure random source: `secrets.SystemRandom` in Python and `crypto.getRandomValues` in the browser. A lint step keeps `Math.random` out of the game rules.
- **Saves you can trust.** Both versions save as you play. If you close the tab or quit in the middle of a bet, the wager is settled or refunded.
- **Playable by most people, on most machines.** Graphics quality adjusts from integrated graphics up. Without WebGL the walk becomes a flat map with every room, door and guest still there. Reduced motion, text size, game speed and volume are in the options, and the menus and tables can be played from the keyboard.
- **No runtime dependencies.** The CLI uses the Python standard library. The browser games are plain HTML, CSS and JavaScript with no framework. three.js and the fonts are in the repository, so nothing loads from a CDN.

The code is about 19,000 lines of Python, 84,000 lines of browser JavaScript and 5,700 lines of CSS. More than 750 pytest tests, over 20 Node suites and a set of Playwright suites check it.

## The casino

Eight floors, twelve activities, one chip wallet.

| Floor | What you can play |
|-------|-------------------|
| Table Games | **Blackjack** alone or with other guests, with Perfect Pairs, 21+3 and optional strategy hints. **No-limit Hold'em** against one to four opponents. **Single-zero roulette** with every inside and outside bet, plus the French bets. **Craps** with come, place, buy, lay, field, hardways, props and 3-4-5x odds. |
| Slot Machines | 37 machines, from penny slots to linked progressives, with wheel, pick, free-game and hold-and-spin features. |
| Lottery Counter | Pick 3, Pick 4, a Mega draw with a growing jackpot, and scratch tickets you rub off yourself. |
| Sports Book | Ten sports with spreads, totals, props, parlays and futures. Watch the game live and cash out early, bet a fight night, or trade prediction markets. |
| Trading Floor | Futures and options on shares, commodities and crypto, with live charts. |
| Arcade Alley | Strip Cross, Neon Invaders, High-Roller Breakout and Showgirl Beat, with a prize counter. |
| Racing Pavilion | Thoroughbred racing at tote prices, shown in 3D. |
| Equestrian Arena | Dressage and show jumping, with the same betting window. |

Each game asks for your stakes when you sit down, from penny play to High Roller / No Limit. The High Limit Salon has its own tables: roulette there gives back half of an even-money bet when zero lands, and craps allows 10x odds.

A cashier, an offshore bank account, a casino guide and 36 achievements round out the floor.

## The resort

- **Hotel.** Check in with Carmen at the front desk, move up to a suite, order room service, step onto the balcony and settle the bill at checkout.
- **Resort clock.** Two real hours are one resort day. Room, resort and parking charges post each night, and an unpaid bill locks your door.
- **Pool.** Catch a wave, rent a cabana, photograph five species in Shark Reef and dance at the moonlight rave.
- **Dining and bars.** Three restaurants and eight bars. Drinks add up, and the screen lets you know.
- **Shops and spa.** Sixteen stores at Mandalay Place, and six treatments at the spa.
- **The Velvet Ledger.** A late-night members' lounge with a stage, a bar and three games.
- **MGM Rewards parody.** What you wager moves you from Sapphire up to Chairman and opens perks and velvet ropes. Your phone holds the card, offers, texts and calls.
- **The Strip.** Once you have a ride, take it to parody versions of Luxor, Excalibur, Bellagio and Circa. Each has slot machines found nowhere else.

## The resort walk

The walk is the same resort and the same save, seen from inside. You make a guest, step off the Strip and explore.

- **33 rooms**: the sidewalk out front, valet and registration, two casino floors, the sports book, the High Limit Salon, shops, bars, the hotel tower and your own room, the beach, Shark Reef, a concert hall and the staff corridor.
- **78 characters to talk to, 14 quests and 22 secrets.** Other guests fill the rooms and go about their evening.
- **Four guest types**, each with a real perk: Weekend Warrior, High Roller, Convention Goer and Local. You can change your look later.
- **Things to do that exist only here**: play drums at the House of Blues, or drive a fare down the boulevard in Strip Drive.
- **A map** that shows where you have been, how rooms connect and where your next quest step is. You can travel from it to rooms you know.

Design notes are in [`docs/rpg/GDD.md`](docs/rpg/GDD.md) and [`dev-notes/design/`](dev-notes/design/).

## Architecture

```mermaid
flowchart LR
    subgraph PY["The Python CLI"]
        CLI["mandalay-bay<br/>menus and activities"]
        ENG["blackjack/ and poker/<br/>engines"]
        CLI --> ENG
    end
    subgraph WEB["Browser (GitHub Pages)"]
        RULES["docs/js/<br/>game rules"]
        ODDS["docs/js/odds/<br/>odds reports"]
        UI["docs/js/ui/<br/>game screens"]
        GFX["docs/js/gfx/<br/>3D props and people, on three.js"]
        CASINO["The casino<br/>index.html"]
        WALK["The resort walk<br/>rpg/"]
        RULES --> ODDS --> UI
        RULES --> UI
        UI --> CASINO
        UI -->|"opens over the room"| WALK
        GFX -->|"33 rooms"| WALK
        GFX -->|"title, races, wheel, dice"| CASINO
    end
    DATA[("Shared JSON and CSV<br/>identical copies")]
    DATA --> CLI
    DATA --> RULES
    CLI -.->|"parity tests"| RULES
    CLI --> FS[("~/.mandalay_bay/saves/")]
    CASINO --> LS[("Five save slots<br/>in localStorage")]
    WALK --> LS
```

The walk keeps its floor plans, people and quests as JSON, and its furniture as plain data in [`docs/rpg/js/world3d/rooms/`](docs/rpg/js/world3d/rooms/). The 3D view and the flat map read the same data, so the game does not care which one is drawing. More detail is in [`docs/architecture.md`](docs/architecture.md).

## Run it yourself

```bash
git clone https://github.com/Exios66/degen-llms.git
cd degen-llms

python3 -m http.server 8000 -d docs         # the casino at http://localhost:8000/
                                            # the resort walk at http://localhost:8000/rpg/

python3 -m mandalay_bay                     # the CLI: save library, then the casino floor
python3 -m mandalay_bay --slot 1 --new-save --name "Ace"
python3 -m mandalay_bay --no-save --chips 5000
python3 -m blackjack --quick --bots 3       # a blackjack table on its own
```

Useful CLI flags: `--slot N` (1 to 5), `--new-save`, `--no-save`, `--list-saves`, `--save-dir DIR` (or `MANDALAY_BAY_SAVE_DIR`), `--ascii` (automatic when the terminal is not UTF-8), `--no-color` and `--no-intro`. `python3 -m blackjack --rounds N` plays N hands of basic strategy by itself. [Getting Started](docs/getting-started.md) covers the rest.

## Project structure

```
degen-llms/
├── mandalay_bay/        # The Python CLI: menus, resort, activities, saves, data/
├── blackjack/           # Blackjack engine, also playable on its own
├── poker/               # Hold'em table, opponents and hand evaluation
├── docs/                # The website, plus the guides
│   ├── index.html       # The casino
│   ├── js/              # Game rules, with odds/, ui/ (screens) and gfx/ (3D kit)
│   ├── css/             # casino.css design system and one sheet per group of screens in screens/
│   ├── data/            # Shared data, identical to mandalay_bay/data
│   ├── rpg/             # The resort walk: scenes, systems, world3d/ rooms, JSON world data
│   ├── vendor/          # three.js, bundled
│   └── assets/          # Fonts, room pictures, screenshots, social images
├── tests/               # pytest suite, with CLI menu walks and Python/JavaScript parity
├── scripts/             # Node and browser suites, deploy and authoring tools
├── wiki/                # GitHub wiki source
├── dev-notes/           # Maintainer notes, design notes and audits
├── index.qmd, play.qmd, rpg.qmd, _quarto.yml   # Quarto docs site
├── .github/workflows/   # Checks on push and PR, manual Pages deploy
├── CHANGELOG.md  CREDITS.md  LICENSE
└── pyproject.toml       # Package degen-llms: mandalay-bay and blackjack commands
```

## Documentation

- **Guides** in [`docs/`](docs/README.md): [Player Guide](docs/player-guide.md), [Getting Started](docs/getting-started.md), [Casino Offerings](docs/casino-offerings.md), [Save Slots](docs/saves.md), [The Resort Walk](docs/resort-walk.md), [Architecture](docs/architecture.md), [Adding Activities](docs/adding-activities.md), [Testing](docs/testing.md), [RNG](docs/rng.md), and one page per game.
- **[GitHub wiki](https://github.com/Exios66/degen-llms/wiki)**: the same material as a wiki (source in [`wiki/`](wiki/)).
- **[Project docs site](https://019f9a67-d5c9-226b-b6b1-a86d1655be69.share.connect.posit.cloud/)**: the guides rendered with Quarto, plus an interactive graph of the project's pull requests.

## Development

```bash
python3 -m pip install -e ".[dev]"          # pytest and ruff
python3 -m pytest -q
ruff check .

node scripts/validate-docs-imports.mjs
node scripts/check-rooms.mjs                # every room can be walked
for f in scripts/smoke-test-*.mjs scripts/test-*-regressions.mjs; do node "$f" || break; done

pip install playwright && python -m playwright install chromium
python3 scripts/smoke-test-web.py           # the other browser suites are in scripts/README.md
```

[`scripts/README.md`](scripts/README.md) lists every suite and tool and marks what CI runs. The Checks workflow lints, runs pytest on Python 3.11 to 3.13, builds both packages, checks that generated game data is current, and runs the Node and Playwright suites.

The live site is the `docs/` folder, bundled with esbuild and published to the `gh-pages` branch by `bash scripts/deploy-gh-pages.sh`. Notes on deploys and the docs site are in [`dev-notes/`](dev-notes/README.md). The site also has a `404.html`, and a `maintenance.html` and `offline.html` that are switched on by hand.

## Disclaimer

The Mandalay Bay is an **unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named.** Resort, restaurant, rideshare and loyalty-program names only set the scene, and all trademarks belong to their owners.

It is satire for adults (18+), with gambling, drinking and a gentlemen's club among its jokes. No real money is involved, and chips cannot be bought, won or cashed out for anything real. If gambling stops being fun, call or text 1-800-GAMBLER in the US. It is free and confidential.

## License and credits

The code is [MIT](LICENSE). Third-party software and fonts (three.js, Marcellus, Figtree, Yellowtail) are listed in [CREDITS.md](CREDITS.md). Release history is in [CHANGELOG.md](CHANGELOG.md).
