/**
 * How a horse is put together and how it moves, as plain numbers.
 *
 * Side-on coordinates in metres: x runs towards the nose, y up, the ground is 0,
 * and the origin is under the middle of the back. `poseHorse` returns joint
 * angles measured from the standing horse; the 3D model turns its bones by them
 * and the 2D drawing bends its outline by them, so both move alike.
 */

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

/** Joints of the standing horse. */
export const REST = {
  trunk: [0, 1.25],
  neck1: [0.5, 1.38], neck2: [0.79, 1.65], head: [1.07, 1.91], muzzle: [1.46, 1.49],
  scapula: [0.42, 1.48], elbow: [0.42, 0.99], knee: [0.445, 0.54], foreFetlock: [0.43, 0.2], foreToe: [0.52, 0.02],
  hip: [-0.5, 1.26], stifle: [-0.35, 0.98], hock: [-0.67, 0.59], hindFetlock: [-0.635, 0.2], hindToe: [-0.545, 0.02],
  dock: [-0.76, 1.42],
};

export const LEGS = ["LF", "RF", "LH", "RH"];

const angleOf = ([ax, ay], [bx, by]) => Math.atan2(by - ay, bx - ax);
const lengthOf = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);
const limb = (...names) => names.slice(1).map((name, i) => ({ length: lengthOf(REST[names[i]], REST[name]), angle: angleOf(REST[names[i]], REST[name]) }));

const [UPPER_ARM, FOREARM, FORE_CANNON, FORE_PASTERN] = limb("scapula", "elbow", "knee", "foreFetlock", "foreToe");
const [FEMUR, GASKIN, HIND_CANNON, HIND_PASTERN] = limb("hip", "stifle", "hock", "hindFetlock", "hindToe");
const [NECK1, NECK2, HEAD] = limb("neck1", "neck2", "head", "muzzle");

/**
 * `at` is when each foot lands, as a share of the stride; `duty` how long it stays
 * down; `reach` how far it swings either side of the joint; `lift` how high the
 * hoof is carried. Head carriage is neck1, neck2 and head in degrees from level.
 */
export const GAITS = {
  stand: { at: { LH: 0, LF: 0, RH: 0, RF: 0 }, duty: 1, reach: 0, lift: 0, stride: 0, period: 4, carriage: [46, 46, -47] },
  graze: { at: { LH: 0, LF: 0, RH: 0, RF: 0 }, duty: 1, reach: 0, lift: 0, stride: 0, period: 6, carriage: [-22, -50, -72] },
  walk: { at: { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 }, duty: 0.62, reach: 0.27, lift: 0.1, stride: 1.75, period: 1.15, bob: 0.015, nod: 3, carriage: [38, 38, -46] },
  trot: { at: { LH: 0, RF: 0, RH: 0.5, LF: 0.5 }, duty: 0.44, reach: 0.34, lift: 0.22, stride: 2.8, period: 0.74, bob: 0.035, carriage: [50, 44, -62], beats: 2 },
  extended: { at: { LH: 0, RF: 0, RH: 0.5, LF: 0.5 }, duty: 0.36, reach: 0.5, lift: 0.26, stride: 4.2, period: 0.72, bob: 0.05, carriage: [50, 42, -64], beats: 2, toeFlick: 1 },
  halfpass: { at: { LH: 0, RF: 0, RH: 0.5, LF: 0.5 }, duty: 0.44, reach: 0.3, lift: 0.26, stride: 2.6, period: 0.8, bob: 0.04, carriage: [58, 44, -76], beats: 2 },
  passage: { at: { LH: 0, RF: 0, RH: 0.5, LF: 0.5 }, duty: 0.42, reach: 0.17, lift: 0.34, stride: 1.5, period: 1.02, bob: 0.06, carriage: [64, 46, -82], beats: 2 },
  piaffe: { at: { LH: 0, RF: 0, RH: 0.5, LF: 0.5 }, duty: 0.5, reach: 0.03, lift: 0.26, stride: 0.05, period: 1, bob: 0.03, sit: 5, carriage: [68, 46, -86], beats: 2 },
  canter: { at: { LH: 0, RH: 0.27, LF: 0.29, RF: 0.54 }, duty: 0.36, reach: 0.42, lift: 0.28, stride: 3.3, period: 0.62, bob: 0.05, rock: 5, nod: 5, carriage: [50, 42, -62] },
  pirouette: { at: { LH: 0, RH: 0.3, LF: 0.33, RF: 0.58 }, duty: 0.42, reach: 0.14, lift: 0.3, stride: 0.2, period: 0.74, bob: 0.05, rock: 6, sit: 6, carriage: [66, 46, -84] },
  gallop: { at: { LH: 0, RH: 0.12, LF: 0.33, RF: 0.47 }, duty: 0.22, reach: 0.62, lift: 0.4, stride: 6.3, period: 0.43, bob: 0.05, rock: 4.5, nod: 8, drop: 0.09, carriage: [27, 24, -36] },
};

