# Slot Machines

Three-reel and video slot machines on the **Slot Machines** floor — modeled after games found at MGM Mandalay Bay, from penny slots to linked progressives. The catalog holds **37 machines**: 14 on the main floor, 3 High Limit Salon exclusives, and 20 Strip-destination cabinets.

![Slot Machines floor in the web terminal](images/slot-machines.png)

## Stake tiers

Before playing any machine or table game, choose a **stake tier**. Each tier sets the minimum and maximum wager for that session:

| Tier | Range | Payout boost | Notes |
|------|-------|--------------|-------|
| Penny & Low Limit | $1 – $25 | 1× | Micro stakes |
| Standard | $5 – $100 | 2× | Main floor |
| High Limit | $25 – $500 | 4× | High-limit room |
| **401K Contribution** | **$542 – $6,500** | 8× | Average U.S. employee deferral (~$542/mo, $6,500/yr cap) |
| **High Roller / No Limit** | **$2,500 – bankroll** | 15× | Salon stakes — no table maximum |

The **payout boost** multiplies every paytable win at that tier (the slot screen shows it). Salon tiers (401K and No Limit) apply across **every** machine and table on the floor. Progressive jackpots still require the **effective max bet** for your tier to qualify.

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
| Chairman Vault | $500 | $10,000 | Absurd multipliers |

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
Slot Machines → Mandalay Bay Slots → Choose stake tier → Choose catalog → Pick machine → Spin loop → Leave
```

1. Choose a stake tier (Penny through High Roller / No Limit)
2. Choose a catalog: main floor, Strip destination exclusives, or the High Limit Salon (when open)
3. Select a machine — its paytable and jackpot (if progressive) are displayed
4. Enter a spin amount (or `0` to leave); your last amount stays as the default
5. Reels spin with secure weighted RNG
6. Payout applied immediately
7. Choose to spin again or leave

## Progressive jackpots

Eight progressive cabinets feed seven pools:

| Pool | Machines | Seed | Jackpot line |
|------|----------|------|--------------|
| Megabucks | Megabucks | 1,000,000 chips | Three 💵 at max bet |
| Mandalay linked | Monte Carlo, Super Spin | 250,000 chips | Three 👑 (Monte Carlo) or ⭐ (Super Spin) at max bet |
| Salon whale | Whale Watch Progressive | 250,000 chips | Three whales at max bet |
| Luxor Ra | Beam of Ra | 250,000 chips | Three suns at max bet |
| Excalibur Grail | Holy Grail Spin | 200,000 chips | Three grails at max bet |
| Bellagio Fontana | Prima Fontana | 350,000 chips | Three fountains at max bet |
| Circa Downtown | Downtown Drop | 280,000 chips | Three drops at max bet |

Every spin on a progressive cabinet adds 2.5–4.5% of the bet (at least 1 chip) to its pool; only a max-bet spin can win it. Pools persist in your save slot.

## Megabucks

The flagship wide-area progressive at Mandalay Bay and across MGM properties:

- **Bet range:** $1–$3 per spin (penny-slot style)
- **Jackpot trigger:** Three Megabucks symbols (💵 💵 💵) on the payline
- **Qualification:** Must bet the **maximum** ($3) to be eligible for the progressive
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

## Parody economics

The house is built to lose. Every machine is tuned to pay back **more than it takes in**: the base-game return-to-player (RTP) runs from about **168%** (Mandalay Fortune) to about **1,049%** (Chairman Vault), before the stake-tier payout boost multiplies wins by up to 15×. This is a deliberate joke and a design choice for an arcade-style game, not a model of real casino odds. `tests/test_casino_activities.py` pins the Mandalay Fortune RTP band so the tuning cannot drift by accident, and `estimate_base_game_rtp()` in `mandalay_bay/activities/slots.py` computes the figure for any machine.

## RNG

Each reel independently selects a symbol via `secrets.SystemRandom()` (CLI) or `crypto.getRandomValues()` (browser) from the weighted pool. Outcomes are not manipulated. See [RNG and Fairness](RNG-and-Fairness).

## ASCII mode

With `--ascii`, emoji symbols render as short text codes.

## Pixel RPG

**Spinster Sal** on the north casino floor and **Slot Tech Tessa** on the south floor open the slot encounter, which mounts the same machine picker and spin loop as the terminal.

## Implementation

| Path | Role |
|------|------|
| `docs/js/slots.js` | Machine catalog source (symbols, weights, paytables, progressives) and browser engine |
| `docs/js/ui/slots-renderers.js` | Category menu, machine picker, and spin loop (the RPG mounts these too) |
| `scripts/export_slots_catalog.mjs` | Exports the catalog to `mandalay_bay/data/slots_catalog.json` |
| `mandalay_bay/activities/slots.py` | CLI engine; reads the exported JSON |
| `tests/test_casino_activities.py`, `tests/test_cross_engine_parity.py` | Paytable math and JS/Python catalog parity |
