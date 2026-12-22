/**
 * The fight engine: boxing at the Events Center and the UFC bouts on the sports
 * board. Rounds are made of exchanges a few seconds long that can land, drop or
 * stop somebody. The same chances set the odds, play the fight and move the
 * live price while it is on. Twin of the fight section of sport_simulator.py.
 */
import { secureRandom, secureRandomInt } from "./secure-random.js";
import { LINE_VIG, METHOD_VIG, ROUND_VIG, add, americanOdds, bestLine, bookOf, draw, loadData, twoWay, yesNo } from "./sports-odds.js";

export const loadFightNight = () => loadData("fight_night.json");

/** Level cards: about a third stay drawn, the rest go to a split decision. */
const SPLIT_DRAW = 0.35;
const LEVEL_CARDS = [["draw", SPLIT_DRAW], ["homeDecision", (1 - SPLIT_DRAW) / 2], ["awayDecision", (1 - SPLIT_DRAW) / 2]];

const shortName = (person) => person.short ?? person.name.split(" ").at(-1);

/** Chance of each thing one exchange can bring. */
export function exchangeChances(profile, home, away, round) {
  const wear = 0.8 + (0.4 * round) / profile.rounds;
  const land = (x, y) => Math.min(0.45, Math.max(0.08, 0.27 + (x.offence - y.defence) * 0.005));
  const drop = (x, y) => profile.drop * wear * Math.exp((x.power - y.chin) / 24);
  const sub = (x, y) => (profile.submission ? profile.submission * Math.exp(((x.submission ?? 0) - (y.submission ?? 0)) / 30 - 1) : 0);
  return {
    homeDrop: drop(home, away), awayDrop: drop(away, home),
    homeSub: sub(home, away), awaySub: sub(away, home),
    homeLand: land(home, away), awayLand: land(away, home),
  };
}

/** Points the home fighter takes from a finished round; a level one is a coin flip. */
function roundCard(lead, drops) {
  if (lead === 0) return [[1, 0.5], [-1, 0.5]];
  const side = lead > 0 ? 1 : -1;
  return [[side * (drops * side > 0 ? 2 : 1), 1]];
}

const wholeRounds = new Map();

/** A round nobody has started yet, worked out once per pairing. */
function freshRound(profile, home, away, round) {
  const key = [profile.type, profile.exchanges, profile.rounds, home.name, away.name, round].join();
  if (!wholeRounds.has(key)) wholeRounds.set(key, roundModel(profile, home, away, round));
  return wholeRounds.get(key);
}

const clampDrops = (n) => Math.max(-3, Math.min(3, n));

/**
 * Chance of each stoppage and each scorecard for the rest of a round.
 * @param {{ lead?: number, drops?: number, done?: number }} [from] the round so far
 */
function roundModel(profile, home, away, round, { lead = 0, drops = 0, done = 0 } = {}) {
  const chances = exchangeChances(profile, home, away, round);
  const quiet = 1 - Object.values(chances).reduce((a, b) => a + b, 0);
  const ends = { homeKO: 0, awayKO: 0, homeSub: 0, awaySub: 0 };
  // Lead and knockdowns share one number so the states can live in a Map.
  const key = (l, d) => (l + 200) * 7 + d + 3;
  let live = new Map([[key(lead, drops), 1]]);
  for (let i = done; i < profile.exchanges; i += 1) {
    const next = new Map();
    for (const [state, p] of live) {
      const d = (state % 7) - 3;
      const l = Math.floor(state / 7) - 200;
      for (const [side, who] of [[1, "home"], [-1, "away"]]) {
        const dropped = p * chances[`${who}Drop`];
        ends[`${who}KO`] += dropped * profile.stop;
        ends[`${who}Sub`] += p * chances[`${who}Sub`];
        add(next, key(l + 4 * side, clampDrops(d + side)), dropped * (1 - profile.stop));
        add(next, key(l + side, d), p * chances[`${who}Land`]);
      }
      add(next, state, p * quiet);
    }
    live = next;
  }
  const cards = new Map();
  for (const [state, p] of live) {
    for (const [points, q] of roundCard(Math.floor(state / 7) - 200, (state % 7) - 3)) add(cards, points, p * q);
  }
  return { ends, cards };
}

