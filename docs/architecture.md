# Architecture

How The Mandalay Bay is put together, and why.

## The short version

One resort, three ways in, two copies of the rules.

| Way in | Start it with | Rules | Saves |
|--------|---------------|-------|-------|
| **The casino** | `docs/index.html` | JavaScript, in `docs/js/` | Browser storage |
| **The resort walk** | `docs/rpg/index.html` | The same JavaScript | The same browser saves |
| **The Python CLI** | `python3 -m mandalay_bay` | Python, in `mandalay_bay/`, `blackjack/`, `poker/` | Files on disk |

The casino and the walk share everything except how you move around. The CLI is a full second copy of the rules in Python, and parity tests hold the two copies together.

```mermaid
flowchart TB
  subgraph browser ["In the browser"]
    RULES["docs/js: rules, wallet, clock, saves"]
    ODDS["docs/js/odds: the odds of every game"]
    GFX["docs/js/gfx: 3D kit, people, props"]
    UI["docs/js/ui: every screen"]
    CASINO["app.js: the casino"]
    WALK["docs/rpg: the resort walk"]
  end
  subgraph python ["In Python"]
    PY["mandalay_bay, blackjack, poker"]
    CLI["The Python CLI"]
  end
  RULES --> ODDS
  RULES --> UI
  ODDS --> UI
  UI --> CASINO
  UI --> WALK
  GFX --> WALK
  GFX -->|title scene, venue pictures| CASINO
  PY --> CLI
  PY <-->|parity tests| RULES
```

There is no server. The browser game is plain files, and nothing you do leaves your computer.

## The map of the repository

```
degen-llms/
├── docs/                   The browser game, and the guides you are reading
│   ├── index.html          The casino
│   ├── css/                casino.css is the design system; css/screens/ has one file per group of screens
│   ├── js/
│   │   ├── app.js          Starts the casino and joins the screens together
│   │   ├── core.js         Player session, chip wallet, save format
│   │   ├── world-cycle.js  The resort clock
│   │   ├── *.js            Rules for each game and service
│   │   ├── odds/           One module per game that works out its odds
│   │   ├── ui/             Screens
│   │   ├── gfx/            The 3D kit: props, people, surfaces, quality levels
│   │   └── arcade/         The arcade cabinets
│   ├── vendor/             three.js, stored in the repository
│   └── rpg/                The resort walk
│       ├── js/data/        Rooms, people, conversations, quests, secrets
│       ├── js/systems/     Conversations, quests, menu, map, saves
│       └── js/world3d/     Camera, rooms, furniture, crowds, flat view
├── mandalay_bay/           The resort in Python: hub, hotel, pool, rewards, activities
├── blackjack/              Blackjack engine, also playable by itself
├── poker/                  Hold'em engine
├── tests/                  pytest suite
├── scripts/                Checks, browser tests, data authoring, deploy tools
├── wiki/                   Source of the GitHub Wiki
└── _quarto.yml, *.qmd      The documentation site
```

## The browser game

It is written in plain JavaScript modules with no framework. During development there is no build step.

```bash
python3 -m http.server -d docs
```

### Every screen is built once

A group of screens is a function in `docs/js/ui/` that takes a context and returns named screens.

```js
export function buildOddsRenderers(ctx) {
  return { "odds-room": renderOddsRoom };
}
```

The context carries the session, the screen stack, and helpers such as `ctx.pushView`. The casino's `app.js` builds one context and joins all the groups. The walk's `TerminalHostOverlay.js` builds a matching context and mounts the same functions in a panel over the room. A new screen works in both.

The walk has only two games of its own: the House of Blues drums and Strip Drive. The limo to other resorts runs only in the casino.

### One wallet

`ChipWallet` in `docs/js/core.js` holds the balance and a ledger of every change. Games never set a balance. They take a stake, pay a win or return a push, and each entry names its game. Player stats, the odds room and club status are all read from that ledger.

Results are saved before they are animated. If you close the tab while the wheel is spinning, the bet is already settled.

### Odds come from the engine

Each module in `docs/js/odds/` works out its figures from the same paytables and rules the game is played on. No odds are typed in by hand. A module exports two functions:

| Function | Used by |
|----------|---------|
| `report(params)` | The odds card at a table and the list in the odds room |
| `sampler(params)` | The bankroll simulator, and the comparison in player stats |

`scripts/smoke-test-odds.mjs` plays the real engines and compares.

### Looks

`docs/css/casino.css` holds the colors, type and shared parts such as buttons, cards and tables. Each group of screens adds its own file in `docs/css/screens/`. Fonts are stored in the repository.

The main pictures of venues are photographs of the 3D rooms, taken by `scripts/capture-venue-art.cjs`. The close-up scenes, such as the bars, restaurants and hotel rooms, are taken by `scripts/capture-venue-sets.cjs`. When a room changes, take its picture again.