const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const frac = (v) => v - Math.floor(v);

/** Follow a list of [time, value] marks with eased steps between them. */
function track(marks, t) {
  for (let i = 1; i < marks.length; i++) {
    if (t <= marks[i][0]) return mix(marks[i - 1][1], marks[i][1], smooth((t - marks[i - 1][0]) / (marks[i][0] - marks[i - 1][0])));
  }
  return marks.at(-1)[1];
}

/** Where a hoof is and how its pastern leans, `u` into its own stride. */
function hoofAt(gait, u, hind) {
  const { duty, reach, lift } = gait;
  if (duty >= 1) return { x: 0, y: 0, lean: 0 };
  const load = Math.min(1, reach * 2.4) * 22;
  if (u < duty) {
    const s = u / duty;
    return { x: reach * (1 - 2 * s), y: 0, lean: track([[0, 4], [0.45, load], [0.8, 4], [1, -34]], s) };
  }
  const w = (u - duty) / (1 - duty);
  const forward = track([[0, -1], [0.18, -1.08], [0.82, 1.12], [1, 1]], w);
  const height = track(hind ? [[0, 0], [0.4, 1], [0.8, 0.45], [1, 0]] : [[0, 0], [0.42, 1], [0.78, 0.5], [1, 0]], w);
  const fold = Math.min(1, lift * 3.2);
  return { x: reach * forward, y: lift * height * (hind ? 0.72 : 1), lean: track([[0, -34], [0.35, -34 - 88 * fold], [0.75, gait.toeFlick ? 26 : -14], [1, 4]], w) };
}

/** Bend two bones so their far end sits on a target. `side` is which way the joint points. */
function reachFor([ax, ay], [tx, ty], l1, l2, side) {
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.002, Math.hypot(tx - ax, ty - ay)));
  const line = Math.atan2(ty - ay, tx - ax);
  const a = line + side * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const joint = [ax + l1 * Math.cos(a), ay + l1 * Math.sin(a)];
  const b = Math.atan2(ay + d * Math.sin(line) - joint[1], ax + d * Math.cos(line) - joint[0]);
  return [a, b];
}

const along = ([x, y], length, angle) => [x + length * Math.cos(angle), y + length * Math.sin(angle)];

/** Jumping: `t` runs from the last stride (0) through take-off to landing (1). */
function jumpShape(t) {
  return {
    pitch: track([[0, 0], [0.2, 15], [0.42, 13], [0.6, 0], [0.8, -13], [1, 0]], t),
    foreTuck: track([[0, 0], [0.16, 0.4], [0.32, 1], [0.6, 0.85], [0.78, 0.05], [1, 0]], t),
    hindTuck: track([[0, 0], [0.24, -0.5], [0.4, 0.2], [0.62, 1], [0.8, 0.8], [1, 0]], t),
    neck: track([[0, 0], [0.2, 10], [0.5, -20], [0.75, -8], [1, 0]], t),
  };
}

/**
 * Joint angles for one instant.
 * @param {string} name gait
 * @param {number} phase strides since the start; only the fraction matters
 * @param {{ lead?: "R"|"L", jump?: number|null, look?: number }} [options]
 * @returns angles in radians away from REST, trunk height, and side-on joint positions
 */
