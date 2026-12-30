/**
 * An event that has been played, turned back into something to watch: a run of
 * frames, each with the clock, the score and what happened, and the chance of
 * every open bet from that point, worked out by the model that set the lines.
 */
import { boutModel, fightResult, fightSetup, lastsPast } from "./fight-night.js";
import { gameFrom, golfChances, knockoutChances, matchModel, serviceHolds, setOver, shortName, tieChances } from "./sportSimulator.js";
import { gradeBet } from "./sports-bets.js";

const pad = (n) => String(n).padStart(2, "0");
const ordinal = (n) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

/** Chance that a bet wins or pushes over a list of possible finishes. */
function worthOver(finishes, bet) {
  let win = 0;
  let push = 0;
  for (const finish of finishes) {
    const result = gradeBet(finish, bet.betType, bet.pick, bet.propId);
    if (result === "win") win += finish.p;
    else if (result === "push") push += finish.p;
  }
  return { win, push };
}

const PLAY_WORDS = {
  NFL: { 7: "Touchdown", 6: "Touchdown, kick missed", 8: "Touchdown and the two", 3: "Field goal" },
  NBA: { 3: "Three", 2: "Two", 1: "Free throw" },
  MLB: { 1: "One run in", 2: "Two runs in", 3: "Three runs in", 4: "Grand slam", 5: "Five-run inning" },
  NHL: { 1: "Goal" },
  Soccer: { 1: "Goal" },
};
PLAY_WORDS.NCAAF = PLAY_WORDS.NFL;
PLAY_WORDS.NCAAB = PLAY_WORDS.NBA;

/** How each sport reads its clock from possessions used. */
const CLOCKS = {
  NFL: { minutes: 60, periods: 4 }, NCAAF: { minutes: 60, periods: 4 },
  NBA: { minutes: 48, periods: 4 }, NCAAB: { minutes: 40, periods: 2 },
};

function clockAt(sport, profile, step, side) {
  if (sport === "MLB") return `${side ? "Top" : "Bottom"} of the ${ordinal(step + 1)}`;
  if (sport === "Soccer") return `${step + 1}'`;
  const { minutes, periods } = CLOCKS[sport] ?? { minutes: 60, periods: 3 };
  const share = CLOCKS[sport] ? (2 * step + (side ? 1 : 2)) / (2 * profile.steps) : (step + 1) / profile.steps;
  const length = minutes / periods;
  const elapsed = share * minutes;
  const period = Math.min(periods - 1, Math.ceil(elapsed / length - 1e-9) - 1);
  const left = Math.round(((period + 1) * length - elapsed) * 60);
  return `${profile.periods[period]} ${Math.floor(left / 60)}:${pad(left % 60)}`;
}

