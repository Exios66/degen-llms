# Trading Floor

**Mandalay Markets**: options and futures on 44 shares, commodities and cryptocurrencies, priced and settled by one live market.

## One price model

Every underlying follows geometric Brownian motion with its own stated annual volatility and a drift equal to the 4% interest rate. The tape, the chart, contract prices, the value of your positions and settlement all read the same price. There is no hidden edge in how prices move: what you pay the house is the gap between the buying and the selling price.

One tick is five minutes on the floor clock and passes every 0.7 seconds. The clock can be paused, run at five times the speed, or run to the closing bell. A trading day is 78 ticks, and the market waits for you while you are away.

## Contracts

| Contract | You put up | At expiry |
|----------|------------|-----------|
| **Call** | The premium, in full | Pays the price minus the strike, if that is above zero |
| **Put** | The premium, in full | Pays the strike minus the price, if that is above zero |
| **Long** | Margin: 10% of the value, 20% for crypto | Gains and losses as the price rises and falls |
| **Short** | The same margin | The reverse |

- Options are valued with the Black-Scholes formula at the volatility the price really moves with, plus and minus a 2.5% spread. Five strikes are listed around the morning's opening price, for today, 5 days and 21 days. A strike too far away to be worth selling has no offer.
- A future is closed out when 70% of its margin is gone, so no position can cost more than you put up.
- Costs round up to whole chips and payouts round down.

## The screen

| Part | What it shows |
|------|---------------|
| **Tape and watchlist** | Live prices. Pick a symbol from either |
| **Chart** | Candles or a line over two days, a week or a month, with your strike, break-even, entry and liquidation levels |
| **Order ticket** | Strikes with their price and chance of profit, what you pay, break-even, the most you can lose, and a diagram of profit at expiry |
| **In plain words** | Delta, gamma, theta and volatility, in chips for the order on the ticket |
| **Positions** | What each one returns if you close it now |
| **Trades** | Everything you opened and closed |

Chips set the size of an order, which buys as many contracts as it can. Keys: B to buy, N to run to the bell, C to close the first position. The smallest trade is 25 chips, or your stake tier's minimum.

Open positions stay in your save when you leave the floor.

## House edge

| Trade | Edge |
|-------|------|
| Option, held to expiry | About 2.1% to 2.4% of the premium |
| Future on a share or commodity, held to expiry | 0.5% of the margin |
| Future on a share or commodity, closed early | 1% of the margin |

## Implementation

| Path | Role |
|------|------|
| `docs/js/marketSymbols.js` | The market: prices, clock and chart history |
| `docs/js/tradingDesk.js` | Contracts, quotes, positions and settlement |
| `docs/js/marketTicker.js` | The timer and the tape |
| `docs/js/ui/trading-desk-renderers.js`, `docs/js/ui/trading-chart.js` | The screen, its chart and the payoff diagram |
| `docs/js/odds/trading_desk.js` | Odds card, from the same model |
| `mandalay_bay/trading_desk.py`, `mandalay_bay/activities/trading_desk.py` | Terminal version |
| `docs/data/market_symbols.json`, `docs/data/trading_catalog.json` | Symbols with their volatility, and the listing rules. Twins under `mandalay_bay/data/` |
| `tests/test_trading_desk.py`, `scripts/odds-checks/trading_desk.mjs` | Pricing, parity and simulated returns |
