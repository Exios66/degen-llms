/**
 * Sports model, prices and results. Twin of mandalay_bay/sport_simulator.py.
 * Every line is worked out from the same process that plays the event:
 *
 *  - Team games: each side's score is a run of independent possessions (drives,
 *    half-innings, minutes). Final scores outside the sport's range are replayed.
 *  - Tennis: service games, sets to six with a tie-break, best of three.
 *  - Golf: a final round over 18 holes from a known leaderboard.
 *  - Fights: see fight-night.js.
 *  - Futures: an eight-team knockout made of the team games above.
 */
import { secureRandom, secureRandomInt } from "./secure-random.js";
import { FIELD_VIG, LINE_VIG, add, americanOdds, bestLine, bookOf, draw, loadData, twoWay, yesNo } from "./sports-odds.js";
import { fightSetup, priceBout, simulateBout } from "./fight-night.js";

export const loadCatalog = () => loadData("sports_catalog.json");
export const loadSportsScenarios = () => loadData("sports_scenarios.json");

/* ── Boards ─────────────────────────────────────────────────────────────── */

export function eventFromScenario(scenario, index = 0) {
  return {
    ...scenario,
    eventId: `${scenario.scenarioId}-${index}-${secureRandomInt(1000, 9999)}`,
    homeScore: 0,
    awayScore: 0,
    winner: null,
    propOutcomes: {},
    status: "scheduled",
    settled: false,
  };
}

/**
 * The next `count` stored events, wrapping at the end.
 * @param {{ includeSalonOnly?: boolean }} [opts] the main floor leaves out salonOnly rows
 */
export function boardFromScenarios(scenarioDb, cursor = 0, count = null, { includeSalonOnly = false } = {}) {
  const scenarios = (scenarioDb?.scenarios ?? []).filter((s) => includeSalonOnly || !s.salonOnly);
  if (!scenarios.length) return { events: [], nextCursor: 0 };
  const size = count ?? scenarioDb.boardSize ?? 12;
  const start = ((cursor % scenarios.length) + scenarios.length) % scenarios.length;
  return {
    events: Array.from({ length: size }, (_, i) => eventFromScenario(scenarios[(start + i) % scenarios.length], i)),
    nextCursor: (start + size) % scenarios.length,
  };
}

/** The nightly games only: no season futures and none of the salon's card. */
export const slateRows = (db) => ({ boardSize: db.boardSize, scenarios: db.scenarios.filter((s) => s.eventType !== "futures" && !s.salonOnly) });
export const futuresRows = (db) => db.scenarios.filter((s) => s.eventType === "futures" && !s.salonOnly);

export const participants = (sport) => sport.teams ?? sport.fighters ?? sport.players ?? [];
const personOf = (catalog, sport, name) => participants(catalog.sports[sport]).find((p) => p.name === name);
export const shortName = (catalog, sport, name) => (catalog?.sports[sport] && personOf(catalog, sport, name)?.short) ?? name;

/* ── Team games ─────────────────────────────────────────────────────────── */

function convolve(a, b, hi) {
  const out = new Array(Math.min(hi + 1, a.length + b.length - 1)).fill(0);
  for (let i = 0; i < a.length; i += 1) {
    if (!a[i]) continue;
    for (let j = 0; j < b.length && i + j <= hi; j += 1) out[i + j] += a[i] * b[j];
  }
  return out;
}

function between(pmf, lo, hi) {
  let sum = 0;
  for (let s = Math.max(0, lo); s <= hi && s < pmf.length; s += 1) sum += pmf[s];
  return sum;
}

/** Chance of each scoring play in one possession for a side expected to score `mean`. */
function stepOutcomes(profile, mean) {
  const base = profile.outcomes.reduce((sum, [points, , weight]) => sum + points * weight, 0);
  const scale = mean / (profile.steps * base);
  return profile.outcomes.map(([points, counted, weight]) => [points, counted, weight * scale]);
}

function stepPmf(outcomes, counted = null) {
  const pmf = new Array(Math.max(...outcomes.map((o) => o[0])) + 1).fill(0);
  if (counted !== 1) pmf[0] = 1 - outcomes.reduce((sum, o) => sum + o[2], 0);
  for (const [points, flag, p] of outcomes) if (counted === null || flag === counted) pmf[points] += p;
  return pmf;
}

