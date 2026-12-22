# Racing and Equestrian

Two dedicated floors for horse competition wagering.

## Racing Pavilion

Six to eight runners per race, priced by a tote. The winner is drawn in proportion to each runner's strength, then the runner-up from those left, and so on (Harville's model). The same chances set every price, so a ticket is worth its pool less the takeout.

| Bet | Wins when | Takeout |
|-----|-----------|---------|
| **Win / place / show** | Horse is 1st / top 2 / top 3 | 16% |
| **Exacta** | First two in order | 18% |
| **Quinella** | First two in either order | 18% |
| **Trifecta** | First three in order | 19% |

Prices are quoted per $2, stake included, and round down to the dime with a $2.10 minimum. The order is drawn and every ticket settled before the race is shown; leaving mid-race never refunds a decided ticket. Tickets are returned only if the race never started.

Minimum wager: **5 chips**. Names come from `mandalay_bay/data/horse_names.csv`.

### Stables

The eight resident horses can be visited in the yard, out in the pasture or in their stalls. Groom them, give them a treat, rename them and read their record. One or two of them run in every race.

## Equestrian Arena

| Event | How it is decided | Bets | Min bet |
|-------|-------------------|------|---------|
| **Dressage** | Seven movements, five judges, highest percentage | Win, place, show, exacta, quinella | 5 chips |
| **Show jumping** | 12 fences, 4 faults a rail or refusal, 1 a second over 72 seconds, jump-off between clear rounds | Win, place, show, clear round, exacta | 5 chips |

Jumping prices come from walking every possible round and jump-off exactly.

## Pixel RPG

Racing and equestrian encounters launch from pavilion and arena NPCs as DOM overlays.

## Implementation

| Path | Role |
|------|------|
| `docs/js/racing-tote.js` / `mandalay_bay/racing_tote.py` | Chances, prices and settling |
| `mandalay_bay/activities/tote_window.py` | Terminal betting window for all three events |
| `mandalay_bay/activities/horse_racing.py` | Thoroughbred activity |
| `mandalay_bay/activities/equestrian.py` | Dressage & jumper |
| `docs/js/horse_racing.js` / `docs/js/equestrian.js` | Browser mirrors |
| `docs/js/ui/racing-renderers.js`, `racing-book.js`, `stable-yard.js` | Betting book and stables, mounted by both surfaces |
| `docs/js/race-plan.js`, `docs/js/arena-plan.js` | Turn a decided result into the run you watch |
| `docs/js/gfx/horse-*.js` | Horses, track, arena and yard in 3D, each with a 2D fallback |
| `docs/js/racing-odds.js`, `docs/js/odds/` | Odds reports |