export function poseHorse(name, phase = 0, { lead = "R", jump = null, look = 0 } = {}) {
  const gait = GAITS[name] ?? GAITS.stand;
  const t = frac(phase);
  const { bob = 0, rock = 0, nod = 0, sit = 0, drop = 0, beats = 1 } = gait;
  const air = jump == null ? null : jumpShape(jump);
  const breath = gait.duty >= 1 ? Math.sin(phase * TAU * 2) * 0.004 : 0;
  const pitch = (sit * 0.6 - rock * Math.cos((t - 0.32) * TAU) + (air?.pitch ?? 0)) * DEG;
  const height = -drop - sit * 0.004 + breath + bob * Math.sin((t * beats - (beats === 2 ? 0.02 : 0.52)) * TAU);
  const c = Math.cos(pitch);
  const s = Math.sin(pitch);
  const body = ([x, y]) => [x * c - (y - REST.trunk[1]) * s, REST.trunk[1] + height + x * s + (y - REST.trunk[1]) * c];

  const pose = { trunk: pitch, height, legs: {}, points: {} };
  const swap = lead === "L" ? { LF: "RF", RF: "LF", LH: "RH", RH: "LH" } : null;
  for (const leg of LEGS) {
    const hind = leg.endsWith("H");
    const u = frac(t - gait.at[swap ? swap[leg] : leg]);
    let hoof = hoofAt(gait, u, hind);
    const tuck = air ? (hind ? air.hindTuck : air.foreTuck) : 0;
    if (air) hoof = hind
      ? { x: tuck < 0 ? tuck * 0.9 : -0.12 * tuck, y: Math.max(0, tuck) * 0.5, lean: -Math.max(0, tuck) * 95 + Math.min(0, tuck) * 50 }
      : { x: 0.16 * tuck + (jump > 0.7 ? 0.35 * track([[0.7, 0], [0.85, 1], [1, 0]], jump) : 0), y: tuck * 0.62, lean: -tuck * 120 };
    const ride = air ? Math.sin(pitch) * (hind ? REST.hip[0] : REST.elbow[0]) : 0;
    pose.legs[leg] = hind ? hindLeg(body, hoof, ride) : foreLeg(body, hoof, ride);
    pose.points[leg] = pose.legs[leg].points;
  }

  const carry = gait.carriage;
  const dip = nod * Math.sin((t - 0.2) * TAU);
  const neckLift = (air?.neck ?? 0) + look;
  const idle = gait.duty >= 1 ? Math.sin(phase * TAU) * 1.6 : 0;
  const a1 = (carry[0] - dip + neckLift + idle) * DEG;
  const a2 = (carry[1] - dip * 0.8 + neckLift * 0.9 + idle) * DEG;
  const a3 = (carry[2] - dip * 0.2 + neckLift * 0.5 + idle * 1.5) * DEG;
  pose.neck1 = a1 - NECK1.angle;
  pose.neck2 = a2 - NECK2.angle;
  pose.head = a3 - HEAD.angle;
  const base = body(REST.neck1);
  const mid = along(base, NECK1.length, a1);
  const poll = along(mid, NECK2.length, a2);
  Object.assign(pose.points, { withers: body([0.4, 1.6]), croup: body([-0.42, 1.57]), dock: body(REST.dock), neck1: base, neck2: mid, head: poll, muzzle: along(poll, HEAD.length, a3) });
  // The tail lifts and streams the faster the ground goes by.
  const flow = Math.min(1, gait.stride / Math.max(0.3, gait.period) / 12);
  pose.tail = (flow * 62 + (air ? 22 : 0) + Math.sin(phase * TAU) * (3 + flow * 5)) * DEG;
  return pose;
}

function foreLeg(body, hoof, ride) {
  const swing = hoof.x * 0.62;
  const upper = UPPER_ARM.angle + swing;
  const elbow = along(body(REST.scapula), UPPER_ARM.length, upper);
  const lean = FORE_PASTERN.angle + hoof.lean * DEG;
  const toe = [REST.foreToe[0] + hoof.x, REST.foreToe[1] + hoof.y + ride];
  const fetlock = [toe[0] - FORE_PASTERN.length * Math.cos(lean), toe[1] - FORE_PASTERN.length * Math.sin(lean)];
  const [a, b] = reachFor(elbow, fetlock, FOREARM.length, FORE_CANNON.length, 1);
  const knee = along(elbow, FOREARM.length, a);
  const joint = along(knee, FORE_CANNON.length, b);
  return {
    upper: upper - UPPER_ARM.angle, middle: a - FOREARM.angle, cannon: b - FORE_CANNON.angle, pastern: lean - FORE_PASTERN.angle,
    points: [elbow, knee, joint, along(joint, FORE_PASTERN.length, lean)],
  };
}

