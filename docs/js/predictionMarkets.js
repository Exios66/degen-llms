/**
 * Yes/no contracts. Twin of mandalay_bay/prediction_markets.py.
 *
 * Each open question has one chance, in cents, that moves up and down by equal
 * steps. Contracts sell a cent above it and are bought back a cent below, and
 * the question settles at whatever the chance is when it closes, so waiting for
 * a better price is worth nothing on average. Contracts on a game are priced
 * off the game's own lines and settle on its result.
 */
import { secureRandomInt } from "./secure-random.js";
import { fairChance, loadData } from "./sports-odds.js";
import { gradeBet, withoutReplay } from "./sports-bets.js";

export const MARKET_CATEGORIES = [
  { id: "sports-pulse", label: "Tonight's games" },
  { id: "history", label: "History table" },
  { id: "headlines", label: "Headlines" },
  { id: "vegas", label: "Around the resort" },
  { id: "sentiment", label: "Betting public" },
  { id: "easter-eggs", label: "Long shots" },
];

const PAGE_SIZE = 20;
export const MIN_CHANCE = 4;
export const MAX_CHANCE = 96;
const MAX_STEP = 3;
/** How many past prices a chart keeps, and how long a question stays open, in ticks. */
const TRAIL = 60;
const OPEN_TICKS = [40, 110];

export const loadPredictionScenarios = () => loadData("prediction_scenarios.json");

/** What the desk charges for each side of a question at this chance. */
export const quote = (chance) => ({ yesPrice: chance + 1, noPrice: 101 - chance });

/** One tick: up or down by the same amount, so the average never moves. */
export function moveChance(chance) {
  const step = Math.min(secureRandomInt(0, MAX_STEP), chance - MIN_CHANCE, MAX_CHANCE - chance);
  return secureRandomInt(0, 1) ? chance + step : chance - step;
}

/** Prices that could have led to this one, so a new chart is not empty. */
function pastPrices(chance) {
  const trail = [chance];
  while (trail.length < TRAIL / 2) trail.unshift(moveChance(trail[0]));
  return trail;
}

function newMarket(prefix, category, question, chance, volume, extra = {}) {
  return {
    marketId: `${prefix}-${secureRandomInt(10000, 99999)}`,
    category,
    question,
    chance,
    ...quote(chance),
    volume,
    linkedEventId: null,
    resolution: null,
    blurb: null,
    ...extra,
  };
}

function gameMarkets(events) {
  return events.filter((event) => event.eventType === "game" && !event.settled).slice(0, 4).flatMap((event) => {
    const rivals = [event.awayOdds, ...(event.drawOdds ? [event.drawOdds] : [])];
    return [
      [`${event.home} beat ${event.away}?`, "moneyline", event.home, fairChance(event.homeOdds, ...rivals)],
      [`${event.label} goes over ${event.total}?`, "total", "over", fairChance(event.totalOverOdds, event.totalUnderOdds)],
    ].map(([question, betType, pick, chance]) => newMarket(
      "sp", "sports-pulse", question, Math.min(MAX_CHANCE, Math.max(MIN_CHANCE, Math.round(chance * 100))),
      secureRandomInt(800, 12000),
      { linkedEventId: event.eventId, linkedEvent: event, linkedBet: { betType, pick } },
    ));
  });
}

/** Contracts on tonight's games, then the next stored questions. */
export function pageFromScenarios(scenarioDb, cursor = 0, pageSize = null, events = []) {
  const scenarios = scenarioDb?.scenarios ?? [];
  const size = pageSize ?? scenarioDb?.pageSize ?? PAGE_SIZE;
  const markets = gameMarkets(events).slice(0, size);
  if (!scenarios.length) return { markets, nextCursor: 0 };
  let index = cursor % scenarios.length;
  while (markets.length < size) {
    const row = scenarios[index];
    markets.push(newMarket(row.scenarioId, row.category, row.question, row.chance, row.volume, {
      scenarioId: row.scenarioId, blurb: row.blurb ?? null, trail: pastPrices(row.chance), ticksLeft: secureRandomInt(...OPEN_TICKS),
    }));
    index = (index + 1) % scenarios.length;
  }
  return { markets, nextCursor: index };
}

export function predictionPayout(amount, priceCents) {
  return priceCents > 0 ? Math.floor((amount * 100) / priceCents) : 0;
}

/** What a contract pays if it is right. */
export const contractPays = (position) => position.pays ?? predictionPayout(position.amount, position.priceCents);

/** What the desk pays now to take a contract back, a cent under its chance. */
export function sellValue(position, market) {
  const chance = position.side === "yes" ? market.chance : 100 - market.chance;
  return Math.floor((contractPays(position) * (chance - 1)) / 100);
}

export function resolveMarket(market, events = []) {
  if (market.resolution) return market.resolution;
  if (["yes", "no", "push"].includes(market.fixedResolution)) return market.fixedResolution;
  if (market.linkedEventId) {
    const event = events.find((e) => e.eventId === market.linkedEventId) ?? market.linkedEvent;
    if (!event?.settled || !market.linkedBet) return "push";
    return { win: "yes", lose: "no", push: "push" }[gradeBet(event, market.linkedBet.betType, market.linkedBet.pick)];
  }
  return secureRandomInt(1, 100) <= (market.chance ?? market.yesPrice) ? "yes" : "no";
}