function powers(pmf, steps, hi) {
  const out = [[1]];
  for (let i = 0; i < steps; i += 1) out.push(convolve(out.at(-1), pmf, hi));
  return out;
}

const cache = new Map();
function memo(key, build) {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
}

/** Everything the board needs to know about one side's scoring. */
const sideModel = (profile, sport, mean) => memo(`${sport}:${mean}`, () => {
  const { minPerTeam: lo, maxPerTeam: hi, steps } = profile;
  const outcomes = stepOutcomes(profile, mean);
  const after = powers(stepPmf(outcomes), steps, hi);
  const inside = between(after[steps], lo, hi);
  const [earlySteps] = profile.early;
  return {
    outcomes, after,
    final: after[steps].map((p, s) => (s >= lo ? p / inside : 0)),
    early: after[earlySteps].map((p, s) => (p * between(after[steps - earlySteps], lo - s, hi - s)) / inside),
    count: countPmf(profile, outcomes, inside),
  };
});

/** How many touchdowns, threes or home runs a side makes in regulation. */
function countPmf(profile, outcomes, inside) {
  if (!profile.counts) return null;
  const { minPerTeam: lo, maxPerTeam: hi, steps } = profile;
  const rest = powers(stepPmf(outcomes, 0), steps, hi);
  const counted = stepPmf(outcomes, 1);
  const out = [];
  let made = [1];
  let ways = 1;
  for (let k = 0; k <= steps; k += 1) {
    const weight = made.reduce((sum, p, s) => sum + p * between(rest[steps - k], lo - s, hi - s), 0);
    out.push((ways * weight) / inside);
    if (k > 3 && out[k] < 1e-9 && out[k - 1] < 1e-9) break;
    made = convolve(made, counted, hi);
    ways = (ways * (steps - k)) / (k + 1);
  }
  return out;
}

function expectedScores(catalog, sport, home, away, neutral = false) {
  const def = catalog.sports[sport];
  const h = personOf(catalog, sport, home);
  const a = personOf(catalog, sport, away);
  const total = def.scoringProfile.meanTotal + h.pace + a.pace;
  const margin = def.ratingScale * (h.powerRating - a.powerRating) + (neutral ? 0 : def.homeField);
  const floor = total * 0.15;
  const homeMean = Math.min(total - floor, Math.max(floor, (total + margin) / 2));
  const tidy = (x) => Math.round(x * 1e6) / 1e6;
  return [tidy(homeMean), tidy(total - homeMean)];
}

function sidesOf(catalog, sport, home, away, neutral) {
  const { scoringProfile: profile } = catalog.sports[sport];
  const [homeMean, awayMean] = expectedScores(catalog, sport, home, away, neutral);
  return {
    profile,
    home: sideModel(profile, sport, homeMean),
    away: sideModel(profile, sport, awayMean),
    overtimeEdge: homeMean / (homeMean + awayMean),
  };
}

/** Every final score the two score lists can lead to, overtime included. */
function jointScores(profile, homeFinal, awayFinal, overtimeEdge) {
  const scores = [];
  let tied = 0;
  for (let h = 0; h < homeFinal.length; h += 1) {
    if (!homeFinal[h]) continue;
    for (let a = 0; a < awayFinal.length; a += 1) {
      const p = homeFinal[h] * awayFinal[a];
      if (p <= 0) continue;
      if (h !== a || !profile.overtime.length) { scores.push([h, a, p]); continue; }
      tied += p;
      for (const [win, lose, weight] of profile.overtime) {
        scores.push([h + win, a + lose, p * weight * overtimeEdge], [h + lose, a + win, p * weight * (1 - overtimeEdge)]);
      }
    }
  }
  return { scores, tied };
}

export const gameModel = (catalog, sport, home, away, neutral = false) => memo(`game:${sport}:${home}:${away}:${neutral}`, () => {
  const sides = sidesOf(catalog, sport, home, away, neutral);
  return { ...sides, ...jointScores(sides.profile, sides.home.final, sides.away.final, sides.overtimeEdge) };
});

const chanceOf = (scores, test) => {
  let sum = 0;
  for (const [h, a, p] of scores) if (test(h, a)) sum += p;
  return sum;
};

const range = (from, count, step = 1) => Array.from({ length: count }, (_, i) => from + i * step);
const overPmf = (pmf) => (line) => pmf.reduce((sum, p, n) => sum + (n > line ? p : 0), 0);

