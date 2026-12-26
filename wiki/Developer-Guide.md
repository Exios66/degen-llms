# Developer Guide

How to set up The Mandalay Bay, add to it, test it and publish it. Read [Architecture](Architecture) first for how the parts fit together.

## Set up

```bash
git clone https://github.com/Exios66/degen-llms.git
cd degen-llms
pip install -e ".[dev]"
```

You need Python 3.11 or later. The Node checks use Node 22. The game itself has nothing to install.

Play the Python CLI:

```bash
python3 -m mandalay_bay
```

Play the browser game from your copy, then open http://localhost:8000:

```bash
python3 -m http.server -d docs
```

The casino is at `/` and the resort walk is at `/rpg/`.

## Adding a game

A complete game has five parts:

| Part | Where |
|------|-------|
| The rules, twice | `docs/js/your_game.js` and `mandalay_bay/` |
| The screen | `docs/js/ui/your-game-renderers.js` |
| The odds | `docs/js/odds/your_game.js` |
| A place in the walk | `docs/rpg/js/systems/HostedEncounters.js`, and a person or prop that opens it |
| The tests and the guide | `tests/`, `scripts/odds-checks/`, `docs/your-game.md` |

### 1. Write the rules

Keep the rules away from the screen. A function, called `play` in the examples below, should take a bet and a random source, and return what happened. That makes the rules easy to test, and it lets the odds module use them too.

Use the secure random source for anything that decides an outcome:

| Language | Use |
|----------|-----|
| JavaScript | `secureRandom` or `secureRandomInt` from `docs/js/secure-random.js` |
| Python | `SECURE_RANDOM` from `blackjack/rng.py` |

`scripts/validate-docs-imports.mjs` rejects new uses of `Math.random()`.

### 2. Build the screen

Screens live in `docs/js/ui/`. Export one function that takes the shared context and returns named screens.

```js
export function buildYourGameRenderers(ctx) {
  const { el, banner, goBack } = ctx;

  function renderTable() {
    const { wallet } = ctx.session;
    return el("div", {}, [
      banner("Your Game"),
      el("button", {
        type: "button", className: "btn primary", textContent: "Play for 10",
        onclick: () => {
          if (!wallet.debit(10, "your_game", "Your Game bet")) return;
          const win = play(10);
          if (win) wallet.credit(win, "your_game", "Your Game pays");
          ctx.recordActivityResult("your_game", win - 10, 1);
          ctx.persist();
          ctx.render();
        },
      }),
      el("button", { type: "button", className: "btn", textContent: "Back", onclick: () => goBack() }),
    ]);
  }

  return { "your-game": renderTable };
}
```

Then join it up:

1. Add the game to `ACTIVITIES` in `docs/js/core.js`, with an id, a name, a floor, a minimum bet and a description. A new floor also goes in `FLOOR_ORDER`.
2. Add the screens to `RENDERERS` in `docs/js/app.js`.
3. Point the game at its screen in `TABLE_VIEWS` in `docs/js/ui/home-renderers.js`.

`docs/js/ui/table-kit.js` has chips, chip trays, the dealer, win effects and the odds button. Use them so your table matches the others.

**Good manners for a screen**

- Settle the bet and save before you animate.
- Every action needs a real button and a key.
- Say the result in words, not only with color or movement.
- Follow the player's game speed and reduced motion settings.
- Check it at phone width.

### 3. Work out the odds

Add `docs/js/odds/your_game.js` and list it in `docs/js/odds/index.js`. It must calculate its figures from your rules or paytable. Do not type them in.

```js
export function report(params) {
  return {
    title: "Your Game",
    lead: "One sentence a new player should know.",
    rows: [{ bet: "Main bet", pays: "1 to 1", chance: 0.49, edge: 0.02 }],
    method: "How the figures were worked out, in one sentence.",
  };
}

export function sampler(params) {
  return { bet: "Main bet", edge: 0.02, sd: 1, draw: (random) => (random() < 0.49 ? 1 : -1) };
}
```

Then add a check in `scripts/odds-checks/` that plays the real rules and compares.

### 4. Give it a place in the walk

1. Add an entry to `docs/rpg/js/systems/HostedEncounters.js`:

   ```js
   your_game: { view: "your-game", activityId: "your_game", stakeFor: "your_game", title: "Your Game" },
   ```

   Leave out `stakeFor` if the player should not choose a stake first.

2. Add your screens to `docs/rpg/js/systems/TerminalHostOverlay.js`.
3. Let someone offer it. Either give a prop a `use` in the room's dressing, or give a person a reply that opens it. See [the design document](https://github.com/Exios66/degen-llms/blob/main/docs/rpg/GDD.md).

`node scripts/smoke-test-rpg.mjs` fails if a hosted game is never offered to the player.

