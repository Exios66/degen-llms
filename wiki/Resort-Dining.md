# Resort Dining

Three restaurants, one stomach. Order course by course, decide how fast to eat, and see who stops by your table as the drinks add up.

You can eat in the casino, in the resort walk and in the Python CLI.

## The restaurants

| Restaurant | Chef | Food | Menu prices |
|------------|------|------|-------------|
| **Aureole** | Charlie Palmer | American fine dining, with a wine tower | $28 to $185 |
| **Border Grill** | Mary Sue Milliken and Susan Feniger | Modern Mexican | $16 to $55 |
| **Stripsteak** | Michael Mina | Steakhouse | $16 to $145 |

## How to get a table

| Version | Way in |
|---------|--------|
| **The casino** | Lobby, then **Shops and Dining**, or the hotel lobby, or Carmen at the front desk |
| **The resort walk** | Go to the restaurant stands in the Tower Elevator Lobby, ask Carmen there, or order at a coffee bar or food stand |
| **The Python CLI** | **Shops and Dining**, or the front desk, then **Resort dining** |

Arrive too drunk, at 85 or more out of 100, and the host turns you away.

## The meal

The screen keeps track of four things:

- **Fullness**, from 0 to 100. Every course adds to it.
- **Composure**, which starts at 80. Rushing and drinking wear it down.
- **Table score**. Better dishes and bolder eating raise it. Each restaurant remembers your best.
- **The bill**.

You also choose how to eat:

| Pace | What it does |
|------|--------------|
| **Take your time** | Fills you up less, and you gain a little composure |
| **Clear the plate** | Fills you up fully for more score, and costs a little composure |
| **With a chaser** | Fills you up least, adds a strong drink and some score, and costs the most composure |

If you reach full, or run out of composure, the meal is over and the bill arrives. You also leave in a food coma. That means one wrong turn on the way to your room, or a head start on fullness at your next meal, whichever comes first.

Otherwise, ask for the bill when you are ready. In the casino and the walk you choose the tip, from nothing to 25%. The Python CLI tips 18%.

## Company at the table

After each order somebody may come over. The chance is small when you are sober. It climbs with every drink, to 78% at most.

There are 12 possible visitors: strangers, a rival from the salon, celebrities, staff, and somebody selling a timeshare. Each gives you a choice. You might gain chips, score or composure, or be handed another drink. You can always turn them down, and nobody visits twice in one meal.

Some visits leave you with a story. Stories count towards [seeing the whole resort](Resort-Hotel#seeing-the-whole-resort).

## Paying

Food, drinks and tips come from your chips. A dining course from [MGM Rewards](MGM-Rewards) pays for one food dish.

## For developers

| Path | What it holds |
|------|---------------|
| `docs/js/dining.js` | Menus, rules and visitors in the browser |
| `docs/js/DiningOverlay.js` | The restaurant screen |
| `mandalay_bay/dining.py` | The same rules in Python |
| `mandalay_bay/dining_experience.py` | The restaurant in the CLI |

A save keeps visits, courses, best scores, past visitors and stories under `dining` in the browser.

## See also

- [Resort Hotel](Resort-Hotel)
- [Casino Offerings](Casino-Offerings): the bars, the shops and everything else
