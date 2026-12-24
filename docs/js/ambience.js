/**
 * What each place in the resort sounds like when nobody is playing music.
 *
 * A place is sealed: everything heard in it, echoes included, runs through one
 * fader that shuts when the player leaves, so no place is heard from another.
 * Only a place with water in it may use a bed marked `water`. Filtered noise
 * that slowly swells sounds like surf whatever it is meant to be, so crowds here
 * are made of voices and casinos of machines.
 */
import { seeded } from "./gfx/hash.js";
import { loopData, noiseData } from "./ambience-loops.js";

/**
 * Steady layers. `noise` is [filter, Hz, Q, gain, swells a second, depth of the
 * swell, pan, drift in Hz]; `loops` is [loop, gain, low-pass Hz, speed, pan, high-pass Hz].
 */
export const BEDS = {
  surf: { water: true, noise: [["lowpass", 520, 0.3, 0.25, 0.09, 0.85, -0.35], ["bandpass", 1500, 0.4, 0.09, 0.125, 0.95, 0.4]] },
  lapping: { water: true, noise: [["bandpass", 640, 0.7, 0.13, 0.37, 0.8, 0.2]] },
  jets: { water: true, noise: [["bandpass", 820, 0.5, 0.08, 5.3, 0.3, 0.2]], loops: [["trickle", 0.16, 1500, 0.55, -0.3]] },
  tank: { water: true, noise: [["lowpass", 95, 0.8, 0.5, 0.07, 0.12, 0], ["bandpass", 210, 1.2, 0.14, 0.16, 0.12, -0.2]] },
  trickle: { loops: [["trickle", 0.13, 4200, 1, -0.3], ["trickle", 0.09, 2400, 0.79, 0.4]] },
  murmur: { loops: [["voices0", 0.2, 1700, 1, -0.55], ["voices1", 0.2, 1700, 0.97, 0.5], ["voices2", 0.13, 1000, 0.9, 0.05]] },
  hubbub: { loops: [["voices0", 0.24, 2600, 1.05, -0.7], ["voices1", 0.24, 2600, 1.02, 0.65], ["voices2", 0.22, 2000, 1.08, 0.2], ["voices3", 0.22, 2000, 0.98, -0.2]] },
  whispers: { loops: [["voices3", 0.11, 1300, 0.95, 0.3], ["voices2", 0.07, 900, 0.92, -0.45]] },
  announcer: { loops: [["announcer", 0.15, 2400, 1, 0.1, 480]] },
  machines: { loops: [["machines", 0.15, 3200, 1, -0.4], ["machines", 0.1, 2000, 0.75, 0.5]] },
  cabinets: { loops: [["cabinets", 0.13, 2600, 1, -0.45], ["cabinets", 0.09, 1700, 0.841, 0.5]] },
  fire: { loops: [["fire", 0.2, 5200, 1, -0.25]] },
  insects: { noise: [["bandpass", 4700, 9, 0.05, 19, 0.7, 0.5], ["bandpass", 3900, 9, 0.035, 13, 0.7, -0.5]] },
  wind: { noise: [["bandpass", 390, 8, 0.34, 0.08, 0.12, -0.4, 90], ["bandpass", 640, 11, 0.2, 0.13, 0.12, 0.5, 120]] },
  city: { noise: [["lowpass", 170, 0.6, 0.26, 0.05, 0.1, 0]] },
  traffic: { noise: [["lowpass", 210, 0.7, 0.2, 0.043, 0.12, -0.5], ["lowpass", 280, 0.7, 0.14, 0.071, 0.12, 0.5]] },
  steam: { noise: [["highpass", 4800, 0.5, 0.02, 0.21, 0.12, 0.3]] },
  vent: { noise: [["bandpass", 235, 1.4, 0.15, 0.11, 0.08, 0]] },
  engine: { noise: [["lowpass", 120, 1.2, 0.26, 0.19, 0.1, 0.3]] },
};

/** How a place echoes: [seconds the sound hangs, how much of it is heard]. */
const SPACES = { open: [0.3, 0.1], snug: [0.6, 0.18], room: [1.1, 0.24], hall: [1.8, 0.32], vault: [3.2, 0.42] };

/**
 * The places. `beds` are BEDS with how loud each is, `bass` is a club heard
 * through a wall, `shots` are the odd things that happen, every `gap` seconds
 * or so, and `late` replaces them at night. `level` evens the places out.
 */
