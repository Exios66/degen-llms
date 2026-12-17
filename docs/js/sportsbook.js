import { secureRandomInt } from "./core.js";
import {
  loadCatalog, loadSportsScenarios, generateBoard, boardFromScenarios, simulateEventOutcome,
} from "./sportSimulator.js";
import { PredictionMarketsState } from "./predictionMarkets.js";

export function fmtOdds(odds) {
  return odds > 0 ? `+${odds}` : String(odds);
}

export function profit(amount, americanOdds) {
  if (americanOdds > 0) return Math.floor((amount * americanOdds) / 100);
  return Math.floor((amount * 100) / Math.abs(americanOdds));
}

/** Combine American odds for a parlay (decimal multiply → American). */
export function combineAmericanOdds(legs) {
  let decimal = 1;
  for (const odds of legs) {
    if (odds > 0) decimal *= 1 + odds / 100;
    else decimal *= 1 + 100 / Math.abs(odds);
  }
  if (decimal >= 2) return Math.round((decimal - 1) * 100);
  return Math.round(-100 / (decimal - 1));
}

export function availableBetTypes(event) {
  if (!event) return [];
  if (event.eventType === "futures") return ["futures"];
  if (event.eventType === "outright") return ["outright"];
  const types = ["moneyline", "spread", "total"];
  if (event.props?.length) types.push("prop");
  return types;
}

export function resolveSlip(slip) {
  const event = slip.event;

  if (slip.betType === "parlay") {
    const winningOdds = [];
    for (const leg of slip.legs ?? []) {
      const resolved = resolveSlip(leg);
      if (!resolved.won) {
        return { won: false, payout: 0, reason: "Parlay lost — a leg missed" };
      }
      if (!resolved.reason?.startsWith("Push")) winningOdds.push(leg.odds);
    }
    if (!winningOdds.length) {
      return { won: true, payout: slip.amount, reason: "Push — stake returned" };
    }
    const odds = winningOdds.length === 1 ? winningOdds[0] : combineAmericanOdds(winningOdds);
    const p = profit(slip.amount, odds);
    return { won: true, payout: slip.amount + p, reason: `Parlay cashes (${winningOdds.length} legs)` };
  }

  if (slip.betType === "moneyline") {
    if (event.homeScore === event.awayScore) {
      return { won: true, payout: slip.amount, reason: "Push — stake returned" };
    }
    const winner = event.homeScore > event.awayScore ? event.home : event.away;
    if (winner === slip.pick) {
      const p = profit(slip.amount, slip.odds);
      return { won: true, payout: slip.amount + p, reason: `${slip.pick} wins outright` };
    }
    return { won: false, payout: 0, reason: `${slip.pick} did not win` };
  }

  if (slip.betType === "spread") {
    const margin = event.homeScore - event.awayScore;
    let adjusted;
    if (slip.pick === event.home) adjusted = margin + event.spread;
    else adjusted = -margin - event.spread;

    if (adjusted === 0) {
      return { won: true, payout: slip.amount, reason: "Push — stake returned" };
    }
    if (adjusted > 0) {
      const p = profit(slip.amount, slip.odds);
      return { won: true, payout: slip.amount + p, reason: `${slip.pick} covered the spread` };
    }
    return { won: false, payout: 0, reason: `${slip.pick} did not cover` };
  }

  if (slip.betType === "total") {
    const combined = event.homeScore + event.awayScore;
    const isOver = slip.pick === "over";
    const hit = isOver ? combined > event.total : combined < event.total;
    if (combined === event.total) {
      return { won: true, payout: slip.amount, reason: "Push — stake returned" };
    }
    if (hit) {
      const p = profit(slip.amount, slip.odds);
      return {
        won: true,
        payout: slip.amount + p,
        reason: `${isOver ? "Over" : "Under"} ${event.total} hit (${combined} total)`,
      };
    }
    return { won: false, payout: 0, reason: `${isOver ? "Over" : "Under"} ${event.total} missed` };
  }

  if (slip.betType === "prop") {
    const outcome = event.propOutcomes?.[slip.propId];
    const wantYes = slip.pick === "yes";
    if (outcome === undefined) {
      return { won: false, payout: 0, reason: "Prop could not be resolved" };
    }
    if (outcome === wantYes) {
      const p = profit(slip.amount, slip.odds);
      return { won: true, payout: slip.amount + p, reason: `${slip.propLabel}: ${slip.pick.toUpperCase()}` };
    }
    return { won: false, payout: 0, reason: `${slip.propLabel}: ${slip.pick.toUpperCase()} missed` };
  }

  if (slip.betType === "outright" || slip.betType === "futures") {
    if (event.winner === slip.pick) {
      const p = profit(slip.amount, slip.odds);
      return { won: true, payout: slip.amount + p, reason: `${slip.pick} wins` };
    }
    return { won: false, payout: 0, reason: `${slip.pick} did not win` };
  }

  return { won: false, payout: 0, reason: "Unknown bet type" };
}

