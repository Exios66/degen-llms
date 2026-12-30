# Adding Activities

How to add a new game to The Mandalay Bay, so that it works in the casino, the resort walk and the Python CLI.

A complete game has five parts:

| Part | Where |
|------|-------|
| The rules, twice | `docs/js/your_game.js` and `mandalay_bay/` |
| The screen | `docs/js/ui/your-game-renderers.js` |
| The odds | `docs/js/odds/your_game.js` |
| A place in the walk | `docs/rpg/js/systems/HostedEncounters.js`, and a person or prop that opens it |
| The tests and the guide | `tests/`, `scripts/odds-checks/`, `docs/your-game.md` |

Read [Architecture](architecture.md) first if the names here are new to you.

## 1. Write the rules

Keep the rules away from the screen. A function, called `play` in the examples below, should take a bet and a random source, and return what happened. That makes the rules easy to test, and it lets the odds module use them too.

Use the secure random source for anything that decides an outcome:

| Language | Use |
|----------|-----|
| JavaScript | `secureRandom` or `secureRandomInt` from `docs/js/secure-random.js` |
| Python | `SECURE_RANDOM` from `blackjack/rng.py` |

`scripts/validate-docs-imports.mjs` rejects new uses of `Math.random()`.

## 2. Build the screen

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

## 3. Work out the odds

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

## 4. Give it a place in the walk

1. Add an entry to `docs/rpg/js/systems/HostedEncounters.js`:

   ```js
   your_game: { view: "your-game", activityId: "your_game", stakeFor: "your_game", title: "Your Game" },
   ```

   Leave out `stakeFor` if the player should not choose a stake first.

2. Add your screens to `docs/rpg/js/systems/TerminalHostOverlay.js`.
3. Let someone offer it. Either give a prop a `use` in the room's dressing, or give a person a reply that opens it. See [the design document](rpg/GDD.md).

`node scripts/smoke-test-rpg.mjs` fails if a hosted game is never offered to the player.

## 5. Add it to the Python CLI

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

### The wallet

| To do this | Python | JavaScript |
|------------|--------|------------|
| Take a bet | `wallet.debit(amount, id, text)` | `wallet.debit(amount, id, text)` |
| Pay a win | `wallet.credit(amount, id, text)` | `wallet.credit(amount, id, text)` |
| Check funds | `wallet.can_afford(amount)` | `wallet.canAfford(amount)` |

`debit` returns false when there are not enough chips, and changes nothing. Always check it, or check the balance first. In Python, return a push with `kind=TransactionKind.PUSH`.

### CLI menus

- `ui.banner()` for a heading, and `ui.chip_line()` before a bet
- `ui.menu_choice()` for a menu. It returns 0 for back
- `ui.pause()` before you return to the lobby

## 6. Test it

```bash
python3 -m pytest -q
node scripts/validate-docs-imports.mjs
node scripts/smoke-test-odds.mjs
node scripts/smoke-test-rpg.mjs
python3 scripts/smoke-test-web.py
```

If the rules use shared numbers, add them to a parity test. See [Testing](testing.md).

## 7. Write the guide

Add `docs/your-game.md`, link it from [the documentation index](README.md), and list it in `_quarto.yml` under `render`, the menu and the sidebar. Add a matching page in `wiki/`. Say what the game is, how to play, what it pays and what it costs.
