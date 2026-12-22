/** Odds of the Trading Floor, from the contracts it lists and the model its prices follow. */
import { Market, formatSpot, loadListingRules, loadMarketSymbols } from "../marketSymbols.js";
import { chanceBeyond, niceStrike, normCdf, optionChain, quoteContract } from "../tradingDesk.js";

async function openingMarket() {
  if (typeof window !== "undefined") return new Market(...await Promise.all([loadMarketSymbols(), loadListingRules()]));
  const { readFile } = await import("node:fs/promises");
  const read = async (name) => JSON.parse(await readFile(new URL(`../../data/${name}`, import.meta.url), "utf8"));
  return new Market(await read("market_symbols.json"), await read("trading_catalog.json"));
}

/** Return, risk and chance of profit for one chip spent on an option and held to expiry. */
export function optionFigures(market, contract) {
  const quote = quoteContract(market, contract);
  const { spot, strike } = { spot: quote.spot, strike: contract.strike };
  const vol = market.quote(contract.symbol).annualVol;
  const rate = market.rules.annualRate;
  const years = market.years(quote.ticksLeft);
  const growth = Math.exp(rate * years);
  const width = vol * Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rate + vol ** 2 / 2) * years) / width;
  const sign = contract.instrument === "call" ? 1 : -1;
  const squared = spot ** 2 * growth ** 2 * Math.exp(vol ** 2 * years) * normCdf(sign * (d1 + width))
    - 2 * strike * spot * growth * normCdf(sign * d1) + strike ** 2 * normCdf(sign * (d1 - width));
  const mean = quote.mid * growth;
  const breakEven = strike + sign * quote.ask;
  return {
    quote, breakEven,
    edge: 1 - mean / quote.ask,
    sd: Math.sqrt(squared - mean ** 2) / quote.ask,
    chance: chanceBeyond({ spot, level: breakEven, vol, rate, years, above: sign > 0 }),
  };
}

const dayText = (days) => (days === 1 ? "today" : `${days} days`);
const POSITION = ["Deep out of the money", "Out of the money", "At the money", "In the money", "Deep in the money"];

export async function report({ market = null, symbol = "AAPL" } = {}) {
  market ??= await openingMarket();
  const q = market.quote(symbol);
  const { rules } = market;
  const option = (instrument, days, step) => {
    const chain = optionChain(market, symbol, instrument, days);
    const contract = chain[Math.min(step, chain.length - 1)];
    if (!quoteContract(market, contract).ask) return null;
    const f = optionFigures(market, contract);
    const money = POSITION[instrument === "call" ? 4 - step : step];
    return {
      bet: `${money} ${instrument}, ${dayText(days)}`, pays: `Profit ${instrument === "call" ? "above" : "below"} $${formatSpot(f.breakEven)}`,
      chance: f.chance, edge: f.edge, sd: f.sd, note: `Strike $${formatSpot(contract.strike)}, ask $${formatSpot(f.quote.ask)}`,
    };
  };
  const margin = rules.futures.marginRate[q.assetClass];
  const half = rules.futures.halfSpread[q.assetClass];
  return {
    title: `Trading ${symbol}`,
    lead: `Prices here are a fair random walk: ${q.name} moves with ${(q.annualVol * 100).toFixed(0)}% volatility a year and drifts up only by the 4% interest rate, which every contract already charges for. What you pay the house is the gap between the buy and sell price.`,
    rows: [
      { bet: "Future held to expiry, long or short", pays: `${Math.round(1 / margin)}x the move`, chance: null, edge: half / margin, note: "One crossing of the spread, as a share of your margin" },
      { bet: "Future closed early", pays: `${Math.round(1 / margin)}x the move`, chance: null, edge: (2 * half) / margin, note: "In and out: two crossings" },
      option("call", 1, 2), option("call", 5, 2), option("call", 21, 2),
      option("call", 5, 1), option("call", 5, 3), option("call", 5, 4), option("put", 5, 2), option("put", 5, 1),
    ].filter(Boolean),
    method: "Options are valued with the Black-Scholes formula at the same volatility the prices really move with, so the edge is the spread and nothing else. Costs round up and payouts round down to whole chips.",
  };
}

/** Inverse of the standard normal, by bisection on the desk's own table. */
function normQuantile(p) {
  let lo = -9;
  let hi = 9;
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (normCdf(mid) < p) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export async function sampler({ market = null, symbol = "AAPL" } = {}) {
  market ??= await openingMarket();
  const contract = optionChain(market, symbol, "call", 5).find((c) => c.strike === niceStrike(market.quote(symbol).anchor));
  const { quote, edge, sd } = optionFigures(market, contract);
  const vol = market.quote(symbol).annualVol;
  const years = market.years(quote.ticksLeft);
  const drift = (market.rules.annualRate - vol ** 2 / 2) * years;
  return {
    bet: `${symbol} at-the-money call, 5 days`, edge, sd,
    draw: (random) => {
      const exit = quote.spot * Math.exp(drift + vol * Math.sqrt(years) * normQuantile(random()));
      return Math.max(0, exit - contract.strike) / quote.ask - 1;
    },
  };
}