/**
 * Chances of every winner, method and round, from the first bell or from any
 * point in the fight.
 * @param {{ round?: number, margin?: number, lead?: number, drops?: number, done?: number }} [from]
 */
export function boutModel(profile, home, away, from = {}) {
  const methods = { homeKO: 0, awayKO: 0, homeSub: 0, awaySub: 0, homeDecision: 0, awayDecision: 0, draw: 0 };
  const rounds = {};
  let margins = new Map([[from.margin ?? 0, 1]]);
  const start = from.round ?? 1;
  for (let round = 1; round <= profile.rounds; round += 1) {
    if (round < start) { rounds[`home-${round}`] = 0; rounds[`away-${round}`] = 0; continue; }
    const model = round === start && from.done ? roundModel(profile, home, away, round, from) : freshRound(profile, home, away, round);
    const going = [...margins.values()].reduce((a, b) => a + b, 0);
    for (const [key, p] of Object.entries(model.ends)) methods[key] += going * p;
    for (const side of ["home", "away"]) rounds[`${side}-${round}`] = going * (model.ends[`${side}KO`] + model.ends[`${side}Sub`]);
    const next = new Map();
    for (const [margin, p] of margins) for (const [points, q] of model.cards) add(next, margin + points, p * q);
    margins = next;
  }
  let distance = 0;
  for (const [margin, p] of margins) {
    distance += p;
    if (margin === 0) for (const [key, share] of LEVEL_CARDS) methods[key] += p * share;
    else methods[margin > 0 ? "homeDecision" : "awayDecision"] += p;
  }
  return {
    home: methods.homeKO + methods.homeSub + methods.homeDecision,
    away: methods.awayKO + methods.awaySub + methods.awayDecision,
    draw: methods.draw,
    methods, rounds, distance,
  };
}

/** Chance the fight is still going after `line` rounds. */
export const lastsPast = (model, line) =>
  1 - Object.entries(model.rounds).reduce((sum, [key, p]) => sum + (Number(key.split("-")[1]) <= line ? p : 0), 0);

export function priceBout(profile, home, away, sport, sportLabel) {
  const model = boutModel(profile, home, away);
  const methods = Object.fromEntries(Object.entries(model.methods).filter(([key]) => profile.submission || !key.endsWith("Sub")));
  const lines = Array.from({ length: profile.rounds - 1 }, (_, i) => i + 1.5);
  const total = bestLine(lines, (line) => lastsPast(model, line));
  const [totalOverOdds, totalUnderOdds] = twoWay(total.p);
  return {
    sport,
    sportLabel,
    eventType: "fight",
    rounds: profile.rounds,
    home: home.name,
    away: away.name,
    homeOdds: americanOdds(model.home * LINE_VIG),
    awayOdds: americanOdds(model.away * LINE_VIG),
    drawOdds: americanOdds(model.draw * LINE_VIG),
    total: total.line,
    totalOverOdds,
    totalUnderOdds,
    methodOdds: bookOf(methods, METHOD_VIG),
    roundOdds: bookOf(model.rounds, ROUND_VIG),
    props: [yesNo("distance", "distance", null, "Goes the distance", model.distance)],
    label: `${shortName(home)} v ${shortName(away)}`,
  };
}

/**
 * Fight it out, exchange by exchange.
 * @returns the result fields for the event, with `bout` holding what a viewer sees:
 *   `exchanges` [{ round, at, what, side, stop }] and `cards` [{ round, points }]
 */