export class SportsbookState {
  constructor(data = null) {
    this.catalog = null;
    this.scenarioDb = null;
    this.events = [];
    this.pending = [];
    this.sportFilter = "all";
    this.activeTab = "sports";
    this.liveCache = null;
    this.scenarioCursor = 0;
    this.salonDesk = false;
    this.predictions = new PredictionMarketsState();
    if (data) {
      this.events = data.events ?? [];
      this.pending = data.pending ?? [];
      this.sportFilter = data.sportFilter ?? "all";
      this.activeTab = data.activeTab ?? "sports";
      this.liveCache = data.liveCache ?? null;
      this.scenarioCursor = data.scenarioCursor ?? 0;
      this.salonDesk = Boolean(data.salonDesk);
      this.predictions = PredictionMarketsState.fromJSON(data.predictions ?? null);
    }
  }

  async ensureCatalog() {
    if (!this.catalog) this.catalog = await loadCatalog();
    if (!this.scenarioDb) {
      try {
        this.scenarioDb = await loadSportsScenarios();
      } catch {
        this.scenarioDb = { boardSize: 10, scenarios: [] };
      }
    }
    return this.catalog;
  }

  async init(force = false) {
    await this.ensureCatalog();
    if (!this.events.length || force) {
      this.refreshBoard(true);
    }
    await this.predictions.ensureCatalog();
    this.predictions.syncMarkets(this.events, force);
  }

  refreshBoard(force = false) {
    if (this.events.length && !force) return;
    if (this.scenarioDb?.scenarios?.length) {
      const { events, nextCursor } = boardFromScenarios(
        this.scenarioDb,
        this.scenarioCursor,
        this.scenarioDb.boardSize ?? 10,
        { includeSalonOnly: Boolean(this.salonDesk) },
      );
      this.events = events;
      this.scenarioCursor = nextCursor;
    } else if (this.catalog) {
      this.events = generateBoard(this.catalog);
    }
    this.predictions.syncMarkets(this.events, force);
  }

  /**
   * True when "next scenario slate" would deal a different board. A catalog
   * no bigger than one board (the salon's whale card) just wraps to itself.
   */
  canRotateSlate() {
    const db = this.scenarioDb;
    if (!db?.scenarios?.length) return true;
    return db.scenarios.length > (db.boardSize ?? 10);
  }

  /** Swap to the High Limit Salon sports desk catalog. */
  loadSalonBoard(salonDb) {
    this.salonDesk = true;
    this.scenarioDb = salonDb;
    this.scenarioCursor = 0;
    this.events = [];
    this.refreshBoard(true);
  }

  /** Restore main-floor sports scenarios after leaving the salon. */
  clearSalonDesk(mainDb = null) {
    this.salonDesk = false;
    // Drop salon catalog so ensureCatalog reloads the main-floor slate.
    this.scenarioDb = mainDb ?? null;
    this.scenarioCursor = 0;
    this.events = [];
  }

  async refreshBoardAsync(force = false) {
    await this.ensureCatalog();
    // Load the prediction scenario DB before the board sync; otherwise the
    // first slate sync runs without it and falls back to pulse-only markets.
    await this.predictions.ensureCatalog();
    this.refreshBoard(force);
  }

  addTicket(slip) {
    const events = slip.betType === "parlay" ? (slip.legs ?? []).map((leg) => leg.event) : [slip.event];
    if (events.some((event) => event?.settled)) throw new Error("This event has already settled. Load the next slate.");
    this.pending.push(slip);
  }