function gameProps(profile, model) {
  const props = [];
  const { home, away } = model;
  const both = (x, y) => convolve(x, y, Infinity);
  if (profile.counts) {
    const pmf = both(home.count, away.count);
    const { line, p } = bestLine(range(0.5, pmf.length), overPmf(pmf));
    props.push(yesNo("count", "count", line, `Over ${line} ${profile.counts} in regulation`, p));
  }
  const early = both(home.early, away.early);
  const first = bestLine(range(0.5, early.length), overPmf(early));
  props.push(yesNo("early", "early", first.line, `Over ${first.line} ${profile.type} in the ${profile.early[1]}`, first.p));
  const each = bestLine(range(1, profile.maxPerTeam - 1), (line) => chanceOf(model.scores, (h, a) => Math.min(h, a) >= line));
  props.push(yesNo("both-score", "both", each.line, each.line === 1 ? "Both teams score" : `Both teams score ${each.line} or more`, each.p));
  if (profile.overtime.length) {
    props.push(yesNo("overtime", "overtime", null, profile.type === "runs" ? "Goes to extra innings" : "Goes to overtime", model.tied));
  }
  return props;
}

/** Chance that a posted prop on a team game comes in. */
export function gamePropChance(catalog, event, prop) {
  const model = gameModel(catalog, event.sport, event.home, event.away);
  if (prop.stat === "both") return chanceOf(model.scores, (h, a) => Math.min(h, a) >= prop.line);
  if (prop.stat === "overtime") return model.tied;
  return overPmf(convolve(model.home[prop.stat], model.away[prop.stat], Infinity))(prop.line);
}

export function priceGame(catalog, sport, home, away) {
  const def = catalog.sports[sport];
  const profile = def.scoringProfile;
  const model = gameModel(catalog, sport, home, away);
  const { scores } = model;
  const win = chanceOf(scores, (h, a) => h > a);
  const tie = chanceOf(scores, (h, a) => h === a);
  const fair = (wins, level) => chanceOf(scores, wins) / (1 - chanceOf(scores, level));
  const spreads = profile.handicaps ? profile.handicaps.flatMap((line) => [-line, line]) : range(-30, 121, 0.5).filter(Boolean);
  const span = profile.type === "points" ? 40 : 5;
  const totals = range(Math.round(profile.meanTotal) - span, 4 * span + 1, 0.5).filter((line) => line > 0);
  const spread = bestLine(spreads, (line) => fair((h, a) => h - a + line > 0, (h, a) => h - a + line === 0));
  const total = bestLine(totals, (line) => fair((h, a) => h + a > line, (h, a) => h + a === line));
  const [spreadHomeOdds, spreadAwayOdds] = twoWay(spread.p);
  const [totalOverOdds, totalUnderOdds] = twoWay(total.p);
  return {
    sport,
    sportLabel: def.label,
    eventType: "game",
    home,
    away,
    homeOdds: americanOdds(win * LINE_VIG),
    awayOdds: americanOdds((1 - win - tie) * LINE_VIG),
    spread: spread.line,
    total: total.line,
    spreadHomeOdds,
    spreadAwayOdds,
    totalOverOdds,
    totalUnderOdds,
    props: gameProps(profile, model),
    label: `${shortName(catalog, sport, away)} at ${shortName(catalog, sport, home)}`,
    ...(profile.allowTie ? { drawOdds: americanOdds(tie * LINE_VIG) } : {}),
  };
}

function playSide(outcomes, profile, rng) {
  for (;;) {
    const plays = [];
    let score = 0;
    for (let step = 0; step < profile.steps; step += 1) {
      let roll = rng();
      for (const [points, counted, p] of outcomes) {
        roll -= p;
        if (roll < 0) { plays.push({ step, points, counted }); score += points; break; }
      }
    }
    if (score >= profile.minPerTeam && score <= profile.maxPerTeam) return plays;
  }
}

const periodOf = (profile, step) => Math.floor((step * profile.periods.length) / profile.steps);

