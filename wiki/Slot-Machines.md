# Slot Machines

Three-reel and video slot machines on the **Slot Machines** floor — modeled after games found at MGM Mandalay Bay, from penny slots to linked progressives. The catalog holds **37 machines**: 14 on the main floor, 3 High Limit Salon exclusives, and 20 Strip-destination cabinets.

![Slot Machines floor in the web terminal](images/slot-machines.png)

## Stake tiers

Before playing any machine or table game, choose a **stake tier**. Each tier sets the minimum and maximum wager for that session:

| Tier | Range | Target return | Notes |
|------|-------|---------------|-------|
| Penny & Low Limit | $1 to $25 | 89% | Micro stakes |
| Standard | $5 to $100 | 94.5% | Main floor |
| High Limit | $25 to $500 | 96% | High-limit room |
| **401K Contribution** | **$542 to $6,500** | 96.5% | Average U.S. employee deferral (~$542/mo, $6,500/yr cap) |
| **High Roller / No Limit** | **$2,500 to bankroll** | 97% | Salon stakes, no table maximum |

The paytable is the same at every tier. As in a real casino, what changes with the stake is the reel strip: each machine has fewer **blank stops** at higher tiers, so it pays back more. Salon tiers (401K and No Limit) apply across **every** machine and table on the floor.

A progressive jackpot needs the **qualifying bet**, which depends on the machine and the tier and never on your balance: the machine's own maximum within the tier's range, $6,500 at 401K stakes, and at least $2,500 at No Limit.

## Main floor

| Machine | Min bet | Max bet | Type |
|---------|---------|---------|------|
| Mandalay Fortune | $5 | $50 | Classic |
| High Roller | $25 | $500 | High limit |
| **Megabucks** | $1 | $3 | Wide-area progressive |
| Wheel of Fortune | $1 | $25 | Video slot |
| Blazin' 7s | $1 | $25 | Classic |
| Buffalo Gold | $1 | $50 | Video slot |
| Monte Carlo | $1 | $5 | Linked progressive |
| Super Spin | $1 | $5 | Linked progressive |
| Triple Red Hot 7s | $1 | $25 | Classic |
| Double Jackpot | $1 | $25 | Video slot |
| Spooky Link | $1 | $25 | Themed video |
| Wizard of Oz — I'll Get You My Pretty | $1 | $25 | Themed video |
| Emerald Guardian | $1 | $25 | Themed video |
| Tiger and Dragon — Super Bonus | $1 | $50 | Themed video |

Max bet is capped by your current chip balance. Progressive machines display the current jackpot in the machine picker.

## High Limit Salon exclusives

The salon catalog opens at **10,000+ chips** or with the offshore **High Limit marker** perk (a High Roller guest in the pixel RPG gets in at 5,000). Salon play uses the High Limit stake tier.

| Machine | Min bet | Max bet | Type |
|---------|---------|---------|------|
| Obsidian Vault | $100 | $2,500 | Black-glass reels |
| Whale Watch Progressive | $250 | $5,000 | Progressive (salon pool) |
| Chairman Vault | $500 | $10,000 | Three vaults pay 5,000x |

## Destination exclusives

On the web terminal, **Strip Ride** limo / Uber / Lyft travel swaps you onto away-property floors. Each destination adds **five exclusive cabinets** (including a signature progressive) and hides `homeOnly` machines such as **Mandalay Fortune**. The CLI offers the same 20 machines under **Slots → Strip destination exclusives**, without the ride.

| Destination | Exclusives | Signature progressive |
|-------------|------------|------------------------|
| Luxor | Luxor Obelisk, Sphinx Spin, Scarab Stampede, Nile Nights, Beam of Ra | Beam of Ra |
| Excalibur | Castle Jackpot, Joust Reels, Dragon Keep, Round Table Reels, Holy Grail Spin | Holy Grail Spin |
| Bellagio | Fountain Fortune, Conservatory Spin, Lake Lights, Glass Garden, Prima Fontana | Prima Fontana |
| Circa | Neon Stadium, Fremont Flash, Vegas Vamp, Stadium Swipe, Downtown Drop | Downtown Drop |

Away slot boards also use destination menu themes (`data-destination` CSS tokens). See [Strip Ride](Strip-Ride).

## Game flow

```
Slot Machines → Choose stake tier → Pick a cabinet → Spin → Leave
```

1. Choose a stake tier (Penny through High Roller / No Limit). In the browser you can change it on the slot floor too
2. Browse the cabinets, by family, jackpots or bonus rounds
3. Set the bet and spin. The stake leaves and the win is credited before the reels move, so closing the tab mid-spin costs nothing
4. Press the button again to stop the reels early, or let auto-spin play a set number of spins with loss and win limits
5. The paytable sheet gives the exact chance of every line, the return, and the size of the swings

Keys at a machine: `Space` or `Enter` spin and stop, arrows change the bet, `M` max bet, `A` auto-spin, `I` paytable, `Esc` leave.

A free-spin voucher from the arcade plays the machine's minimum bet and cannot win a jackpot.

## Bonus rounds

Three trigger symbols on the line start the machine's feature. Each prize table is part of the published return.

