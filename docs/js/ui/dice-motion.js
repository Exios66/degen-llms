/**
 * A throw of two dice whose faces have already been decided. The throw is a real
 * rigid-body tumble, recorded; the pips are then laid on the cubes so that the
 * decided faces are the ones that finish on top.
 *
 * One unit is the edge of a die. x runs across the table, y up, z towards the
 * shooter; the far wall stands at z = ARENA.wall.
 */
import { seeded } from "../gfx/hash.js";

export const ARENA = { wall: -4.6, side: 8.5, camera: { eye: [0, 9.6, 8.4], look: [0, -0.1, -1.65], fov: 22.5 } };

/** Where each value sits on a die, 1 to 6: opposite faces add up to seven. */
export const FACES = { 1: [0, 1, 0], 2: [0, 0, 1], 3: [1, 0, 0], 4: [-1, 0, 0], 5: [0, 0, -1], 6: [0, -1, 0] };

const GRAVITY = 46;
const STEP = 1 / 240;
const RECORD = 4;
const LONGEST = 3.2;
const CORNERS = [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].flatMap((y) => [-0.5, 0.5].map((z) => [x, y, z])));
const PLANES = [
  { n: [0, 1, 0], d: 0, bounce: 0.36, grip: 0.42 },
  { n: [0, 0, 1], d: ARENA.wall, bounce: 0.52, grip: 0.3 },
  { n: [1, 0, 0], d: -ARENA.side, bounce: 0.4, grip: 0.3 },
  { n: [-1, 0, 0], d: -ARENA.side, bounce: 0.4, grip: 0.3 },
];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (q) => { const l = Math.hypot(...q) || 1; return q.map((v) => v / l); };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
  aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz,
];

/** Turn a vector by a quaternion [x, y, z, w]. */
export function turn([x, y, z, w], v) {
  const t = cross([x, y, z], v).map((c) => c * 2);
  return plus(plus(v, t, w), cross([x, y, z], t));
}

/** The shortest turn that carries one axis onto another. */
function carry(from, to) {
  const d = dot(from, to);
  if (d < -0.999) return [...(Math.abs(from[0]) > 0.5 ? [0, 0, 1] : [1, 0, 0]), 0];
  return unit([...cross(from, to), 1 + d]);
}

function blend(a, b, t) {
  const s = dot4(a, b) < 0 ? -1 : 1;
  return unit(a.map((v, i) => v * (1 - t) + b[i] * s * t));
}
const dot4 = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

/** Which way of a die points up most, as [axis, how squarely]. */
function topSide(q) {
  return Object.values(FACES).map((axis) => [axis, turn(q, axis)[1]]).reduce((best, side) => (side[1] > best[1] ? side : best));
}

function throwDie(rng, lane) {
  return {
    p: [lane * 0.95 + 1.6 + rng() * 0.5, 2.1 + rng() * 0.7, 6.4 + rng() * 0.6],
    q: unit([rng() - 0.5, rng() - 0.5, rng() - 0.5, rng() - 0.5]),
    v: [-1.6 - rng() * 1.6 + lane * 0.7, 2.4 + rng() * 1.6, -15.5 - rng() * 2.5],
    w: [-10 - rng() * 9, (rng() - 0.5) * 12, (rng() - 0.5) * 14],
  };
}

/** Push a die out of a surface at each corner that has gone through it. Returns the hardest knock. */
function collide(die, plane) {
  let knock = 0;
  let deepest = 0;
  for (const corner of CORNERS) {
    const arm = turn(die.q, corner);
    const depth = plane.d - dot(plus(die.p, arm), plane.n);
    if (depth <= 0) continue;
    deepest = Math.max(deepest, depth);
    const speed = plus(die.v, cross(die.w, arm));
    const into = dot(speed, plane.n);
    if (into >= 0) continue;
    const lever = cross(arm, plane.n);
    const push = (-(1 + (into < -2 ? plane.bounce : 0)) * into) / (1 + 6 * dot(lever, lever));
    const slide = plus(speed, plane.n, -into);
    const rate = Math.hypot(...slide);
    let impulse = plane.n.map((c) => c * push);
    if (rate > 1e-4) {
      const along = slide.map((c) => c / rate);
      const side = cross(arm, along);
      impulse = plus(impulse, along, -Math.min(plane.grip * push, rate / (1 + 6 * dot(side, side))));
    }
    die.v = plus(die.v, impulse);
    die.w = plus(die.w, cross(arm, impulse), 6);
    knock = Math.max(knock, push);
  }
  if (deepest) die.p = plus(die.p, plane.n, deepest * 0.5);
  return knock;
}