function playGame(catalog, event, rng, neutral = false) {
  const sides = sidesOf(catalog, event.sport, event.home, event.away, neutral);
  const { profile } = sides;
  const scores = [0, 0];
  const lines = [profile.periods.map(() => 0), profile.periods.map(() => 0)];
  const plays = [];
  let count = 0;
  let early = 0;
  for (const [side, model] of [sides.home, sides.away].entries()) {
    for (const play of playSide(model.outcomes, profile, rng)) {
      plays.push({ ...play, side });
      scores[side] += play.points;
      lines[side][periodOf(profile, play.step)] += play.points;
      count += play.counted;
      if (play.step < profile.early[0]) early += play.points;
    }
  }
  plays.sort((x, y) => x.step - y.step || y.side - x.side);
  const overtime = scores[0] === scores[1] && profile.overtime.length > 0;
  if (overtime) {
    const [win, lose] = draw(profile.overtime.map(([w, l, weight]) => [[w, l], weight]), rng);
    const extra = rng() < sides.overtimeEdge ? [win, lose] : [lose, win];
    for (const side of [0, 1]) { scores[side] += extra[side]; lines[side].push(extra[side]); }
  }
  const [homeScore, awayScore] = scores;
  return {
    homeScore,
    awayScore,
    winner: homeScore > awayScore ? event.home : awayScore > homeScore ? event.away : null,
    periods: { home: lines[0], away: lines[1] },
    stats: { count, early, both: Math.min(homeScore, awayScore), overtime },
    plays,
  };
}

/**
 * Every way a game can still finish from here, for the live price.
 * @param {{ steps: number, score: number }} homeSoFar possessions used and points on the board
 */
export function gameFrom(catalog, event, homeSoFar, awaySoFar) {
  const sides = sidesOf(catalog, event.sport, event.home, event.away, false);
  const { minPerTeam: lo, maxPerTeam: hi, steps } = sides.profile;
  const finals = (side, { steps: used, score }) => {
    const rest = side.after[steps - used];
    const inside = between(rest, lo - score, hi - score);
    const out = new Array(hi + 1).fill(0);
    rest.forEach((p, s) => { if (s + score >= lo && s + score <= hi) out[s + score] = p / inside; });
    return out;
  };
  return jointScores(sides.profile, finals(sides.home, homeSoFar), finals(sides.away, awaySoFar), sides.overtimeEdge).scores;
}

/* ── Season futures: an eight-team knockout ─────────────────────────────── */

/** Chance `home` goes through on a neutral floor; a draw goes to penalties. */
function knockoutEdge(catalog, sport, home, away) {
  return memo(`edge:${sport}:${home}:${away}`, () => {
    const { scores } = gameModel(catalog, sport, home, away, true);
    return chanceOf(scores, (h, a) => h > a) + chanceOf(scores, (h, a) => h === a) / 2;
  });
}

function bracketSeeds(catalog, sport) {
  const ranked = [...participants(catalog.sports[sport])].sort((a, b) => b.powerRating - a.powerRating).map((t) => t.name);
  return [0, 7, 3, 4, 1, 6, 2, 5].map((i) => ranked[i]);
}

const pairsOf = (list) => list.filter((_, i) => i % 2 === 0).map((x, i) => [x, list[i * 2 + 1]]);

/** Who comes out of one tie, given the chance of each team being in it. */
export function tieChances(catalog, sport, top, bottom) {
  const merged = Object.fromEntries([...Object.keys(top), ...Object.keys(bottom)].map((name) => [name, 0]));
  for (const [x, px] of Object.entries(top)) {
    for (const [y, py] of Object.entries(bottom)) {
      const edge = knockoutEdge(catalog, sport, x, y);
      merged[x] += px * py * edge;
      merged[y] += px * py * (1 - edge);
    }
  }
  return merged;
}

/** Chance of each team winning the knockout from these slots, each a { team: chance } map. */
export function knockoutChances(catalog, sport, slots) {
  let alive = slots;
  while (alive.length > 1) alive = pairsOf(alive).map(([top, bottom]) => tieChances(catalog, sport, top, bottom));
  return alive[0];
}

const fieldEvent = (catalog, sport, eventType, field, chances, extra, label) => {
  const outrightOdds = bookOf(Object.fromEntries(field.map((name) => [name, chances[name]])), FIELD_VIG);
  return {
    sport,
    sportLabel: catalog.sports[sport].label,
    eventType,
    home: field[0],
    away: field[1],
    field,
    ...extra,
    outrightOdds,
    homeOdds: outrightOdds[field[0]],
    awayOdds: outrightOdds[field[1]],
    props: [],
    label,
  };
};

export function priceFutures(catalog, sport, title) {
  const seeds = bracketSeeds(catalog, sport);
  const chances = knockoutChances(catalog, sport, seeds.map((name) => ({ [name]: 1 })));
  const field = [...seeds].sort((a, b) => chances[b] - chances[a]);
  return fieldEvent(catalog, sport, "futures", field, chances, { seeds }, title);
}

