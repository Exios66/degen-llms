# Architecture

## Package overview

```
degen-llms/
├── mandalay_bay/          # Resort hub & economy
│   ├── main.py            # CLI entry, session bootstrap
│   ├── hub.py             # Lobby navigation
│   ├── chips.py           # ChipWallet & ledger
│   ├── session.py         # PlayerSession & stats
│   ├── hotel.py           # Hotel state, hallway, checkout lifecycle
│   ├── hotel_experience.py
│   ├── room_amenities.py  # In-room TV, minibar, phone, events
│   ├── pool_complex.py    # 11-acre pool zones & events
│   ├── resort_bridge.py   # Cross-system event requirements
│   ├── resort_completion.py
│   ├── casino_amenities.py
│   ├── rewards.py / rewards_perks.py
│   ├── craps.py / lottery.py / prediction_markets.py / trading_desk.py
│   └── activities/
│       ├── base.py        # Activity ABC
│       ├── registry.py    # Activity catalog
│       ├── blackjack.py / holdem.py / roulette.py / craps.py
│       ├── slots.py / lottery.py / sportsbook.py / trading_desk.py
│       └── horse_racing.py / equestrian.py
├── blackjack/             # Blackjack engine
│   ├── table.py           # Round orchestration
│   ├── cards.py           # Shoe & dealing
│   ├── rules.py           # Action legality
│   ├── runner.py          # Casino wallet integration
│   └── ...
├── poker/                # Hold'em engine and hand evaluator
├── docs/                  # Documentation & web terminal (GitHub Pages)
│   ├── js/
│   │   ├── core.js            # PlayerSession, ChipWallet, save versioning
│   │   ├── hotel.js / hotel-ui.js
│   │   ├── room-amenities.js
│   │   ├── pool-complex.js
│   │   ├── resort-bridge.js / resort-completion.js
│   │   ├── casino-amenities.js
│   │   ├── world-cycle.js     # The single resort clock
│   │   └── ui/                # buildXRenderers(ctx) screen factories
│   │       ├── shell.js       # el, banner, chipLine, statusBanner, view stack
│   │       ├── slots-renderers.js / table-renderers.js
│   │       ├── sportsbook-renderers.js / racing-renderers.js
│   │       ├── cashier-renderers.js / meta-renderers.js
│   │       └── stakes-ui.js
│   └── rpg/               # Phaser overworld — 33 JSON-authored maps
│       ├── js/data/       # maps, npcs, dialogues, quests, easter_eggs, triggers
│       └── js/systems/    # MapLoader, TerminalHostOverlay, MenuOverlay, ...
├── scripts/               # Tests, deploy, and content-authoring tools (see scripts/README.md)
└── tests/                 # pytest suite
```

## Three surfaces, two runtimes

| Surface | Entry | Role |
|---------|-------|------|
| Python CLI | `python3 -m mandalay_bay` | Rules in Python (`mandalay_bay/`, `blackjack/`, `poker/`) |
| Web terminal | `docs/index.html` | Rules and screens in vanilla ES modules under `docs/js/` |
| Pixel RPG | `docs/rpg/index.html` | Phaser overworld over the same `docs/js/` modules |

The rules are implemented twice, once per runtime, and kept in step by `tests/test_cross_engine_parity.py` (data twins byte-equal; slot machines, activities, tiers, and other constants compared against Node-loaded `docs/js`). Neither side is simply a mirror of the other:

- The slot catalog is authored in `docs/js/slots.js` and exported to `mandalay_bay/data/slots_catalog.json` by `scripts/export_slots_catalog.mjs`.
- Some resort content exists only on the web: Strip Ride travel, the Foundation Room venue, the `limo_service` phone call, and four extra dining encounters.
- The CLI and the browser keep separate saves (see [Save Slots](saves.md)).

### The delegation rule

**The RPG never reimplements a game screen.** Casino, hotel, pool, shopping,
sportsbook, racing, cashier, and every meta screen is written once in
`docs/js/ui/` as a `buildXRenderers(ctx)` factory that returns a view-name →
render-function map. The terminal spreads those maps into its `RENDERERS`
table; the RPG's `TerminalHostOverlay` builds the same `ctx` and mounts them
inside an encounter panel. A feature added to the terminal therefore appears in
the RPG with no RPG-side work.