function liveGame(catalog, event) {
  const { sport } = event;
  const profile = catalog.sports[sport].scoringProfile;
  const names = [event.home, event.away].map((name) => shortName(catalog, sport, name));
  const byTurn = new Map(event.plays.map((play) => [`${play.step}:${play.side}`, play]));
  const words = PLAY_WORDS[sport];
  const score = [0, 0];
  const lines = [profile.periods.map(() => null), profile.periods.map(() => null)];
  const frames = [];
  const frame = (extra) => frames.push({ home: score[0], away: score[1], lines: lines.map((row) => [...row]), text: "", side: null, big: false, ...extra });
  frame({ clock: "Start", used: [0, 0], text: `${names[1]} at ${names[0]}. Here we go.` });
  // One possession each, away side first, except where a turn is a shared minute.
  for (let step = 0; step < profile.steps; step += 1) {
    for (const side of [1, 0]) {
      const play = byTurn.get(`${step}:${side}`);
      const period = Math.floor((step * profile.periods.length) / profile.steps);
      lines[side][period] = (lines[side][period] ?? 0) + (play?.points ?? 0);
      if (play) score[side] += play.points;
      if (!play && !CLOCKS[sport] && sport !== "MLB" && side === 1) continue;
      const homer = sport === "MLB" && play?.counted ? ", with a home run" : "";
      frame({
        clock: clockAt(sport, profile, step, side),
        used: [step + (side === 0 ? 1 : 0), step + 1],
        side: play ? side : null,
        points: play?.points ?? 0,
        big: Boolean(play) && play.points >= (profile.type === "points" ? 6 : 1),
        text: play ? `${words[play.points]}${homer}, ${names[side]}` : "",
      });
    }
  }
  const overtime = event.stats.overtime;
  if (overtime) {
    frame({ clock: sport === "MLB" ? "Extra innings" : "Overtime", used: [profile.steps, profile.steps], text: "All level. We need more." });
    for (const side of [0, 1]) {
      const extra = event.periods[side ? "away" : "home"].at(-1);
      score[side] += extra;
      lines[side].push(extra);
    }
  }
  const winner = event.winner && names[event.winner === event.home ? 0 : 1];
  frame({ clock: overtime ? (sport === "MLB" ? "Final, extra innings" : "Final, overtime") : "Final", done: true, side: null, text: winner ? `${winner} win it` : "It finishes level" });

  const finishes = (at) => {
    const now = frames[at];
    if (now.done) return [{ ...event, p: 1 }];
    const [homeSteps, awaySteps] = now.used;
    return gameFrom(catalog, event, { steps: homeSteps, score: now.home }, { steps: awaySteps, score: now.away })
      .map(([homeScore, awayScore, p]) => ({ home: event.home, away: event.away, spread: event.spread, total: event.total, drawOdds: event.drawOdds, homeScore, awayScore, p }));
  };
  return {
    kind: "game",
    frames,
    names,
    periods: [...profile.periods, ...(overtime ? [sport === "MLB" ? "Ex" : "OT"] : [])],
    chartLabel: `${names[0]} to win`,
    view(at) {
      const list = finishes(at);
      return {
        chance: worthOver(list, { betType: "moneyline", pick: event.home }).win,
        worth: (bet) => (["moneyline", "spread", "total"].includes(bet.betType) ? worthOver(list, bet) : null),
      };
    },
  };
}

function liveMatch(catalog, event) {
  const names = [event.home, event.away].map((name) => shortName(catalog, "Tennis", name));
  const holds = serviceHolds(catalog, event.home, event.away);
  const frames = [];
  let sets = [];
  let [h, a, first] = [0, 0, 0];
  const frame = (extra) => {
    const shown = [...sets, ...(h || a || !sets.length ? [[h, a]] : [])];
    const won = (side) => sets.filter((set) => set[side] > set[1 - side]).length;
    frames.push({ home: won(0), away: won(1), lines: [0, 1].map((side) => shown.map((set) => set[side])), state: { sets, h, a, first }, side: null, big: false, text: "", ...extra });
  };
  frame({ clock: "First set", text: `${names[0]} to serve. Play.` });
  for (const up of event.games) {
    const server = h + a === 12 ? null : (first + h + a) % 2;
    const taker = up ? 0 : 1;
    if (up) h += 1; else a += 1;
    const number = sets.length + 1;
    const how = server === null ? "takes the tie-break" : server === taker ? "holds" : "breaks serve";
    let text = `${names[taker]} ${how}, ${Math.max(h, a)}-${Math.min(h, a)}`;
    const over = setOver(h, a);
    if (over) {
      text = `${names[taker]} takes the ${ordinal(number)} set ${h > a ? `${h}-${a}` : `${a}-${h}`}`;
      sets = [...sets, [h, a]];
      first = (first + h + a) % 2;
      [h, a] = [0, 0];
    }
    frame({ clock: `${["First", "Second", "Third"][number - 1]} set`, side: taker, big: over || server !== taker, text });
  }
  frames.at(-1).done = true;
  frames.at(-1).clock = "Final";
  const finishes = (at) => (frames[at].done ? [{ ...event, p: 1 }] : matchModel(holds, frames[at].state).map((m) => ({
    ...event, homeScore: m.homeSets, awayScore: m.awaySets, margin: m.homeGames - m.awayGames, totalScore: m.homeGames + m.awayGames,
    propOutcomes: { "deciding-set": m.homeSets + m.awaySets === 3, bagel: m.bagel }, p: m.p,
  })));
  return {
    kind: "game",
    frames,
    names,
    periods: event.periods.home.map((_, i) => `Set ${i + 1}`),
    chartLabel: `${names[0]} to win`,
    view(at) {
      const list = finishes(at);
      return { chance: worthOver(list, { betType: "moneyline", pick: event.home }).win, worth: (bet) => worthOver(list, bet) };
    },
  };
}