/** Keep the dice out of each other, near enough, by treating them as balls. */
function part([a, b]) {
  const gap = plus(b.p, a.p, -1);
  const far = Math.hypot(...gap);
  if (far >= 1.32 || far < 1e-6) return;
  const n = gap.map((c) => c / far);
  const closing = dot(plus(b.v, a.v, -1), n);
  a.p = plus(a.p, n, (far - 1.32) / 2);
  b.p = plus(b.p, n, (1.32 - far) / 2);
  if (closing >= 0) return;
  a.v = plus(a.v, n, closing * 0.7);
  b.v = plus(b.v, n, -closing * 0.7);
}

function tumble(seed) {
  const rng = seeded(seed);
  const dice = [throwDie(rng, -1), throwDie(rng, 1)];
  const frames = [];
  const marks = [];
  let quiet = 0;
  let lastKnock = -1;
  for (let step = 0; step * STEP < LONGEST; step += 1) {
    if (step % RECORD === 0) frames.push(dice.map(({ p, q }) => ({ p, q })));
    for (const die of dice) {
      die.v = [die.v[0], die.v[1] - GRAVITY * STEP, die.v[2]];
      die.p = plus(die.p, die.v, STEP);
      const spin = times([...die.w, 0], die.q);
      die.q = unit(die.q.map((c, i) => c + spin[i] * STEP * 0.5));
      die.w = die.w.map((c) => c * 0.9985);
      for (const plane of PLANES) {
        const knock = collide(die, plane);
        if (knock > 2.6 && step * STEP - lastKnock > 0.09) {
          lastKnock = step * STEP;
          marks.push({ t: lastKnock, sound: marks.length ? "chip" : "dice" });
        }
      }
    }
    part(dice);
    const calm = dice.every(({ v, w, q }) => Math.hypot(...v) < 0.45 && Math.hypot(...w) < 0.9 && topSide(q)[1] > 0.995);
    quiet = calm ? quiet + 1 : 0;
    if (quiet > 16) break;
  }
  const [a, b] = dice;
  // In plain sight, and clear of the point marker, which lies in the far left corner on a phone.
  const good = quiet > 16 && Math.hypot(...plus(b.p, a.p, -1)) > 1.35
    && dice.every(({ p }) => Math.abs(p[0]) < 4.4 && p[2] > -3.4 && p[2] < 1.1 && (p[0] > -0.9 || p[2] > -1.8));
  return good ? { frames, marks } : null;
}

/** @returns {{ seconds: number, marks: { t: number, sound: string }[], at: (t: number) => { dice: { p: number[], q: number[] }[] } }} */
export function planThrow(values, seed) {
  let run = null;
  for (let tries = 0; !run && tries < 60; tries += 1) run = tumble(seed + tries * 7919);
  if (!run) return { seconds: 0, marks: [], at: () => restingDice(values) };
  const { frames, marks } = run;
  const last = frames.at(-1);
  const flat = last.map(({ p, q }) => ({ p: [p[0], 0.5, p[2]], q: unit(times(carry(turn(q, topSide(q)[0]), [0, 1, 0]), q)) }));
  const relabel = last.map(({ q }, i) => carry(FACES[values[i]], topSide(q)[0]));
  const rate = 1 / (STEP * RECORD);
  const seconds = (frames.length - 1) / rate;
  const at = (time) => {
    const f = Math.min(frames.length - 1, Math.max(0, time * rate));
    const i = Math.min(frames.length - 2, Math.floor(f));
    const settle = Math.max(0, 1 - (seconds - Math.min(time, seconds)) / 0.12);
    return {
      dice: [0, 1].map((d) => {
        const from = frames[i][d];
        const to = frames[i + 1][d];
        const p = plus(from.p, plus(to.p, from.p, -1), f - i);
        return {
          p: plus(p, plus(flat[d].p, p, -1), settle),
          q: times(blend(blend(from.q, to.q, f - i), flat[d].q, settle), relabel[d]),
        };
      }),
    };
  };
  return { seconds, marks, at };
}

/** Two dice lying on the felt before anyone has thrown them. */
export function restingDice(values) {
  return {
    dice: values.map((value, i) => ({
      p: [i ? 0.95 : -0.95, 0.5, i ? -0.55 : -0.2],
      q: times(unit([0, i ? -0.22 : 0.3, 0, 1]), carry(FACES[value], [0, 1, 0])),
    })),
  };
}

/** Pip positions on a face, from -1 to 1. */
export const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, 1], [-1, 1], [1, -1]],
  5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]],
  6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]],
};

/** Two directions lying in a face, to place its pips by. */
export function faceAxes(normal) {
  const u = Math.abs(normal[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0];
  return [u, cross(normal, u)];
}
