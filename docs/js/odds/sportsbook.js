/** Odds of the sports book, from the model that sets its lines and plays its events. */
import { boutModel, fightCard, fightSetup, lastsPast, loadFightNight } from "../fight-night.js";
import { decimalOdds } from "../sports-odds.js";
import { availableBetTypes, betOptions, fmtOdds, gradeBet } from "../sports-bets.js";
import {
  gameFrom, gamePropChance, golfChances, knockoutChances, loadCatalog, loadSportsScenarios, matchModel, serviceHolds,
} from "../sportSimulator.js";

/** The stored slate, the ratings behind it and the first fight card. */
async function openBook() {
  if (typeof window !== "undefined") {
    const [catalog, db, night] = await Promise.all([loadCatalog(), loadSportsScenarios(), loadFightNight()]);
    return { catalog, db, night };
  }
  const { readFile } = await import("node:fs/promises");
  const read = async (name) => JSON.parse(await readFile(new URL(`../../data/${name}`, import.meta.url), "utf8"));
  return { catalog: await read("sports_catalog.json"), db: await read("sports_scenarios.json"), night: await read("fight_night.json") };
}

const sumWhere = (finishes, test) => finishes.reduce((sum, f) => sum + (test(f) ? f.p : 0), 0);

/** Every way a game or a match can finish, as results the grader can read. */
function finishesOf(catalog, event) {
  if (event.eventType === "match") {
    return matchModel(serviceHolds(catalog, event.home, event.away)).map((m) => ({
      ...event, homeScore: m.homeSets, awayScore: m.awaySets, margin: m.homeGames - m.awayGames, totalScore: m.homeGames + m.awayGames,
      propOutcomes: { "deciding-set": m.homeSets + m.awaySets === 3, bagel: m.bagel }, p: m.p,
    }));
  }
  const start = { steps: 0, score: 0 };
  return gameFrom(catalog, event, start, start).map(([homeScore, awayScore, p]) => ({ ...event, homeScore, awayScore, p }));
}

/**
 * Chance that any bet on an event wins and that it pushes, before it starts.
 * @returns {(bet: object) => { win: number, push: number }}
 */
export function chancesFor(catalog, event) {
  if (event.eventType === "fight") {
    const { profile, home, away } = fightSetup(catalog, event);
    const model = boutModel(profile, home, away);
    return ({ betType, pick }) => {
      const over = betType === "total" ? lastsPast(model, event.total) : model.distance;
      const win = betType === "moneyline" ? model[pick === "draw" ? "draw" : pick === event.home ? "home" : "away"]
        : betType === "method" ? model.methods[pick] : betType === "round" ? model.rounds[pick]
          : ["over", "yes"].includes(pick) ? over : 1 - over;
      return { win, push: 0 };
    };
  }
  if (event.field) {
    const chances = event.eventType === "futures"
      ? knockoutChances(catalog, event.sport, event.seeds.map((name) => ({ [name]: 1 })))
      : golfChances(catalog, event.starts, catalog.sports.Golf.scoringProfile.holes);
    return ({ pick }) => ({ win: chances[pick], push: 0 });
  }
  const finishes = finishesOf(catalog, event);
  return (bet) => {
    if (bet.betType === "prop" && event.eventType === "game") {
      const yes = gamePropChance(catalog, event, event.props.find((prop) => prop.id === bet.propId));
      return { win: bet.pick === "yes" ? yes : 1 - yes, push: 0 };
    }
    const graded = (result) => sumWhere(finishes, (f) => gradeBet(f, bet.betType, bet.pick, bet.propId) === result);
    return { win: graded("win"), push: graded("push") };
  };
}

const edgeOf = ({ win, push }, odds) => 1 - push - win * decimalOdds(odds);
const spreadOf = ({ win, push }, odds) => Math.sqrt(win * (decimalOdds(odds) - 1) ** 2 + (1 - win - push) - edgeOf({ win, push }, odds) ** 2);

/** Every price on a list of events, with its true chance and what it costs. */
export function priced(catalog, events) {
  return events.flatMap((event) => {
    const chance = chancesFor(catalog, event);
    return availableBetTypes(event).flatMap((type) => betOptions(event, type).map((bet) => {
      const chances = chance(bet);
      return { event, ...bet, ...chances, edge: edgeOf(chances, bet.odds), sd: spreadOf(chances, bet.odds) };
    }));
  });
}