/** The player or team whose chance the chart follows: the one backed, or the favourite. */
const followed = (event, backed) => backed ?? event.field.reduce((best, name) => (event.outrightOdds[name] < event.outrightOdds[best] ? name : best));

const fieldView = (chances, focus) => ({ chance: chances[focus] ?? 0, chances, worth: (bet) => ({ win: chances[bet.pick] ?? 0, push: 0 }) });
const certain = (event) => ({ [event.winner]: 1 });

function liveGolf(catalog, event, backed) {
  const holes = event.cards[event.field[0]].length;
  const WORDS = { "-2": "eagles", "-1": "birdies", 1: "bogeys", 2: "doubles" };
  const totals = { ...event.starts };
  const frames = [{ clock: "First tee", hole: 0, totals: { ...totals }, text: "The final round is under way." }];
  for (let hole = 0; hole < holes; hole += 1) {
    const news = [];
    for (const name of event.field) {
      const strokes = event.cards[name][hole];
      totals[name] += strokes;
      if (strokes) news.push([Math.abs(strokes) * 10 - totals[name], `${shortName(catalog, "Golf", name)} ${WORDS[strokes]} the ${ordinal(hole + 1)}`]);
    }
    news.sort((x, y) => y[0] - x[0]);
    frames.push({ clock: `Through ${hole + 1}`, hole: hole + 1, totals: { ...totals }, text: news.slice(0, 2).map((n) => n[1]).join(". ") || `Pars all round at the ${ordinal(hole + 1)}`, big: news[0]?.[0] > 20 });
  }
  frames.push({ clock: "Final", hole: holes, totals: { ...totals }, done: true, big: true, text: `${event.winner} wins${event.playoff ? " the playoff" : ""}` });
  const focus = followed(event, backed);
  return {
    kind: "golf",
    frames,
    chartLabel: `${shortName(catalog, "Golf", focus)} to win`,
    focus,
    view: (at) => fieldView(frames[at].done ? certain(event) : golfChances(catalog, frames[at].totals, holes - frames[at].hole), focus),
  };
}

const ROUND_NAMES = ["Quarterfinal", "Semifinal", "Final"];

function liveBracket(catalog, event, backed) {
  const { sport } = event;
  const short = (name) => shortName(catalog, sport, name);
  const frames = [{ clock: "The draw", played: 0, text: "Eight teams, three rounds, one trophy." }];
  const ties = event.rounds.flatMap((round, r) => round.map((tie) => ({ ...tie, r })));
  ties.forEach((tie, i) => {
    const loser = tie.winner === tie.home ? tie.away : tie.home;
    const [high, low] = [Math.max(tie.homeScore, tie.awayScore), Math.min(tie.homeScore, tie.awayScore)];
    const last = i === ties.length - 1;
    frames.push({
      clock: ROUND_NAMES[tie.r], played: i + 1, big: true, done: last,
      text: `${short(tie.winner)} ${last ? "win it all, beating" : "knock out"} ${short(loser)} ${high}-${low}${high === low ? " on penalties" : ""}`,
    });
  });
  const focus = followed(event, backed);
  const chancesAt = (played) => {
    let left = played;
    let slots = event.seeds.map((name) => ({ [name]: 1 }));
    for (const round of event.rounds) {
      const next = round.map((tie, i) => (i < left ? { [tie.winner]: 1 } : tieChances(catalog, sport, slots[i * 2], slots[i * 2 + 1])));
      if (left < round.length) return knockoutChances(catalog, sport, next);
      left -= round.length;
      slots = next;
    }
    return slots[0];
  };
  return { kind: "bracket", frames, ties, focus, chartLabel: `${short(focus)} to win it all`, view: (at) => fieldView(chancesAt(frames[at].played), focus) };
}