export const AIRS = {
  // The casino
  floor: { space: "hall", beds: { murmur: 1, machines: 0.7 }, shots: ["reels", "chips", "chips", "jackpot", "cheer", "glass"], gap: [1.6, 4.5], level: 0.98 },
  south: { space: "hall", beds: { machines: 1, murmur: 0.7 }, shots: ["reels", "reels", "jackpot", "dice", "chips", "cheer"], gap: [1.4, 4], level: 1.1 },
  machines: { space: "hall", beds: { machines: 1.4, murmur: 0.35 }, shots: ["reels", "reels", "reels", "jackpot", "coins"], gap: [1.2, 3.6], level: 1 },
  cards: { space: "room", beds: { whispers: 1.3, machines: 0.2 }, shots: ["chips", "chips", "riffle", "riffle", "glass"], gap: [2.4, 6], level: 1.6 },
  wheel: { space: "room", beds: { whispers: 1.3, machines: 0.2 }, shots: ["ball", "chips", "ball", "cheer", "glass"], gap: [3, 7], level: 1.6 },
  dice: { space: "room", beds: { murmur: 0.9, machines: 0.2 }, shots: ["dice", "cheer", "chips", "dice", "groan"], gap: [2.4, 6], level: 1 },
  salon: { space: "snug", beds: { whispers: 0.9 }, shots: ["chips", "riffle", "ice", "glass"], gap: [3.5, 8], level: 1.9 },
  sports: { space: "hall", beds: { announcer: 1, hubbub: 0.7 }, shots: ["cheer", "groan", "whistle", "glass"], gap: [3.5, 8], level: 1 },
  track: { space: "open", beds: { announcer: 0.9, murmur: 0.7 }, shots: ["hooves", "trumpet", "cheer", "hooves", "bell"], gap: [3.5, 8], level: 1.4 },
  arena: { space: "vault", beds: { hubbub: 1.1 }, shots: ["cheer", "whistle", "gong", "groan"], gap: [4, 9], level: 0.68 },
  trading: { space: "room", beds: { whispers: 0.8, vent: 0.4 }, shots: ["typing", "typing", "phone", "typing", "ticker"], gap: [1.6, 5], level: 2.1 },
  lottery: { space: "room", beds: { whispers: 1, machines: 0.15 }, shots: ["drum", "till", "stamp", "cheer"], gap: [3, 7], level: 1.7 },
  arcade: { space: "room", beds: { cabinets: 1, murmur: 0.3 }, shots: ["blip", "laugh", "blip", "coins"], gap: [2, 5], level: 1.8 },
  cage: { space: "snug", beds: { whispers: 0.6, vent: 0.4 }, shots: ["counter", "stamp", "chips", "counter", "till"], gap: [2.6, 7], level: 2.3 },

  // The hotel
  lobby: { space: "hall", beds: { trickle: 1, whispers: 1 }, shots: ["bell", "lift", "suitcase", "phone"], gap: [4, 10], level: 1.2 },
  suites: { space: "room", beds: { whispers: 0.9, fire: 0.35 }, shots: ["piano", "lift", "glass", "piano"], gap: [4, 10], level: 1.5 },
  lifts: { space: "room", beds: { whispers: 0.9, vent: 0.5 }, shots: ["lift", "lift", "door", "suitcase"], gap: [4, 9], level: 1.6 },
  hall: { space: "snug", beds: { vent: 1 }, shots: ["lift", "door", "ice", "suitcase"], gap: [6, 14], level: 1.6 },
  hush: { space: "snug", beds: { city: 0.8, vent: 0.4 }, shots: ["siren", "door", "lift"], gap: [10, 22], level: 1.3 },
  balcony: { space: "open", beds: { wind: 0.7, city: 1 }, shots: ["horn", "siren", "horn", "laugh"], gap: [4, 10], level: 1.6 },
  spa: { space: "hall", beds: { trickle: 0.8, steam: 1 }, shots: ["drip", "drip", "drip", "bowl"], gap: [1.8, 6], level: 0.98 },
  dining: { space: "room", beds: { murmur: 0.8 }, shots: ["cutlery", "cutlery", "glass", "cork", "pour", "cutlery"], gap: [1.8, 5], level: 1.1 },
  shops: { space: "hall", beds: { murmur: 0.7, trickle: 0.5 }, shots: ["till", "bell", "suitcase", "till"], gap: [4, 10], level: 1.1 },
  expo: { space: "hall", beds: { hubbub: 0.7 }, shots: ["chime", "robot", "phone", "till"], gap: [4, 9], level: 0.9 },
  service: { space: "room", beds: { vent: 1 }, bass: true, shots: ["trolley", "door", "buzz", "drip"], gap: [5, 12], level: 0.83 },

  // Bars, clubs and stages
  bar: { space: "snug", beds: { murmur: 0.9 }, shots: ["glass", "ice", "pour", "cork", "laugh"], gap: [2.6, 7], level: 1 },
  sky: { space: "room", beds: { wind: 0.5, whispers: 1 }, shots: ["glass", "cork", "siren", "ice"], gap: [4, 10], level: 1.5 },
  members: { space: "snug", beds: { fire: 1, whispers: 0.7 }, shots: ["ice", "glass", "cork", "piano"], gap: [5, 11], level: 1.1 },
  crowd: { space: "room", beds: { hubbub: 1 }, shots: ["cheer", "glass", "strum", "cheer"], gap: [4, 10], level: 0.76 },
  velvet: { space: "snug", beds: { whispers: 1 }, bass: true, shots: ["glass", "cork", "riffle", "till"], gap: [4, 10], level: 0.93 },
  backstage: { space: "snug", beds: { whispers: 0.7, vent: 0.6 }, bass: true, shots: ["strum", "glass", "door", "cheer"], gap: [5, 12], level: 0.97 },

  // The water
  beach: { space: "open", beds: { surf: 1 }, shots: ["gull", "splash", "splash", "whistle", "laugh"], late: ["cricket", "splash"], gap: [4, 10], level: 0.76 },
  sundeck: { space: "open", beds: { surf: 0.45, whispers: 0.7 }, shots: ["ice", "splash", "cork", "gull"], late: ["cricket", "ice", "cork"], gap: [4, 10], level: 1.1 },
  cabanas: { space: "open", beds: { lapping: 0.9 }, shots: ["splash", "ice", "cork", "gull"], late: ["cricket", "ice", "cork"], gap: [4, 11], level: 1.2 },
  tubs: { space: "open", beds: { jets: 1, whispers: 0.5 }, shots: ["bubbles", "laugh", "splash", "bubbles"], late: ["bubbles", "cricket", "laugh"], gap: [3, 8], level: 1 },
  party: { space: "open", beds: { surf: 0.4, hubbub: 0.8 }, shots: ["splash", "cheer", "cork", "laugh"], gap: [4, 10], level: 0.81 },
  rave: { space: "open", beds: { hubbub: 1, surf: 0.2 }, shots: ["cheer", "whistle", "laugh", "cheer"], gap: [3, 8], level: 0.73 },
  reef: { space: "vault", beds: { tank: 1 }, shots: ["bubbles", "bubbles", "drip", "deep"], gap: [3, 9], level: 1.3 },
  jungle: { space: "hall", beds: { tank: 0.4, insects: 1 }, shots: ["bubbles", "drip", "bird", "bird"], gap: [2.4, 7], level: 2 },

  // Outdoors and the neighbours
  street: { space: "open", beds: { traffic: 1, whispers: 0.6 }, shots: ["car", "horn", "car", "siren", "laugh", "bus"], late: ["car", "horn", "siren", "bus", "laugh"], gap: [3, 8], level: 1.5 },
  luxor: { space: "open", beds: { traffic: 0.7, wind: 0.4 }, shots: ["car", "tram", "horn", "tram"], gap: [4, 10], level: 1.9 },
  fair: { space: "open", beds: { traffic: 0.6, whispers: 0.8 }, shots: ["hooves", "trumpet", "car", "laugh"], gap: [4, 10], level: 1.9 },
  bridge: { space: "open", beds: { wind: 1, traffic: 0.5 }, shots: ["tram", "horn", "tram", "suitcase"], gap: [4, 10], level: 1.7 },
  court: { space: "hall", beds: { murmur: 0.9 }, shots: ["hooves", "clang", "trumpet", "cheer"], gap: [3.5, 9], level: 1 },
  tomb: { space: "vault", beds: { murmur: 0.6, vent: 0.7 }, shots: ["gong", "lift", "gong", "reels"], gap: [5, 12], level: 1.1 },
  garage: { space: "vault", beds: { engine: 1, vent: 0.4 }, shots: ["tyres", "beep", "horn", "door"], gap: [3.5, 9], level: 2.3 },
  limo: { space: "snug", beds: { engine: 1 }, shots: ["ice", "horn", "cork", "car"], gap: [4, 10], level: 1.7 },
  stable: { space: "room", beds: { insects: 0.25, vent: 0.25 }, shots: ["snort", "hooves", "bird", "snort", "clang"], gap: [2.6, 7], level: 4.4 },
  ring: { space: "open", beds: { whispers: 1, insects: 0.2 }, shots: ["hooves", "snort", "bell", "hooves", "bird"], gap: [3, 8], level: 1.8 },
};

