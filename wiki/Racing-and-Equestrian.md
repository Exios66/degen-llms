# Racing and Equestrian

Bet on thoroughbreds at the **Racing Pavilion**, or on dressage and show jumping at the **Equestrian Arena**. Between races you can visit the horses.

![Horses and jockeys racing down the dirt track, with the running order on screen](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/racing.jpg)

The smallest bet is **5 chips** on all three events, or your stake tier's minimum if that is higher.

## How the prices work

Real racetracks use a **tote**: all the bets go into a pool, the house takes its share, and the winners split the rest. These windows work the same way, with a simulated crowd betting beside you.

- Prices are quoted for a $2 ticket and include your stake. They round down to the dime and are never less than $2.10.
- The crowd is a little too fond of longshots, as real crowds are, and it misjudges some runners. That moves the price of a horse, but no ticket is ever in your favour.
- The result is drawn and every ticket settled before you see the race. Leaving early changes nothing.

## Racing Pavilion

Six to eight horses run each race. A stronger horse is more likely to win, and any horse can.

| Bet | Wins when your pick |
|-----|---------------------|
| **Win** | Finishes first |
| **Place** | Finishes first or second |
| **Show** | Finishes in the first three |
| **Exacta** | You name the first two in order |
| **Quinella** | You name the first two in either order |
| **Trifecta** | You name the first three in order |

### The stables

Eight horses live behind the pavilion: Midnight, Biscuit, Sterling, Ember, Hazel, Cacao, Sovereign and Cloudberry. See them in the yard, in the pasture or in their stalls. You can groom them, give them a treat, rename them and read their record. One or two of them run in every race, so you may find yourself betting on a friend.

## Equestrian Arena

Five or six riders enter each event.

| Event | How it is decided | Bets |
|-------|-------------------|------|
| **Dressage** | Seven movements marked by five judges. The highest percentage wins | Win, place, show, exacta, quinella |
| **Show jumping** | Twelve fences. A rail down costs 4 faults, and each second over 72 costs 1. Riders who go clear meet in a jump-off | Win, place, show, exacta, clear round |

A **clear round** bet wins if your rider jumps the first round without a fault. About four in ten do.

## What it costs

| Bet | House takes from the pool | Average cost of a ticket |
|-----|---------------------------|--------------------------|
| Win, place, show, clear round | 16% | About 17% |
| Exacta, quinella | 18% | About 18% to 19% |
| Trifecta | 19% | About 21% |

Rounding down to the dime makes a ticket cost slightly more than the pool's share. These are the dearest bets in the house after the lottery, and they are priced like a real track. The **odds card** also lists every runner on the card in front of you. See [RNG and Fairness](RNG-and-Fairness).

## In the resort walk

Pavilion Paula takes racing bets and Arena Alex takes the arena's, both on the South Casino Floor. Stable Hand Stu, in the Race and Sports Book, will show you the horses. See [The Resort Walk](Resort-Walk).

## In the Python CLI

The CLI has betting windows for all three events, with the same prices and rules. The stables are in the browser only.

## In the code

| Path | Role |
|------|------|
| `docs/js/racing-tote.js`, `mandalay_bay/racing_tote.py` | Chances, prices and settling |
| `docs/js/horse_racing.js`, `mandalay_bay/activities/horse_racing.py` | Races and runners |
| `docs/js/equestrian.js`, `mandalay_bay/activities/equestrian.py` | Dressage and show jumping |
| `mandalay_bay/activities/tote_window.py` | The CLI betting window for all three |
| `docs/js/race-plan.js`, `docs/js/arena-plan.js` | Turn a decided result into the event you watch |
| `docs/js/ui/racing-renderers.js`, `docs/js/ui/racing-book.js` | The betting screens |
| `docs/js/stables.js`, `docs/js/ui/stable-yard.js` | The resident horses |
| `docs/js/gfx/horse-*.js` | Horses, track, arena and yard in 3D, with a flat version for browsers without WebGL |
| `docs/js/racing-odds.js`, `docs/js/odds/` | The odds cards |
| `tests/test_racing_tote.py` | Python tests of the prices |
