# Slot Machines

The **Slot Machines** floor has classic three-reel machines, video slots with bonus rounds, and progressive jackpots that grow with every spin. There are **37 machines**: 14 on the main floor, 3 in the High Limit Salon, and 20 at the other Strip resorts.

![A slot machine up close, with three reels, the bet controls and the payouts beside it](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/slots.jpg)

## Stake tiers

Choose a tier before you play. It sets the smallest and largest bet, and how much the machines pay back.

| Tier | Bet range | Target return |
|------|-----------|---------------|
| Penny and Low Limit | $1 to $25 | 89% |
| Standard | $5 to $100 | 94.5% |
| High Limit | $25 to $500 | 96% |
| 401(k) Contribution | $542 to $6,500 | 96.5% |
| High Roller / No Limit | $2,500 up to all your chips | 97% |

The paytable is the same at every tier. As in a real casino, the reels change instead. A machine has fewer **blank stops** at higher tiers, so it pays more often.

The 401(k) range is what an average U.S. employee puts away for retirement: about $542 a month, or $6,500 a year.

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
| Wizard of Oz: I'll Get You, My Pretty | $1 | $25 | Themed video |
| Emerald Guardian | $1 | $25 | Themed video |
| Tiger and Dragon: Super Bonus | $1 | $50 | Themed video |

Those are each machine's own limits, and your stake tier can raise them. You can never bet more than you hold. Progressive machines show their jackpot on the floor.

## High Limit Salon exclusives

The salon opens at **10,000 chips**, or with the **High Limit marker** from your offshore account. A guest who chose High Roller in the resort walk gets in at 5,000. If your stake tier is too low for the salon, it is raised to High Limit.

| Machine | Min bet | Max bet | Type |
|---------|---------|---------|------|
| Obsidian Vault | $100 | $2,500 | Black-glass reels |
| Whale Watch Progressive | $250 | $5,000 | Progressive (salon pool) |
| Chairman Vault | $500 | $10,000 | Three vaults pay 5,000x |

## Destination exclusives

In the casino, the **Strip Ride** takes you by limo or rideshare to four other resorts. Each has **five machines of its own**, one of them a progressive. **Mandalay Fortune** stays at home. The Python CLI has the same 20 machines under **Slot Machines**, then **Strip destination exclusives**, with no ride needed.

| Destination | Exclusives | Signature progressive |
|-------------|------------|------------------------|
| Luxor | Luxor Obelisk, Sphinx Spin, Scarab Stampede, Nile Nights, Beam of Ra | Beam of Ra |
| Excalibur | Castle Jackpot, Joust Reels, Dragon Keep, Round Table Reels, Holy Grail Spin | Holy Grail Spin |
| Bellagio | Fountain Fortune, Conservatory Spin, Lake Lights, Glass Garden, Prima Fontana | Prima Fontana |
| Circa | Neon Stadium, Fremont Flash, Vegas Vamp, Stadium Swipe, Downtown Drop | Downtown Drop |

See [Strip Ride](Strip-Ride).

## Playing

1. Choose a stake tier. In the browser you can change it on the slot floor too.
2. Browse the machines by family, or show only those with jackpots or bonus rounds.
3. Set the bet and spin. The win is paid before the reels move, so closing the tab in the middle of a spin costs nothing.
4. Press the button again to stop the reels early, or let auto-spin play a set number of spins, with limits on what you lose and win.
5. Open the paytable for the exact chance of every line, the return, and the size of the swings.

Keys at a machine: `Space` or `Enter` spin and stop, arrows change the bet, `M` largest bet, `A` auto-spin, `I` paytable, `Esc` leave.

A free-spin voucher from the arcade plays the machine's minimum bet and cannot win a jackpot.

## Bonus rounds

Six machines have a bonus round. Three trigger symbols on the line start it, and its prizes are counted in the machine's return.

| Machine | Trigger | What happens |
|---------|---------|--------------|
| Wheel of Fortune | Three SPIN symbols | One turn of a 24-segment wheel |
| Buffalo Gold | Three gold coins | Ten free games with every win paid four times over, and never less than ten times the bet |
| Spooky Link | Three cauldrons | Lift three of nine lids and keep what is inside |
| Joust Reels | Three trumpets | Three passes, one shield each |
| Wizard of Oz | Three balloons | Hold and spin: coins stay where they land and reset the count to three |
| Tiger and Dragon | Three envelopes | Hold and spin, the same way |

