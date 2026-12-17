# RNG and Fairness

Every roll that decides an outcome or moves chips in **The Mandalay Bay** uses an OS-backed cryptographically secure generator. A handful of purely cosmetic effects (particle jitter, dealer quips) still use the platform's ordinary PRNG; they are listed below. No outcome is manipulated.

## Python (CLI)

```python
from blackjack.rng import SECURE_RANDOM  # secrets.SystemRandom() singleton
```

`SECURE_RANDOM` drives every chip- or outcome-affecting roll in `mandalay_bay/`, `blackjack/`, and `poker/`:

- Card shuffles: **Fisher–Yates** via `fisher_yates_shuffle()`
- Slot reels: weighted symbol selection per reel
- Roulette wheel, craps dice, lottery draws, horse races
- Sports scores: strength-based simulation with secure randomness
- Prediction market price drift: secure random walk
- Resort extras: Velvet Ledger payouts and tip-backs, pool vignettes, dining encounters, arcade cabinets, pit-boss comps, rewards member ids, room numbers and reservation codes

Cosmetic only (module `random`): the reel-spin animation and dice faces in `mandalay_bay/terminal_fx.py`, and the default dealer quip pick in `mandalay_bay/dealers.py`.

## Browser (web terminal + RPG)

```javascript
import { secureRandom, secureRandomInt } from "./secure-random.js"; // crypto.getRandomValues()
```

`docs/js/secure-random.js` (re-exported by `core.js`) backs every outcome roll in `docs/js/` — cards, wheels, dice, reels, the lottery, races, Velvet Ledger, bar and dining encounters, pit-boss comps, and arcade gameplay — and the pixel RPG's House of Blues rhythm patterns and Strip Drive tip pickups.

The remaining `Math.random()` calls are cosmetic:

| File | Use |
|------|-----|
| `docs/js/arcade/gfx/fx.js` | Particle spread, speed, and size jitter |
| `docs/js/arcade/games/showgirlBeat.js` | Screen-shake offsets |
| `docs/js/arcade/games/neonInvaders.js` | Background star twinkle phase |
| `docs/js/dealers.js` | Dealer quip text |
| `docs/js/phone-contacts.js` | Phone message id suffix |
| `docs/rpg/js/scenes/GameScenes.js` | Tween timing |

`node scripts/validate-docs-imports.mjs` enforces this: each `docs/js` file has an exact allowed `Math.random()` count, so a new gameplay roll cannot slip in.

## What is NOT random

| System | Behavior |
|--------|----------|
| **History prediction markets** | Fixed resolutions based on documented historical truth |
| **Blackjack basic strategy bots** | Deterministic decision tables (not RNG) |
| **MGM Rewards tiers** | Threshold-based on lifetime wagered |

## Testing vs production

Unit tests inject a **seeded RNG** for reproducibility (for example `SeededRandom` in `tests/test_cards.py`, or an injected `rng` for dining encounters). This is test-only. Production code always uses the secure generators above.

## Audit trail

The chip wallet ledger records every wager and payout with timestamps. Player Stats track per-activity net results. There are no hidden adjustments beyond the documented game rules and paytables.

## Parody payouts

The odds are honest, but the paytables are not realistic: slot machines are deliberately tuned to pay back more than they take in, and the stake-tier payout boost multiplies wins further. It is a satirical game, not a gambling simulator. See [Slot Machines](Slot-Machines#parody-economics).

## Paytable transparency

- Slot paytables shown when you sit at a machine
- Blackjack rules documented in [Blackjack](Blackjack) and the in-game Casino Guide
- Sports odds displayed on the board before wagering
- Prediction market prices shown at purchase time
