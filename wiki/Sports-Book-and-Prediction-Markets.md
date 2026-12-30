# Sports Book

Bet on simulated games, watch them play out live, trade yes or no questions, and spend an evening at the boxing. Every price, every live chance and every result on the **Sports Book** floor comes from one probability model, so the games do what the board says they do.

![The sports book, with the big wall of games above a list of prices and a bet slip](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/sportsbook.jpg)

The smallest ticket or contract is **10 chips**, or your stake tier's minimum if that is higher.

## What is on the board

- NFL, NBA, MLB, NHL, MLS, college football and college basketball
- UFC, tennis and golf
- **Futures**: seven tournaments and title races, each played out as a bracket or a final round
- Six events of their own at the private desk in the High Limit Salon

The board shows twelve events at a time, and **Next slate** brings the next twelve. Open tickets stay with the events they were written on.

## Bets

| Bet | What it is |
|------|-------------|
| **Winner** | Who wins. Soccer and boxing price the draw as well |
| **Spread** | Cover the points |
| **Total** | Both scores together, over or under the line |
| **Props** | Side questions such as both teams scoring or an early lead |
| **Outright** | One name to win a golf event |
| **Futures** | One team to win it all |
| **Parlay** | Two to ten picks from different events on one ticket. The Python CLI takes two to four |

Tap a price to put it on the bet slip. You can read prices as American, decimal or fractional odds, or as a chance. If the result lands exactly on the line, your stake comes back.

## House edge

| Bet | House keeps |
|------|-------------|
| Spread or total | about 4.5% |
| Winner | about 4.7% |
| Props | about 5.3% |
| Golf and futures | about 16.6% |
| Parlay of two | about 9% |
| Parlay of four | about 17% |
| A fight going the distance | about 5.9% |
| How a fight ends | about 9.2% |
| The round it ends | about 13.8% |

A parlay multiplies the edge as well as the prize. These figures come from the **odds card**, which reads them off the prices on the board. See [RNG and Fairness](RNG-and-Fairness).

## Watching

![A football game in the 3D stadium just after a touchdown, with confetti, the score and the running chance of winning](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/stadium.jpg)

**Watch** plays any event live, with a scoreboard, play-by-play, a running chance of winning, and the bets you have riding on it. You can cash out a single bet at any point for its fair value less 5%. The result is decided and saved before the first play is shown, so closing the tab cannot change it or lose your winnings.

The seven team, racket and golf sports are played in 3D: a football field, a basketball court, an ice rink, a soccer pitch, a tennis court, a ballpark and a green, each with a crowd. At normal speed, a big score in football, hockey, soccer or baseball gets a close shot of the scorer and a slow replay.

**Settle everything now**, under **Your tickets**, plays every open ticket at once.

If you leave with tickets open, you get the stakes back. A prediction contract is sold back at its price at that moment.

## Prediction markets

A contract answers a question with Yes or No and pays $1 if you are right. Its price in cents is its chance. The desk sells at a cent over the chance and buys back at a cent under, so a contract at 50 costs you about 2%.

| Heading | Content |
|----------|---------|
| **Tonight's games** | Settled by the game itself. Watch it from the card |
| **History table, Headlines, Around the resort, Betting public, Long shots** | Fictional questions about the resort and the city |

A question's chance moves up or down by the same amount at each step, so its price never leans. When its time is up it settles Yes with exactly the chance shown. Sell a contract back whenever you like before then.

## Fight night

Boxing at the arena: a card of bouts, a comparison of the two fighters, and prices on the winner, the distance, the rounds, how it ends and the round it ends in. Ring the bell to watch the fight exchange by exchange, with three judges scoring.

You can open it from the big wall in the sports book, from the ring in the resort walk, with [this link](https://exios66.github.io/degen-llms/?view=fight-night), or from option 5 in the Python CLI.

## In the resort walk

Talk to Bookie Blake in the Race and Sports Book. He opens the games, or goes straight to the prediction markets if you ask for them. See [The Resort Walk](Resort-Walk).

## In the code

| Path | Role |
|------|------|
| `docs/js/sportSimulator.js`, `mandalay_bay/sport_simulator.py` | The model: chances, prices, results |
| `docs/js/sports-live.js` | Live chances and play-by-play |
| `docs/js/fight-night.js` | The boxing model and its cards |
| `docs/js/predictionMarkets.js`, `mandalay_bay/prediction_markets.py` | Questions, contracts, settling |
| `docs/js/sportsbook.js`, `mandalay_bay/activities/sportsbook.py` | Tickets, parlays, cash-outs |
| `docs/js/ui/sportsbook-renderers.js`, `docs/js/ui/sports-*.js` | The screens, shared by the casino and the walk |
| `scripts/_author_market_scenarios.py` | Writes the stored slates and questions |
| `docs/js/odds/sportsbook.js`, `scripts/odds-checks/sportsbook.mjs` | The odds card, and the check that plays the games against it |
| `tests/test_sport*.py`, `tests/test_prediction_markets.py` | Python tests |
