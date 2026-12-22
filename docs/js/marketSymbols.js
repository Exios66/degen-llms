/**
 * The one price model of the Trading Floor. Every underlying follows geometric
 * Brownian motion with its stated annual volatility and the shared interest rate
 * as drift; the tape, the chart, contract quotes and settlement all read these
 * prices and nothing else. Mirrored by Market in mandalay_bay/trading_desk.py.
 */
import { secureRandom } from "./secure-random.js";
import { seeded } from "./gfx/hash.js";

const DATA = new URL("../data/", import.meta.url);
const cache = new Map();

async function loadJson(name) {
  if (!cache.has(name)) {
    const res = await fetch(new URL(name, DATA).href);
    if (!res.ok) throw new Error(`Could not load ${name}: ${res.status}`);
    cache.set(name, await res.json());
  }
  return cache.get(name);
}

export const loadMarketSymbols = () => loadJson("market_symbols.json");
export const loadListingRules = () => loadJson("trading_catalog.json");

export const TICKS_PER_BAR = 3;
const HISTORY_DAYS = 21;
const MAX_LIVE_BARS = 1200;

export function formatSpot(spot) {
  if (spot >= 1000) return spot.toLocaleString("en-US", { maximumFractionDigits: spot >= 10_000 ? 0 : 1 });
  if (spot >= 1) return spot.toFixed(2);
  return spot.toFixed(4);
}

export function formatPerf(pct) {
  const n = Number(pct) || 0;
  return `${n >= 0 ? "+" : "-"}${Math.abs(n).toFixed(2)}%`;
}

