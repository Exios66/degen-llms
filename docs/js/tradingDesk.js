/**
 * Contracts, quotes and positions of the Trading Floor. Prices come from Market
 * (marketSymbols.js); options are Black-Scholes at the same volatility the
 * market moves with, plus a spread. Mirrored in mandalay_bay/trading_desk.py.
 */
import { secureRandomInt } from "./secure-random.js";
import { Market, loadListingRules, loadMarketSymbols } from "./marketSymbols.js";

export const ASSET_CLASSES = [
  { id: "nyse", label: "Shares" },
  { id: "commodities", label: "Commodities" },
  { id: "crypto", label: "Crypto" },
];

const BLOTTER_LENGTH = 40;
const EPS = 1e-9;
const floorChips = (value) => Math.floor(value + EPS);

/** Standard normal cumulative probability (Hart's approximation, double precision). */
export function normCdf(x) {
  const a = Math.abs(x);
  if (a > 37) return x > 0 ? 1 : 0;
  const e = Math.exp((-a * a) / 2);
  let tail;
  if (a < 7.07106781186547) {
    const top = [3.52624965998911e-2, 0.700383064443688, 6.37396220353165, 33.912866078383, 112.079291497871, 221.213596169931, 220.206867912376];
    const base = [8.83883476483184e-2, 1.75566716318264, 16.064177579207, 86.7807322029461, 296.564248779674, 637.333633378831, 793.826512519948, 440.413735824752];
    const at = (terms) => terms.reduce((sum, k) => sum * a + k, 0);
    tail = (e * at(top)) / at(base);
  } else {
    tail = e / (a + 1 / (a + 2 / (a + 3 / (a + 4 / (a + 0.65))))) / 2.506628274631;
  }
  return x > 0 ? 1 - tail : tail;
}

/**
 * Black-Scholes value and sensitivities of one unit of the underlying.
 * delta is per $1 of price, theta per trading day.
 */
export function blackScholes({ instrument, spot, strike, vol, rate, years, daysPerYear = 252 }) {
  const call = instrument === "call";
  if (years <= 0) {
    const value = Math.max(0, call ? spot - strike : strike - spot);
    return { value, delta: value > 0 ? (call ? 1 : -1) : 0, gamma: 0, theta: 0, chanceItm: value > 0 ? 1 : 0 };
  }
  const width = vol * Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rate + vol ** 2 / 2) * years) / width;
  const d2 = d1 - width;
  const pv = strike * Math.exp(-rate * years);
  const density = Math.exp((-d1 * d1) / 2) / Math.sqrt(2 * Math.PI);
  const sign = call ? 1 : -1;
  const value = Math.max(0, sign * (spot * normCdf(sign * d1) - pv * normCdf(sign * d2)));
  const decay = -(spot * density * vol) / (2 * Math.sqrt(years)) - sign * rate * pv * normCdf(sign * d2);
  return { value, delta: sign * normCdf(sign * d1), gamma: density / (spot * width), theta: decay / daysPerYear, chanceItm: normCdf(sign * d2) };
}

/** Chance the price ends above (or below) a level after `years`. */
export function chanceBeyond({ spot, level, vol, rate, years, above = true }) {
  if (level <= 0) return above ? 1 : 0;
  if (years <= 0) return (above ? spot > level : spot < level) ? 1 : 0;
  const d2 = (Math.log(spot / level) + (rate - vol ** 2 / 2) * years) / (vol * Math.sqrt(years));
  return normCdf(above ? d2 : -d2);
}

/** Round a strike to the sort of number an exchange would list. */
export function niceStrike(price) {
  const step = 5 * 10 ** (Math.floor(Math.log10(price)) - 3);
  return Number((Math.floor(price / step + 0.5) * step).toPrecision(6));
}

/** Tick at which a listing `days` out expires: the close of that trading day. */
export function expiryTick(market, days) {
  const { ticksPerDay, options } = market.rules;
  const late = days === 1 && market.ticksToClose < options.minTicks;
  return (market.day + days + (late ? 1 : 0)) * ticksPerDay;
}

function contractFor(market, symbol, fields) {
  const { name, assetClass, multiplier, unit } = market.quote(symbol);
  return { symbol, underlying: name, assetClass, multiplier, unit, strike: null, ...fields };
}

