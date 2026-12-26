# Testing

The project is tested in three layers.

| Layer | Tool | What it checks |
|-------|------|----------------|
| Python | pytest | The rules, the CLI menus, saves, and agreement with the browser rules. More than 750 tests |
| Engine | Node | The browser rules, odds, world data and money, without opening a browser |
| Browser | Playwright | The real pages in Chromium, on desktop and phone sizes |

## Run the tests

### Python

```bash
pip install -e ".[dev]"
python3 -m pytest -q
ruff check .
```

To run part of the suite:

```bash
python3 -m pytest tests/test_craps.py -v
python3 -m pytest -k navigation
```

The parity tests need Node. Without it they are skipped.

### Engine

```bash
node scripts/validate-docs-imports.mjs
node scripts/check-rooms.mjs
for script in scripts/smoke-test-*.mjs scripts/test-*-regressions.mjs; do
  node "$script" || exit 1
done
```

### Browser

Install Playwright once:

```bash
pip install playwright
python3 -m playwright install chromium
```

Each script serves `docs/` on a free local port, so nothing else has to be running.

```bash
python3 scripts/smoke-test-web.py
python3 scripts/test-rpg-browser-regressions.py
```

Only `smoke-test-site-bundle.py` needs the network, to fetch esbuild.

## What each check covers

### Python tests

| Area | Tests |
|------|-------|
| Blackjack and poker | `test_cards`, `test_hand`, `test_rules`, `test_table`, `test_blackjack_main`, `test_holdem_table`, `test_poker_hand_eval`, `test_table_game_regressions` |
| Other games | `test_casino_activities`, `test_craps`, `test_new_casino_games`, `test_lottery`, `test_arcade`, `test_arcade_slot_regressions`, `test_racing_tote`, `test_equestrian_sim`, `test_stakes`, `test_dealers` |
| Sports and markets | `test_sportsbook`, `test_sportsbook_extended`, `test_sport_simulator`, `test_prediction_markets`, `test_market_scenarios`, `test_market_settlement_regressions`, `test_trading_desk` |
| Money | `test_casino_chips`, `test_chip_limits`, `test_economy_integrity`, `test_pending_refunds`, `test_bank_account` |
| The resort | `test_hotel`, `test_hotel_lifecycle`, `test_resort_stay`, `test_room_amenities`, `test_balcony_smoke`, `test_pool_complex`, `test_dining`, `test_casino_amenities`, `test_intoxication`, `test_gentlemans_club`, `test_guest_directory`, `test_staff_manifest`, `test_phone_rapport`, `test_resort_bridge`, `test_resort_service_integrity`, `test_world_cycle`, `test_vegas_time` |
| Players' club | `test_rewards`, `test_rewards_integration`, `test_rewards_perks` |
| Saves | `test_saves`, `test_save_version_migration` |
| CLI menus | `test_casino_navigation`, `test_cli_menu_walk`, `test_cli_exit_regressions`, `test_cli_interrupt_refunds` |
| Agreement with the browser | `test_cross_engine_parity`, `test_card_table_parity`, `test_wheel_dice_parity`, `test_venue_parity` |
| Tools and publishing | `test_repo_tooling`, `test_deploy_scripts`, `test_publish_posit_tokens` |

`tests/conftest.py` keeps every test away from your real home folder and saves.

### Engine checks

