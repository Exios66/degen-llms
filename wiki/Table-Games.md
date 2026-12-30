# Table Games

Four games share the **Table Games** floor: [blackjack](Blackjack), Texas Hold'em, roulette and craps. This page covers the last three. Blackjack has its own.

![The roulette table, with the wheel beside a green felt layout and chips on several numbers](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/roulette.jpg)

| Game | Smallest bet | House edge on the plainest bet |
|------|--------------|--------------------------------|
| Blackjack | 10 chips | 0.53% |
| Texas Hold'em | 10 chips | None. You play against the other guests |
| Roulette | 5 chips | 2.70% |
| Craps | 5 chips | 1.41% on the pass line |

You choose a stake tier before you sit down. The table minimum is the larger of the game's own minimum and the tier's, and there is no table maximum. See [Casino Offerings](Casino-Offerings#stake-tiers) for the tiers.

Every figure on this page comes from the **odds card** at the table, which works it out from the game's own rules. [RNG and Fairness](RNG-and-Fairness) explains how.

## Roulette

The wheel has one zero and 36 numbers. Tap the felt to put chips on any of the 157 spots.

### Bets

| Bet | Covers | Pays | Chance |
|-----|--------|------|--------|
| Straight up | 1 number | 35 to 1 | 2.7% |
| Split | 2 | 17 to 1 | 5.4% |
| Street, or a trio with zero | 3 | 11 to 1 | 8.1% |
| Corner, or the first four | 4 | 8 to 1 | 10.8% |
| Six line | 6 | 5 to 1 | 16.2% |
| Column or dozen | 12 | 2 to 1 | 32.4% |
| Red, black, odd, even, 1 to 18, 19 to 36 | 18 | 1 to 1 | 48.6% |

The edge is 2.70% on every one of them. In the High Limit Salon, even-money bets get half their stake back when zero comes up, which cuts their edge to 1.35%.

### French bets

The racetrack beside the layout places several chips at once.

| Bet | What it covers | Chips |
|-----|----------------|-------|
| Voisins du zero | The 17 numbers around zero | 9 |
| Tiers | The 12 numbers across from zero | 6 |
| Orphelins | The 8 numbers left over | 5 |
| Neighbours | A number and the two on each side of it | 5 |

### At the table

- Each outside bet must meet the table minimum. Inside bets only have to meet it together.
- The number is drawn and paid before the wheel moves, so closing the tab in the middle of a spin costs nothing.
- A results board keeps the last numbers. **All results** shows up to 60.
- Keys: `Space` spin or skip, `Z` undo, `C` clear, `R` repeat the last bets, `D` double them, `X` take a bet off.

## Craps

![The craps table, with the dice, the marker on the point and chips on the felt](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/craps.jpg)

The first roll is the **come-out**. On the pass line, 7 or 11 wins and 2, 3 or 12 loses. Any other number becomes the **point**, and you then need that number again before a 7.

### Bets

| Bet | Pays | House edge |
|-----|------|------------|
| Pass line, come | 1 to 1 | 1.41% |
| Don't pass, don't come | 1 to 1, ties on 12 | 1.36% |
| Odds behind any of those | The true odds | 0% |
| Place 6 or 8 | 7 to 6 | 1.52% |
| Place 5 or 9 | 7 to 5 | 4.00% |
| Place 4 or 10 | 9 to 5 | 6.67% |
| Buy 4 or 10 | True odds, less 5% on a win | 1.67% |
| Lay 4 or 10 | True odds, less 5% on a win | 1.67% |
| Field | 1 to 1, 2 to 1 on 2, 3 to 1 on 12 | 2.78% |
| Hard 6 or 8 | 9 to 1 | 9.09% |
| Hard 4 or 10 | 7 to 1 | 11.11% |
| Any craps | 7 to 1 | 11.11% |
| Yo, or ace deuce | 15 to 1 | 11.11% |
| Craps and eleven | Split between the two | 11.11% |
| Horn | Split between 2, 3, 11 and 12 | 12.50% |
| Aces, or boxcars | 30 to 1 | 13.89% |
| Any seven | 4 to 1 | 16.67% |

You can take three times your line bet in odds on a 4 or 10, four times on a 5 or 9, and five times on a 6 or 8. With full odds, the pass line and its odds together cost 0.37% of the money you have down. The salon allows ten times on every number, which brings that to 0.18%.

### At the table

- Pass line and come bets cannot be taken down once they have a number. Everything else can.
- Place, buy and come odds bets rest during the come-out roll unless you switch them on.
- Winning place and buy bets stay up for the next roll.
- With hints on, the table suggests a sensible bet for a beginner.
- If you leave, bets you may pick up come back to you. A line bet with its number set waits in your save.
- Keys are the same as roulette. `Space` rolls.

## Texas Hold'em

No-limit Texas Hold'em with no rake, so the house takes nothing. You choose one to four opponents.

### The other players

Ten named guests take turns at the table. Each plays in one of five styles: tight and careful, tight and aggressive, loose and aggressive, calls a lot, or here for the action. They decide from their own cards and what everyone can see. They never look at yours.

### Buying in

| Stake tier | Blinds on offer |
|------------|-----------------|
| Penny and Low Limit | 1/2 |
| Standard | 2/5, 5/10 |
| High Limit | 5/10, 10/25, 25/50 |
| 401(k) Contribution | 10/25, 25/50, 50/100 |
| High Roller / No Limit | 50/100, 100/200, 500/1,000, 1,000/2,000 |

You can bring 20 to 200 big blinds, and 100 is usual. If you cannot cover 20, you may sit down with as few as five. Between hands you can top up.

### At the table

- Raise with a slider or with **Smallest**, **Half pot**, **Pot** and **All in**.
- With hints on, a line compares your chance of winning with the price of a call.
- You can play with no clock, or with 30 or 15 seconds to act.
- Side pots, a hand history and a chart of hand rankings are included.
- If you leave in the middle of a hand, you check when that is free and fold when it is not. The chips left in front of you go back to your wallet.
- Keys: `F` fold, `C` check or call, `K` check, `R` raise, `A` all in, up and down arrows for the bet size, `T` top up, `L` history, `Space` next hand.

### Chances worth knowing

| Before the flop | Favourite wins |
|-----------------|----------------|
| Two kings against two nines | 80.7% |
| Ace king against ace queen | 74.5% |
| King queen against eight six | 63.6% |
| Two nines against ace king | 56.6% |

| Drawing | Chance |
|---------|--------|
| A pair becomes three of a kind on the flop | 11.8% |
| Four to a flush on the flop, made by the river | 35.0% |
| Open-ended straight draw, made by the river | 31.5% |
| Inside straight draw, made by the river | 16.5% |

## In the High Limit Salon

The salon has its own tables: blackjack from 500 chips with eight decks, roulette from 250 with half back on zero, craps from 250 with ten times odds, and hold'em with a buy-in of 500 or more. You need 10,000 chips to get in, or the High Limit marker from your offshore account. A guest who chose High Roller in the resort walk gets in at 5,000.

## In the resort walk

The dealers and tables on the Main Casino Floor, on the South Casino Floor and in the High Limit Salon open these same screens. Stickman Stan runs the dice on the Main Casino Floor, and he may call you over as you pass. See [The Resort Walk](Resort-Walk).

## In the Python CLI

The CLI plays the same bets with the same rules, one prompt at a time, except the French bets at roulette. Hold'em always has four opponents there. The French bets and the two salon rules, half back on zero and ten times odds, are in the browser only.

## In the code

| Path | Role |
|------|------|
| `docs/js/roulette.js`, `mandalay_bay/roulette.py` | Wheel, layout and payouts |
| `docs/js/craps.js`, `mandalay_bay/craps.py` | Dice, bets and settling |
| `docs/js/holdem/`, `poker/` | Hold'em table, hand ranking and opponents |
| `docs/js/odds/roulette.js`, `docs/js/odds/craps.js`, `docs/js/odds/holdem.js` | Odds cards |
| `docs/js/ui/roulette-renderers.js`, `docs/js/ui/craps-renderers.js`, `docs/js/ui/holdem-renderers.js` | The screens |
| `docs/js/ui/wheel-*.js`, `docs/js/ui/dice-*.js` | The felt, and the wheel and dice in 3D with a flat version for browsers without WebGL |
| `mandalay_bay/activities/roulette.py`, `mandalay_bay/activities/craps.py`, `mandalay_bay/activities/holdem.py` | The CLI versions |
| `tests/test_wheel_dice_parity.py`, `tests/test_card_table_parity.py` | Check that the browser and Python give the same results |
