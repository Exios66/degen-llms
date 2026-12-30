# Trading Floor

**Mandalay Markets** trades options and futures on 44 simulated shares, commodities and cryptocurrencies. The prices are made up as you play. They are not real market data.

![The trading floor, with a candle chart, a list of symbols and an order ticket](https://raw.githubusercontent.com/Exios66/degen-llms/main/docs/assets/screenshots/trading.jpg)

## One price model

Every symbol takes a random walk (geometric Brownian motion) with its own volatility and a gentle upward drift equal to the 4% interest rate. The tape, the chart, the contracts, your positions and the final settlement all use the same price. Nothing leans against you in how prices move. What you pay the house is the gap between the buying and the selling price.

One tick is five minutes on the floor's clock and passes every 0.7 seconds. A trading day is 78 ticks. You can pause the clock, run it five times faster, or run to the closing bell. The market waits for you while you are away.

## Contracts

| Contract | You put up | At expiry |
|----------|------------|-----------|
| **Call** | The premium, in full | Pays the price minus the strike, if that is above zero |
| **Put** | The premium, in full | Pays the strike minus the price, if that is above zero |
| **Long** | Margin: 10% of the value, 20% for crypto | Gains and losses as the price rises and falls |
| **Short** | The same margin | The reverse |

- Options are priced with the Black-Scholes formula, using the volatility the price really has, plus or minus 2.5%. Five strikes are listed around the morning's opening price, for today, 5 days and 21 days. A strike too far away to be worth selling has no offer.
- A future is closed out when 70% of its margin is gone, so no position can lose more than you put up.
- Costs round up to whole chips and payouts round down.

## The screen

| Part | What it shows |
|------|---------------|
| **Tape and watchlist** | Live prices. Pick a symbol from either |
| **Chart** | Candles or a line over two days, a week or a month, with your strike, break-even, entry and liquidation levels |
| **Order ticket** | Strikes with their price and chance of profit, what you pay, break-even, the most you can lose, and a diagram of profit at expiry |
| **In plain words** | Delta, gamma, theta and volatility, in chips for the order on the ticket |
| **Positions** | What each one pays if you close it now |
| **Trades** | Everything you opened and closed |

Chips set the size of an order, which buys as many contracts as it can. Keys: B to buy, N to run to the bell, E to run to the next expiry, C to close the first position. The smallest trade is 25 chips, or your stake tier's minimum.

Open positions stay in your save when you leave the floor.

## In the resort walk

A booth in the convention center opens the same screen. See [The Resort Walk](Resort-Walk).

## House edge

| Trade | Edge |
|-------|------|
| Option, held to expiry | About 2.1% to 2.4% of the premium |
| Future, held to expiry | 0.5% of the margin |
| Future, closed early | 1.0% of the margin |

The odds card in the game shows these for the symbol on your screen. See [RNG and Fairness](RNG-and-Fairness).

## In the code

| Path | Role |
|------|------|
| `docs/js/marketSymbols.js` | The market: prices, clock and chart history |
| `docs/js/tradingDesk.js` | Contracts, quotes, positions and settlement |
| `docs/js/marketTicker.js` | The timer and the tape |
| `docs/js/ui/trading-desk-renderers.js`, `docs/js/ui/trading-chart.js` | The screen, its chart and the payoff diagram |
| `docs/js/odds/trading_desk.js` | Odds card, from the same model |
| `mandalay_bay/trading_desk.py`, `mandalay_bay/activities/trading_desk.py` | The Python CLI version |
| `docs/data/market_symbols.json`, `docs/data/trading_catalog.json` | Symbols with their volatility, and the listing rules. The CLI has copies in `mandalay_bay/data/` |
| `tests/test_trading_desk.py`, `scripts/odds-checks/trading_desk.mjs` | Pricing, parity and simulated returns |