  getOpenPositionCount() {
    return this.pending.length + this.predictions.getOpenPositionCount();
  }

  settlePredictions() {
    const markets = this.predictions.markets.filter((market) =>
      this.predictions.positions.some((position) => position.marketId === market.marketId));
    this._settleEvents(markets.map((market) =>
      this.events.find((event) => event.eventId === market.linkedEventId) ?? market.linkedEvent).filter(Boolean));
    return this.predictions.settleAll(this.events);
  }

  _settleEvents(events) {
    // JSON saves contain separate copies of the same event on every ticket.
    const allEvents = [...this.events, ...this.pending.flatMap((slip) =>
      slip.betType === "parlay" ? (slip.legs ?? []).map((leg) => leg.event) : [slip.event]),
    ...this.predictions.markets.map((market) => market.linkedEvent).filter(Boolean), ...events];
    const outcomes = new Map();
    for (const event of allEvents) {
      if (event.settled) outcomes.set(event.eventId ?? event, event);
    }
    for (const event of events) {
      const key = event.eventId ?? event;
      if (!outcomes.has(key)) {
        simulateEventOutcome(this.catalog, event);
        outcomes.set(key, event);
      }
    }
    for (const event of allEvents) {
      const outcome = outcomes.get(event.eventId ?? event);
      if (outcome && outcome !== event) Object.assign(event, outcome);
    }
  }

  settleAll(catalog) {
    if (catalog) this.catalog = catalog;
    this._settleEvents(this.pending.flatMap((slip) =>
      slip.betType === "parlay" ? (slip.legs ?? []).map((leg) => leg.event) : [slip.event]));
    const results = [];

    for (const slip of this.pending) {
      const resolved = resolveSlip(slip);
      results.push({ slip, event: slip.event ?? slip.legs?.[0]?.event, ...resolved });
    }

    const count = this.pending.length;
    this.pending = [];
    return { results, count };
  }

  toJSON() {
    return {
      events: this.events.map((e) => ({ ...e, label: e.label ?? `${e.away} @ ${e.home}` })),
      pending: this.pending.map((s) => ({
        event: s.event ? { ...s.event } : null,
        betType: s.betType,
        pick: s.pick,
        amount: s.amount,
        odds: s.odds,
        propId: s.propId ?? null,
        propLabel: s.propLabel ?? null,
        legs: s.legs ?? null,
      })),
      sportFilter: this.sportFilter,
      activeTab: this.activeTab,
      liveCache: this.liveCache,
      scenarioCursor: this.scenarioCursor,
      predictions: this.predictions.toJSON(),
    };
  }

  static fromJSON(data) {
    if (!data) return new SportsbookState();
    return new SportsbookState(data);
  }
}

export function getUniqueSports(events) {
  return [...new Set(events.map((e) => e.sport))];
}

export function filterEvents(events, sportFilter) {
  if (!sportFilter || sportFilter === "all") return events;
  return events.filter((e) => e.sport === sportFilter);
}

export function formatEventScore(event) {
  if (!event) return "Pending";
  if (event.eventType === "outright" || event.eventType === "futures") {
    return event.winner ? `Winner: ${event.winner}` : "Pending";
  }
  return `${event.awayScore} — ${event.homeScore}`;
}

export function oddsForSelection(event, betType, pick, propId = null) {
  if (betType === "moneyline") {
    return pick === event.home ? event.homeOdds : event.awayOdds;
  }
  if (betType === "spread") {
    return pick === event.home ? event.spreadHomeOdds : event.spreadAwayOdds;
  }
  if (betType === "total") {
    return pick === "over" ? event.totalOverOdds : event.totalUnderOdds;
  }
  if (betType === "prop") {
    const prop = event.props?.find((p) => p.id === propId);
    return pick === "yes" ? prop?.yesOdds ?? -110 : prop?.noOdds ?? -110;
  }
  if (betType === "outright" || betType === "futures") {
    return event.outrightOdds?.[pick] ?? event.homeOdds;
  }
  return -110;
}

// Keep secureRandomInt import used via sportSimulator; silence unused if tree-shaken.
void secureRandomInt;
