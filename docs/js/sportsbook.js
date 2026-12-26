/** The sports book's own state: the board, open tickets, and what has been settled. */
import {
  boardFromScenarios, eventFromScenario, futuresRows, generateBoard, loadCatalog, loadSportsScenarios, repriceEvent, simulateEventOutcome, slateRows,
} from "./sportSimulator.js";
import { fightCard, loadFightNight } from "./fight-night.js";
import { PredictionMarketsState, contractPays } from "./predictionMarkets.js";
import { betOptions, gradeBet, pickLabel, profit, resolveSlip, withoutReplay } from "./sports-bets.js";

export { availableBetTypes, combineAmericanOdds, fmtOdds, profit, resolveSlip } from "./sports-bets.js";

const HISTORY = 40;
/** The house's share of a live cash-out offer. */
const CASH_OUT_CUT = 0.05;
export const MAX_LEGS = 10;

const eventsOf = (ticket) => (ticket.betType === "parlay" ? ticket.legs : [ticket]).map((bet) => bet.event);

/** A parlay is over as soon as a leg has missed; anything else needs every event played. */
function isDecided(ticket) {
  const legs = ticket.betType === "parlay" ? ticket.legs : [ticket];
  return legs.every((leg) => leg.event.settled)
    || legs.some((leg) => leg.event.settled && gradeBet(leg.event, leg.betType, leg.pick, leg.propId) === "lose");
}

export const ticketTitle = (ticket) => (ticket.betType === "parlay" ? `${ticket.legs.length}-leg parlay` : pickLabel(ticket));

/** What a ticket returns if everything on it comes in. */
export const ticketPays = (ticket) => ticket.amount + profit(ticket.amount, ticket.odds);

const savedBet = ({ event, betType, pick, amount, odds, propId = null, propLabel = null, legs = null }) => ({
  event: event ? withoutReplay(event) : null, betType, pick, amount, odds, propId, propLabel, legs: legs?.map(savedBet) ?? null,
});

/** What the house offers for a live ticket, given its chances from here. */
export const cashOutValue = (ticket, { win, push }) => Math.floor((ticketPays(ticket) * win + ticket.amount * push) * (1 - CASH_OUT_CUT));

export class SportsbookState {
  constructor(data = null) {
    this.catalog = null;
    this.scenarioDb = null;
    this.fightNight = null;
    this.salonDesk = false;
    // Only saves from before the lines came from the model have a liveCache.
    this.events = data && "liveCache" in data ? [] : data?.events ?? [];
    this.futures = data?.futures ?? [];
    this.bouts = data?.bouts ?? [];
    this.fightCursor = data?.fightCursor ?? 0;
    /** Picks waiting on the slip: { eventId, betType, pick, propId }. */
    this.slip = data?.slip ?? [];
    this.pending = data?.pending ?? [];
    /** Results that are decided and saved but not yet shown, so not yet paid. */
    this.unpaid = data?.unpaid ?? [];
    this.history = data?.history ?? [];
    this.sportFilter = data?.sportFilter ?? "all";
    this.activeTab = data?.activeTab ?? "sports";
    this.oddsFormat = data?.oddsFormat ?? "american";
    this.scenarioCursor = data?.scenarioCursor ?? 0;
    this.predictions = PredictionMarketsState.fromJSON(data?.predictions ?? null);
  }

  async ensureCatalog() {
    this.catalog ??= await loadCatalog();
    this.scenarioDb ??= await loadSportsScenarios();
    this.fightNight ??= await loadFightNight();
    return this.catalog;
  }

  refreshBoard(force = false) {
    if (this.events.length && !force) return;
    if (this.scenarioDb?.scenarios?.length) {
      const db = this.salonDesk ? this.scenarioDb : slateRows(this.scenarioDb);
      const { events, nextCursor } = boardFromScenarios(db, this.scenarioCursor, null, { includeSalonOnly: this.salonDesk });
      this.events = events;
      this.scenarioCursor = nextCursor;
      this.futures = this.salonDesk ? [] : futuresRows(this.scenarioDb).map((row, i) => eventFromScenario(row, i));
    } else if (this.catalog) {
      this.events = generateBoard(this.catalog);
    }
    this._repriceSalon();
    this.predictions.syncMarkets(this.events, force);
  }