export function futureContract(market, symbol, side = 1) {
  const { futures } = market.rules;
  const expiry = expiryTick(market, futures.days);
  return contractFor(market, symbol, {
    contractId: `${symbol}-F${side > 0 ? "L" : "S"}-${expiry}`, instrument: "future", side, expiryTick: expiry,
    marginRate: futures.marginRate[market.quote(symbol).assetClass],
  });
}

/** The strikes listed for one expiry, set each morning around the opening price. */
export function optionChain(market, symbol, instrument, days) {
  const { options } = market.rules;
  const q = market.quote(symbol);
  const spacing = options.strikeSpacing * q.annualVol * Math.sqrt(days / market.rules.daysPerYear);
  const expiry = expiryTick(market, days);
  const strikes = [...new Set(options.strikeSteps.map((k) => niceStrike(q.anchor * Math.exp(k * spacing))))];
  return strikes.map((strike) => contractFor(market, symbol, {
    contractId: `${symbol}-${instrument === "call" ? "C" : "P"}${strike}-${expiry}`, instrument, side: 1, strike, expiryTick: expiry,
  }));
}

/**
 * Live quote for a contract: fair value, what you pay, what you are paid.
 * `ask` is null when an option is worth too little for anyone to sell it.
 */
export function quoteContract(market, contract) {
  const q = market.quote(contract.symbol);
  const { rules } = market;
  const ticksLeft = Math.max(0, contract.expiryTick - market.tick);
  const years = market.years(ticksLeft);
  if (contract.instrument === "future") {
    const mid = q.spot * Math.exp(rules.annualRate * years);
    const half = rules.futures.halfSpread[contract.assetClass];
    return { mid, bid: mid * (1 - half), ask: mid * (1 + half), delta: 1, gamma: 0, theta: 0, ticksLeft, spot: q.spot };
  }
  const { value: mid, ...greeks } = blackScholes({ instrument: contract.instrument, spot: q.spot, strike: contract.strike, vol: q.annualVol, rate: rules.annualRate, years, daysPerYear: rules.daysPerYear });
  const half = rules.options.halfSpread;
  const ask = mid * (1 + half);
  return { mid, bid: mid * (1 - half), ask: ticksLeft > 0 && ask >= q.spot * rules.options.minAsk ? ask : null, ...greeks, ticksLeft, spot: q.spot };
}

/** Price a new order is filled at: shorts sell at the bid, everyone else pays the ask. */
export const entryPriceOf = (contract, quote) => (contract.side < 0 ? quote.bid : quote.ask);

/** Chips to open a position: the margin on a future, the whole premium of an option. */
export function entryCostChips(contract, price, qty = 1) {
  if (!Number.isSafeInteger(qty) || qty < 1) throw new Error("Quantity must be a positive integer.");
  const notional = price * contract.multiplier * qty;
  return contract.instrument === "future"
    ? Math.max(25, floorChips(notional * contract.marginRate))
    : Math.max(1, Math.ceil(notional - EPS));
}

/** The most contracts a stake buys. */
export function contractsFor(contract, price, stake) {
  if (!price) return 0;
  const each = price * contract.multiplier * (contract.instrument === "future" ? contract.marginRate : 1);
  let qty = Math.floor(stake / each + EPS);
  while (qty > 0 && entryCostChips(contract, price, qty) > stake) qty -= 1;
  return qty;
}

/** Price at which a future is closed out because its margin has run down. */
export function liquidationPrice(position, rules) {
  const { contract, qty, entryPrice, cost } = position;
  return entryPrice - (contract.side * cost * (1 - rules.futures.maintenance)) / (contract.multiplier * qty);
}

/** Chips a position returns when it is priced at `price` per unit. Never below zero. */
export function positionValue(position, price) {
  const { contract, qty, entryPrice, cost } = position;
  const units = contract.multiplier * qty;
  if (contract.instrument === "future") {
    return Math.max(0, cost + Math.trunc((price - entryPrice) * contract.side * units + Math.sign((price - entryPrice) * contract.side) * EPS));
  }
  return floorChips(Math.max(0, price) * units);
}

/** What a contract is worth per unit at expiry, given the underlying's price. */
export function expiryPrice(contract, spot) {
  if (contract.instrument === "future") return spot;
  return Math.max(0, contract.instrument === "call" ? spot - contract.strike : contract.strike - spot);
}

/** Chips a position returns if the underlying is at `spot` when it expires. */
export const expiryValue = (position, spot) => positionValue(position, expiryPrice(position.contract, spot));

