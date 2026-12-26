/**
 * How a race is run. The tote draws the finishing order first; this works out a
 * believable trip for every horse that ends in exactly that order: who sets the
 * pace, who sits behind, who comes late and by how much it is won.
 *
 * Distances are metres along the inside rail, times are seconds.
 */
import { seeded } from "./gfx/hash.js";

/** The oval: two straights joined by half circles. The race runs backstretch, turn, stretch. */
export const TRACK = { half: 105, radius: 58, width: 20, finishX: 45, startX: 90 };
const BACK = TRACK.startX + TRACK.half;
const TURN = Math.PI * TRACK.radius;
export const RACE_LENGTH = BACK + TURN + TRACK.half + TRACK.finishX;
/** Where the turn and the home straight begin. */
export const TURN_AT = BACK;
export const STRETCH_AT = BACK + TURN;

/** Ground position and heading `s` metres after the gate, `out` metres off the rail. */
export function trackPoint(s, out) {
  const r = TRACK.radius + out;
  if (s < BACK) return { x: TRACK.startX - s, z: -r, heading: Math.PI };
  if (s < STRETCH_AT) {
    const a = (s - BACK) / TRACK.radius;
    return { x: -TRACK.half - Math.sin(a) * r, z: -Math.cos(a) * r, heading: Math.PI + a };
  }
  const along = s - STRETCH_AT;
  if (along < TRACK.half * 2) return { x: -TRACK.half + along, z: r, heading: Math.PI * 2 };
  const a = (along - TRACK.half * 2) / TRACK.radius;
  return { x: TRACK.half + Math.sin(a) * r, z: Math.cos(a) * r, heading: Math.PI * 2 + a };
}

const CRUISE = 17.2;
const BODY = 2.45;
const STEP = 0.1;
const GAP_NAMES = [[0.12, "a nose"], [0.35, "a head"], [0.75, "a neck"], [1.4, "half a length"], [2.2, "three-quarters of a length"]];

export function marginText(metres) {
  const hit = GAP_NAMES.find(([limit]) => metres < limit);
  if (hit) return hit[1];
  const lengths = Math.max(1, Math.round(metres / BODY));
  return lengths === 1 ? "a length" : `${lengths} lengths`;
}

/** Smooth curve through [u, value] marks that never overshoots them. */
function curve(marks) {
  const n = marks.length;
  const slope = marks.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const a = (marks[i][1] - marks[i - 1][1]) / (marks[i][0] - marks[i - 1][0]);
    const b = (marks[i + 1][1] - marks[i][1]) / (marks[i + 1][0] - marks[i][0]);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (u) => {
    if (u <= marks[0][0]) return marks[0][1];
    if (u >= marks[n - 1][0]) return marks[n - 1][1];
    let i = 1;
    while (marks[i][0] < u) i += 1;
    const [x0, y0] = marks[i - 1];
    const [x1, y1] = marks[i];
    const h = x1 - x0;
    const t = (u - x0) / h;
    return y0 * (1 + 2 * t) * (1 - t) ** 2 + slope[i - 1] * h * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + slope[i] * h * t * t * (t - 1);
  };
}

/** Distance covered by the pace itself: a quick break, then a steady gallop. */
const paceDistance = (t) => (t <= 0 ? 0 : t < 2.4 ? (CRUISE * t * t) / 4.8 : CRUISE * (t - 1.2));
const paceTime = (s) => (s < CRUISE * 1.2 ? Math.sqrt((s * 4.8) / CRUISE) : s / CRUISE + 1.2);

/**
 * @param {{ horses: { number: number, name: string, style: string }[], order: number[], seed: string }} race
 *   `order` is the finishing order by number.
 */
export function buildRacePlan({ horses, order, seed }) {
  const rand = seeded(`${seed}:${order.join("-")}`);
  const place = horses.map((h) => order.indexOf(h.number));
  const gaps = [0];
  for (let p = 1; p < horses.length; p++) {
    const roll = rand();
    const gap = p === 1
      ? roll < 0.3 ? 0.06 + rand() * 0.24 : roll < 0.7 ? 0.4 + rand() * 2 : 2.4 + rand() * 4.5
      : 0.3 + rand() * (p > horses.length - 3 ? 5 : 3);
    gaps.push(gaps[p - 1] + gap);
  }
  // Most days somebody else has it won with a furlong to go.
  const rivals = horses.map((_, i) => i).filter((i) => place[i] > 0 && place[i] < 4);
  const spoiler = rand() < 0.25 ? -1 : rivals.sort((a, b) => (horses[a].style === "front" ? -1 : 0) - (horses[b].style === "front" ? -1 : 0) || rand() - 0.5)[0];
  const base = { front: 0.3, stalker: 4.2, closer: 10.5 };
  const trips = horses.map((horse, i) => {
    const sit = (base[horse.style] ?? 5) + rand() * 3;
    const end = gaps[place[i]];
    const stretch = i === spoiler ? 0.2 : place[i] === 0 ? (spoiler < 0 ? 0.4 : 1.6) + rand() * 2.6 : (sit + end) / 2 + rand() * 1.5 + 1;
    return curve([[0, 0], [0.05, rand() * 1.2], [0.2, sit * 0.75 + rand()], [0.42, sit], [0.62, sit * 0.85 + rand() * 1.5], [0.8, sit * 0.35 + stretch * 0.65], [0.9, stretch], [1, end]]);
  });

  const winTime = paceTime(RACE_LENGTH);
  const duration = winTime + 7;
  const steps = Math.ceil(duration / STEP) + 1;
  const distance = horses.map((_, i) => Array.from({ length: steps }, (_, k) => {
    const s = paceDistance(k * STEP);
    return s - trips[i](s / RACE_LENGTH);
  }));
  const lanes = runLanes(horses, distance, steps);
  const read = (row, t) => {
    const k = Math.min(steps - 2, Math.max(0, t / STEP));
    const i = Math.floor(k);
    return row[i] + (row[i + 1] - row[i]) * (k - i);
  };
  const at = (t) => horses.map((_, i) => {
    const s = t <= 0 ? 0 : read(distance[i], t);
    return { s, lane: read(lanes[i], t), speed: t <= 0 ? 0 : (read(distance[i], t + 0.05) - read(distance[i], Math.max(0, t - 0.05))) / 0.1 };
  });
  const standings = (t) => {
    if (t >= winTime) {
      const s = at(t);
      const done = (i) => gaps[place[i]] <= paceDistance(t) - RACE_LENGTH;
      return horses.map((h, i) => ({ h, i })).sort((a, b) => (done(b.i) - done(a.i)) || (done(a.i) ? place[a.i] - place[b.i] : s[b.i].s - s[a.i].s)).map((e) => e.h.number);
    }
    const s = at(t);
    return horses.map((h, i) => [h.number, s[i].s]).sort((a, b) => b[1] - a[1]).map(([n]) => n);
  };
  const finishTimes = horses.map((_, i) => paceTime(RACE_LENGTH + gaps[place[i]]));
  const margin = gaps[1];
  const plan = { duration, winTime, finishTimes, margin, photo: margin < 0.4, at, standings };
  plan.calls = raceCall(horses, order, plan, rand);
  return plan;
}