/** Seconds a place takes to be gone once the player has left it. */
export const GONE = 1.1;

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

/** A place between the left (-1) and right (1) speaker, on `to`. */
export function placed(ctx, pan, to) {
  if (!ctx.createStereoPanner) return to;
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  node.connect(to);
  node.echo = to.echo;
  return node;
}

/**
 * The one-off sounds, each played somewhere to the left or right.
 * @param {{ ctx: BaseAudioContext, tone: Function, hiss: Function, rng: () => number }} kit
 */
function shotsFor({ ctx, tone, hiss, rng }) {
  const between = (a, b) => a + rng() * (b - a);
  const pickOf = (list) => list[Math.floor(rng() * list.length)];
  const filtered = (type, freq, q, out) => {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    filter.connect(out);
    filter.echo = out.echo;
    return filter;
  };
  /** Something heard from another room or down the street: the top is gone. */
  const muffled = (freq, out) => filtered("lowpass", freq, 0.7, out);
  /** Several people calling out at once: `from` and `to` are how the pitch bends. */
  const shout = (out, { voices, from, to, dur, vowel, gain }) => {
    const mouths = vowel.map((hz) => filtered("bandpass", hz, 5, out));
    for (let i = 0; i < voices; i++) {
      const f = pickOf([110, 135, 165, 205, 240]) * between(0.9, 1.15);
      const at = between(0, 0.22);
      for (const mouth of mouths) tone(f * from, { at, dur: dur * between(0.6, 1), gain, type: "sawtooth", to: f * to, attack: 0.07, out: mouth, wet: 0.5 });
    }
  };
  const clap = (out, seconds, count, gain) => { for (let i = 0; i < count; i++) hiss({ at: between(0.1, seconds), dur: 0.02, gain: gain * between(0.4, 1), freq: between(900, 1700), q: 1.6, out }); };

  return {
    jackpot: (out) => { for (let i = 0; i < 22; i++) tone(midi([72, 76, 79, 84][i % 4] + (i > 11 ? 2 : 0)), { at: i * 0.08, dur: 0.3, gain: 0.034, type: "triangle", out, wet: 0.9 }); for (let i = 0; i < 16; i++) hiss({ at: 0.4 + i * 0.09, dur: 0.03, gain: 0.03, freq: between(2300, 3400), q: 3, out }); },
    reels: (out) => { for (let i = 0; i < 9; i++) hiss({ at: i * 0.055, dur: 0.02, gain: 0.03, freq: 1500, q: 3, out }); [0.5, 0.72, 0.96].forEach((at) => tone(170, { at, dur: 0.1, gain: 0.07, to: 80, out, wet: 0.3 })); if (rng() < 0.6) [0, 4, 7, 12].forEach((n, i) => tone(midi(72 + n), { at: 1.1 + i * 0.085, dur: 0.24, gain: 0.03, type: "triangle", out, wet: 0.7 })); },
    coins: (out) => { for (let i = 0; i < 14; i++) tone(between(2600, 4300), { at: i * between(0.04, 0.08), dur: 0.07, gain: 0.02, out, wet: 0.3 }); },
    chips: (out) => { for (let i = 0; i < 5; i++) hiss({ at: i * between(0.045, 0.07), dur: 0.03, gain: between(0.05, 0.11), freq: between(2300, 3300), q: 4, out }); },
    riffle: (out) => { for (let i = 0; i < 14; i++) hiss({ at: i * 0.028, dur: 0.028, gain: 0.05, freq: between(2600, 4000), q: 1.4, out }); },
    dice: (out) => { for (let i = 0; i < 7; i++) hiss({ at: i * i * 0.019, dur: 0.025, gain: 0.1 * 0.86 ** i, freq: between(1300, 1900), q: 4, out }); tone(130, { at: 0.02, dur: 0.12, gain: 0.05, to: 80, out }); },
    ball: (out) => { for (let i = 0, t = 0; i < 16; i++) { hiss({ at: t, dur: 0.018, gain: 0.05, freq: 2700, q: 5, out }); t += i < 9 ? 0.05 + i * 0.012 : 0.2 * 0.8 ** (i - 9); } },
    drum: (out) => { for (let i = 0; i < 18; i++) tone(between(700, 1150), { at: i * between(0.05, 0.09), dur: 0.035, gain: 0.035, type: "triangle", out, wet: 0.3 }); },
    counter: (out) => { for (let i = 0; i < 26; i++) hiss({ at: i * 0.034, dur: 0.018, gain: 0.05, freq: 1900, q: 1.5, out }); tone(1760, { at: 1, dur: 0.12, gain: 0.02, out }); },
    stamp: (out) => { tone(140, { dur: 0.09, gain: 0.14, to: 70, out }); hiss({ dur: 0.02, gain: 0.05, freq: 1200, out }); },
    typing: (out) => { const keys = 6 + Math.floor(rng() * 9); for (let i = 0, t = 0; i < keys; i++) { hiss({ at: t, dur: 0.014, gain: between(0.05, 0.1), freq: between(2200, 3400), q: 2.2, out }); t += between(0.06, 0.16); } },
    ticker: (out) => [0, 0.11, 0.22].forEach((at, i) => tone([880, 1046, 1318][i], { at, dur: 0.09, gain: 0.02, type: "square", out: muffled(2400, out) })),
    blip: (out) => { const root = pickOf([60, 64, 67]); [0, 7, 12, 19].forEach((n, i) => tone(midi(root + n), { at: i * 0.06, dur: 0.07, gain: 0.03, type: "square", out: muffled(2600, out), wet: 0.3 })); },
    cheer: (out) => { shout(out, { voices: 6, from: 1.25, to: 1.9, dur: 0.9, vowel: [760, 1250], gain: 0.03 }); clap(out, 1.7, 26, 0.06); },
    groan: (out) => shout(out, { voices: 6, from: 1.35, to: 0.8, dur: 1.1, vowel: [480, 850], gain: 0.034 }),
    laugh: (out) => { const f = between(300, 520); for (let i = 0; i < 5; i++) tone(f * (1 - i * 0.05), { at: i * 0.15, dur: 0.11, gain: 0.024, type: "sawtooth", to: f * 0.8, attack: 0.02, out: muffled(1100, out), wet: 0.5 }); },
    glass: (out) => { const f = between(2100, 3300); [1, 2.32, 4.25].forEach((k, i) => tone(f * k, { dur: 0.5 / (i + 1), gain: 0.03 / (i + 1), out, wet: 0.6 })); },
    cutlery: (out) => { const taps = 1 + Math.floor(rng() * 3); for (let k = 0; k < taps; k++) { const f = between(2900, 4600); const at = k * between(0.12, 0.3); tone(f, { at, dur: 0.16, gain: 0.026, out, wet: 0.4 }); tone(f * 1.52, { at, dur: 0.09, gain: 0.016, out }); hiss({ at, dur: 0.02, gain: 0.05, freq: 1700, q: 2, out }); } },
    pour: (out) => { for (let i = 0; i < 22; i++) { const f = 500 + i * 26; tone(f * between(0.9, 1.2), { at: i * 0.045, dur: 0.05, gain: 0.02, to: f * 1.5, out }); } },
    ice: (out) => { for (let i = 0; i < 4; i++) tone(between(1700, 3100), { at: i * between(0.05, 0.1), dur: 0.09, gain: 0.03, out, wet: 0.4 }); },
    cork: (out) => { tone(420, { dur: 0.07, gain: 0.11, to: 130, out, wet: 0.7 }); hiss({ dur: 0.03, gain: 0.07, freq: 1400, out }); },
    piano: (out) => pickOf([[60, 64, 67, 71, 74], [57, 60, 64, 67, 72], [53, 57, 60, 64, 69]]).forEach((n, i) => tone(midi(n), { at: i * 0.24, dur: 1.5, gain: 0.03, type: "triangle", out: muffled(1500, out), wet: 0.7 })),
    bell: (out) => [1, 2.76, 5.4].forEach((k, i) => tone(1320 * k, { dur: 1.1 / (i + 1), gain: 0.05 / (i * 2 + 1), out, wet: 0.7 })),
    lift: (out) => [84, 79].forEach((n, i) => tone(midi(n), { at: i * 0.22, dur: 0.9, gain: 0.045, out, wet: 0.6 })),
    phone: (out) => { for (let i = 0; i < 2; i++) for (let k = 0; k < 7; k++) tone(k % 2 ? 1180 : 940, { at: i * 0.9 + k * 0.05, dur: 0.05, gain: 0.018, type: "triangle", out, wet: 0.4 }); },
    suitcase: (out) => { for (let i = 0; i < 11; i++) hiss({ at: i * 0.12, dur: 0.05, gain: 0.045 * Math.sin(((i + 1) / 12) * Math.PI), freq: 260, q: 1.6, out }); },
    door: (out) => { hiss({ dur: 0.3, gain: 0.03, freq: 500, to: 260, out }); tone(92, { at: 0.26, dur: 0.18, gain: 0.13, to: 55, out, wet: 0.7 }); },
    trolley: (out) => { for (let i = 0; i < 16; i++) hiss({ at: i * between(0.07, 0.09), dur: 0.04, gain: 0.04, freq: between(900, 2600), q: 3, out }); },
    buzz: (out) => tone(100, { dur: 0.7, gain: 0.03, type: "sawtooth", out: muffled(900, out) }),
    drip: (out) => { const f = between(900, 1500); tone(f, { dur: 0.09, gain: 0.05, to: f * 1.9, out, wet: 1 }); },
    bowl: (out) => [1, 2.7, 4.9].forEach((k, i) => tone(262 * k, { dur: 4 / (i + 1), gain: 0.045 / (i + 1), attack: 0.02, out, wet: 0.9 })),
    siren: (out) => { const far = muffled(1300, out); for (let i = 0; i < 4; i++) tone(620, { at: i * 0.9, dur: 0.95, gain: 0.02, type: "triangle", to: i % 2 ? 620 : 930, attack: 0.2, out: far, wet: 0.7 }); },
    horn: (out) => { const near = muffled(1500, out); const f = between(330, 430); const taps = rng() < 0.5 ? [[0, 0.5]] : [[0, 0.12], [0.2, 0.32]]; for (const [at, dur] of taps) [1, 1.26].forEach((k) => tone(f * k, { at, dur, gain: 0.045, type: "sawtooth", attack: 0.015, out: near, wet: 0.5 })); },
    car: (out) => { const side = rng() < 0.5 ? -1 : 1; const pass = placed(ctx, -0.9 * side, out); pass.pan?.linearRampToValueAtTime(0.9 * side, ctx.currentTime + 2.2); const f = between(62, 88); const hood = muffled(420, pass); [1, 2.01, 3.02].forEach((k, i) => tone(f * k * 1.08, { dur: 2.2, gain: 0.09 / (i + 1), type: "sawtooth", to: f * k * 0.86, attack: 0.9, out: hood })); },
    bus: (out) => { const hood = muffled(300, out); [1, 1.5, 2].forEach((k) => tone(52 * k, { dur: 1.6, gain: 0.07, type: "sawtooth", to: 40 * k, attack: 0.4, out: hood })); hiss({ at: 1.3, dur: 0.35, gain: 0.05, freq: 3200, q: 0.5, out }); },
    tram: (out) => { [1, 1.5, 2.02].forEach((k, i) => tone(220 * k, { dur: 2.6, gain: 0.03 / (i + 1), type: "triangle", to: 330 * k, attack: 1, out, wet: 0.4 })); [79, 84].forEach((n, i) => tone(midi(n), { at: 0.4 + i * 0.28, dur: 0.7, gain: 0.03, out, wet: 0.6 })); },
    tyres: (out) => { const f = between(850, 1250); tone(f, { dur: 0.7, gain: 0.018, type: "sawtooth", to: f * 0.8, attack: 0.12, out: muffled(2200, out), wet: 1 }); },
    beep: (out) => [0, 0.16].forEach((at) => tone(1480, { at, dur: 0.07, gain: 0.03, type: "square", out: muffled(3000, out), wet: 0.9 })),
    till: (out) => { [91, 96].forEach((n, i) => tone(midi(n), { at: i * 0.07, dur: 0.6, gain: 0.03, out, wet: 0.5 })); hiss({ at: 0.03, dur: 0.1, gain: 0.03, freq: 2600, out }); },
    chime: (out) => [76, 72, 79].forEach((n, i) => tone(midi(n), { at: i * 0.34, dur: 1.1, gain: 0.04, out, wet: 0.8 })),
    robot: (out) => { for (let i = 0; i < 6; i++) tone(pickOf([660, 880, 990, 1320]), { at: i * 0.1, dur: 0.07, gain: 0.018, type: "square", out: muffled(2600, out) }); },
    gong: (out) => [1, 1.48, 2.1, 2.9].forEach((k, i) => tone(98 * k, { dur: 3.2 / (i + 1), gain: 0.09 / (i + 1), attack: 0.01, out, wet: 0.9 })),
    whistle: (out) => { for (let i = 0; i < 8; i++) tone(i % 2 ? 2350 : 2500, { at: i * 0.045, dur: 0.05, gain: 0.02, out, wet: 0.5 }); },
    strum: (out) => pickOf([[45, 52, 57, 60, 64], [40, 47, 52, 56, 59]]).forEach((n, i) => tone(midi(n + 12), { at: i * 0.035, dur: 1.4, gain: 0.03, type: "triangle", out, wet: 0.5 })),
    splash: (out) => { hiss({ dur: 0.7, gain: 0.13, freq: 2400, to: 500, q: 0.5, attack: 0.02, out }); for (let i = 0; i < 4; i++) tone(between(700, 1500), { at: 0.3 + i * 0.09, dur: 0.06, gain: 0.018, to: 1900, out, wet: 0.3 }); },
    bubbles: (out) => { const f = between(260, 420); for (let i = 0; i < 9; i++) tone(f * (1 + i * 0.09), { at: i * between(0.06, 0.1), dur: 0.07, gain: 0.04, to: f * (1.7 + i * 0.12), out }); },
    deep: (out) => tone(between(95, 130), { dur: 3, gain: 0.07, to: between(58, 75), attack: 0.9, out, wet: 0.9 }),
    gull: (out) => { const f = between(1250, 1650); for (let i = 0; i < 3; i++) tone(f, { at: i * 0.3, dur: 0.24, gain: 0.022, type: "sawtooth", to: f * 0.62, attack: 0.04, out: muffled(2600, out), wet: 0.5 }); },
    bird: (out) => { for (let i = 0; i < 4; i++) tone(between(2300, 2900), { at: i * 0.14, dur: 0.09, gain: 0.018, to: between(3100, 3700), out, wet: 0.6 }); },
    cricket: (out) => { for (let i = 0; i < 9; i++) tone(4300, { at: i * 0.052 + Math.floor(i / 3) * 0.22, dur: 0.035, gain: 0.012, out }); },
    hooves: (out) => { for (let i = 0; i < 8; i++) tone(between(560, 700), { at: i * 0.19 + (i % 2) * 0.05, dur: 0.05, gain: 0.05, to: 330, type: "triangle", out, wet: 0.4 }); },
    snort: (out) => { for (let i = 0; i < 9; i++) hiss({ at: i * 0.036, dur: 0.05, gain: 0.09 * (1 - i / 11), freq: between(420, 700), q: 1.4, out }); },
    clang: (out) => [1, 1.71, 2.63, 3.9].forEach((k, i) => tone(740 * k, { dur: 0.9 / (i + 1), gain: 0.035 / (i + 1), type: "triangle", out, wet: 0.7 })),
    trumpet: (out) => { const hall = muffled(2100, out); [67, 67, 72, 76].forEach((n, i) => tone(midi(n), { at: [0, 0.16, 0.32, 0.62][i], dur: i === 3 ? 0.8 : 0.17, gain: 0.03, type: "sawtooth", attack: 0.02, out: hall, wet: 0.8 })); },
  };
}

