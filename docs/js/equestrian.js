/**
 * The arena: dressage and show jumping. Who enters, how a test or a round goes,
 * and what the tote pays. Mirrored in mandalay_bay/activities/equestrian.py.
 */
import { secureRandom, secureRandomInt } from "./secure-random.js";
import {
  betChance, capFavourite, crowdStrengths, drawOrder, harville, payoffPer2, settleSlip, shuffle,
} from "./racing-tote.js";

const pick = (list) => list[secureRandomInt(0, list.length - 1)];
const round1 = (v) => Math.round(v * 10) / 10;

function market(model, crowd = model) {
  const index = (picks) => picks.map((n) => n - 1);
  return {
    chance: (betType, picks) => betChance(model, betType, index(picks)),
    price: (betType, picks) => payoffPer2(betType, betChance(crowd, betType, index(picks)), betChance(model, betType, index(picks))),
  };
}

// ── Dressage ──────────────────────────────────────────────────────────────────

const DRESSAGE_RIDERS = [
  ["Isabelle Fontaine", "Éclat du Soir", "dark_brown"],
  ["Klaus von Reiter", "Silbersturm", "grey"],
  ["Sofia Ramirez", "Fuego Dorado", "chestnut"],
  ["Emma Blackwell", "Midnight Sonata", "black"],
  ["Henrik Larsson", "Kronborg Prince", "bay"],
  ["Yuki Tanaka", "Sakura Waltz", "dapple"],
  ["Olivia Hartford", "Royal Minuet", "light_brown"],
  ["Marco Bellini", "Venezia Danza", "tan"],
];

/** Each test asks for seven things. `gait` is what the horse shows while it is judged. */
export const MOVEMENTS = {
  extendedTrot: { name: "Extended trot", gait: "extended" },
  halfPass: { name: "Half-pass", gait: "halfpass" },
  passage: { name: "Passage", gait: "passage" },
  piaffe: { name: "Piaffe", gait: "piaffe" },
  tempi: { name: "Tempi changes", gait: "canter" },
  pirouette: { name: "Canter pirouette", gait: "pirouette" },
  centreline: { name: "Final centreline", gait: "halt" },
  walk: { name: "Extended walk", gait: "walk" },
};

const DRESSAGE_LEVELS = {
  "Grand Prix": ["extendedTrot", "halfPass", "passage", "piaffe", "tempi", "pirouette", "centreline"],
  "Grand Prix Spécial": ["extendedTrot", "walk", "passage", "piaffe", "halfPass", "tempi", "centreline"],
  "Grand Prix Freestyle": ["passage", "halfPass", "pirouette", "extendedTrot", "tempi", "piaffe", "centreline"],
};
const DRESSAGE_ARENAS = ["Mandalay Grand Arena", "Pavilion Dressage Ring", "Indoor Arena A"];
/** Judges sit at these letters around the arena; each gives 0 to 10 in halves. */
export const JUDGES = ["E", "H", "C", "M", "B"];
export const DRESSAGE_BETS = ["win", "place", "show", "exacta", "quinella"];
const FULL_MARKS = 7 * 5 * 20;

/** `ability` is the average test this pair would ride, in percent. */
export const dressageStrength = (ability) => Math.exp((ability - 74) / 4.6);

export function generateDressage() {
  const level = pick(Object.keys(DRESSAGE_LEVELS));
  const entries = shuffle([...DRESSAGE_RIDERS]).slice(0, secureRandomInt(5, 6)).map(([rider, horse, coat], i) => {
    const ability = 69 + secureRandomInt(0, 100) / 10;
    const movements = shuffle([...DRESSAGE_LEVELS[level]]);
    return {
      number: i + 1, rider, horse, spriteId: coat, ability,
      last: Array.from({ length: 3 }, () => round1(ability + (secureRandom() + secureRandom() - 1) * 5)),
      best: movements[0], worst: movements[1],
    };
  });
  capFavourite(entries.map((e) => dressageStrength(e.ability))).forEach((s, i) => { entries[i].strength = s; });
  crowdStrengths(entries.map((e) => e.strength)).forEach((s, i) => { entries[i].crowd = s; });
  return { level, arena: pick(DRESSAGE_ARENAS), movements: DRESSAGE_LEVELS[level], entries, results: null, scores: null };
}

export const dressageMarket = (card) => market(harville(card.entries.map((e) => e.strength)), harville(card.entries.map((e) => e.crowd)));

