# Table Games

Table Games floor activities: **Texas Hold'em**, **Mandalay Roulette**, and **Craps** (plus [Blackjack](Blackjack)).

![Table Games floor in the web terminal](images/table-games.png)

Minimum bet: **10 chips** for blackjack and Hold'em, **5 chips** for roulette and craps (raised by the stake tier you pick).

## Texas Hold'em

No-limit Texas Hold'em at a **5-player table** — you plus four bots.

### Game flow

```
Preflop → Flop → Turn → River → Showdown
```

Each street has a full betting round. Players can check, call, raise (custom amount), fold, or go all-in.

### Key features

| Feature | Detail |
|---------|--------|
| Players | 5 total (1 human, 4 bots) |
| Betting | No-limit — raise any amount up to stack |
| Buy-in | Persists across hands; stack accrues wins/losses |
| Bot AI | Raises, calls, folds based on hand strength |
| Street display | Visual timeline shows current street |
| Action log | Full history of bets and bot actions |

### Controls (web / RPG)

- **Fold / Check / Call** — standard actions
- **Raise** — enter custom amount or use min-raise
- **All-in** — bet entire stack
- **Leave table** — remaining stack credited to wallet

### Implementation

| Path | Role |
|------|------|
| `poker/holdem.py` | Python table engine |
| `poker/hand_eval.py` | Hand ranking |
| `docs/js/holdem/game.js` | Browser mirror |
| `mandalay_bay/activities/holdem.py` | CLI activity |

## Roulette

European single-zero wheel (**0–36**). Zero loses every outside bet.

### Bet types

| Bet | Pays |
|-----|------|
| Straight up (any single number 0–36) | 35:1 |
| Red / black | 1:1 |
| Odd / even | 1:1 |
| Low (1–18) / high (19–36) | 1:1 |
| Dozens (1–12, 13–24, 25–36) | 2:1 |

There are no split, street, corner, six-line, or column bets.

### Features

- **Spin history** — animated, dynamically updating result strip (web)
- **Last wager remembered** — default bet input retains previous amount

### Implementation

| Path | Role |
|------|------|
| `mandalay_bay/activities/roulette.py` | CLI activity |
| `docs/js/roulette.js` | Browser engine + history |
| `docs/rpg/js/systems/overlays/RouletteOverlay.js` | RPG overlay |

## Craps

Classic dice table with Pass Line, Don't Pass, and side bets.

### Phases

| Phase | Description |
|-------|-------------|
| **Come-out** | No point set — 7/11 wins Pass Line; 2/3/12 loses |
| **Point** | Point number established — roll point before 7 to win |

### Bets

| Bet | Description |
|-----|-------------|
| **Pass Line** | Bet with the shooter |
| **Don't Pass** | Bet against the shooter |
| **Field** | One-roll bet on 2, 3, 4, 9, 10, 11, or 12 |
| **Any Craps** | One roll: 2, 3, or 12 — 7:1 |
| **Any Seven** | One roll: 7 — 4:1 |
| **Hard Ways** | 4 or 10 (7:1), 6 or 8 (9:1) as doubles before easy or seven-out |

### Features

- Animated dice display (web)
- Point marker on table
- Roll history
- Dealer quips from Dice Delgado

### Implementation

| Path | Role |
|------|------|
| `mandalay_bay/craps.py` | Python engine |
| `docs/js/craps.js` | Browser mirror |
| `mandalay_bay/activities/craps.py` | CLI activity |
| `docs/js/ui/craps-renderers.js` | Table screen the RPG mounts too |

## Stake tiers

All table games respect the selected stake tier. See [Casino Offerings](Casino-Offerings).

## Pixel RPG

Roulette and hold'em launch from their pit NPCs on the casino carpet, and **Stickman Stan** runs the craps rail on the north floor — he'll call you over if you walk through his sightline twice. See [Pixel RPG](Pixel-RPG-Simulator).
