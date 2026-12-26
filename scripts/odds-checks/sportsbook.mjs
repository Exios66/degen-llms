/** Plays the sports book's events, fights and contracts and compares the results with the posted prices. */
import { readFileSync } from "node:fs";
import { fightCard } from "../../docs/js/fight-night.js";
import { seeded } from "../../docs/js/gfx/hash.js";
import { chancesFor, priced, report, sampler } from "../../docs/js/odds/sportsbook.js";
import { PredictionMarketsState, moveChance, predictionPayout, quote, resolveMarket, sellValue } from "../../docs/js/predictionMarkets.js";
import { availableBetTypes, betOptions, gradeBet } from "../../docs/js/sports-bets.js";
import { liveEvent } from "../../docs/js/sports-live.js";
import { impliedProbability } from "../../docs/js/sports-odds.js";
import { simulateEventOutcome } from "../../docs/js/sportSimulator.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../../docs/data/${name}`, import.meta.url), "utf8"));
const catalog = read("sports_catalog.json");
const db = read("sports_scenarios.json");
const night = read("fight_night.json");

const fresh = (event) => ({ ...event, settled: false });
const allBets = (event) => availableBetTypes(event).flatMap((type) => betOptions(event, type));

/** Largest gap, in standard errors, between how often each bet wins and how often it should. */
function worstGap(event, rounds) {
  const random = seeded(event.label.length * 7919 + event.eventType.length);
  const bets = allBets(event);
  const chance = chancesFor(catalog, event);
  const wins = bets.map(() => 0);
  for (let i = 0; i < rounds; i += 1) {
    const played = simulateEventOutcome(catalog, fresh(event), { rng: random });
    bets.forEach((bet, k) => { if (gradeBet(played, bet.betType, bet.pick, bet.propId) === "win") wins[k] += 1; });
  }
  return Math.max(...bets.map((bet, k) => {
    const { win } = chance(bet);
    return Math.abs(wins[k] - rounds * win) / Math.sqrt(Math.max(1, rounds * win * (1 - win)));
  }));
}

/** Stop an event at the same frame many times: what the live price says must match how those finish. */
function liveGap(event, bet, frame, rounds) {
  const random = seeded(4241);
  let gap = 0;
  let variance = 0;
  for (let i = 0; i < rounds; i += 1) {
    const played = simulateEventOutcome(catalog, fresh(event), { rng: random });
    const live = liveEvent(catalog, played);
    // Frames before the last one, so a match that is already over tells us nothing.
    const worth = frame < live.frames.length - 1 && live.view(frame).worth(bet);
    if (!worth) continue;
    gap += Number(gradeBet(played, bet.betType, bet.pick, bet.propId) === "win") - worth.win;
    variance += worth.win * (1 - worth.win);
  }
  return Math.abs(gap) / Math.sqrt(variance);
}

export default async function check(check) {
  const main = db.scenarios.filter((event) => !event.salonOnly);
  const boxing = night.cards.flatMap((_, i) => fightCard(night, i));
  const listed = priced(catalog, [...main.filter((event, i) => i % 4 === 0 || event.field), ...boxing]);
  const LIMITS = { moneyline: 0.075, spread: 0.06, total: 0.06, prop: 0.08, method: 0.12, round: 0.17, outright: 0.23, futures: 0.23 };
  const free = listed.filter((b) => !(b.edge > 0 && b.edge < LIMITS[b.betType]));
  check(free.length === 0, `sportsbook: all ${listed.length} posted prices cost the bettor something, and no more than their kind should (${free.slice(0, 3).map((b) => `${b.label} ${b.edge.toFixed(3)}`).join(", ") || "none out of line"})`);

  const lines = listed.filter((b) => ["spread", "total", "moneyline"].includes(b.betType));
  const hold = lines.reduce((sum, b) => sum + b.edge, 0) / lines.length;
  check(hold > 0.04 && hold < 0.05, `sportsbook: main lines hold ${(100 * hold).toFixed(2)}% on average`);
  const books = main.filter((event) => event.field).map((event) => Object.values(event.outrightOdds).reduce((sum, odds) => sum + impliedProbability(odds), 0));
  check(books.every((book) => book > 1.15 && book < 1.3), `sportsbook: futures and outright books total ${(100 * Math.min(...books)).toFixed(0)}% to ${(100 * Math.max(...books)).toFixed(0)}%`);

  const kinds = [...new Map(main.map((event) => [`${event.sport}-${event.eventType}`, event])).values(), boxing.at(-1)];
  for (const event of kinds) {
    const gap = worstGap(event, event.field ? 2000 : 3000);
    check(gap < 4.6, `sportsbook: ${event.sportLabel} ${event.eventType}, ${event.label}: every bet wins as often as priced (worst gap ${gap.toFixed(1)} standard errors)`);
  }

  const football = main.find((event) => event.sport === "NFL");
  const tennis = main.find((event) => event.eventType === "match");
  for (const [event, bet, frame, rounds] of [
    [football, { betType: "spread", pick: football.home }, 12, 1200], [football, { betType: "moneyline", pick: football.away }, 12, 1200],
    [tennis, { betType: "total", pick: "over" }, 9, 800], [boxing[0], { betType: "moneyline", pick: boxing[0].home }, 60, 500],
  ]) {
    const gap = liveGap(event, bet, frame, rounds);
    check(gap < 4, `sportsbook: the live price of a ${bet.betType} bet on ${event.label} is honest part-way through (${gap.toFixed(1)} standard errors out)`);
  }

  /* Contracts: buy at the ask, let the price wander, then sell or settle. */
  let settled = 0;
  let sold = 0;
  const rounds = 30_000;
  const stake = 10_000;
  for (let i = 0; i < rounds; i += 1) {
    let chance = 20 + (i % 61);
    const position = { side: "yes", amount: stake, pays: predictionPayout(stake, quote(chance).yesPrice) };
    const cost = stake / position.pays;
    for (let t = 0; t < 12; t += 1) chance = moveChance(chance);
    settled += (resolveMarket({ chance }) === "yes" ? 1 : 0) - cost;
    sold += sellValue(position, { chance }) / position.pays - cost;
  }
  check(Math.abs(settled / rounds + 0.01) < 0.012, `sportsbook: a contract held to the end returns ${(100 * settled / rounds).toFixed(2)} cents on the dollar face, a cent under fair`);
  check(Math.abs(sold / rounds + 0.02) < 0.003, `sportsbook: a contract sold back later returns ${(100 * sold / rounds).toFixed(2)} cents, the two-cent spread`);

  const desk = new PredictionMarketsState();
  desk.scenarioDb = read("prediction_scenarios.json");
  desk.nextSlate(main.slice(0, 6).map((event, i) => ({ ...event, eventId: `check-${i}` })));
  const linked = desk.markets.filter((market) => market.linkedBet);
  const off = linked.filter((market) => {
    const { win, push } = chancesFor(catalog, market.linkedEvent)(market.linkedBet);
    return Math.abs(win / (1 - push) - market.chance / 100) > 0.015;
  });
  check(linked.length > 0 && off.length === 0, `sportsbook: ${linked.length} contracts on tonight's games are priced at the game's own chances`);

  const { edge, draw } = await sampler();
  let sum = 0;
  const n = 20_000;
  for (let i = 0; i < n; i += 1) { const u = (i + 0.5) / n; sum += draw(() => u); }
  check(Math.abs(sum / n + edge) < 0.002, "sportsbook: the bankroll sampler averages the stated edge");
  check((await report({ view: "fight" })).rows.length === 5, "sportsbook: fight night has its own card");
}