export function resolvePosition(position, resolution) {
  if (resolution === "push") return { won: true, payout: position.stake ?? position.amount, reason: "Push, stake returned" };
  const side = position.side === "yes" ? "Yes" : "No";
  if (position.side !== resolution) return { won: false, payout: 0, reason: `${side} was wrong` };
  const payout = contractPays(position);
  return { won: true, payout, reason: `${side} was right and pays ${payout.toLocaleString("en-US")} chips` };
}

export class PredictionMarketsState {
  constructor(data = null) {
    // Questions saved by older versions carry no chance, so they are dealt again.
    this.markets = (data?.markets ?? []).filter((market) => market.chance != null);
    this.positions = data?.positions ?? [];
    this.categoryFilter = data?.categoryFilter ?? "all";
    this.scenarioCursor = data?.scenarioCursor ?? 0;
    this.scenarioDb = null;
  }

  async ensureCatalog() {
    this.scenarioDb ??= await loadPredictionScenarios();
    return this.scenarioDb;
  }

  syncMarkets(events, force = false) {
    if (!this.markets.length || force) this.nextSlate(events);
  }

  nextSlate(events = []) {
    const { markets, nextCursor } = pageFromScenarios(this.scenarioDb, this.scenarioCursor, null, events);
    this._replaceMarkets(markets);
    this.scenarioCursor = nextCursor;
  }

  marketFor(position) {
    return this.markets.find((market) => market.marketId === position.marketId) ?? null;
  }

  /**
   * Let a little time pass: open questions move, and one whose time is up
   * settles. Game contracts hold still until their game is played.
   * @returns the contracts that settled, resolved
   */
  tick() {
    const closing = [];
    for (const market of this.markets) {
      if (market.resolution || market.linkedEventId || market.chance == null) continue;
      market.ticksLeft -= 1;
      if (market.ticksLeft <= 0) { closing.push(market); continue; }
      market.chance = moveChance(market.chance);
      Object.assign(market, quote(market.chance));
      market.trail = [...market.trail, market.chance].slice(-TRAIL);
    }
    for (const market of closing) market.resolution = resolveMarket(market);
    this._revalue();
    return this.settleWhere((position) => closing.includes(this.marketFor(position)));
  }

  /** Buy a side at its posted price. The caller takes the stake. */
  buy(market, side, stake) {
    const priceCents = market[`${side}Price`];
    const position = {
      marketId: market.marketId, question: market.question, side, priceCents, stake, pays: predictionPayout(stake, priceCents), amount: stake,
    };
    this.addPosition(position);
    this._revalue();
    return position;
  }

  addPosition(position) {
    const market = this.marketFor(position);
    if (!market || market.resolution || market.linkedEvent?.settled) throw new Error("This question is closed.");
    this.positions.push(position);
  }

  /** Close a contract at the desk's price. The caller pays it out. */
  sell(position) {
    const value = sellValue(position, this.marketFor(position));
    this.positions = this.positions.filter((p) => p !== position);
    return value;
  }

  /**
   * `amount` is what an open contract hands back if the book closes on it, so it
   * follows the price. A fixed refund would make every falling contract free.
   */
  _revalue() {
    for (const position of this.positions) {
      const market = this.marketFor(position);
      if (position.pays && market && !market.resolution) position.amount = sellValue(position, market);
    }
  }

  /** Deal a new page, keeping every question the player holds a contract on. */
  _replaceMarkets(markets) {
    this.markets = [...markets, ...this.markets.filter((market) => this.positions.some((p) => p.marketId === market.marketId))];
  }

  settleWhere(isDue, events = []) {
    const due = this.positions.filter(isDue);
    this.positions = this.positions.filter((position) => !due.includes(position));
    return due.map((position) => {
      const market = this.marketFor(position);
      const resolution = market ? resolveMarket(market, events) : "push";
      if (market) market.resolution = resolution;
      return { position, market, resolution, ...resolvePosition(position, resolution) };
    });
  }

  /** Settle the contracts riding on one game that has just been played. */
  settleEvent(event) {
    return this.settleWhere((position) => this.marketFor(position)?.linkedEventId === event.eventId, [event]);
  }

  settleAll(events = []) {
    const results = this.settleWhere(() => true, events);
    return { results, count: results.length };
  }

  toJSON() {
    const { positions, categoryFilter, scenarioCursor } = this;
    const markets = this.markets.map((market) => (market.linkedEvent ? { ...market, linkedEvent: withoutReplay(market.linkedEvent) } : market));
    return { markets, positions, categoryFilter, scenarioCursor };
  }

  static fromJSON(data) {
    return new PredictionMarketsState(data);
  }
}

export function filterMarkets(markets, categoryFilter) {
  return !categoryFilter || categoryFilter === "all" ? markets : markets.filter((m) => m.category === categoryFilter);
}

export function categoryLabel(categoryId) {
  return MARKET_CATEGORIES.find((c) => c.id === categoryId)?.label ?? categoryId;
}
