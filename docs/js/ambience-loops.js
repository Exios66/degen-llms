/**
 * The loops behind the resort's rooms, written sample by sample the first time
 * a room needs one: people talking, slot machines, arcade cabinets, a fountain
 * and a fire. No recordings. Every loop joins its own beginning.
 */
import { seeded } from "./gfx/hash.js";

const RATE = 16000;

/** Where the mouth rings for each vowel, in Hz. */
const VOWELS = [[700, 1200, 2500], [530, 1850, 2500], [300, 2200, 2900], [500, 900, 2400], [320, 850, 2250], [600, 1100, 2400]];
const RING = [[90, 1], [120, 0.6], [180, 0.3]];

function syllable(out, start, length, hz, vowel, gain, rand) {
  const parts = vowel.map((f, k) => {
    const r = Math.exp((-Math.PI * RING[k][0]) / RATE);
    const turn = (2 * Math.PI * f) / RATE;
    return { b1: 2 * r * Math.cos(turn), b2: -r * r, a: (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * turn) + r * r) * RING[k][1], y1: 0, y2: 0 };
  });
  const breath = rand() < 0.4 ? 0.7 : 0.1;
  let phase = rand();
  let soft = 0;
  for (let i = 0; i < length + 320; i++) {
    const t = i / length;
    let x = 0;
    if (t < 1) {
      phase += (hz * (1.04 - 0.09 * t)) / RATE;
      if (phase >= 1) phase -= 1;
      soft += 0.35 * (phase * 2 - 1 - soft);
      x = (soft + (rand() * 2 - 1) * (t < 0.22 ? breath : 0.05)) * Math.sqrt(Math.sin(Math.PI * t));
    }
    let sum = 0;
    for (const p of parts) {
      const y = p.a * x + p.b1 * p.y1 + p.b2 * p.y2;
      p.y2 = p.y1;
      p.y1 = y;
      sum += y;
    }
    out[(start + i) % out.length] += sum * gain;
  }
}

/** One person talking for the length of the loop, in phrases with pauses. */
function talk(out, rand, { pitch, pace = 1, rests = 1 }) {
  let at = rand() * out.length;
  const end = at + out.length - RATE * 0.4;
  while (at < end) {
    const phrase = 4 + Math.floor(rand() * 11);
    const mood = pitch * (0.88 + rand() * 0.3);
    const loud = 0.45 + rand() * 0.55;
    for (let k = 0; k < phrase && at < end; k++) {
      const length = Math.round(((0.1 + rand() * 0.13) / pace) * RATE);
      syllable(out, Math.floor(at), length, mood * (1.12 - (0.28 * k) / phrase) * (0.95 + rand() * 0.1), VOWELS[Math.floor(rand() * VOWELS.length)], loud * (0.6 + rand() * 0.4), rand);
      at += length * (rand() < 0.2 ? 1.5 : 0.95);
    }
    at += RATE * rests * (0.25 + rand() * 1.3);
  }
}

/** A struck note that dies away: a sine and its third harmonic, or a square for a cabinet. */
function note(out, start, hz, seconds, gain, square = false) {
  const length = Math.round(seconds * RATE);
  const step = (2 * Math.PI * hz) / RATE;
  const fall = Math.exp(-5 / length);
  let level = gain;
  for (let i = 0; i < length; i++) {
    const s = Math.sin(i * step);
    out[(start + i) % out.length] += (square ? (s > 0 ? 0.6 : -0.6) : s + 0.25 * Math.sin(3 * i * step)) * level * Math.min(1, i / 40);
    level *= fall;
  }
}

const hz = (n) => 440 * 2 ** ((n - 69) / 12);

/** Little tunes at odd moments all over the loop. */
function tunes(out, rand, { count, patterns, roots, step, ring, square }) {
  for (let k = 0; k < count; k++) {
    let at = Math.floor(((k + rand()) / count) * out.length);
    const pattern = patterns[Math.floor(rand() * patterns.length)];
    const root = roots[Math.floor(rand() * roots.length)];
    const gain = 0.25 + rand() ** 2 * 0.75;
    const pace = step * (0.8 + rand() * 0.6) * RATE;
    for (const n of pattern) {
      note(out, Math.floor(at), hz(root + n), ring, gain, square);
      at += pace;
    }
  }
}