/** Split a test's total into five judges' marks for each movement, in half points. */
function judgesMarks(card, entry, total) {
  const base = total / 35;
  const marks = card.movements.map((m) => JUDGES.map(() => {
    const flair = m === entry.best ? 1.4 : m === entry.worst ? -1.6 : 0;
    return Math.max(8, Math.min(20, Math.round(base + flair + (secureRandom() - 0.5) * 2.2)));
  }));
  let short = total - marks.flat().reduce((a, b) => a + b, 0);
  while (short !== 0) {
    const row = marks[secureRandomInt(0, 6)];
    const judge = secureRandomInt(0, 4);
    const step = Math.sign(short);
    if (row[judge] + step < 8 || row[judge] + step > 20) continue;
    row[judge] += step;
    short -= step;
  }
  return marks.map((row) => row.map((v) => v / 2));
}

/** Run the class. The order is drawn first, then the judges' sheets that produced it. */
export function simulateDressage(card) {
  const order = drawOrder(card.entries.map((e) => e.strength));
  const totals = card.entries
    .map((e) => Math.round(((e.ability + (secureRandom() + secureRandom() - 1) * 4) / 100) * FULL_MARKS))
    .sort((a, b) => b - a);
  for (let i = 1; i < totals.length; i++) totals[i] = Math.min(totals[i], totals[i - 1] - secureRandomInt(2, 5));
  card.scores = {};
  order.forEach((index, place) => {
    const entry = card.entries[index];
    card.scores[entry.number] = { percent: (totals[place] / FULL_MARKS) * 100, marks: judgesMarks(card, entry, totals[place]) };
  });
  card.results = order.map((index) => card.entries[index].number);
  return card.results;
}

export function settleDressageTicket(slip, results) {
  return settleSlip({ ...slip, picks: slip.picks ?? [slip.entry] }, results);
}

// ── Show jumping ──────────────────────────────────────────────────────────────

const JUMPER_RIDERS = [
  ["Claudia Mercer", "Firefly", "chestnut"],
  ["Jan de Vries", "Dutch Courage", "bay"],
  ["Amara Osei", "Golden Horizon", "tan"],
  ["Lucas Bertrand", "Vent du Nord", "grey"],
  ["Priya Sharma", "Maharaja", "dark_brown"],
  ["Caitlin O'Brien", "Irish Storm", "dapple"],
  ["Tomas Kowalski", "Warsaw Knight", "black"],
  ["Rin Nakamura", "Hayabusa", "light_brown"],
];
const JUMPER_COURSES = ["Mandalay Grand Prix Course", "Pavilion Jumper Ring", "Open Derby Field"];
export const FENCE_COUNT = 12;
export const JUMP_OFF_FENCES = [0, 2, 4, 7, 9, 11];
export const JUMPER_BETS = ["win", "place", "show", "clear", "exacta"];

/** Clocks run in ticks of a twentieth of a second. */
const TICK = 20;
const ROUND = { allowed: 72 * TICK, spread: 60 };
const JUMP_OFF = { spread: 50, care: 0.015 };
const REFUSAL = { share: 0.15, delay: 6 * TICK };
const timeFaults = (ticks) => Math.max(0, Math.ceil((ticks - ROUND.allowed) / TICK));

export function generateJumper() {
  const entries = shuffle([...JUMPER_RIDERS]).slice(0, secureRandomInt(5, 6)).map(([rider, horse, coat], i) => {
    const clearRate = 0.885 + secureRandomInt(0, 80) / 1000;
    const pace = secureRandomInt(66 * TICK, 70 * TICK);
    const jumpOffPace = secureRandomInt(36 * TICK, 41 * TICK);
    const last = Array.from({ length: 5 }, () => 4 * Array.from({ length: FENCE_COUNT }, secureRandom).filter((r) => r > clearRate).length);
    return { number: i + 1, rider, horse, spriteId: coat, clearRate, pace, jumpOffPace, last };
  });
  return { course: pick(JUMPER_COURSES), fenceCount: FENCE_COUNT, timeAllowed: ROUND.allowed / TICK, entries, results: null };
}

/** Chances of each tick of a time that is the sum of two even rolls either side of `centre`. */
function* clock(centre, spread) {
  const ways = (spread + 1) ** 2;
  for (let d = -spread; d <= spread; d++) yield [centre + d, (spread + 1 - Math.abs(d)) / ways];
}

/** One number that sorts rounds: clears by their jump-off, then faults, then the clock. */
const clearKey = (faults, ticks) => faults * 2000 + ticks;
const faultKey = (faults, ticks) => 1e6 + faults * 1e4 + ticks;

function binomial(n, p) {
  const out = [];
  let c = 1;
  for (let k = 0; k <= n; k++) {
    out.push(c * p ** k * (1 - p) ** (n - k));
    c = (c * (n - k)) / (k + 1);
  }
  return out;
}