/** Every one-off sound by name, for checks. */
export const SHOT_NAMES = Object.keys(shotsFor({}));

const buffers = new WeakMap();

/** A buffer made once for each audio context. */
function kept(ctx, name, make) {
  if (!buffers.has(ctx)) buffers.set(ctx, new Map());
  const mine = buffers.get(ctx);
  if (!mine.has(name)) mine.set(name, make());
  return mine.get(name);
}

/** Loops written ahead of time and not yet in a buffer, by name. */
const written = new Map();
/** Layers waiting for theirs: [loop, start]. */
let waiting = [];
/** The other thread while it writes, false when it has finished, null before. */
let writer = null;

/** Write every loop away from the page. On a phone they take longer than a picture can wait. */
export function writeAhead() {
  if (writer !== null || !globalThis.Worker) return;
  const finish = () => {
    writer?.terminate?.();
    writer = false;
    // Anything it could not write is written here instead.
    for (const [, start] of waiting.splice(0)) start();
  };
  try { writer = new Worker(new URL("./ambience-worker.js", import.meta.url), { type: "module" }); } catch { writer = false; return; }
  writer.onerror = finish;
  writer.onmessage = ({ data: loop }) => {
    if (!loop) { finish(); return; }
    written.set(loop.name, loop);
    const ready = waiting.filter(([name]) => name === loop.name);
    waiting = waiting.filter(([name]) => name !== loop.name);
    for (const [, start] of ready) start();
  };
}

