# Developer Guide

Guide for contributors extending **The Mandalay Bay**.

## Development setup

```bash
git clone https://github.com/Exios66/degen-llms.git
cd degen-llms
pip install -e ".[dev]"
python3 -m pytest -q    # 490+ tests
```

Requires **Python 3.11+**. Runtime uses stdlib only; dev deps add pytest and ruff.

## Adding a new activity

### Step 1: Create the activity module

Create `mandalay_bay/activities/your_game.py`:

```python
from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.session import PlayerSession

class YourGameActivity(Activity):
    info = ActivityInfo(
        id="your_game",
        name="Your Game Name",
        floor="Table Games",
        description="Short description for the floor menu.",
        min_bet=10,
    )

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)

        if not self.can_enter(session):
            ui.error(f"Minimum bet is {self.info.min_bet} chips.")
            ui.pause()
            return

        session.wallet.debit(bet, self.info.id, "Wager description")
        session.wallet.credit(win, self.info.id, "Win description")
        session.record_result(self.info.id, net, bets=1)
        ui.pause()
```

### Step 2: Register the activity

Add to `mandalay_bay/activities/registry.py`:

```python
from mandalay_bay.activities.your_game import YourGameActivity

ALL_ACTIVITIES = [
    # ...existing...
    YourGameActivity(),
]
```

If using a new floor, add it to `FLOOR_ORDER`.

### Step 3: Add help text

Add a section to `mandalay_bay/help_text.py` and update the help menu in `mandalay_bay/hub.py`.

### Step 4: Browser mirror

Create `docs/js/your_game.js` mirroring Python logic. Wire into `docs/js/app.js` and optionally add an RPG overlay.

### Step 5: Write tests

```python
def test_your_game_can_enter():
    activity = YourGameActivity()
    session = PlayerSession(wallet=ChipWallet(balance=100))
    assert activity.can_enter(session)
```

### Step 6: Document

Add `docs/your-game.md`, link from `docs/README.md`, register the page in `_quarto.yml`, and add a matching wiki page.

## Wallet conventions

| Operation | Method |
|-----------|--------|
| Place bet | `wallet.debit(amount, activity_id, description)` |
| Pay winner | `wallet.credit(amount, activity_id, description)` |
| Net adjustment | `wallet.apply_delta(delta, activity_id, description)` |
| Refund/push | `wallet.credit(stake, activity_id, "Push", kind=TransactionKind.PUSH)` |

Always check `wallet.can_afford(amount)` or handle `debit()` returning `False`.

## UI conventions (CLI)

- Show `ui.chip_line(session.wallet.balance)` before wagers
- Use `ui.menu_choice()` for menus (returns 0 on back)
- Use `ui.pause()` before returning to the lobby
- Use `ui.banner()` for section headers

## RNG requirements

Use `blackjack.rng.SECURE_RANDOM` (Python) or `secureRandom` / `secureRandomInt` from `docs/js/secure-random.js` (browser) for every outcome or chip roll. Never use `random` or `Math.random()` for gameplay; `scripts/validate-docs-imports.mjs` rejects new `Math.random()` calls in `docs/js`.

See [[RNG-and-Fairness]].

## Testing

```bash
python3 -m pytest -q                         # 490+ Python tests
ruff check .
node scripts/validate-docs-imports.mjs
for script in scripts/smoke-test-*.mjs scripts/test-*-regressions.mjs; do node "$script" || exit 1; done
python3 scripts/smoke-test-web.py            # Playwright; also test-terminal-browser-regressions.py,
                                             # test-web-interaction-gaps.py, smoke-test-site-bundle.py,
                                             # test-rpg-browser-regressions.py
```

CI (`.github/workflows/checks.yml`) runs ruff, pytest on Python 3.11–3.13 (with Node, so the cross-engine parity tests run), the package smoke test, a generated-data drift check, and the Node and Playwright web suites (including the RPG browser regressions). See [Testing](https://github.com/Exios66/degen-llms/blob/main/docs/testing.md) for the suite map.

### Deterministic RNG in tests

Blackjack tests inject a seeded RNG. Production always uses `secrets.SystemRandom()`.

### Manual smoke test checklist

- [ ] Launch casino, complete welcome screen
- [ ] Visit each floor and return with `0`
- [ ] Play one hand of blackjack, verify wallet updates
- [ ] Spin slots, verify debit/credit and last-bet persistence
- [ ] Place and settle a sports wager
- [ ] Buy chips at Cashier, view ledger
- [ ] Play Hold'em through flop → turn → river
- [ ] Roll craps, buy lottery ticket
- [ ] Read Casino Guide sections
- [ ] Leave casino

## GitHub Pages deployment

Deploys are manual; there is no push or schedule trigger:

```bash
bash scripts/deploy-gh-pages.sh              # mirror main/docs to gh-pages (esbuild bundle + asset stamp)
# or: gh workflow run deploy-gh-pages.yml    # workflow_dispatch only
./scripts/verify-gh-pages-live.sh            # live verification
```

Pages source must be **Deploy from branch → `gh-pages` → `/docs`**. Deploy logs stay local in `.git/gh-pages-logs/` (see `dev-notes/deploy-logs.md`).

## Docs site (Quarto)

```bash
quarto render       # needs Quarto and a Python with jupyter
```

Publishing the rendered site to Posit Connect Cloud is covered in `dev-notes/posit-publish.md`.

## Wiki maintenance

Wiki pages live in `wiki/` (reviewed in PRs). Themed navigation uses `_Sidebar.md`, footer uses `_Footer.md`, and screenshots live in `wiki/images/`. Publish to GitHub manually — **no Actions automation**:

```bash
bash scripts/sync-github-wiki.sh
```

Requires push access to `Exios66/degen-llms.wiki.git`.

## Project structure

See [[Architecture]] for the full package map.