### 5. Add it to the Python CLI

Create `mandalay_bay/activities/your_game.py`:

```python
from mandalay_bay.activities.base import Activity, ActivityInfo
from mandalay_bay.session import PlayerSession


class YourGameActivity(Activity):
    info = ActivityInfo(
        id="your_game",
        name="Your Game",
        floor="Table Games",
        description="Short description for the floor menu.",
        min_bet=10,
    )

    def run(self, session: PlayerSession, ui) -> None:
        session.record_visit(self.info.id)
        if not self.can_enter(session):
            ui.error(f"You need at least {self.info.min_bet} chips.")
            ui.pause()
            return

        ui.chip_line(session.wallet.balance)
        bet = ui.prompt_int("Your bet", self.info.min_bet, session.wallet.balance)
        session.wallet.debit(bet, self.info.id, "Your Game bet")
        win = play(bet)
        if win:
            session.wallet.credit(win, self.info.id, "Your Game pays")
        session.record_result(self.info.id, win - bet, bets=1)
        ui.pause()
```

Add it to `ALL_ACTIVITIES` in `mandalay_bay/activities/registry.py`. The lobby menu picks it up from there. Add a help section and a line in `GUIDE_TOPICS` in `mandalay_bay/help_text.py`.

The id, name, floor, minimum bet and description must match the JavaScript. A parity test compares them.

#### The wallet

| To do this | Python | JavaScript |
|------------|--------|------------|
| Take a bet | `wallet.debit(amount, id, text)` | `wallet.debit(amount, id, text)` |
| Pay a win | `wallet.credit(amount, id, text)` | `wallet.credit(amount, id, text)` |
| Check funds | `wallet.can_afford(amount)` | `wallet.canAfford(amount)` |

`debit` returns false when there are not enough chips, and changes nothing. Always check it, or check the balance first. In Python, return a push with `kind=TransactionKind.PUSH`.

#### CLI menus

- `ui.banner()` for a heading, and `ui.chip_line()` before a bet
- `ui.menu_choice()` for a menu. It returns 0 for back
- `ui.pause()` before you return to the lobby

### 6. Write the guide

Add `docs/your-game.md`, link it from [the documentation index](https://github.com/Exios66/degen-llms/blob/main/docs/README.md), and list it in `_quarto.yml` under `render`, the menu and the sidebar. Add a matching page in `wiki/`. Say what the game is, how to play, what it pays and what it costs.

## Adding a room or a person

Rooms and people in the resort walk are data. The [design document](https://github.com/Exios66/degen-llms/blob/main/docs/rpg/GDD.md) has step by step instructions for both. After a change, run:

```bash
node scripts/check-rooms.mjs
node scripts/smoke-test-rpg.mjs
```

## Testing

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

A full list of what each script covers is in [the testing guide](https://github.com/Exios66/degen-llms/blob/main/docs/testing.md).

### What runs on every change

`.github/workflows/checks.yml` runs on pull requests and on pushes to `main` when the Checks workflow is switched on in GitHub.

| Job | Runs |
|-----|------|
| **lint** | `ruff check .` |
| **python** | pytest on Python 3.11, 3.12 and 3.13, with Node for the parity tests |
| **packages** | Builds the Python packages and installs them |
| **web** | Imports, rooms, generated data, every engine script, then every browser suite |

The generated data step runs the authoring scripts again and fails if the result differs from what is committed. If it fails for you, run the script and commit the output.

### Writing a test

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

The game itself always uses the secure source. See [RNG and Fairness](RNG-and-Fairness).

### A quick look by hand

Before you publish, spend five minutes in the game.

- [ ] Start a new save in the casino and play a hand of blackjack
- [ ] Open an odds card, then the odds room
- [ ] Walk the resort in 3D with the same save, and see that the chips match
- [ ] Open a game by talking to someone
- [ ] Reload, and see that nothing was lost
- [ ] Do it once more on a phone
- [ ] Run `python3 -m mandalay_bay --no-save` and visit a floor

## Publishing

Nothing is published automatically. Each command is run by hand.

| What | Command |
|------|---------|
| The live game | `bash scripts/deploy-gh-pages.sh`, then `bash scripts/verify-gh-pages-live.sh` |
| This wiki | `bash scripts/sync-github-wiki.sh` |
| The documentation site | `quarto render`, then follow the [publishing notes](https://github.com/Exios66/degen-llms/blob/main/dev-notes/posit-publish.md) |

The live game is served from the `/docs` folder of the `gh-pages` branch. It can also be deployed from the Actions tab.

Wiki pages are written in the `wiki/` folder and reviewed like code. Edits made on GitHub's wiki pages are replaced at the next sync. Pictures come from `docs/assets/screenshots/`.