## Progressive jackpots

Eight progressive machines feed seven pools. Two of them share one.

| Pool | Machines | Starts at | Jackpot line |
|------|----------|-----------|--------------|
| Megabucks | Megabucks | 1,000,000 chips | Three megabucks |
| Mandalay linked | Monte Carlo, Super Spin | 250,000 chips | Three crowns (Monte Carlo) or three stars (Super Spin) |
| Salon whale | Whale Watch Progressive | 250,000 chips | Three whales |
| Luxor Ra | Beam of Ra | 250,000 chips | Three suns |
| Excalibur Grail | Holy Grail Spin | 200,000 chips | Three grails |
| Bellagio Fontana | Prima Fontana | 350,000 chips | Three fountains |
| Circa Downtown | Downtown Drop | 280,000 chips | Three drops |

Every spin adds 2.5% to 4.5% of the bet to the pool. The pools are kept in your save.

To win a pool you must make the **qualifying bet**. It depends on the machine and the tier, never on how many chips you have: the machine's own largest bet within the tier's range, $6,500 at 401(k) stakes, and at least $2,500 at No Limit. With a smaller bet, the same line pays its ordinary prize and the pool stays where it is. A jackpot pays the pool or the ordinary prize, whichever is larger.

## Megabucks

The biggest jackpot in the house starts at 1,000,000 chips.

| Stake tier | Qualifying bet |
|------------|----------------|
| Penny and Low Limit | $3 |
| Standard | $5 |
| High Limit | $25 |
| 401(k) Contribution | $6,500 |
| High Roller / No Limit | $2,500 |

Three megabucks on the line come up about once in 4.3 to 5.3 million spins, depending on the tier. Along the way, three sevens pay 200 times the bet, three bars pay 50, three bells pay 40, and even one megabuck pays 3.

## Mandalay Fortune

This is the house classic, and a good example of a paytable.

| Line | Pays |
|------|------|
| Three sevens | 200 times the bet |
| Three diamonds | 100 |
| Three bells | 50 |
| Three bars | 30 |
| Three cherries | 20 |
| Two cherries first | 4 |
| One cherry first | Your bet back |

Each machine has its own symbols, reels and paytable. Open the paytable at the machine to see them.

## What the machines pay back

Every machine returns within a quarter of a point of its tier's target. That counts bonus rounds, and jackpots at their starting value. Depending on the machine, 13% to 28% of spins pay something. A cherry that only returns your bet is counted as a pay, and is never announced as a win.

| Machine | Penny | Standard | No Limit | Spins that pay (Standard) |
|---------|-------|----------|----------|--------------------|
| Mandalay Fortune | 88.9% | 94.4% | 96.8% | 20.4% |
| Wheel of Fortune | 89.0% | 94.6% | 97.1% | 17.7% |
| Buffalo Gold | 89.1% | 94.3% | 97.1% | 25.5% |
| Megabucks (qualifying bet) | 88.9% | 94.7% | 97.2% | 18.7% |
| Chairman Vault | 89.0% | 94.3% | 96.9% | 14.9% |

These figures are counted, not estimated: `docs/js/odds/slots.js` goes through every line the reels can show. `scripts/odds-checks/slots.mjs` then checks all 37 machines at all five tiers, and plays the real machines against the figures.

Each reel is drawn on its own from its strip by a secure random generator. See [RNG and Fairness](RNG-and-Fairness).

## In the resort walk

Spinster Sal on the Main Casino Floor and Slot Tech Tessa on the South Casino Floor open the same machines. See [The Resort Walk](Resort-Walk).

## In the Python CLI

The CLI plays the same machines from the same catalog. With `--ascii`, each symbol is a three-letter code.

## In the code

| Path | Role |
|------|------|
| `docs/js/slots.js` | The machines, and the browser engine |
| `docs/js/ui/slots-renderers.js`, `docs/js/ui/slot-*.js` | The floor, the machine, its reels, bonus rounds and paytable |
| `docs/js/odds/slots.js` | Return, pay rate and swings for any machine, tier and bet |
| `scripts/export_slots_catalog.mjs` | Copies the catalog to `mandalay_bay/data/slots_catalog.json` |
| `mandalay_bay/activities/slots.py` | The CLI engine |
| `tests/test_casino_activities.py`, `tests/test_cross_engine_parity.py` | Check the paytables, and that both versions agree |