  /** The salon's card is written by hand; put it on the model's lines. */
  _repriceSalon() {
    if (this.salonDesk && this.catalog) this.events = this.events.map((event) => (event.repriced ? event : repriceEvent(this.catalog, event)));
  }

  /** True when the next slate would deal a different board; the salon's one card just wraps. */
  canRotateSlate() {
    const db = this.scenarioDb;
    return !db?.scenarios?.length || db.scenarios.length > (db.boardSize ?? 12);
  }

  loadSalonBoard(salonDb) {
    this.salonDesk = true;
    this.scenarioDb = salonDb;
    this.scenarioCursor = 0;
    this.refreshBoard(true);
  }

  /** Back to the main floor, whose slate is loaded again on the next visit. */
  clearSalonDesk(mainDb = null) {
    this.salonDesk = false;
    this.scenarioDb = mainDb;
    this.scenarioCursor = 0;
    this.events = [];
  }

  async refreshBoardAsync(force = false) {
    await Promise.all([this.ensureCatalog(), this.predictions.ensureCatalog()]);
    this._repriceSalon();
    this.refreshBoard(force);
    this.predictions.syncMarkets(this.events);
    if (!this.bouts.length) this.bouts = fightCard(this.fightNight, this.fightCursor);
  }

  nextFightCard() {
    this.fightCursor += 1;
    this.bouts = fightCard(this.fightNight, this.fightCursor);
  }

  /** The slip's picks at their current prices. Ones whose event has gone or been played drop off. */
  selections() {
    const offered = [...this.events, ...this.futures, ...this.bouts];
    const found = this.slip.map((ref) => {
      const event = offered.find((e) => e.eventId === ref.eventId && !e.settled);
      const option = event && betOptions(event, ref.betType).find((o) => o.pick === ref.pick && (o.propId ?? null) === ref.propId);
      return option ? { ref, event, ...option } : null;
    });
    this.slip = found.filter(Boolean).map(({ ref }) => ref);
    return found.filter(Boolean);
  }

  isPicked(event, { betType, pick, propId = null }) {
    return this.slip.some((ref) => ref.eventId === event.eventId && ref.betType === betType && ref.pick === pick && ref.propId === propId);
  }

  togglePick(event, option) {
    const { betType, pick, propId = null } = option;
    if (this.isPicked(event, option)) this.slip = this.slip.filter((ref) => !(ref.eventId === event.eventId && ref.betType === betType && ref.pick === pick && ref.propId === propId));
    else this.slip = [...this.slip, { eventId: event.eventId, betType, pick, propId }];
  }

  addTicket(slip) {
    if (eventsOf(slip).some((event) => event?.settled)) throw new Error("This event has already settled.");
    this.pending.push(slip);
  }

  getOpenPositionCount() {
    return this.pending.length + this.predictions.positions.length;
  }

  /** Every unplayed event with a ticket or a contract riding on it. */
  openEvents() {
    const linked = this.predictions.positions.map((position) => this.predictions.marketFor(position)?.linkedEvent);
    const events = [...this.pending.flatMap(eventsOf), ...linked].filter((event) => event && !event.settled);
    return [...new Map(events.map((event) => [event.eventId, event])).values()];
  }

  ticketsOn(event) {
    return this.pending.filter((ticket) => eventsOf(ticket).some((e) => e.eventId === event.eventId));
  }

  /**
   * Play an event. Everything it decides leaves the open tickets at once and
   * waits in `unpaid` until the player has seen it.
   */
  startEvent(event) {
    this._settleEvents([event]);
    const decided = this.pending.filter(isDecided);
    this.pending = this.pending.filter((ticket) => !decided.includes(ticket));
    this.unpaid.push(
      ...decided.map((ticket) => this._ticketEntry(ticket, event)),
      ...this.predictions.settleEvent(event).map((result) => this._contractEntry(result, event)),
    );
  }

  _ticketEntry(ticket, event) {
    const { payout, reason } = resolveSlip(ticket);
    return {
      eventId: event.eventId, title: ticketTitle(ticket), detail: ticket.betType === "parlay" ? reason : ticket.event.label,
      stake: ticket.amount, payout, odds: ticket.odds, result: payout > ticket.amount ? "win" : payout ? "push" : "lose", ticket,
    };
  }