```mermaid
flowchart LR
    LOGIC["docs/js/ — rules"] --> UI["docs/js/ui/ — buildXRenderers(ctx)"]
    UI --> APP["app.js (terminal)"]
    UI --> HOST["TerminalHostOverlay (RPG)"]
```

The exceptions are the four bespoke "battle screens" the RPG draws itself
because they read better in-world: blackjack, hold'em, roulette, and the House
of Blues rhythm minigame. The three table games still route bet entry through
the shared stake picker; the rhythm minigame takes no stake. See the [Pixel RPG GDD](rpg/GDD.md) for the overworld side.

Anything genuinely new belongs in `docs/js/` first, with the RPG consuming it —
never the reverse.

## Data flow

```mermaid
flowchart TD
    main[main.py] --> session[PlayerSession]
    session --> wallet[ChipWallet]
    main --> hub[hub.py]
    hub --> activity[Activity.run]
    activity --> wallet
    activity --> stats[ActivityStats]

    blackjackAct[BlackjackActivity] --> runner[blackjack/runner.py]
    runner --> table[blackjack/table.py]
    runner --> wallet
```

## Key abstractions

### ChipWallet (`mandalay_bay/chips.py`)

Single source of truth for chip balance. Methods:

- `debit()` / `credit()` — immediate wager/payout
- `apply_delta()` — net change with ledger entry
- `reconcile()` — align with external balance (blackjack rail)
- `buy_in()` / `cash_out()` — Cashier operations

### PlayerSession (`mandalay_bay/session.py`)

Per-visit state: player name, wallet, display prefs, activity statistics.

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

```python
ALL_ACTIVITIES: list = [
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

Floors are defined by `ActivityInfo.floor` and ordered by `FLOOR_ORDER`: Table Games, Slot Machines, Lottery Counter, Sports Book, Trading Floor, Arcade Alley, Racing Pavilion, Equestrian Arena. The CLI lobby menu and the Casino Guide overview are both generated from this list, so their numbering cannot drift.

## RNG layer

All games import from `blackjack/rng.py`:

- `SECURE_RANDOM` — `secrets.SystemRandom()` singleton
- `fisher_yates_shuffle()` — in-place shuffle for shoes

Every outcome or chip roll uses `SECURE_RANDOM`; the browser side uses `docs/js/secure-random.js` (`crypto.getRandomValues()`). See [RNG and Fairness](rng.md).

## Blackjack integration

The blackjack engine is decoupled from the casino:

| Mode | Entry | Wallet |
|------|-------|--------|
| Standalone | `blackjack/main.py` | Internal player bankroll |
| Casino | `blackjack/runner.py` | Synced via `ChipWallet` |

`run_casino_blackjack()` sets the human player's rail to wallet balance, applies `apply_delta()` after each hand, and `reconcile()` on exit.

## Build and deploy

During development the browser surfaces run straight from source: `docs/index.html` and `docs/rpg/index.html` load native ES modules, with no build step. `python3 -m http.server -d docs` is enough to play locally.

Deploying to GitHub Pages (`bash scripts/deploy-gh-pages.sh`) stages a copy of `docs/` and then:

1. **Bundles** the two entry points (`js/app.js`, `rpg/js/main.js`) with esbuild into `site/` (`scripts/build-site-bundles.sh`), so the live site boots from a handful of requests instead of a ~100-file module graph. Phaser stays external (loaded from jsDelivr). If bundling fails, the unbundled tree ships instead.
2. **Writes an import map** and **stamps asset URLs** with the commit SHA (`generate-docs-importmap.py`, `stamp-docs-asset-sha.sh`) for cache busting.
3. Drops the Markdown guide sources, then commits the result to the `gh-pages` branch, which Pages serves from `/docs`.

`node scripts/validate-docs-imports.mjs` guards the module graph, and `scripts/smoke-test-site-bundle.py` boots the bundled build in Chromium.

The Quarto docs site (`_quarto.yml`, `index.qmd`) is rendered and published separately.

## Extension points

See [Adding Activities](adding-activities.md) for plugging in new games.

## Testing

- Unit tests per module in `tests/`, plus scripted menu walks (`test_casino_navigation.py`, `test_cli_menu_walk.py`)
- Cross-engine parity tests against `docs/js` (`test_cross_engine_parity.py`)
- Node and Playwright suites for the browser surfaces
- Injectable deterministic RNG for tests only

See [Testing](testing.md).
