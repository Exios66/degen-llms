/** Trades the real desk thousands of times and compares the results with the odds card. */
import { readFileSync } from "node:fs";
import { optionFigures, report, sampler } from "../../docs/js/odds/trading_desk.js";
import { seeded } from "../../docs/js/gfx/hash.js";
import { Market } from "../../docs/js/marketSymbols.js";
import { TradingDeskState, contractsFor, entryPriceOf, expiryTick, futureContract, optionChain, quoteContract } from "../../docs/js/tradingDesk.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../../docs/data/${name}`, import.meta.url), "utf8"));
const db = read("market_symbols.json");
const rules = read("trading_catalog.json");
const only = (symbol) => ({ symbols: db.symbols.filter((s) => s.symbol === symbol) });

/** Mean and standard error of the return on one chip over many fresh desks. */
function play(symbol, rounds, pick, stake = 100_000) {
  let sum = 0;
  let squares = 0;
  const random = seeded(`${symbol}${pick}`);
  for (let i = 0; i < rounds; i += 1) {
    const desk = new TradingDeskState({ symbol });
    desk.open(only(symbol), rules);
    const contract = pick(desk.market);
    const qty = contractsFor(contract, entryPriceOf(contract, quoteContract(desk.market, contract)), stake);
    const position = desk.openPosition(contract, qty);
    let done = [];
    while (!done.length) done = desk.step(random);
    const net = done[0].pnl / position.cost;
    sum += net;
    squares += net * net;
  }
  const mean = sum / rounds;
  return { mean, se: Math.sqrt((squares / rounds - mean ** 2) / rounds) };
}

export default async function check(check) {
  const market = new Market(db, rules);
  let listed = 0;
  let bad = 0;
  for (const { symbol } of db.symbols) for (const type of ["call", "put"]) for (const days of rules.options.days) {
    for (const contract of optionChain(market, symbol, type, days)) {
      const quote = quoteContract(market, contract);
      if (!quote.ask) continue;
      listed += 1;
      const f = optionFigures(market, contract);
      // Every option must be able to win, able to lose, and cost the buyer something.
      if (!(f.chance > 0.0005 && f.chance < 0.97 && f.edge > 0.015 && f.edge < 0.03 && quote.bid < quote.mid && quote.mid < quote.ask)) bad += 1;
    }
  }
  check(listed > 1000 && bad === 0, `trading_desk: all ${listed} listed options can win, can lose and carry a 1.5% to 3% edge (${bad} do not)`);

  const parity = db.symbols.every(({ symbol }) => rules.options.days.every((days) => optionChain(market, symbol, "call", days).every((call) => {
    const c = quoteContract(market, call);
    const p = quoteContract(market, { ...call, instrument: "put" });
    return Math.abs(c.mid - p.mid - (c.spot - call.strike * Math.exp(-rules.annualRate * market.years(c.ticksLeft)))) < 1e-9 * c.spot;
  })));
  check(parity, "trading_desk: call and put prices satisfy put-call parity");

  const atm = (type) => (m) => optionChain(m, "TSLA", type, 1)[2];
  const edgeOf = (type) => optionFigures(new Market(only("TSLA"), rules), atm(type)(new Market(only("TSLA"), rules))).edge;
  for (const type of ["call", "put"]) {
    const { mean, se } = play("TSLA", 30_000, atm(type));
    check(Math.abs(mean + edgeOf(type)) < 4 * se, `trading_desk: played ${type}s return ${(100 * mean).toFixed(2)}% (card says ${(-100 * edgeOf(type)).toFixed(2)}%, within 4 standard errors of ${(100 * se).toFixed(2)}%)`);
  }
  for (const side of [1, -1]) {
    const { mean, se } = play("BTC", 4_000, side > 0 ? (m) => futureContract(m, "BTC", 1) : (m) => futureContract(m, "BTC", -1));
    check(Math.abs(mean + 0.0075) < 0.0025 + 3 * se, `trading_desk: ${side > 0 ? "long" : "short"} futures, liquidations included, return ${(100 * mean).toFixed(2)}% with a standard error of ${(100 * se).toFixed(2)}%`);
  }
  check(expiryTick(market, 1) === rules.ticksPerDay, "trading_desk: a one-day contract ends at today's close");

  const { edge, draw } = await sampler();
  let i = 0;
  let sum = 0;
  const n = 40_000;
  while (i < n) { const u = (i + 0.5) / n; sum += draw(() => u); i += 1; }
  check(Math.abs(sum / n + edge) < 0.002, "trading_desk: the bankroll sampler averages the stated edge");
  check((await report({ symbol: "BTC" })).title.includes("BTC"), "trading_desk: the card follows the symbol on screen");
}