/** Settle a position at expiry against the underlying. */
export function settlePosition(position, spot) {
  const payout = expiryValue(position, spot);
  return { payout, pnl: payout - position.cost, exitSpot: spot, reason: "Expired" };
}

export class TradingDeskState {
  constructor(data = null) {
    this.market = null;
    this.saved = data?.market ?? null;
    this.positions = data?.positions ?? [];
    this.blotter = data?.blotter ?? [];
    this.symbol = data?.symbol ?? "AAPL";
    this.sitting = { net: 0, trades: 0 };
  }

  open(symbolDb, rules) {
    this.market ??= new Market(symbolDb, rules, this.saved);
    if (!this.market.quotes.has(this.symbol)) this.symbol = this.market.symbols[0].symbol;
    return this.market;
  }

  async load() {
    if (!this.market) this.open(...await Promise.all([loadMarketSymbols(), loadListingRules()]));
    return this.market;
  }

  /** Positions from saves made before contracts had an expiry on the floor clock. */
  takeUnpriceable() {
    const priced = (p) => Number.isInteger(p?.contract?.expiryTick) && this.market.quotes.has(p.contract.symbol);
    const old = this.positions.filter((p) => !priced(p));
    this.positions = this.positions.filter(priced);
    return old;
  }

  openPosition(contract, qty = 1) {
    const quote = quoteContract(this.market, contract);
    const entryPrice = entryPriceOf(contract, quote);
    if (!entryPrice) throw new Error("That contract has no offer.");
    const position = {
      positionId: `td-${this.market.tick}-${secureRandomInt(100000, 999999)}`,
      contract: { ...contract }, qty, entryPrice, entrySpot: quote.spot,
      cost: entryCostChips(contract, entryPrice, qty), openedTick: this.market.tick,
    };
    this.positions.push(position);
    this.log({ kind: "open", position, price: entryPrice, chips: -position.cost });
    return position;
  }

  /** What a position would return if closed this moment. */
  mark(position) {
    const quote = quoteContract(this.market, position.contract);
    const price = quote.ticksLeft === 0 ? expiryPrice(position.contract, quote.spot) : position.contract.side < 0 ? quote.ask : quote.bid;
    const payout = positionValue(position, price);
    return { ...quote, price, payout, pnl: payout - position.cost };
  }

  #finish(position, result) {
    this.positions = this.positions.filter((p) => p !== position);
    this.sitting.net += result.pnl;
    this.sitting.trades += 1;
    const settled = { position, ...result };
    this.log({ kind: result.reason, position, price: result.price, chips: result.payout, pnl: result.pnl });
    return settled;
  }

  /** Close one position at the market. */
  close(position, reason = "Closed") {
    const { price, payout, pnl, spot } = this.mark(position);
    return this.#finish(position, { payout, pnl, price, exitSpot: spot, reason });
  }

  /** Let one tick pass. Returns whatever expired or was liquidated. */
  step(random) {
    this.market.step(random);
    const done = [];
    for (const position of [...this.positions]) {
      const { contract } = position;
      if (this.market.tick >= contract.expiryTick) {
        const spot = this.market.quote(contract.symbol).spot;
        done.push(this.#finish(position, { ...settlePosition(position, spot), price: expiryPrice(contract, spot) }));
      } else if (contract.instrument === "future" && this.mark(position).payout <= position.cost * this.market.rules.futures.maintenance) {
        done.push(this.close(position, "Liquidated"));
      }
    }
    return done;
  }

  log({ kind, position, price, chips, pnl = null }) {
    const { contract, qty } = position;
    this.blotter.unshift({ at: this.market.clock(), kind, label: contractLabel(contract), qty, price, chips, pnl });
    this.blotter.length = Math.min(this.blotter.length, BLOTTER_LENGTH);
  }

  /** Hand over the sitting's result and start counting the next one. */
  endSitting() {
    const { sitting } = this;
    this.sitting = { net: 0, trades: 0 };
    return sitting;
  }

  toJSON() {
    return { positions: this.positions, blotter: this.blotter, symbol: this.symbol, market: this.market?.toJSON() ?? this.saved };
  }

  static fromJSON(data) {
    return new TradingDeskState(data);
  }
}

export function contractLabel({ instrument, side, symbol, strike }) {
  if (instrument === "future") return `${symbol} future, ${side > 0 ? "long" : "short"}`;
  return `${symbol} ${strike.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${instrument}`;
}
