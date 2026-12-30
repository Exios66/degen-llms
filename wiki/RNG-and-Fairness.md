# RNG and Fairness

Every card, spin, roll and race in The Mandalay Bay is drawn by a secure random generator, and every betting game tells you what it costs to play. This page explains both, and how to check them yourself.

![The odds room, with a bar for each game showing the share of every bet the house keeps](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/odds.jpg)

_Unofficial fan-made parody; not affiliated with or endorsed by MGM Resorts or any other brand named. For adults 18 and over. All chips are play money._

## How results are drawn

| Version | Generator | Where |
|---------|-----------|-------|
| Browser | `crypto.getRandomValues()` | `docs/js/secure-random.js` |
| Python CLI | `secrets.SystemRandom()` | `blackjack/rng.py` |

Both take their numbers from your computer's own source of secure randomness. Nobody can predict them, and they do not remember what came before. A wheel that has landed on red six times is no more likely to land on black.

- **Cards** are shuffled with the Fisher-Yates method, which makes every order equally likely.
- **Whole numbers**, such as a die or a roulette pocket, are drawn so that no result comes up more often than another.
- **Reels** are drawn one at a time from each machine's strip.
- **Games, fights, races and prices** are drawn from the same probability model that sets the odds.

In most games the result is drawn and paid before the animation starts. What you watch is a picture of something already decided, so skipping it or closing the tab changes nothing.

### Randomness that decides nothing

Some things only need to look random. In the game's own browser code, the ordinary `Math.random()` picks which quip a dealer says, and nothing else. `node scripts/validate-docs-imports.mjs` fails if it turns up anywhere it is not on the list. Scenery and animation use a repeatable generator, so a room looks the same each time you visit. In Python, the ordinary `random` module covers the same ground: animations and quips. It also runs the practice deals a Hold'em opponent uses to judge its hand.

## The odds card

All eleven betting games have an odds card. Look for the odds button at the table. On a slot machine it is part of the paytable, and in Hold'em, which has no house edge, it shows your chances instead. For each bet the card lists:

| Column | Meaning |
|--------|---------|
| **Pays** | What you win |
| **Chance** | How often the bet wins |
| **House edge** | The share of each bet the casino keeps in the long run |

### What each game costs

| Game | Plainest bet | House edge |
|------|--------------|------------|
| Texas Hold'em | Playing the other guests | None |
| Blackjack | Six decks, played by the book | 0.53% |
| Craps | Pass line | 1.41% |
| Trading | Options held to expiry | About 2.1% to 2.4% |
| Roulette | Any bet | 2.70% |
| Sports book | Spread | About 4.5% |
| Slots | Standard stakes | About 5.5% |
| Racing, dressage, jumping | Win | About 17% |
| Lottery | Any ticket | 26% to 38% |

Slots run from about 11% at penny stakes to 3% at No Limit. See [Slot Machines](Slot-Machines#what-the-machines-pay-back).

### Where the figures come from

Nobody types the figures in. Each game has a small module in `docs/js/odds/` that reads the game's own rules, paytables and reels, and works the numbers out from them. Change a payout in the game and its odds card changes too.

| Game | How it is worked out |
|------|----------------------|
| Roulette | Counts the winning pockets for every spot on the felt |
| Craps | Exact fractions from the 36 ways two dice can land |
| Blackjack | Works through every hand the dealer can end with and the book play for each of yours. Your own draws use a close approximation |
| Hold'em | Counts every seven-card hand, and plays out the most common all-in match-ups |
| Slots | Goes through every line the reels can show, bonus rounds included |
| Lottery | Counts every draw, and every ticket in a print run |
| Sports book | Takes the chance of each result from the model that plays the games |
| Trading | Prices each contract with the same market model that moves the prices |
| Racing, dressage, jumping | Multiplies each runner's chance by the price at the window, over many fresh cards |

### How the figures are checked

A formula can be wrong, so a second program plays the games and compares.

```bash
node scripts/smoke-test-odds.mjs
```

It takes a minute or two and needs only Node. For every game it checks that the card is complete and sensible, then runs that game's own test from `scripts/odds-checks/`.

| Game | What the check does |
|------|---------------------|
| Roulette | Settles all 157 spots on all 37 pockets, then spins 400,000 times |
| Craps | Compares every bet with its exact fraction, then rolls 400,000 times |
| Blackjack | Plays 90,000 hands by the book, and checks that the book never gives up more than a sliver of a bet |
| Hold'em | Compares its counts with the published totals for seven-card hands |
| Slots | Checks all 37 machines at all five tiers, then plays 250,000 spins on each of four |
| Lottery | Scores every possible digit draw, and prints 4,000 tickets of each scratch game to see that they show what they pay |
| Sports book | Checks that every posted price costs the bettor something, then plays each kind of game thousands of times |
| Trading | Checks every listed option, then trades tens of thousands of contracts |
| Racing, dressage, jumping | Checks that no ticket favours the player, then settles thousands of tickets on real results |

If a played result strays further from the card than chance allows, the check fails.

The pool deck and the Velvet Ledger have small wagers of their own. `node scripts/smoke-test-venue-odds.mjs` checks those.

The Python CLI has its own engines. Tests in `tests/` play both versions with the same draws and check that they agree. `tests/test_casino_activities.py`, `tests/test_lottery.py`, `tests/test_trading_desk.py` and `tests/test_racing_tote.py` check the Python figures.

## The Odds Room

Open **Odds room** from the casino lobby.

- **What each game costs** lines up the games from cheapest to dearest.
- **How a night could go** takes a game, a budget, a bet size and a number of rounds, and plays that night 600 times. You see the usual range of results, how often you went broke, and how often you came out ahead.
- **Your luck so far** compares your own results with what the odds predict, and tells you whether you have been lucky.

**Player stats** makes the same comparison for each game you have played.

## A record of every chip

The wallet writes down every bet, win and refund with its time. Read it at the Cashier. See [Chip Economy](Chip-Economy).

## Tests

Tests need the same result every time, so they pass in a generator that repeats. The games use the secure generators above.