const crowd = (seed, pitches) => (out) => { const rand = seeded(seed); for (const pitch of pitches) talk(out, rand, { pitch }); };

/** Each loop: how long it is, and how it is written. */
const LOOPS = {
  voices0: [9.1, crowd(11, [108, 196, 122, 215])],
  voices1: [10.7, crowd(23, [98, 182, 135, 204])],
  voices2: [12.3, crowd(37, [116, 172, 128, 225])],
  voices3: [8.3, crowd(41, [104, 190, 142])],
  announcer: [11, (out) => talk(out, seeded(53), { pitch: 142, pace: 1.5, rests: 0.3 })],
  // Casinos tune their machines to C, so that hundreds at once still sound sweet.
  machines: [15, (out) => tunes(out, seeded(61), { count: 34, patterns: [[0, 4, 7, 12], [12, 7, 4, 0], [0, 7, 12, 16, 19], [0, 4, 0, 4, 0, 4], [19, 16, 12, 7, 4, 0], [12, 12, 12]], roots: [60, 72, 72, 84], step: 0.09, ring: 0.32 })],
  cabinets: [13, (out) => tunes(out, seeded(71), { count: 22, patterns: [[0, 3, 7, 12, 7, 3], [0, 0, 12, 0, 10, 7], [12, 11, 10, 9, 8, 7, 6], [0, 5, 9, 12, 17]], roots: [52, 57, 64, 69], step: 0.1, ring: 0.12, square: true })],
  trickle: [6.5, (out) => {
    const rand = seeded(83);
    for (let k = 0; k < 430; k++) {
      const start = Math.floor(rand() * out.length);
      const f = 480 + rand() ** 2 * 2300;
      const length = Math.round((0.012 + rand() * 0.035) * RATE);
      const gain = 0.15 + rand() ** 3;
      let phase = 0;
      for (let i = 0; i < length; i++) {
        phase += (2 * Math.PI * f * (1 + (0.5 * i) / length)) / RATE;
        out[(start + i) % out.length] += Math.sin(phase) * gain * (1 - i / length) ** 2 * Math.min(1, i / 12);
      }
    }
  }],
  fire: [9.7, (out) => {
    const rand = seeded(97);
    let low = 0;
    for (let i = 0; i < out.length; i++) { low += 0.02 * (rand() * 2 - 1 - low); out[i] = low * 0.35 * Math.min(1, i / 800, (out.length - i) / 800); }
    for (let k = 0; k < 150; k++) {
      const start = Math.floor(rand() * out.length);
      const length = Math.round((0.002 + rand() * 0.008) * RATE);
      const gain = 0.08 + rand() ** 5;
      for (let i = 0; i < length; i++) out[(start + i) % out.length] += (rand() * 2 - 1) * gain * (1 - i / length) ** 2;
    }
  }],
};

export const LOOP_NAMES = Object.keys(LOOPS);

/**
 * The noise under the surf, the wind, the traffic and the engines. Two seconds of
 * it going round has a rhythm that the ear finds; thirteen does not.
 * @returns {{ data: Float32Array, rate: number }}
 */
export function noiseData() {
  const rate = 44100;
  const rand = seeded(1301);
  const data = new Float32Array(rate * 13);
  for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  return { data, rate };
}

/**
 * Write a loop. All of them come out equally loud, so a bed's gain means the same for each.
 * @param {string} name a key of LOOPS
 * @returns {{ data: Float32Array, rate: number }}
 */
export function loopData(name) {
  const [seconds, write] = LOOPS[name];
  const data = new Float32Array(Math.round(seconds * RATE));
  write(data);
  let power = 0;
  for (const x of data) power += x * x;
  const even = 0.1 / Math.sqrt(power / data.length);
  for (let i = 0; i < data.length; i++) data[i] *= even;
  return { data, rate: RATE };
}