/** Lateral positions: everyone wants the rail, nobody runs through anybody. */
function runLanes(horses, distance, steps) {
  const n = horses.length;
  const lane = horses.map((_, i) => 1.1 + i * 1.45);
  const out = horses.map(() => new Float64Array(steps));
  const room = 1.2;
  for (let k = 0; k < steps; k++) {
    const free = k > 14;
    const ranks = [...lane.keys()].sort((a, b) => distance[b][k] - distance[a][k]);
    for (const i of ranks) {
      let want = free ? 1.1 : lane[i];
      const ahead = [];
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const lead = distance[j][k] - distance[i][k];
        const later = distance[j][Math.min(steps - 1, k + 15)] - distance[i][Math.min(steps - 1, k + 15)];
        if (Math.min(Math.abs(lead), Math.abs(later)) < 3.4 || lead * later < 0) if (lead > 0 || lane[j] < lane[i]) ahead.push(lane[j]);
      }
      // Take the first gap off the rail that no neighbour is in.
      ahead.sort((a, b) => a - b);
      for (const l of ahead) if (Math.abs(l - want) < room) want = l + room;
      const move = Math.max(-0.09, Math.min(0.16, want - lane[i]));
      lane[i] += move;
    }
    for (let pass = 0; pass < 6; pass++) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      if (Math.abs(distance[i][k] - distance[j][k]) > 2.9) continue;
      const gap = lane[i] - lane[j];
      if (Math.abs(gap) >= 1.05) continue;
      const push = (1.05 - Math.abs(gap)) / 2 + 0.001;
      const side = gap >= 0 ? 1 : -1;
      lane[i] += push * side;
      lane[j] -= push * side;
      const low = Math.min(lane[i], lane[j]);
      if (low < 1) { lane[i] += 1 - low; lane[j] += 1 - low; }
    }
    lane.forEach((l, i) => { out[i][k] = l; });
  }
  return out.map((row) => row.map((_, k) => {
    let sum = 0; let count = 0;
    for (let d = -5; d <= 5; d++) if (k + d >= 0 && k + d < steps) { sum += row[k + d]; count += 1; }
    return sum / count;
  }));
}

/** The race call: a line for each part of the race, from what actually happens in it. */
function raceCall(horses, order, plan, rand) {
  const name = (number) => horses.find((h) => h.number === number).name;
  const say = (...lines) => lines[Math.floor(rand() * lines.length)];
  const calls = [];
  const add = (s, make) => { const t = paceTime(s); calls.push({ t, text: make(plan.standings(t).map(name)) }); };
  calls.push({ t: 0.05, text: "And they're off!" });
  add(60, ([a, b]) => say(`${a} shows early speed, ${b} goes with it`, `${a} is quickest away from ${b}`));
  add(135, ([a, b, c]) => say(`${a} leads up the backstretch, ${b} second, ${c} third`, `Up the backstretch it's ${a}, then ${b} and ${c}`));
  add(TURN_AT + 20, (r) => say(`Into the turn, ${r[0]} from ${r[1]}. ${r.at(-1)} is last with plenty to do`, `They swing into the turn with ${r[0]} in front and ${r.at(-1)} out the back`));
  add(TURN_AT + 110, ([a, , c, d]) => say(`${a} still leads around the bend, ${c} starts to move`, `Around the bend, ${a} by a small margin. ${d} is looking for room`));
  add(STRETCH_AT + 5, ([a, b]) => say(`Into the stretch! ${a} leads, ${b} is right there`, `Top of the stretch and ${a} kicks for home, ${b} chases`));
  add(STRETCH_AT + 70, ([a]) => {
    const winner = name(order[0]);
    return a === winner ? `${winner} has found another gear, the rest are at full stretch` : say(`${a} in front, but here comes ${winner}!`, `${winner} is flying at ${a} now!`);
  });
  add(RACE_LENGTH - 26, ([a, b]) => (plan.margin < 0.8 ? `${a} and ${b}, nothing between them!` : `${name(order[0])} draws clear of ${name(order[1])}`));
  calls.push({
    t: plan.winTime + 0.1,
    text: plan.photo ? "Too close to call. The judges want the photograph" : `${name(order[0])} wins it by ${marginText(plan.margin)} from ${name(order[1])}`,
  });
  return calls;
}