/** `start` a layer as soon as its loop is written: at once, unless the other thread is still at it. */
function whenWritten(ctx, name, start) {
  if (!written.has(name) && !buffers.get(ctx)?.has(name)) {
    writeAhead();
    if (writer) { waiting.push([name, start]); return; }
  }
  start();
}

function loopBuffer(ctx, name) {
  return kept(ctx, name, () => {
    const { data, rate } = written.get(name) ?? (name === "noise" ? noiseData() : loopData(name));
    written.delete(name);
    const buffer = ctx.createBuffer(1, data.length, rate);
    buffer.getChannelData(0).set(data);
    return buffer;
  });
}

function echoBuffer(ctx, seconds) {
  return kept(ctx, `echo${seconds}`, () => {
    const rand = seeded(1999);
    const buffer = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = (rand() * 2 - 1) * (1 - i / data.length) ** 3.2;
    }
    return buffer;
  });
}

/**
 * Start the sound of a place, fading in.
 * @param {{ ctx: AudioContext, to: AudioNode, tone: Function, hiss: Function, rng: () => number, quiet: () => boolean }} kit
 * @param {string} name a key of AIRS
 * @returns {{ name: string, night: boolean, layers: number, leave: () => void }} `layers` is how many steady sounds are running
 */
export function openPlace(kit, name, night = false) {
  const { ctx, tone, rng } = kit;
  const { space, beds, bass, shots, late, gap, level = 1 } = AIRS[name];
  const between = (a, b) => a + rng() * (b - a);
  const now = ctx.currentTime;
  const place = { name, night, layers: 0, leave };
  const timers = new Set();
  const sources = [];
  let open = true;

  const gate = ctx.createGain();
  gate.gain.setValueAtTime(0, now);
  gate.gain.setTargetAtTime(level, now, 0.45);
  gate.connect(kit.to);
  const [seconds, wetness] = SPACES[space];
  const room = ctx.createConvolver();
  const wet = ctx.createGain();
  room.buffer = echoBuffer(ctx, seconds);
  wet.gain.value = wetness;
  room.connect(wet).connect(gate);
  // One-offs are written as quietly as the game sounds; far-off ones still have to rise above the room.
  const near = ctx.createGain();
  near.gain.value = 1.8;
  near.connect(gate);
  near.echo = room;

  const after = (ms, run) => { const id = setTimeout(() => { timers.delete(id); if (open) run(); }, ms); timers.add(id); };
  const play = (node, ...from) => { node.start(...from); sources.push(node); };
  const swing = (rate, depth, param) => {
    const lfo = ctx.createOscillator();
    const amount = ctx.createGain();
    lfo.frequency.value = rate;
    amount.gain.value = depth;
    lfo.connect(amount).connect(param);
    play(lfo);
  };

  /** A layer that was written late comes up by itself, because the room is already open. */
  const arriving = (amp) => {
    place.layers += 1;
    const at = ctx.currentTime;
    if (at - now < 0.2) return amp;
    const rise = ctx.createGain();
    rise.gain.setValueAtTime(0, at);
    rise.gain.setTargetAtTime(1, at, 0.45);
    amp.connect(rise);
    return rise;
  };

  function steady([type, freq, q, gain, rate, depth, pan, drift], loud) {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    src.buffer = loopBuffer(ctx, "noise");
    src.loop = true;
    // Each layer reads the shared noise from its own spot at its own speed, so two of them never sound like one.
    src.playbackRate.value = between(0.9, 1.1);
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    amp.gain.value = gain * loud;
    swing(rate, gain * depth * loud, amp.gain);
    if (drift) swing(rate * 1.7, drift, filter.frequency);
    src.connect(filter).connect(amp);
    arriving(amp).connect(placed(ctx, pan, gate));
    play(src, 0, rng() * src.buffer.duration);
  }

  function loop([key, gain, dark, speed, pan, light], loud) {
    const src = ctx.createBufferSource();
    const top = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    const send = ctx.createGain();
    src.buffer = loopBuffer(ctx, key);
    src.loop = true;
    src.playbackRate.value = speed;
    top.type = "lowpass";
    top.frequency.value = dark;
    amp.gain.value = gain * loud;
    send.gain.value = 0.6;
    let end = src.connect(top);
    if (light) {
      const low = ctx.createBiquadFilter();
      low.type = "highpass";
      low.frequency.value = light;
      end = end.connect(low);
    }
    end.connect(amp);
    const out = arriving(amp);
    out.connect(placed(ctx, pan, gate));
    out.connect(send).connect(room);
    play(src, 0, rng() * src.buffer.duration);
  }

  let turn = 0;
  for (const [bed, loud] of Object.entries(beds)) {
    for (const spec of BEDS[bed].noise ?? []) whenWritten(ctx, "noise", () => { if (open) steady(spec, loud); });
    // Without another thread the first visit has to write each loop, so they start one after another.
    for (const spec of BEDS[bed].loops ?? []) after(turn++ * 25, () => whenWritten(ctx, spec[0], () => { if (open) loop(spec, loud); }));
  }

  if (bass) {
    let next = now + 0.4;
    let beat = 0;
    const thump = () => {
      for (; next < ctx.currentTime + 1.4; next += 60 / 122, beat += 1) {
        const at = Math.max(0, next - ctx.currentTime);
        tone(62, { at, dur: 0.24, gain: 0.2, to: 41, out: gate });
        if (beat % 2) tone(midi([33, 29, 36, 31][Math.floor(beat / 8) % 4]), { at: at + 0.24, dur: 0.2, gain: 0.12, out: gate });
      }
      after(800, thump);
    };
    thump();
  }

  const sounds = shotsFor(kit);
  const happen = () => {
    const list = place.night && late ? late : shots;
    if (!kit.quiet()) sounds[list[Math.floor(rng() * list.length)]](placed(ctx, between(-0.85, 0.85), near));
    after(between(...gap) * 1000, happen);
  };
  after(between(...gap) * 400, happen);

  function leave() {
    if (!open) return;
    open = false;
    for (const id of timers) clearTimeout(id);
    const end = ctx.currentTime;
    gate.gain.setTargetAtTime(0, end, 0.15);
    gate.gain.setValueAtTime(0, end + GONE);
    for (const node of sources) node.stop(end + GONE);
    setTimeout(() => gate.disconnect(), GONE * 1000 + 300);
  }

  return place;
}