function playBracket(catalog, event, rng) {
  let alive = event.seeds ?? bracketSeeds(catalog, event.sport);
  const rounds = [];
  while (alive.length > 1) {
    const ties = pairsOf(alive).map(([home, away]) => {
      const { homeScore, awayScore, winner } = playGame(catalog, { sport: event.sport, home, away }, rng, true);
      return { home, away, homeScore, awayScore, winner: winner ?? (rng() < 0.5 ? home : away) };
    });
    rounds.push(ties);
    alive = ties.map((tie) => tie.winner);
  }
  return { rounds, winner: alive[0] };
}

/* ── Golf: Sunday's final round ─────────────────────────────────────────── */

function golfHole(profile, rating) {
  const form = (rating - 1500) / 50;
  const holes = Object.values(profile.outcomes).map(([strokes, base, tilt]) => [strokes, Math.max(0.001, base + tilt * form)]);
  return [...holes, [0, 1 - holes.reduce((sum, [, p]) => sum + p, 0)]];
}

/** Chance each player ends lowest from their score now; a tie goes to a playoff between equals. */
export function golfChances(catalog, totals, holesLeft) {
  const profile = catalog.sports.Golf.scoringProfile;
  const field = Object.keys(totals);
  const cards = field.map((name) => {
    const hole = golfHole(profile, personOf(catalog, "Golf", name).powerRating);
    let card = new Map([[totals[name], 1]]);
    for (let i = 0; i < holesLeft; i += 1) {
      const next = new Map();
      for (const [strokes, p] of hole) for (const [total, q] of card) add(next, total + strokes, p * q);
      card = next;
    }
    return card;
  });
  return Object.fromEntries(field.map((name, me) => {
    let chance = 0;
    for (const [score, p] of cards[me]) {
      let tied = [1]; // tied[k]: k rivals on this score and nobody lower
      cards.forEach((rival, i) => {
        if (i === me) return;
        const level = rival.get(score) ?? 0;
        let worse = 0;
        for (const [s, q] of rival) if (s > score) worse += q;
        tied = [...tied, 0].map((_, k) => (tied[k] ?? 0) * worse + (k ? tied[k - 1] * level : 0));
      });
      chance += p * tied.reduce((sum, q, k) => sum + q / (k + 1), 0);
    }
    return [name, chance];
  }));
}

export function priceGolf(catalog, starts, title) {
  const chances = golfChances(catalog, starts, catalog.sports.Golf.scoringProfile.holes);
  const field = Object.keys(starts).sort((a, b) => starts[a] - starts[b] || chances[b] - chances[a]);
  const standing = Object.fromEntries(field.map((name) => [name, starts[name]]));
  return fieldEvent(catalog, "Golf", "outright", field, chances, { starts: standing }, title);
}

function playGolf(catalog, event, rng) {
  const profile = catalog.sports.Golf.scoringProfile;
  const cards = {};
  const totals = {};
  for (const name of event.field) {
    const hole = golfHole(profile, personOf(catalog, "Golf", name).powerRating);
    cards[name] = range(0, profile.holes).map(() => draw(hole, rng));
    totals[name] = event.starts[name] + cards[name].reduce((a, b) => a + b, 0);
  }
  const best = Math.min(...Object.values(totals));
  const level = event.field.filter((name) => totals[name] === best);
  return { cards, totals, playoff: level.length > 1, winner: level[Math.floor(rng() * level.length)] };
}

/* ── Tennis: best of three sets ─────────────────────────────────────────── */

export function serviceHolds(catalog, home, away) {
  const profile = catalog.sports.Tennis.scoringProfile;
  const h = personOf(catalog, "Tennis", home);
  const a = personOf(catalog, "Tennis", away);
  const tilt = profile.ratingScale * (h.powerRating - a.powerRating);
  return [profile.hold[h.tour] + tilt, profile.hold[h.tour] - tilt];
}

/** Chance the home player takes the next game of a set. */
function gameChance(holds, h, a, first) {
  if (h === 6 && a === 6) return 0.5 + (holds[0] - holds[1]);
  return (first + h + a) % 2 === 0 ? holds[0] : 1 - holds[1];
}

const setOver = (h, a) => (Math.max(h, a) >= 6 && Math.abs(h - a) >= 2) || Math.max(h, a) === 7;

