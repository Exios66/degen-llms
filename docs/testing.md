# Testing

The project has three layers of tests: a pytest suite for the Python engine and CLI (490+ tests), Node scripts that load the browser modules directly, and Playwright scripts that drive the real pages in Chromium.

## Running tests

```bash
pip install -e ".[dev]"                 # pytest + ruff
python3 -m pytest -q                    # all Python tests
python3 -m pytest tests/test_casino_chips.py -v
python3 -m pytest -k navigation -v
ruff check .                            # rules and excludes in pyproject.toml
```

Browser engine, wiring, and RPG data regressions run under Node, without a browser:

```bash
node scripts/validate-docs-imports.mjs
for script in scripts/smoke-test-*.mjs scripts/test-*-regressions.mjs; do
  node "$script" || exit 1
done
```

The browser suites need Playwright and its Chromium build (`pip install playwright && python3 -m playwright install chromium`). Each script serves `docs/` itself on a free local port. They load Phaser from jsDelivr, so they need network access:

```bash
python3 scripts/smoke-test-web.py                  # terminal + RPG journey, mobile layout
python3 scripts/test-terminal-browser-regressions.py
python3 scripts/test-web-interaction-gaps.py       # launch params, deep links, keys, guide, credits, 404s
python3 scripts/smoke-test-site-bundle.py          # esbuild bundle (uses npx)
python3 scripts/test-rpg-browser-regressions.py    # wardrobe, perks, exit confirm, clock
```

To verify both distributable wheels, install `build` and `setuptools>=77`, then run `python3 scripts/smoke-test-packages.py` (use a virtualenv; some distro Pythons ship an incompatible setuptools).

[`scripts/README.md`](https://github.com/Exios66/degen-llms/blob/main/scripts/README.md) indexes every script.

## What CI runs

`.github/workflows/checks.yml` runs on pushes to `main`, pull requests, and manual dispatch:

| Job | What it runs |
|-----|--------------|
| **lint** | `ruff check .` (rules and excludes in `pyproject.toml`) |
| **python** | `pytest -q` on Python 3.11, 3.12, and 3.13, with Node 22 so the cross-engine parity tests run |
| **packages** | `scripts/smoke-test-packages.py` |
| **web** | `validate-docs-imports.mjs`, a generated-data drift check (reruns the `_author_*.py` generators and `export_slots_catalog.mjs` and fails if the committed JSON changes), every Node smoke/regression script, then `smoke-test-web.py`, `test-terminal-browser-regressions.py`, `test-web-interaction-gaps.py`, `test-rpg-browser-regressions.py`, and `smoke-test-site-bundle.py` |

## Python test suite (`tests/`)

| Area | Modules |
|------|---------|
| Blackjack and poker engines | `test_cards`, `test_hand`, `test_rules`, `test_table`, `test_blackjack_main`, `test_holdem_table`, `test_poker_hand_eval`, `test_table_game_regressions` |
| Casino activities | `test_casino_activities` (slots paytables, RTP band, registry), `test_craps`, `test_new_casino_games`, `test_arcade`, `test_arcade_slot_regressions`, `test_lottery`, `test_equestrian_sim`, `test_stakes`, `test_dealers` |
| Sports book and markets | `test_sportsbook`, `test_sportsbook_extended`, `test_sport_simulator`, `test_prediction_markets`, `test_market_scenarios`, `test_market_settlement_regressions` |
| Chip economy | `test_casino_chips`, `test_chip_limits`, `test_economy_integrity`, `test_pending_refunds`, `test_bank_account` |
| Resort systems | `test_hotel`, `test_hotel_lifecycle`, `test_room_amenities`, `test_balcony_smoke`, `test_pool_complex`, `test_dining`, `test_casino_amenities`, `test_intoxication`, `test_gentlemans_club`, `test_guest_directory`, `test_staff_manifest`, `test_phone_rapport`, `test_resort_bridge`, `test_resort_service_integrity`, `test_world_cycle`, `test_vegas_time` |
| MGM Rewards | `test_rewards`, `test_rewards_integration`, `test_rewards_perks` |
| Saves | `test_saves`, `test_save_version_migration` (browser saves are refused using the real fixture `tests/fixtures/web_v8_save.json`) |
| CLI navigation | `test_casino_navigation`, `test_cli_menu_walk` (drives the real menus), `test_cli_exit_regressions`, `test_cli_interrupt_refunds` |
| Cross-engine parity | `test_cross_engine_parity` — data twins byte-equal; slot machines, activities, rewards tiers, stake tiers, and other constants match `docs/js` (needs Node, otherwise skipped) |
| Repo tooling | `test_deploy_scripts` (deploy logs stay local, git identity per command), `test_repo_tooling` (versions agree, CI lists every suite, Quarto config, Posit publish allowlist) |

`tests/conftest.py` keeps every test away from your real home directory.

## Node and Playwright scripts (`scripts/`)

| Script | Coverage |
|--------|----------|
| `validate-docs-imports.mjs` | Import graph, no inline `?v=` tokens, `Math.random()` only in the cosmetic allowlist |
| `smoke-test-rpg.mjs` | RPG world data, dialogue, quests, perks, and wiring (about 6,000 checks) |
| `smoke-test-*.mjs` (others) | Arcade, balcony, front desk, economy, horse sprites, salon, lounges, refunds, pool overlay, rewards phone, Strip limo, viewport fit |
| `test-*-regressions.mjs` | Arcade/slots, markets, resort economy, runtime performance, and table-game regressions |
| `smoke-test-web.py` | Full terminal and RPG journey in Chromium, including phone viewports |
| `test-terminal-browser-regressions.py`, `test-web-interaction-gaps.py` | Browser-only terminal fixes |
| `smoke-test-site-bundle.py` | The esbuild bundle the live site boots from |
| `test-rpg-browser-regressions.py` | Browser-only RPG fixes |

## Deterministic RNG in tests

Blackjack tests inject a seeded RNG:

```python
class SeededRandom:
    def __init__(self, seed: int) -> None:
        self._rng = random.Random(seed)

    def randrange(self, start: int, stop: int) -> int:
        return self._rng.randrange(start, stop)
```

Production code always uses `secrets.SystemRandom()`. See [RNG and Fairness](rng.md).

## Navigation integration tests

`test_casino_navigation.py` and `test_cli_menu_walk.py` use a `ScriptedUI` that feeds predetermined inputs, so menu flows are checked without manual interaction.

## Writing new tests

1. Prefer unit tests for pure logic (payouts, odds, hand values)
2. Use scripted I/O for menu navigation
3. Keep tests fast — no network, no filesystem side effects outside `tmp_path`
4. When a rule exists in both Python and `docs/js`, extend the parity test
5. Run the full suite before committing

## Manual smoke test checklist

- [ ] Launch casino, complete welcome screen
- [ ] Visit each floor and return with `0`
- [ ] Play one hand of blackjack, verify wallet updates
- [ ] Spin slots, verify debit/credit
- [ ] Place and settle a sports wager
- [ ] Buy chips at Cashier, view ledger
- [ ] Read Casino Guide sections
- [ ] Leave casino