const mean = (list, read) => list.reduce((sum, x) => sum + read(x), 0) / list.length;
const percent = (x) => `${(x * 100).toFixed(1)}%`;

/** One line of the card for a family of prices. */
function family(name, bets) {
  if (!bets.length) return null;
  const odds = bets.map((b) => b.odds).sort((a, b) => decimalOdds(a) - decimalOdds(b));
  const edges = bets.map((b) => b.edge).sort((a, b) => a - b);
  const [low, high] = [odds[0], odds.at(-1)];
  return {
    bet: name, pays: low === high ? fmtOdds(low) : `${fmtOdds(low)} to ${fmtOdds(high)}`,
    chance: mean(bets, (b) => b.win), edge: mean(bets, (b) => b.edge), sd: mean(bets, (b) => b.sd),
    note: `${percent(edges[0])} to ${percent(edges.at(-1))} from one price to the next`,
  };
}

function parlayRow(legs, line) {
  const pays = decimalOdds(line.odds) ** legs;
  const chance = line.win ** legs;
  return { bet: `${legs}-leg parlay at ${fmtOdds(line.odds)} a leg`, pays: `${(pays - 1).toFixed(1)} to 1`, chance, edge: 1 - chance * pays, sd: pays * Math.sqrt(chance * (1 - chance)), note: "The cut is taken again on every leg" };
}

/** The spread that sits closest to a coin flip at -110, the bet everybody means by "the line". */
const plainLine = (bets) => bets.filter((b) => b.betType === "spread" && b.odds === -110 && b.push === 0)
  .reduce((best, b) => (Math.abs(b.win - 0.5) < Math.abs(best.win - 0.5) ? b : best));

let cached = null;
const tonight = () => (cached ??= openBook().then(({ catalog, db, night }) => {
  // One stored event in four covers every sport and keeps the card quick to open.
  const events = db.scenarios.filter((event, i) => !event.salonOnly && (i % 4 === 0 || event.field));
  return { bets: priced(catalog, events), fights: priced(catalog, fightCard(night, 0)) };
}).catch((error) => { cached = null; throw error; }));

export async function report({ view = "book" } = {}) {
  const { bets, fights } = await tonight();
  if (view === "fight") {
    const of = (type, test = () => true) => fights.filter((b) => b.betType === type && test(b));
    return {
      title: "Fight night odds",
      lead: "Every price comes from the two fighters' chances in each ten seconds of each round. The same chances play the fight, so nothing on the posters is a hunch.",
      rows: [
        family("Winner", of("moneyline")), family("Rounds, over or under", of("total")), family("Goes the distance", of("prop")),
        family("How it ends", of("method")), family("Round it ends", of("round")),
      ].filter(Boolean),
      method: "Counted exactly over every way tonight's four bouts can go. The longer the list of outcomes, the bigger the cut.",
    };
  }
  const of = (type, test = () => true) => bets.filter((b) => b.betType === type && test(b));
  const line = { odds: -110, win: 0.5 };
  return {
    title: "Sports book odds",
    lead: "The lines are set so either side of a -110 bet has to win 52.4% of the time to break even, and wins about half. That gap is the whole business of a sports book.",
    rows: [
      family("Point spread", of("spread")), family("Over or under", of("total")), family("Winner", of("moneyline")), family("Props", of("prop")),
      parlayRow(2, line), parlayRow(4, line),
      family("Golf, final round winner", of("outright")), family("Season futures", of("futures")),
      { bet: "Live cash-out", pays: "95% of fair value", chance: null, edge: 0.05, note: "On top of the cut already in the ticket" },
      { bet: "Prediction contract at 50", pays: "100 for 51", chance: 0.5, edge: 1 - 50 / 51, note: "One cent over the fair chance to buy, one under it to sell" },
    ].filter(Boolean),
    method: "Counted exactly from the scoring model that sets the lines and plays the games, over a quarter of the stored slate. Pushes return the stake.",
  };
}

export async function sampler() {
  const { bets } = await tonight();
  const { event, label, win, edge, sd, odds } = plainLine(bets);
  return { bet: `${label}, ${event.label}`, edge, sd, draw: (random) => (random() < win ? decimalOdds(odds) - 1 : -1) };
}