  _contractEntry({ position, market, resolution, payout }, event = null) {
    const stake = position.stake ?? position.amount;
    const bet = market?.linkedBet ? { ...market.linkedBet, against: position.side === "no" } : null;
    return {
      eventId: event?.eventId ?? null, title: `${position.side === "yes" ? "Yes" : "No"}: ${position.question ?? "contract"}`,
      detail: market?.blurb ?? "Prediction market", stake, payout, odds: null, result: resolution === "push" ? "push" : payout ? "win" : "lose", bet, pays: contractPays(position),
    };
  }

  /** File results as seen. Returns them; the caller pays the wallet. */
  takeUnpaid(isDue = () => true) {
    const due = this.unpaid.filter(isDue);
    this.unpaid = this.unpaid.filter((entry) => !due.includes(entry));
    this.file(due);
    return due;
  }

  file(entries) {
    const rows = entries.map(({ title, detail, stake, payout, odds, result }) => ({ title, detail, stake, payout, odds, result }));
    this.history = [...rows.reverse(), ...this.history].slice(0, HISTORY);
  }

  /** Swap a live ticket for an offer. The result it was heading for no longer counts. */
  cashOut(entry, value) {
    this.unpaid = this.unpaid.filter((e) => e !== entry);
    this.file([{ ...entry, payout: value, result: "cashed" }]);
  }

  /** Close every question the player holds a contract on, at its chance right now. */
  settleQuestions() {
    const held = this.predictions.positions.filter((position) => !this.predictions.marketFor(position)?.linkedEventId);
    const results = this.predictions.settleWhere((position) => held.includes(position));
    const entries = results.map((result) => this._contractEntry(result));
    this.file(entries);
    return entries;
  }

  /** Let the question desk's clock run; returns what settled for the player. */
  tickPredictions() {
    const entries = this.predictions.tick().map((result) => this._contractEntry(result));
    this.file(entries);
    return entries;
  }

  settlePredictions() {
    const held = this.predictions.positions.map((position) => this.predictions.marketFor(position)).filter((market) => market?.linkedEventId);
    this._settleEvents(held.map((market) => this.events.find((event) => event.eventId === market.linkedEventId) ?? market.linkedEvent).filter(Boolean));
    return this.predictions.settleAll(this.events);
  }

  _settleEvents(events) {
    // JSON saves contain separate copies of the same event on every ticket.
    const allEvents = [
      ...this.events, ...this.futures, ...this.bouts, ...this.pending.flatMap(eventsOf),
      ...this.predictions.markets.map((market) => market.linkedEvent).filter(Boolean), ...events,
    ];
    const outcomes = new Map();
    for (const event of allEvents) if (event.settled) outcomes.set(event.eventId ?? event, event);
    for (const event of events) {
      const key = event.eventId ?? event;
      if (!outcomes.has(key)) outcomes.set(key, simulateEventOutcome(this.catalog, event));
    }
    for (const event of allEvents) {
      const outcome = outcomes.get(event.eventId ?? event);
      if (outcome && outcome !== event) Object.assign(event, outcome);
    }
  }

  settleAll(catalog) {
    if (catalog) this.catalog = catalog;
    this._settleEvents(this.pending.flatMap(eventsOf));
    const results = this.pending.map((slip) => ({ slip, event: eventsOf(slip)[0], ...resolveSlip(slip) }));
    this.pending = [];
    return { results, count: results.length };
  }

  toJSON() {
    return {
      // The salon's card is dealt again from its own list; the main floor must not inherit it.
      events: this.salonDesk ? [] : this.events.map(withoutReplay),
      futures: this.futures.map(withoutReplay),
      bouts: this.bouts.map(withoutReplay),
      fightCursor: this.fightCursor,
      slip: this.slip,
      pending: this.pending.map(savedBet),
      unpaid: this.unpaid.map(({ ticket, bet, pays, ...entry }) => entry),
      history: this.history,
      sportFilter: this.sportFilter,
      activeTab: this.activeTab,
      oddsFormat: this.oddsFormat,
      scenarioCursor: this.salonDesk ? 0 : this.scenarioCursor,
      predictions: this.predictions.toJSON(),
    };
  }

  static fromJSON(data) {
    return new SportsbookState(data);
  }
}
