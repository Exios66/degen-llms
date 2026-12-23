# Pool Complex

Eleven acres of sand and warm water behind the casino. There are six places to go, three ways to win a few chips, and eight stories to find.

![Mandalay Beach in the resort walk at dusk, with the wave pool, loungers and umbrellas](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/walk-beach.jpg)

## How to get there

| Version | Way in |
|---------|--------|
| **The casino** | **Mandalay Beach** in the lobby, or the hotel lobby |
| **The resort walk** | Mandalay Beach and the rooms around it. The people there open the same games |
| **The Python CLI** | **The Hotel**, then **Pool Complex** |

A link can open a place directly, such as `?guest=1&view=pool-wave`. The others are `pool-complex`, `pool-hot-tubs`, `pool-cabanas`, `pool-reef`, `pool-beach-club`, `pool-rave` and `pool-events`.

## The six places

| Place | What you do there | Cost |
|-------|-------------------|------|
| **Wave Pool** | Ride a wave, or toss a ring for chips | $20 a wave, $10 to $500 a ring |
| **Hot Tubs** | Soak and listen to the gossip | Free |
| **Cabanas** | Rent one for the day, nap, watch people, order champagne | $200 a day, $160 from Pearl. Champagne $85 |
| **Shark Reef** | Photograph five species | Free |
| **Beach Club** | A quiet deck for guests over 21, with its own bar | $75 once for the whole stay. Frozen cocktail $18, quieter deck $50 |
| **Beach Rave** | Repeat the dance | $40 a dance |

## The games

### Ride a wave

Jump as the wave breaks. Better timing pays more, and bigger waves are rarer.

| Wave | Good jump | Perfect jump |
|------|-----------|--------------|
| Ripple | $8 | $10 |
| Roller | $20 | $25 |
| Giant | $40 | $48 |

In the Python CLI you hear the count and pick the beat to jump on.

### Ring toss

Bet $10 to $500 and choose a target. The inner tube pays 2 times your bet, the lifeguard tower 3 times and the cabana post 5 times. The harder the target, the smaller the chance.

### The rave

Watch the moves, then repeat them. The first round has three, the next four and the last five. Finish all three rounds for a tip of $25, $40 or $90. A dance that ends early after a round or two still pays $10 or $20.

### Shark Reef

Take a picture of each of the five: the sand tiger shark, the green sea turtle, the largetooth sawfish, the golden cownose ray and the Pacific sea nettle. In the browser every photo gets a score out of 100. In the resort walk they also fill a page of your collection and a quest.

## Stories

Eight stories open up as you use the pool. Some only ask you to visit a place. Others ask for more, such as all five reef photos, or a night when you are ahead on the floor. Visits to the pool also unlock stories in your [hotel room](Resort-Hotel). All of them count towards seeing the whole resort.

## For developers

| Path | What it holds |
|------|---------------|
| `docs/js/pool-complex.js` | Rules, prices and stories in the browser |
| `docs/js/PoolComplexOverlay.js` | The pool screen |
| `docs/js/ui/pool-games.js` | Waves, rings, photos and the dance |
| `mandalay_bay/pool_complex.py` | The same rules in Python |
| `mandalay_bay/pool_experience.py` | The pool in the CLI |

## See also

- [Resort Hotel](Resort-Hotel)
- [The Resort Walk](Resort-Walk)