| Script | Covers |
|--------|--------|
| `validate-docs-imports.mjs` | Every import resolves, and `Math.random()` appears only where it is cosmetic |
| `check-rooms.mjs` | Every door, person and usable thing in the resort walk can be reached on foot |
| `smoke-test-rpg.mjs` | The walk's world: doors, people, conversations, quests, secrets, saves. More than 6,000 checks |
| `smoke-test-odds.mjs`, `smoke-test-venue-odds.mjs` | Published odds against the real engines |
| `smoke-test-economy-integrity.mjs`, `smoke-test-pending-refunds.mjs`, `test-money-screens-regressions.mjs`, `test-resort-economy-regressions.mjs` | The ledger, refunds, the cashier and the bank |
| `test-table-game-regressions.mjs`, `test-arcade-slot-regressions.mjs`, `test-market-settlement-regressions.mjs`, `smoke-test-arcade.mjs`, `smoke-test-racing.mjs` | Games |
| `smoke-test-hotel-salon.mjs`, `smoke-test-carmen-desk.mjs`, `test-resort-stay-regressions.mjs`, `smoke-test-lounge-shops.mjs`, `smoke-test-pool-overlay.mjs`, `smoke-test-balcony-smoke.mjs`, `smoke-test-rewards-phone.mjs`, `smoke-test-strip-limo.mjs` | The resort |
| `smoke-test-skyline.mjs`, `smoke-test-vegas-view.mjs`, `smoke-test-vegas-data.mjs` | The city around the resort: its pictures, what each place looks at, and the hours of the day in every outdoor room |
| `smoke-test-traced.mjs` | The ray-traced rooms: one tone curve with the city, lamps and daylight by the clock, every file there and small enough |
| `smoke-test-people.mjs` | The people: every look can be made, is dressed and small enough; hats, glasses and things in hand; every pose |
| `smoke-test-sound.mjs` | Every room and screen has a sound of its own, and waves stay by the water |
| `smoke-test-horse-sprites.mjs`, `smoke-test-viewport-fit.mjs`, `test-runtime-perf-regressions.mjs`, `test-secure-random-regressions.mjs` | Horse drawing, screen sizes, speed, chance |

### Browser suites

| Script | Covers |
|--------|--------|
| `smoke-test-web.py` | Opens every screen in the casino and the walk, then plays one long visit |
| `test-terminal-browser-regressions.py` | Real bets and keyboard use in the casino |
| `test-web-interaction-gaps.py` | Deep links, launch options, keys, wrong addresses |
| `test-rpg-browser-regressions.py` | The walk. Uses the flat view; add `--webgl` for 3D |
| `test-resort-browser-regressions.py` | Hotel, cashier, stats, guide and Strip screens |
| `test-markets-ui.py` | Lottery counter and trading floor |
| `test-sports-ui.py` | Sports book, prediction markets, fight night |
| `test-sound-places.py` | The sound of every place: what is heard there, and that it stops on leaving |
| `smoke-test-site-bundle.py` | The bundled game that visitors receive |

`smoke-test-packages.py` is a build check rather than a browser suite. It builds the Python packages and installs them in a clean place.

## What runs on every change

`.github/workflows/checks.yml` runs on pull requests and on pushes to `main` when the Checks workflow is switched on in GitHub.

| Job | Runs |
|-----|------|
| **lint** | `ruff check .` |
| **python** | pytest on Python 3.11, 3.12 and 3.13, with Node for the parity tests |
| **packages** | Builds the Python packages and installs them |
| **web** | Imports, rooms, generated data, every engine script, then every browser suite |

The generated data step runs the authoring scripts again and fails if the result differs from what is committed. If it fails for you, run the script and commit the output.

## Writing a test

1. Test the rule directly if you can. Payouts, odds and hand values need no menu.
2. For a menu, use the scripted input in `test_cli_menu_walk.py`.
3. If the rule exists in both languages, add it to a parity test.
4. If it has odds, add a check in `scripts/odds-checks/`.
5. Keep it fast. Use no network, and write only to `tmp_path`.

To make cards or dice predictable in Python, pass in a seeded source:

```python
class SeededRandom:
    def __init__(self, seed: int) -> None:
        self._rng = random.Random(seed)

    def randrange(self, start: int, stop: int) -> int:
        return self._rng.randrange(start, stop)
```

The game itself always uses the secure source. See [RNG and Fairness](rng.md).

## A quick look by hand

Before you publish, spend five minutes in the game.

- [ ] Start a new save in the casino and play a hand of blackjack
- [ ] Open an odds card, then the odds room
- [ ] Walk the resort in 3D with the same save, and see that the chips match
- [ ] Open a game by talking to someone
- [ ] Reload, and see that nothing was lost
- [ ] Do it once more on a phone
- [ ] Run `python3 -m mandalay_bay --no-save` and visit a floor
