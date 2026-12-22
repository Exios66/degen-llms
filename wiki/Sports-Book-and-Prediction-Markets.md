# Sports Book and Prediction Markets

Simulated sports wagering, prediction markets and boxing at the **Sports Book** floor. Every price, every live chance and every result comes from one probability model, so what the board says is what the games do.

![Sports Book floor in the web terminal](images/sportsbook.png)

Minimum bet: **$10** a ticket or contract.

## What is on the board

- NFL, NBA, MLB, NHL, MLS, NCAA Football, NCAA Basketball
- UFC, tennis and golf
- **Futures**: seven tournaments and title races, each played out as a bracket or a final round
- A salon slate of high-limit games for the private sports desk

Twelve events a slate, dealt from the stored scenario book. **Next slate** brings the next twelve. Open tickets stay tied to the events they were written on.

## Bets

| Bet | What it is |
|------|-------------|
| **Winner** | Who wins. Soccer and boxing price the draw as well |
| **Spread** | Cover the points |
| **Total** | Both scores together, over or under the line |
| **Props** | Side questions such as both teams scoring or an early lead |
| **Outright** | One name to win a golf event |
| **Futures** | One team to win it all |
| **Parlay** | Two to ten picks from different events on one ticket. The CLI takes two to four |

Tap a price and it lands on the bet slip. Prices read as American, decimal, fractional or implied chance. A tie with the line hands the stake back.

## House edge

| Bet | House keeps |
|------|-------------|
| Winner, spread, total | about 4.5% |
| Props | about 5.3% |
| Golf and futures books | about 16.6% (the book adds up to 120%) |
| Fight winner | about 4.7% |
| How a fight ends | about 9.2% |
| The round it ends | about 13.8% |

`node scripts/smoke-test-odds.mjs` counts these from the same prices the board shows, and the **Odds and house edge** card in the game reads the same report.

## Watching

**Watch** plays any event live: scoreboard, play-by-play, a running chance of winning, and the bets you have riding on it. A single can be cashed out at any point for its fair value less a small cut. The result is decided and saved before the first play is shown, so closing the tab cannot change it or lose the pay. **Settle everything now** under **Your tickets** plays every open ticket at once.

Leaving the book with tickets open hands the stakes back. A prediction contract goes back at what it is worth at that moment.

## Prediction markets

Yes or No contracts that pay $1 if you are right, priced in cents. The desk charges a cent over the chance to buy and pays a cent under it to sell.

| Heading | Content |
|----------|---------|
| **Tonight's games** | Settled by the game itself. Watch it from the card |
| **History table, Headlines, Around the resort, Betting public, Long shots** | Fictional questions about the resort and the city |

A question's chance moves up or down by the same amount at each step, so its price never leans. When its time is up it settles Yes with exactly the chance shown. Sell a contract back whenever you like before then.

## Fight night

Boxing at the Events Center: a card of bouts, the tale of the tape, and prices on the winner, the distance, the rounds, how it ends and the round it ends in. Ring the bell to watch it in the ring, exchange by exchange, with three judges scoring. Open it from the big wall in the sports book, from `?view=fight-night`, or from option 5 in the CLI.

## Pixel RPG

Talk to **Bookie Blake** in the Race & Sports Book. He opens the board on the games, or straight onto the prediction markets if you ask what is on it.

## Implementation

| Path | Role |
|------|------|
| `docs/js/sportSimulator.js`, `mandalay_bay/sport_simulator.py` | The model: chances, prices, results |
| `docs/js/sports-live.js` | Live chances and play-by-play |
| `docs/js/fight-night.js` | The boxing model and its cards |
| `docs/js/predictionMarkets.js`, `mandalay_bay/prediction_markets.py` | Questions, contracts, settling |
| `docs/js/sportsbook.js`, `mandalay_bay/activities/sportsbook.py` | Tickets, parlays, cash-outs |
| `docs/js/ui/sportsbook-renderers.js`, `docs/js/ui/sports-*.js` | The screens, shared by the casino and the walk |
| `scripts/_author_market_scenarios.py` | Writes the stored slates and questions |

Tests: `tests/test_sport*.py`, `tests/test_prediction_markets.py`, `tests/test_market_scenarios.py`, `scripts/test-market-settlement-regressions.mjs`, `scripts/odds-checks/sportsbook.mjs`, `scripts/test-sports-ui.py`.

## Related

- [Trading Floor](Trading-Floor)