/** Every way an entry's day can go, as [key, chance], plus its chance of a clear first round. */
function outcomes(entry) {
  const keys = new Map();
  const add = (key, p) => keys.set(key, (keys.get(key) ?? 0) + p);
  let clear = 0;
  binomial(FENCE_COUNT, 1 - entry.clearRate).forEach((pDown, down) => {
    const clean = (1 - REFUSAL.share) ** down;
    for (const [refused, p] of [[0, pDown * clean], [1, pDown * (1 - clean)]]) {
      if (p < 1e-12) continue;
      for (const [ticks, pt] of clock(entry.pace + refused * REFUSAL.delay, ROUND.spread)) {
        const faults = down * 4 + timeFaults(ticks);
        if (faults === 0) clear += p * pt;
        else add(faultKey(faults, ticks), p * pt);
      }
    }
  });
  binomial(JUMP_OFF_FENCES.length, 1 - entry.clearRate + JUMP_OFF.care).forEach((pDown, down) => {
    for (const [ticks, pt] of clock(entry.jumpOffPace, JUMP_OFF.spread)) add(clearKey(down * 4, ticks), clear * pDown * pt);
  });
  return { keys, clear };
}

/**
 * Exact chances for a jumping card. Entries go round independently, so walk every
 * possible result from best to worst, keeping the chance that each rival is still
 * behind it. A dead heat goes to the earlier number.
 */
export function jumperModel(card) {
  const n = card.entries.length;
  const runs = card.entries.map(outcomes);
  const events = runs.flatMap((run, i) => [...run.keys].map(([key, p]) => [key * 8 + i, p, i])).sort((a, b) => a[0] - b[0]);
  const behind = new Array(n).fill(1);
  const zero = () => new Array(n).fill(0);
  const win = zero(); const place = zero(); const show = zero();
  const pair = Array.from({ length: n }, zero);
  for (const [, p, i] of events) {
    const chance = [1, 0, 0];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const ahead = 1 - behind[j];
      chance[2] = chance[2] * behind[j] + chance[1] * ahead;
      chance[1] = chance[1] * behind[j] + chance[0] * ahead;
      chance[0] *= behind[j];
      let others = p * ahead;
      for (let k = 0; k < n; k++) if (k !== i && k !== j) others *= behind[k];
      pair[j][i] += others;
    }
    win[i] += p * chance[0];
    place[i] += p * (chance[0] + chance[1]);
    show[i] += p * (chance[0] + chance[1] + chance[2]);
    behind[i] -= p;
  }
  return { win, place, show, clear: runs.map((r) => r.clear), exacta: (a, b) => (a === b ? 0 : pair[a][b]) };
}

export const jumperMarket = (card) => market(jumperModel(card));

const rollClock = (centre, spread) => centre + secureRandomInt(0, spread) + secureRandomInt(0, spread) - spread;

function rideRound(entry) {
  const rails = [];
  let refusal = null;
  for (let f = 0; f < FENCE_COUNT; f++) {
    if (secureRandom() < entry.clearRate) continue;
    if (secureRandom() < REFUSAL.share && refusal == null) refusal = f;
    else rails.push(f);
  }
  const ticks = rollClock(entry.pace + (refusal == null ? 0 : REFUSAL.delay), ROUND.spread);
  const over = timeFaults(ticks);
  const faults = 4 * (rails.length + (refusal == null ? 0 : 1)) + over;
  return { entryNumber: entry.number, faults, rails, refusal, timeFaults: over, ticks, timeSeconds: ticks / TICK, jumpOff: null };
}

function rideJumpOff(entry) {
  const rails = JUMP_OFF_FENCES.filter(() => secureRandom() >= entry.clearRate - JUMP_OFF.care);
  const ticks = rollClock(entry.jumpOffPace, JUMP_OFF.spread);
  return { faults: rails.length * 4, rails, ticks, timeSeconds: ticks / TICK };
}

/** Ride the class. Two or more clear rounds go to a jump-off against the clock. */
export function simulateJumper(card) {
  const rounds = card.entries.map(rideRound);
  const clears = rounds.filter((r) => r.faults === 0);
  if (clears.length > 1) for (const r of clears) r.jumpOff = rideJumpOff(card.entries[r.entryNumber - 1]);
  const key = (r) => {
    if (r.faults) return faultKey(r.faults, r.ticks);
    return r.jumpOff ? clearKey(r.jumpOff.faults, r.jumpOff.ticks) : 0;
  };
  card.results = rounds.sort((a, b) => key(a) - key(b) || a.entryNumber - b.entryNumber);
  return card.results;
}

export function settleJumperTicket(slip, results) {
  const ticket = { ...slip, picks: slip.picks ?? [slip.entry] };
  const order = results.map((r) => r.entryNumber);
  if (slip.betType !== "clear") return settleSlip(ticket, order);
  const round = results.find((r) => r.entryNumber === ticket.picks[0]);
  return { ...settleSlip(ticket, order, round?.faults === 0), reason: `Clear round ${ticket.picks[0]}, ${round ? `${round.faults} faults` : "did not start"}` };
}