/** Every way a set can finish from h-a, as [home games, away games, chance]. */
function setResults(holds, first, fromH = 0, fromA = 0) {
  return memo(`set:${holds}:${first}:${fromH}:${fromA}`, () => {
    let live = new Map([[fromH * 10 + fromA, 1]]);
    const done = new Map();
    while (live.size) {
      const next = new Map();
      for (const [state, p] of live) {
        const h = Math.floor(state / 10);
        const a = state % 10;
        const up = gameChance(holds, h, a, first);
        for (const [x, y, q] of [[h + 1, a, p * up], [h, a + 1, p * (1 - up)]]) add(setOver(x, y) ? done : next, x * 10 + y, q);
      }
      live = next;
    }
    return [...done].map(([state, p]) => [Math.floor(state / 10), state % 10, p]);
  });
}

/**
 * Every way a match can finish: { homeSets, awaySets, homeGames, awayGames, bagel, p }.
 * @param {{ sets?: number[][], h?: number, a?: number, first?: number }} [from] finished sets, then the games in this one
 */
export function matchModel(holds, { sets = [], h: h0 = 0, a: a0 = 0, first: first0 = 0 } = {}) {
  const won = (side) => sets.filter((set) => set[side] > set[1 - side]).length;
  const games = (side) => sets.reduce((sum, set) => sum + set[side], 0);
  let live = [{ homeSets: won(0), awaySets: won(1), homeGames: games(0), awayGames: games(1), bagel: sets.some((s) => Math.min(...s) === 0), first: first0, p: 1 }];
  const done = [];
  let start = [h0, a0];
  while (live.length) {
    const next = new Map();
    for (const m of live) {
      for (const [h, a, q] of setResults(holds, m.first, ...start)) {
        const state = {
          homeSets: m.homeSets + (h > a), awaySets: m.awaySets + (a > h),
          homeGames: m.homeGames + h, awayGames: m.awayGames + a,
          bagel: m.bagel || Math.min(h, a) === 0, first: (m.first + h + a) % 2, p: m.p * q,
        };
        const over = state.homeSets === 2 || state.awaySets === 2;
        const key = [state.homeSets, state.awaySets, state.homeGames, state.awayGames, state.bagel, over || state.first].join();
        const same = next.get(key);
        if (same) same.p += state.p; else next.set(key, state);
      }
    }
    start = [0, 0];
    live = [];
    for (const state of next.values()) (state.homeSets === 2 || state.awaySets === 2 ? done : live).push(state);
  }
  return done;
}

export function priceMatch(catalog, home, away) {
  const model = matchModel(serviceHolds(catalog, home, away));
  const chance = (test) => model.reduce((sum, m) => sum + (test(m) ? m.p : 0), 0);
  const [homeOdds, awayOdds] = twoWay(chance((m) => m.homeSets > m.awaySets));
  const spread = bestLine(range(-8.5, 18), (line) => chance((m) => m.homeGames - m.awayGames + line > 0));
  const total = bestLine(range(14.5, 22), (line) => chance((m) => m.homeGames + m.awayGames > line));
  const [spreadHomeOdds, spreadAwayOdds] = twoWay(spread.p);
  const [totalOverOdds, totalUnderOdds] = twoWay(total.p);
  return {
    sport: "Tennis",
    sportLabel: catalog.sports.Tennis.label,
    eventType: "match",
    home,
    away,
    homeOdds,
    awayOdds,
    spread: spread.line,
    total: total.line,
    spreadHomeOdds,
    spreadAwayOdds,
    totalOverOdds,
    totalUnderOdds,
    props: [
      yesNo("deciding-set", "deciding", null, "Goes to a third set", chance((m) => m.homeSets + m.awaySets === 3)),
      yesNo("bagel", "bagel", null, "Any set ends 6-0", chance((m) => m.bagel)),
    ],
    label: `${shortName(catalog, "Tennis", away)} v ${shortName(catalog, "Tennis", home)}`,
  };
}