| Machine | Trigger | Feature |
|---------|---------|---------|
| Wheel of Fortune | Three SPIN symbols | One turn of a 24-segment wheel |
| Buffalo Gold | Three gold coins | Ten free games, every win paid 4x, never less than 10x the bet |
| Spooky Link | Three cauldrons | Lift three of nine lids and keep what is inside |
| Joust Reels | Three trumpets | Three passes, one shield each |
| Wizard of Oz | Three balloons | Hold and spin: coins stay put and reset the count to three |
| Tiger and Dragon | Three envelopes | Hold and spin |

## Progressive jackpots

Eight progressive cabinets feed seven pools:

| Pool | Machines | Seed | Jackpot line |
|------|----------|------|--------------|
| Megabucks | Megabucks | 1,000,000 chips | Three 💵 at the qualifying bet |
| Mandalay linked | Monte Carlo, Super Spin | 250,000 chips | Three 👑 (Monte Carlo) or ⭐ (Super Spin) at the qualifying bet |
| Salon whale | Whale Watch Progressive | 250,000 chips | Three whales at the qualifying bet |
| Luxor Ra | Beam of Ra | 250,000 chips | Three suns at the qualifying bet |
| Excalibur Grail | Holy Grail Spin | 200,000 chips | Three grails at the qualifying bet |
| Bellagio Fontana | Prima Fontana | 350,000 chips | Three fountains at the qualifying bet |
| Circa Downtown | Downtown Drop | 280,000 chips | Three drops at the qualifying bet |

Every spin adds 2.5% to 4.5% of the bet to the pool, fractions of a chip included. A jackpot pays the pool or the ordinary line pay, whichever is larger. Below the qualifying bet the same line pays its line pay and the pool stays. Pools persist in your save slot.

## Megabucks

The flagship wide-area progressive at Mandalay Bay and across MGM properties:

- **Bet range:** $1–$3 per spin (penny-slot style)
- **Jackpot trigger:** Three Megabucks symbols (💵 💵 💵) on the payline
- **Qualification:** $3 at Penny stakes, the tier's own minimum above that
- **Odds:** about 1 in 4.3 to 5.3 million spins, depending on the tier
- **Base pays:** Triple 7s (200x), BAR×3 (50x), and partial Megabuck matches

## Mandalay Fortune (classic paytable)

| Result | Multiplier |
|--------|------------|
| 7 — 7 — 7 | 200x |
| 💎 — 💎 — 💎 | 100x |
| 🔔 — 🔔 — 🔔 | 50x |
| BAR — BAR — BAR | 30x |
| 🍒 — 🍒 — 🍒 | 20x |
| 🍒 — 🍒 (first two) | 4x |
| 🍒 (first reel only) | 1x (bet returned) |

Each machine has its own symbols, weights, and paytable. See the in-game paytable when you sit down at a machine.

## What the machines pay back

Returns sit where Las Vegas machines do. Every cabinet lands within 0.4 points of its tier's target, bonus rounds and the seeded jackpot included, and pays something on roughly 13% to 29% of spins. A cherry that only returns the bet is counted as a pay and is never announced as a win.

| Machine | Penny | Standard | No Limit | Any pay (Standard) |
|---------|-------|----------|----------|--------------------|
| Mandalay Fortune | 88.9% | 94.4% | 96.8% | 20.4% |
| Wheel of Fortune | 89.0% | 94.6% | 97.1% | 17.7% |
| Buffalo Gold | 89.1% | 94.3% | 97.1% | 25.5% |
| Megabucks (qualifying bet) | 88.9% | 94.7% | 97.2% | 18.7% |
| Chairman Vault | 89.0% | 94.3% | 96.9% | 14.9% |

`docs/js/odds/slots.js` enumerates every outcome from the engine's own strips. `scripts/odds-checks/slots.mjs` checks all 37 machines at all five tiers and plays the engine against the sheet; `tests/test_casino_activities.py` does the same for Python.

## RNG

Each reel independently selects a symbol via `secrets.SystemRandom()` (CLI) or `crypto.getRandomValues()` (browser) from the weighted pool. Outcomes are not manipulated. See [RNG and Fairness](RNG-and-Fairness).

## ASCII mode

With `--ascii`, symbols render as three-letter codes, unique within each machine.

## Pixel RPG

**Spinster Sal** on the north casino floor and **Slot Tech Tessa** on the south floor open the slot encounter, which mounts the same machine picker and spin loop as the terminal.

## Implementation

| Path | Role |
|------|------|
| `docs/js/slots.js` | Machine catalog source (symbols, weights, paytables, progressives) and browser engine |
| `docs/js/ui/slots-renderers.js` | The two slot views, used by the terminal and the RPG |
| `docs/js/ui/slot-floor.js`, `slot-screen.js`, `slot-play.js` | The aisle of cabinets, the machine you sit at, and one spin with no screen attached |
| `docs/js/ui/slot-reels.js`, `slot-features.js`, `slot-symbols.js`, `slot-cabinets.js`, `slot-dialogs.js` | Reels, bonus rounds, symbol art, cabinets, and the paytable and auto-spin sheets |
| `docs/js/odds/slots.js` | Exact return, hit rate and swings for any machine, tier and bet |
| `scripts/export_slots_catalog.mjs` | Exports the catalog to `mandalay_bay/data/slots_catalog.json` |
| `mandalay_bay/activities/slots.py` | CLI engine; reads the exported JSON |
| `tests/test_casino_activities.py`, `tests/test_cross_engine_parity.py` | Paytable math and JS/Python catalog parity |
