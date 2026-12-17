# Architecture

Technical overview of the **degen-llms** codebase.

## Package overview

```
degen-llms/
├── mandalay_bay/              # Python runtime — hub, resort systems, CLI activities
│   ├── activities/            # Blackjack, Hold'em, roulette, slots, sportsbook, trading, racing, equestrian, craps, lottery
│   ├── craps.py / lottery.py / prediction_markets.py / trading_desk.py
│   ├── hotel*.py / pool*.py / rewards*.py / casino_amenities*.py
│   ├── hub.py / session.py / chips.py / saves.py
│   └── data/                  # Sports catalog, staff manifest, guest directory, horse names, exported slot catalog
├── blackjack/                 # Decoupled blackjack engine (casino + standalone modes)
├── poker/                     # Texas Hold'em table engine (holdem.py) + hand evaluation
├── docs/                      # Web terminal (GitHub Pages) + shared JS engine
│   ├── js/                    # Browser runtime (rules + screens, vanilla ES modules)
│   │   ├── blackjack/ / holdem/
│   │   └── app.js             # Casino floor UI
│   ├── css/                   # Terminal styling
│   └── rpg/                   # Phaser overworld (maps, NPCs, encounter overlays)
├── tests/                     # pytest suite (490+ tests)
├── scripts/                   # Test suites, Pages deploy, docs publish, content authoring
├── index.qmd / play.qmd / rpg.qmd  # Quarto project docs site
└── _quarto.yml / _publish.yml # Quarto site + Posit Connect Cloud
```

## Data flow

```
main.py → PlayerSession → ChipWallet
       → hub.py → Activity.run() → wallet + ActivityStats

BlackjackActivity → blackjack/runner.py → blackjack/table.py → wallet
HoldemActivity  → poker/holdem.py → wallet
SlotsActivity   → mandalay_bay/activities/slots.py → wallet
```

## Key abstractions

### ChipWallet (`mandalay_bay/chips.py`)

Single source of truth for chip balance:

- `debit()` / `credit()` — immediate wager/payout
- `apply_delta()` — net change with ledger entry
- `reconcile()` — align with external balance (blackjack rail)
- `buy_in()` / `cash_out()` — Cashier operations

### PlayerSession (`mandalay_bay/session.py`)

Per-visit state: player name, wallet, display prefs, activity statistics, hotel/pool/rewards state.

### Activity (`mandalay_bay/activities/base.py`)

```python
class Activity(ABC):
    info: ActivityInfo  # id, name, floor, description, min_bet

    def run(self, session: PlayerSession, ui: TerminalUI) -> None: ...
    def can_enter(self, session: PlayerSession) -> bool: ...
```

Activities are registered in `activities/registry.py` and discovered by floor.

### TerminalUI (`mandalay_bay/display.py`)

Shared terminal rendering: banners, menus, prompts, chip formatting, color control.

## Activity registry

Current activities:

```python
ALL_ACTIVITIES = [
    BlackjackActivity(),
    HoldemActivity(),
    RouletteActivity(),
    CrapsActivity(),
    SlotsActivity(),
    LotteryActivity(),
    SportsbookActivity(),
    TradingDeskActivity(),
    ArcadeActivity(),
    HorseRacingActivity(),
    DressageActivity(),
    JumperActivity(),
]
```

Floors (`FLOOR_ORDER`):

- Table Games
- Slot Machines
- Lottery Counter
- Sports Book
- Trading Floor
- Arcade Alley
- Racing Pavilion
- Equestrian Arena

## Browser parity

The rules are implemented twice — Python for the CLI, vanilla JS for the web terminal and RPG — and kept in step by `tests/test_cross_engine_parity.py`. Neither side is simply a mirror: the slot catalog is authored in `docs/js/slots.js` and exported to Python by `scripts/export_slots_catalog.mjs`, and some resort content (Strip Ride, the Foundation Room venue, a few dining encounters) is web-only. Paired modules:

| Python | JavaScript |
|--------|------------|
| `mandalay_bay/craps.py` | `docs/js/craps.js` |
| `mandalay_bay/lottery.py` | `docs/js/lottery.js` |
| `poker/holdem.py` | `docs/js/holdem/game.js` |
| `mandalay_bay/prediction_markets.py` | `docs/js/predictionMarkets.js` |
| `blackjack/` | `docs/js/blackjack/` |
| `mandalay_bay/activities/slots.py` (reads the exported JSON) | `docs/js/slots.js` (catalog source) |

The web terminal (`docs/js/app.js`) and RPG overlays import these modules directly.

## RPG integration

Phaser renders the overworld; DOM overlays handle game UIs. `EncounterBridge.js` maps encounter IDs to overlay classes. All overlays import from `docs/js/` — never duplicate logic in Phaser scenes.

See [[Pixel-RPG-Simulator#architecture]].

## RNG layer

All games import from `blackjack/rng.py`:

- `SECURE_RANDOM` — `secrets.SystemRandom()` singleton
- `fisher_yates_shuffle()` — in-place shuffle for shoes

Every outcome or chip roll uses `SECURE_RANDOM`; the browser uses `docs/js/secure-random.js` (`crypto.getRandomValues()`).

See [[RNG-and-Fairness]].

## Blackjack integration

| Mode | Entry | Wallet |
|------|-------|--------|
| Standalone | `blackjack/main.py` | Internal player bankroll |
| Casino | `blackjack/runner.py` | Synced via `ChipWallet` |

## Extension points

See [[Developer-Guide]] for plugging in new games.

## Testing

- Unit tests per module in `tests/` (490+ cases), plus scripted CLI menu walks
- Cross-engine parity tests against `docs/js`
- Node and Playwright suites for the browser surfaces
- Injectable deterministic RNG for tests only

## Deployment surfaces

| Surface | Mechanism |
|---------|-----------|
| GitHub Pages | `bash scripts/deploy-gh-pages.sh`: stages `main/docs/`, bundles the entry points with esbuild into `site/`, stamps asset URLs, and commits to `gh-pages` `/docs` (or Actions `workflow_dispatch`) |
| Quarto docs site | `quarto render`, published to Posit Connect Cloud with `scripts/publish_posit_degen_llms.py` |
| CLI | `python3 -m mandalay_bay` (no deploy) |