const LANDS = ["lands the jab", "scores to the body", "lands a clean right hand", "works inside", "lands a left hook", "finds the range"];
const FINISH = { drop: "knockout", sub: "submission" };

function liveFight(catalog, event) {
  const { profile, home, away } = fightSetup(catalog, event);
  const names = [home, away].map((p) => p.short ?? p.name);
  const clock = (round, at) => {
    const left = (profile.exchanges - at - 1) * profile.exchangeSeconds;
    return `Round ${round} ${Math.floor(left / 60)}:${pad(left % 60)}`;
  };
  const frames = [{ clock: "First bell", state: {}, round: 1, text: `${names[0]} in the near corner, ${names[1]} across the ring.` }];
  const landed = [0, 0];
  const downs = [0, 0];
  let margin = 0;
  const cards = [...event.bout.cards];
  event.bout.exchanges.forEach((e, i) => {
    const side = e.side > 0 ? 0 : 1;
    if (e.what === "land" || e.what === "drop") landed[side] += 1;
    if (e.what === "drop") downs[side] += 1;
    const words = {
      quiet: "", land: `${names[side]} ${LANDS[(i * 7 + e.round) % LANDS.length]}`,
      drop: e.stop ? `${names[side]} drops ${names[1 - side]} and it is waved off` : `${names[side]} puts ${names[1 - side]} down. Up at eight`,
      sub: `${names[side]} locks it in and ${names[1 - side]} taps`,
    };
    frames.push({
      clock: clock(e.round, e.at), round: e.round, side: e.side ? side : null, what: e.what, stop: e.stop,
      state: { round: e.round, margin, lead: e.lead, drops: e.drops, done: e.at + 1 },
      landed: [...landed], downs: [...downs], big: ["drop", "sub"].includes(e.what), text: words[e.what],
    });
    if (e.at === profile.exchanges - 1 && !e.stop) {
      const card = cards.shift();
      margin += card.points;
      const winner = names[card.points > 0 ? 0 : 1];
      frames.push({
        clock: `End of round ${e.round}`, round: e.round, bell: true, landed: [...landed], downs: [...downs], state: { round: e.round + 1, margin },
        text: `Round ${e.round} to ${winner}${Math.abs(card.points) === 2 ? ", ten-eight" : ""}`,
      });
    }
  });
  frames.push({ clock: "Result", round: event.lastRound, landed: [...landed], downs: [...downs], done: true, big: true, text: fightResult(event) });
  const modelAt = (at) => {
    const now = frames[at];
    if (now.done || now.stop || now.state.round > profile.rounds) return null;
    return boutModel(profile, home, away, now.state);
  };
  const chanceIn = (model, bet) => {
    if (bet.betType === "moneyline") return bet.pick === "draw" ? model.draw : model[bet.pick === event.home ? "home" : "away"];
    if (bet.betType === "method") return model.methods[bet.pick];
    if (bet.betType === "round") return model.rounds[bet.pick];
    if (bet.betType === "total") return bet.pick === "over" ? lastsPast(model, event.total) : 1 - lastsPast(model, event.total);
    return bet.pick === "yes" ? model.distance : 1 - model.distance;
  };
  return {
    kind: "fight",
    frames,
    names,
    finish: FINISH,
    chartLabel: `${names[0]} to win`,
    view(at) {
      const model = modelAt(at);
      if (!model) return { chance: Number(event.winner === event.home), worth: () => null, waiting: !frames[at].done };
      return { chance: model.home, worth: (bet) => ({ win: chanceIn(model, bet), push: 0 }) };
    },
  };
}

/**
 * @param {string | null} [backed] the outright pick to follow, when the player has one
 * @returns {{ kind: string, frames: object[], chartLabel: string, view: (at: number) => { chance: number, worth: (bet: object) => { win: number, push: number } | null } }}
 */
export function liveEvent(catalog, event, backed = null) {
  if (event.eventType === "match") return liveMatch(catalog, event);
  if (event.eventType === "outright") return liveGolf(catalog, event, backed);
  if (event.eventType === "futures") return liveBracket(catalog, event, backed);
  if (event.eventType === "fight") return liveFight(catalog, event);
  return liveGame(catalog, event);
}