The Las Vegas around the resort is the real one, ray-traced ahead of time. `docs/assets/skyline/` holds each view as separate layers: the town in six kinds of daylight, and four kinds of lamps. `docs/js/gfx/skyline.js` blends them by the resort's clock behind the outdoor rooms, `skyline-frames.js` shows them in windows and on pages, and `docs/js/gfx/vegas/hours.js` knows where the sun stands. `scripts/skyline/` builds the model and the pictures from open map data, which is credited at the end of [About](about.md). `scripts/capture-city-stills.cjs` takes the stills that pages show first.

Rooms are moving to ray-traced light as well. A room listed in `docs/assets/world/rooms.json` comes as a model, light painted over its surfaces, light for the people in it, and points that hold its reflections. `docs/js/gfx/traced/` reads and lights it, `docs/rpg/js/world3d/TracedRoom.js` puts it into the walk, and the lamps and daylight follow the same clock as the city. A room that is not listed, or whose files do not arrive, is built in code as before. `scripts/realism/README.md` explains the files.

### The resort walk

The walk keeps the game and the drawing apart. `OverworldScene` knows where everyone is and what happens when you press E. A view draws it: `View3D` with three.js, or `FlatView` as a simple map when WebGL is missing. Both answer to the same calls.

Rooms, people, conversations and quests are data. The [design document](rpg/GDD.md) covers all of it.

## The Python CLI

```mermaid
flowchart LR
  MAIN["main.py"] --> SESSION["PlayerSession"]
  SESSION --> WALLET["ChipWallet"]
  MAIN --> HUB["hub.py"]
  HUB --> ACT["Activity.run"]
  ACT --> WALLET
  ACT --> STATS["Player stats"]
```

| Part | File | Job |
|------|------|-----|
| `ChipWallet` | `mandalay_bay/chips.py` | Balance and ledger |
| `PlayerSession` | `mandalay_bay/session.py` | Player, wallet, stats, hotel and club state |
| `Activity` | `mandalay_bay/activities/base.py` | What every game implements: some facts about itself, `can_enter`, and `run` |
| Registry | `mandalay_bay/activities/registry.py` | The list of games and the order of floors |
| `TerminalUI` | `mandalay_bay/display.py` | Menus, prompts, banners and color |

The registry holds twelve games on eight floors. The lobby menu and the Casino guide are both built from it, so their numbers always match.

`blackjack/` does not depend on the casino. Run it by itself with `python3 -m blackjack`, or play it at a casino table, where `blackjack/runner.py` ties it to the wallet. `poker/` holds the hold'em table, the opponents and the hand ranking.

The CLI needs Python 3.11 or later and nothing else.

## Keeping two copies honest

The same rule in two languages will drift unless something checks. The parity tests load the JavaScript under Node and compare it with the Python.

| Test | Compares |
|------|----------|
| `test_cross_engine_parity.py` | Shared data files, slot machines and their returns, the list of games, stake tiers, club tiers, room rates |
| `test_card_table_parity.py` | Blackjack and hold'em |
| `test_wheel_dice_parity.py` | Roulette and craps |
| `test_venue_parity.py` | Pool, dining, bars, the club, the phone |

A few things live in the browser only, such as the limo to other resorts and the Foundation Room. The slot catalog is written once, in `docs/js/slots.js`, and exported for Python by `scripts/export_slots_catalog.mjs`.

## Chance

Every roll that decides an outcome uses a secure generator: `secrets.SystemRandom()` in Python, `crypto.getRandomValues()` in the browser. `scripts/validate-docs-imports.mjs` fails if `Math.random()` appears anywhere except a short list of cosmetic effects. See [RNG and Fairness](rng.md).

## Saves

The browser keeps up to five slots under one key in local storage. The save has a version number, and older saves are updated as they load. The CLI keeps up to five files in `~/.mandalay_bay/saves/`. The two formats do not mix, and the CLI refuses a browser save with a clear message. See [Save Slots](saves.md).

## Build and deploy

The live game is served by GitHub Pages from the `/docs` folder of the `gh-pages` branch. Deploys are started by hand:

```bash
bash scripts/deploy-gh-pages.sh
```

The script copies `docs/` and then:

1. **Bundles** the casino and the walk with esbuild. Large parts, such as the 3D engine, become shared files that load when they are needed. If bundling fails, the plain files are published, and the game still works.
2. **Stamps** every asset with the commit it came from, so browsers fetch the new version.
3. **Publishes** the result to `gh-pages`.

three.js is stored in the repository. To rebuild it from source, run `scripts/vendor/build-three.sh`.

The documentation site is built separately with Quarto.

## Where to go next

- [Adding Activities](adding-activities.md) to add a game
- [The resort walk design document](rpg/GDD.md) to add a room or a person
- [Testing](testing.md) to check your work