function hindLeg(body, hoof, ride) {
  const femur = FEMUR.angle + hoof.x * (hoof.x > 0 ? 0.75 : 0.5) + hoof.y * 0.5;
  const stifle = along(body(REST.hip), FEMUR.length, femur);
  const lean = HIND_PASTERN.angle + hoof.lean * DEG;
  const toe = [REST.hindToe[0] + hoof.x * 1.08, REST.hindToe[1] + hoof.y + ride];
  const fetlock = [toe[0] - HIND_PASTERN.length * Math.cos(lean), toe[1] - HIND_PASTERN.length * Math.sin(lean)];
  const [a, b] = reachFor(stifle, fetlock, GASKIN.length, HIND_CANNON.length, -1);
  const hock = along(stifle, GASKIN.length, a);
  const joint = along(hock, HIND_CANNON.length, b);
  return {
    upper: femur - FEMUR.angle, middle: a - GASKIN.angle, cannon: b - HIND_CANNON.angle, pastern: lean - HIND_PASTERN.angle,
    points: [stifle, hock, joint, along(joint, HIND_PASTERN.length, lean)],
  };
}

/** Which feet are on the ground, for tests and hoof dust. */
export function feetDown(name, phase, lead = "R") {
  const gait = GAITS[name];
  const swap = lead === "L" ? { LF: "RF", RF: "LF", LH: "RH", RH: "LH" } : null;
  return LEGS.filter((leg) => frac(phase - gait.at[swap ? swap[leg] : leg]) < gait.duty);
}

/** Coats: body, belly and flank, lower legs, mane and tail, muzzle, hoof. */
export const COATS = {
  black: { body: 0x2b2527, light: 0x3b3233, points: 0x171315, hair: 0x100d10, muzzle: 0x1a1517, hoof: 0x2c2826, socks: 0, blaze: "star" },
  tan: { body: 0xc99a5b, light: 0xe0bd84, points: 0x3a2418, hair: 0x21150f, muzzle: 0x4a3227, hoof: 0x3a322c, socks: 0, blaze: "none" },
  grey: { body: 0xbfbbb6, light: 0xdcd8d2, points: 0x8d8988, hair: 0xe9e5dd, muzzle: 0x6b6463, hoof: 0x55504c, socks: 0, blaze: "none" },
  chestnut: { body: 0x8c4726, light: 0xb0704a, points: 0x783c20, hair: 0xa2622f, muzzle: 0x7a5040, hoof: 0x8a7458, socks: 0.9, blaze: "blaze" },
  light_brown: { body: 0x8a5a36, light: 0xab7a4e, points: 0x5c3820, hair: 0x4b2d1a, muzzle: 0x573a29, hoof: 0x4c4038, socks: 0, blaze: "stripe" },
  dark_brown: { body: 0x4a2c1d, light: 0x67402a, points: 0x20130e, hair: 0x140d0b, muzzle: 0x6d4a35, hoof: 0x2f2925, socks: 0, blaze: "star" },
  bay: { body: 0x6b3820, light: 0x8d5535, points: 0x1c1210, hair: 0x120c0b, muzzle: 0x2f1d17, hoof: 0x332c28, socks: 0.55, blaze: "stripe" },
  dapple: { body: 0x7f7d80, light: 0xb0adae, points: 0x3c3a3e, hair: 0xc9c5c0, muzzle: 0x353236, hoof: 0x3b3735, socks: 0, blaze: "none", dapple: 1 },
};

/** Seats, side-on: hip, knee, stirrup, shoulder, elbow, hand, head. They ride with the horse's back. */
export const SEATS = {
  race: { hip: [0.1, 1.9], knee: [0.5, 1.62], foot: [0.2, 1.4], shoulder: [0.5, 2.06], elbow: [0.62, 1.82], hand: [0.84, 1.72], head: [0.7, 2.15] },
  dressage: { hip: [0.08, 1.7], knee: [0.38, 1.4], foot: [0.2, 1.02], shoulder: [0.06, 2.2], elbow: [0.1, 1.92], hand: [0.4, 1.8], head: [0.1, 2.42] },
  jump: { hip: [0, 1.86], knee: [0.38, 1.5], foot: [0.2, 1.1], shoulder: [0.42, 2.12], elbow: [0.52, 1.86], hand: [0.74, 1.76], head: [0.56, 2.3] },
};