/** Standard normal draw (Box-Muller) from a uniform source. */
export function normalDraw(random = secureRandom) {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

export class Market {
  /**
   * @param {{ symbols: object[] }} symbolDb
   * @param {object} rules trading_catalog.json
   * @param {{ tick?: number, spots?: Record<string, number>, opens?: Record<string, number>, anchors?: Record<string, number> } | null} saved
   */
  constructor(symbolDb, rules, saved = null) {
    this.rules = rules;
    this.symbols = symbolDb.symbols;
    this.tick = Number.isInteger(saved?.tick) && saved.tick >= 0 ? saved.tick : 0;
    this.startTick = this.tick;
    this.quotes = new Map(this.symbols.map((s) => {
      const kept = (v) => (Number.isFinite(v) && v > 0 ? v : null);
      const spot = kept(saved?.spots?.[s.symbol]) ?? s.baseSpot;
      // Before the first bell the day's change is the one in the symbol book.
      const open = kept(saved?.opens?.[s.symbol]) ?? s.baseSpot / (1 + (s.perf1dPct ?? 0) / 100);
      return [s.symbol, { ...s, spot, prevSpot: spot, open, anchor: kept(saved?.anchors?.[s.symbol]) ?? spot, bars: [] }];
    }));
  }

  quote(symbol) {
    const quote = this.quotes.get(symbol);
    if (!quote) throw new Error(`No underlying quote for ${symbol}`);
    return quote;
  }

  get day() { return Math.floor(this.tick / this.rules.ticksPerDay); }
  get ticksToClose() { return this.rules.ticksPerDay - (this.tick % this.rules.ticksPerDay); }

  /** Time on the floor clock, 9:30 to 4:00 in five-minute ticks. */
  clock() {
    const minutes = 570 + (this.tick % this.rules.ticksPerDay) * 5;
    const h = Math.floor(minutes / 60);
    return { day: this.day + 1, time: `${((h + 11) % 12) + 1}:${String(minutes % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}` };
  }

  years(ticks) {
    return Math.max(0, ticks) / (this.rules.ticksPerDay * this.rules.daysPerYear);
  }

  /** Move every price by one five-minute tick. */
  step(random = secureRandom) {
    const newDay = this.tick % this.rules.ticksPerDay === 0;
    const dt = this.years(1);
    for (const q of this.quotes.values()) {
      if (newDay && this.tick > 0) q.open = q.anchor = q.spot;
      q.prevSpot = q.spot;
      q.spot *= Math.exp((this.rules.annualRate - q.annualVol ** 2 / 2) * dt + q.annualVol * Math.sqrt(dt) * normalDraw(random));
      if (this.tick % TICKS_PER_BAR === 0 || !q.bars.length) {
        q.bars.push({ o: q.prevSpot, h: Math.max(q.prevSpot, q.spot), l: Math.min(q.prevSpot, q.spot), c: q.spot });
        if (q.bars.length > MAX_LIVE_BARS) q.bars.shift();
      } else {
        const bar = q.bars.at(-1);
        bar.c = q.spot;
        bar.h = Math.max(bar.h, q.spot);
        bar.l = Math.min(bar.l, q.spot);
      }
    }
    this.tick += 1;
  }

  /** Change since the day's opening bell, in percent. */
  dayChange(symbol) {
    const q = this.quote(symbol);
    return (q.spot / q.open - 1) * 100;
  }

  /** Fifteen-minute bars: the weeks before you sat down, then everything since. */
  bars(symbol) {
    const q = this.quote(symbol);
    q.past ??= pastBars(q, this.rules);
    return q.bars.length ? [...q.past, ...q.bars] : q.past;
  }

  toJSON() {
    const pick = (key) => Object.fromEntries([...this.quotes].map(([symbol, q]) => [symbol, q[key]]));
    return { tick: this.tick, spots: pick("spot"), opens: pick("open"), anchors: pick("anchor") };
  }
}

/**
 * Bars from before the sitting. The last day and week run through the closes in
 * the symbol book, older ones are a fixed walk, and the whole path is scaled to
 * arrive at the price the live tape starts from.
 */
function pastBars(quote, rules) {
  const perDay = Math.round(rules.ticksPerDay / TICKS_PER_BAR);
  const rng = seeded(quote.symbol);
  const barVol = quote.annualVol / Math.sqrt(perDay * rules.daysPerYear);
  // The book's day ends on the live price in one jump; spread that move over the session.
  const day = quote.series1d.slice(0, -1);
  const jump = Math.log(quote.series1d.at(-1) / day.at(-1));
  const session = day.map((c, i) => c * Math.exp((jump * i) / (day.length - 1)));
  const closes = [...resample(quote.series1w.slice(0, -4), perDay * 4), ...resample(session, perDay)];
  while (closes.length < perDay * HISTORY_DAYS) closes.unshift(closes[0] * Math.exp(-barVol * normalDraw(rng)));
  const start = quote.bars[0]?.o ?? quote.spot;
  const scale = start / closes.at(-1);
  const wobbled = closes.map((c, i) => c * scale * (i > closes.length - perDay * 5 && i < closes.length - 1 ? Math.exp(barVol * 0.6 * normalDraw(rng)) : 1));
  return wobbled.map((c, i) => {
    const o = i ? wobbled[i - 1] : c;
    return { o, c, h: Math.max(o, c) * (1 + barVol * 0.7 * rng()), l: Math.min(o, c) * (1 - barVol * 0.7 * rng()) };
  });
}

function resample(series, count) {
  return Array.from({ length: count }, (_, i) => {
    const at = (i / (count - 1)) * (series.length - 1);
    const lo = Math.floor(at);
    const hi = Math.min(series.length - 1, lo + 1);
    return series[lo] + (series[hi] - series[lo]) * (at - lo);
  });
}

/** Join bars into longer ones. */
export function groupBars(bars, size) {
  const out = [];
  for (let i = 0; i < bars.length; i += size) out.push(merge(bars.slice(i, i + size)));
  return out;
}

function merge(run) {
  return { o: run[0].o, c: run.at(-1).c, h: Math.max(...run.map((b) => b.h)), l: Math.min(...run.map((b) => b.l)) };
}