function playMatch(catalog, event, rng) {
  const holds = serviceHolds(catalog, event.home, event.away);
  const sets = [];
  const games = []; // 1 for each game the home player takes, 0 for the rest
  const won = [0, 0];
  let first = 0;
  while (Math.max(...won) < 2) {
    let h = 0;
    let a = 0;
    while (!setOver(h, a)) {
      const up = rng() < gameChance(holds, h, a, first);
      if (up) h += 1; else a += 1;
      games.push(Number(up));
    }
    sets.push([h, a]);
    won[h > a ? 0 : 1] += 1;
    first = (first + h + a) % 2;
  }
  const total = (side) => sets.reduce((sum, set) => sum + set[side], 0);
  return {
    homeScore: won[0],
    awayScore: won[1],
    winner: won[0] > won[1] ? event.home : event.away,
    margin: total(0) - total(1),
    totalScore: total(0) + total(1),
    periods: { home: sets.map((s) => s[0]), away: sets.map((s) => s[1]) },
    stats: { deciding: sets.length === 3, bagel: sets.some((s) => Math.min(...s) === 0) },
    games,
  };
}

export { setOver };

/* ── Any event ──────────────────────────────────────────────────────────── */

const pickFrom = (list) => list[secureRandomInt(0, list.length - 1)];

function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Price a matchup of this sport. Names the catalog does not know are filled from it. */
function priceMatchup(catalog, sport, home, away, title) {
  const def = catalog.sports[sport];
  const pool = participants(def);
  const type = def.scoringProfile.type;
  if (type === "golf") return priceGolf(catalog, Object.fromEntries(pool.map((p) => [p.name, secureRandomInt(-12, -6)])), title ?? "Sunday at the tour stop");
  const h = pool.find((p) => p.name === home) ?? pickFrom(pool.filter((p) => p.name !== away));
  const rivals = pool.filter((p) => p !== h && p.tour === h.tour);
  const a = rivals.find((p) => p.name === away) ?? pickFrom(rivals);
  if (type === "bout") return priceBout(def.scoringProfile, h, a, sport, def.label);
  if (type === "tennis") return priceMatch(catalog, h.name, a.name);
  return priceGame(catalog, sport, h.name, a.name);
}

/** A priced event between random opponents, for when no stored slate is at hand. */
export function generateEvent(catalog, sport) {
  const priced = { ...priceMatchup(catalog, sport), scenarioId: `${sport.toLowerCase()}-live` };
  return eventFromScenario(priced, secureRandomInt(0, 99));
}

/** Mixed slate: every sport comes up before any repeats. */
export function generateBoard(catalog, count = catalog.boardSize ?? 12) {
  const keys = [];
  while (keys.length < count) keys.push(...shuffled(Object.keys(catalog.sports)));
  return keys.slice(0, count).map((key) => generateEvent(catalog, key));
}

/** Put a card written by hand, such as the salon's, on the model's own lines. */
export function repriceEvent(catalog, event) {
  const sport = Object.keys(catalog.sports).find((key) => key.toLowerCase() === event.sport.toLowerCase());
  if (!sport) return event;
  const priced = event.eventType === "futures"
    ? priceFutures(catalog, sport, "Championship winner")
    : priceMatchup(catalog, sport, event.home, event.away);
  const { scenarioId, eventId, salonOnly, status, settled } = event;
  return { ...priced, scenarioId, eventId, salonOnly, status, settled, repriced: true };
}

/** What a prop came to, or null when nothing in the event answers it. */
function propResult(prop, stats) {
  const value = stats?.[prop.stat];
  if (value == null) return null;
  if (prop.stat === "both") return value >= prop.line;
  return typeof value === "boolean" ? value : value > prop.line;
}

const PLAYERS = {
  futures: playBracket,
  outright: playGolf,
  match: playMatch,
  fight: (catalog, event, rng) => {
    const { profile, home, away } = fightSetup(catalog, event);
    return simulateBout(profile, event, home, away, rng);
  },
  game: playGame,
};

function canPlay(catalog, event) {
  if (event.corner) return true;
  const sport = catalog?.sports[event.sport];
  if (!sport || !PLAYERS[event.eventType]) return false;
  const names = new Set(participants(sport).map((p) => p.name));
  return names.has(event.home) && names.has(event.away);
}

/** Play an event once. One the model cannot play is void, and every bet on it is returned. */
export function simulateEventOutcome(catalog, event, { rng = secureRandom } = {}) {
  if (canPlay(catalog, event)) Object.assign(event, PLAYERS[event.eventType](catalog, event, rng));
  else event.void = true;
  const results = (event.props ?? []).map((prop) => [prop.id, propResult(prop, event.stats)]);
  event.propOutcomes = Object.fromEntries(results.filter(([, value]) => value !== null));
  event.status = "final";
  event.settled = true;
  return event;
}