export function simulateBout(profile, event, home, away, rng = secureRandom) {
  const exchanges = [];
  const cards = [];
  let margin = 0;
  let method = null;
  let round = 0;
  while (!method && round < profile.rounds) {
    round += 1;
    const chances = Object.entries(exchangeChances(profile, home, away, round));
    chances.push(["quiet", 1 - chances.reduce((sum, [, p]) => sum + p, 0)]);
    let lead = 0;
    let drops = 0;
    for (let at = 0; at < profile.exchanges && !method; at += 1) {
      const what = draw(chances, rng);
      const side = what === "quiet" ? 0 : what.startsWith("home") ? 1 : -1;
      const kind = what.replace(/^(home|away)/, "").toLowerCase();
      if (kind === "sub") method = what;
      if (kind === "drop") {
        lead += 4 * side;
        drops = clampDrops(drops + side);
        if (rng() < profile.stop) method = what.replace("Drop", "KO");
      } else if (kind === "land") lead += side;
      exchanges.push({ round, at, what: kind, side, stop: Boolean(method), lead, drops });
    }
    if (!method) {
      const points = draw(roundCard(lead, drops), rng);
      margin += points;
      cards.push({ round, points });
    }
  }
  const stopped = Boolean(method);
  if (!stopped) method = margin === 0 ? draw(LEVEL_CARDS, rng) : margin > 0 ? "homeDecision" : "awayDecision";
  const side = method === "draw" ? null : method.startsWith("home") ? "home" : "away";
  return {
    homeScore: Number(side === "home"),
    awayScore: Number(side === "away"),
    winner: side ? event[side] : null,
    method,
    splitDecision: !stopped && margin === 0 && side !== null,
    roundKey: stopped ? `${side}-${round}` : "distance",
    totalScore: stopped ? round : profile.rounds + 1,
    lastRound: round,
    stats: { distance: !stopped },
    bout: { exchanges, cards },
  };
}

/**
 * Three judges' totals that add up to the announced result. The cards agree on
 * the clear rounds; on a level fight each judge sees one round their own way.
 */
export function judgesCards(event) {
  const cards = event.bout.cards;
  const total = (flip = 0) => {
    let home = 0;
    let away = 0;
    let owed = flip;
    for (const { points } of cards) {
      const turned = owed && Math.sign(points) === -owed && Math.abs(points) === 1 ? -points : points;
      if (turned !== points) owed = 0;
      home += turned > 0 ? 10 : 10 + turned;
      away += turned < 0 ? 10 : 10 - turned;
    }
    return [home, away];
  };
  if (!event.splitDecision && event.method !== "draw") return [total(), total(), total()];
  const winner = event.method === "homeDecision" ? 1 : event.method === "awayDecision" ? -1 : 0;
  return winner ? [total(winner), total(-winner), total(winner)] : [total(1), total(), total(-1)];
}

const METHOD_LABELS = {
  homeKO: "{home} by knockout", awayKO: "{away} by knockout",
  homeSub: "{home} by submission", awaySub: "{away} by submission",
  homeDecision: "{home} on the cards", awayDecision: "{away} on the cards", draw: "Draw",
};

/** A method or round pick as a person would say it. */
export function fightPickLabel(event, betType, pick) {
  if (betType === "round") {
    const [side, round] = pick.split("-");
    return `${event[side]} in round ${round}`;
  }
  return METHOD_LABELS[pick].replace("{home}", event.home).replace("{away}", event.away);
}

export function fightResult(event) {
  const result = fightPickLabel(event, "method", event.method);
  return event.roundKey === "distance" ? result : `${result} in round ${event.lastRound}`;
}

export const cardIndex = (night, cursor) => ((cursor % night.cards.length) + night.cards.length) % night.cards.length;

/** The bouts on one Events Center card, priced and ready to bet. */
export function fightCard(night, cursor) {
  const index = cardIndex(night, cursor);
  return night.cards[index].bouts.map((bout, i) => {
    const [home, away] = [bout.home, bout.away].map((name) => night.fighters.find((f) => f.name === name));
    const profile = { ...night.scoringProfile, rounds: bout.rounds };
    return {
      ...priceBout(profile, home, away, "Boxing", "Boxing"),
      scenarioId: `fight-${index + 1}-${i + 1}`,
      eventId: `fight-${index + 1}-${i + 1}-${secureRandomInt(1000, 9999)}`,
      title: bout.title,
      // A saved ticket has to be playable without the card at hand.
      corner: { profile, home, away },
      status: "scheduled",
      settled: false,
    };
  });
}

/** The rules and the two fighters for any fight on either board. */
export function fightSetup(catalog, event) {
  if (event.corner) return event.corner;
  const sport = catalog.sports[event.sport];
  const [home, away] = [event.home, event.away].map((name) => sport.fighters.find((f) => f.name === name));
  return { profile: { ...sport.scoringProfile, rounds: event.rounds }, home, away };
}
