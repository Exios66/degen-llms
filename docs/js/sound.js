/**
 * Every sound in the resort, synthesised with Web Audio: table and machine
 * effects, room ambience and a small generative lounge band. Nothing is
 * downloaded. The context opens on the first key press or tap.
 */
import { seeded } from "./gfx/hash.js";
import { getSetting, onSettingChange } from "./settings.js";

const rng = seeded(20031999);
let ctx = null;
let bus = null;
let noise = null;
/** What is playing now, and what a room asked for (which may be before sound is allowed). */
const scene = { name: null, air: null, stopBand: null, stopAir: null };
let wanted = null;
/** Set by the resort walk: whether the room is lit by the night, so gulls sleep and crickets do not. */
let night = false;
/** True between the first gesture and the audio clock starting, so that gesture is heard too. */
let waking = false;

const between = (a, b) => a + rng() * (b - a);
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

function open() {
  if (ctx) return true;
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Context) return false;
  try { ctx = new Context(); } catch { return false; }
  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 6;
  master.connect(limiter).connect(ctx.destination);
  bus = { master };
  for (const name of ["music", "sfx", "ambience"]) {
    bus[name] = ctx.createGain();
    bus[name].connect(master);
  }
  bus.room = ctx.createConvolver();
  bus.room.buffer = impulse(1.7);
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  bus.room.connect(wet);
  wet.connect(master);
  // One-shots are written as quietly as the game sounds; far-off ones still have to rise above the room.
  bus.shots = ctx.createGain();
  bus.shots.gain.value = 1.8;
  bus.shots.connect(bus.ambience);
  // Echoes follow the volume of whatever made them.
  bus.echo = {};
  for (const name of ["music", "sfx", "ambience"]) {
    bus.echo[name] = ctx.createGain();
    bus.echo[name].connect(bus.room);
    bus[name].echo = bus.echo[name];
  }
  bus.shots.echo = bus.echo.ambience;
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = rng() * 2 - 1;
  setVolumes(0);
  return true;
}

function impulse(seconds) {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (rng() * 2 - 1) * (1 - i / data.length) ** 3.2;
  }
  return buffer;
}

function setVolumes(glide = 0.12) {
  if (!ctx) return;
  const set = (node, value) => node.gain.setTargetAtTime(value, ctx.currentTime, glide || 0.001);
  set(bus.master, getSetting("muted") ? 0 : getSetting("master"));
  const levels = { music: getSetting("music") * 0.5, sfx: getSetting("sfx"), ambience: getSetting("ambience") * 0.6 };
  for (const [name, level] of Object.entries(levels)) { set(bus[name], level); set(bus.echo[name], level); }
}

/** Pitched voice with a quick attack and exponential tail. */
function tone(freq, { at = 0, dur = 0.2, gain = 0.2, type = "sine", to = null, attack = 0.004, out = bus.sfx, wet = 0 } = {}) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(out);
  if (wet) { const send = ctx.createGain(); send.gain.value = wet; amp.connect(send).connect(out.echo ?? bus.echo.sfx); }
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Filtered noise: slides, shuffles, breath, rattle. */
function hiss({ at = 0, dur = 0.1, gain = 0.2, freq = 2000, to = null, q = 1, type = "bandpass", attack = 0.003, out = bus.sfx } = {}) {
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(amp).connect(out);
  src.start(t, rng() * 1.5);
  src.stop(t + dur + 0.02);
}

function clack(at = 0, gain = 0.2, pitch = 1) {
  const f = between(2300, 3000) * pitch;
  hiss({ at, dur: 0.03, gain, freq: f, q: 3 });
  tone(f * 1.15, { at, dur: 0.05, gain: gain * 0.5, type: "triangle" });
  tone(f * 0.42, { at, dur: 0.04, gain: gain * 0.4 });
}

function bell(note, at = 0, gain = 0.12, dur = 0.9) {
  const f = midi(note);
  tone(f, { at, dur, gain, wet: 0.5 });
  tone(f * 2.76, { at, dur: dur * 0.5, gain: gain * 0.35 });
  tone(f * 5.4, { at, dur: dur * 0.2, gain: gain * 0.18 });
}

const run = (notes, step, gain, dur) => notes.forEach((n, i) => bell(n, i * step, gain, dur));

const EFFECTS = {
  hover: () => tone(1500, { dur: 0.03, gain: 0.018, type: "triangle" }),
  click: () => { tone(620, { dur: 0.06, gain: 0.07, type: "triangle", to: 860 }); hiss({ dur: 0.02, gain: 0.04, freq: 3500 }); },
  back: () => tone(700, { dur: 0.08, gain: 0.07, type: "triangle", to: 430 }),
  error: () => { tone(210, { dur: 0.14, gain: 0.12, type: "triangle" }); tone(175, { at: 0.09, dur: 0.18, gain: 0.12, type: "triangle" }); },
  door: () => { hiss({ dur: 0.4, gain: 0.08, freq: 350, to: 1100, q: 0.6, attack: 0.1 }); tone(120, { at: 0.28, dur: 0.16, gain: 0.12 }); },
  step: () => hiss({ dur: 0.05, gain: 0.035, freq: between(480, 760), q: 1.4 }),
  lens: () => { tone(1250, { dur: 0.05, gain: 0.05, type: "triangle", to: 1700 }); hiss({ at: 0.03, dur: 0.16, gain: 0.035, freq: 900, to: 2600, q: 1.6 }); },
  shutter: () => { hiss({ dur: 0.028, gain: 0.3, freq: 2900, q: 1.1 }); tone(210, { dur: 0.04, gain: 0.14, type: "triangle" }); hiss({ at: 0.085, dur: 0.045, gain: 0.24, freq: 1900, q: 0.9 }); tone(150, { at: 0.085, dur: 0.05, gain: 0.12, type: "triangle" }); },
  chip: () => clack(0, 0.2),
  chips: () => { for (let i = 0; i < 6; i++) clack(i * 0.05 + rng() * 0.02, between(0.08, 0.18), between(0.9, 1.15)); },
  deal: () => hiss({ dur: 0.11, gain: 0.17, freq: 1500, to: 4200, q: 0.8, attack: 0.02 }),
  flip: () => { hiss({ dur: 0.05, gain: 0.16, freq: 3800, q: 0.9 }); hiss({ at: 0.06, dur: 0.05, gain: 0.12, freq: 1300 }); },
  shuffle: () => { for (let i = 0; i < 22; i++) hiss({ at: i * 0.026, dur: 0.03, gain: 0.05 + 0.05 * Math.sin((i / 22) * Math.PI), freq: between(2400, 4200), q: 1.4 }); },
  reelStart: () => { hiss({ dur: 0.35, gain: 0.09, freq: 260, to: 1300, q: 1.2 }); tone(90, { dur: 0.2, gain: 0.16, to: 160 }); },
  reelStop: () => { tone(150, { dur: 0.13, gain: 0.3, to: 62 }); hiss({ dur: 0.04, gain: 0.14, freq: 1700 }); },
  tease: () => { for (let i = 0; i < 14; i++) tone(midi(67 + i), { at: i * 0.075, dur: 0.1, gain: 0.05, type: "triangle" }); },
  ballDrop: () => { for (let i = 0, t = 0; i < 9; i++) { clack(t, 0.2 * 0.84 ** i, 1.2); t += 0.17 * 0.86 ** i; } },
  dice: () => { for (let i = 0; i < 7; i++) clack(0.05 + i * i * 0.017 + rng() * 0.02, 0.25 * 0.86 ** i, between(0.5, 0.7)); },
  scratch: () => hiss({ dur: 0.08, gain: 0.08, freq: between(2600, 5200), q: 0.7 }),
  tick: () => tone(1900, { dur: 0.02, gain: 0.05, type: "square" }),
  gallop: () => [0, 0.09, 0.2].forEach((at) => tone(95, { at, dur: 0.06, gain: 0.14, to: 60 })),
  gate: () => { bell(88, 0, 0.14, 1.2); hiss({ at: 0.04, dur: 0.18, gain: 0.2, freq: 900 }); },
  register: () => { bell(91, 0, 0.12, 0.5); bell(96, 0.07, 0.12, 0.9); hiss({ at: 0.02, dur: 0.12, gain: 0.1, freq: 2600 }); },
  phone: () => run([76, 79, 84], 0.08, 0.07, 0.3),
  unlock: () => run([72, 76, 79, 84, 88], 0.09, 0.12, 1.1),
  push: () => run([67, 67], 0.14, 0.07, 0.3),
  lose: () => { tone(midi(55), { dur: 0.35, gain: 0.09, type: "triangle", to: midi(50), wet: 0.3 }); },
  win: () => run([72, 76, 79], 0.085, 0.13, 0.6),
  bigWin: () => { run([67, 72, 76, 79, 84, 88], 0.09, 0.14, 1.1); EFFECTS.chips(); },
  jackpot: () => {
    for (let bar = 0; bar < 4; bar++) run([72, 76, 79, 84, 79, 84, 88, 91].map((n) => n + (bar % 2) * 2), 0.075, 0.11, 0.8);
    for (let i = 0; i < 60; i++) clack(i * 0.045 + rng() * 0.03, between(0.05, 0.14), between(0.8, 1.3));
    [48, 55, 60, 64].forEach((n) => tone(midi(n), { dur: 2.6, gain: 0.07, type: "sawtooth", wet: 0.4 }));
  },
};

/** Play a named effect. Silent until the player has interacted with the page. */
export function sfx(name) {
  if (!ctx || (ctx.state !== "running" && !waking) || getSetting("muted")) return;
  EFFECTS[name]?.();
}

/** One footfall: a body thump and a scuff, as `[thump Hz, thump gain, scuff Hz, scuff gain, scuff seconds]`. */
const STEPS = {
  carpet: [82, 0.05, 340, 0.05, 0.07], stone: [165, 0.045, 1750, 0.05, 0.035], wood: [124, 0.1, 620, 0.04, 0.05],
  sand: [70, 0.02, 2700, 0.055, 0.13], wet: [120, 0.04, 1050, 0.07, 0.08], grit: [96, 0.05, 2300, 0.045, 0.06],
  ice: [210, 0.03, 4300, 0.06, 0.05], glass: [310, 0.04, 2600, 0.035, 0.03],
};
let foot = 1;

/** A step on a surface named in STEPS, left foot then right, never quite the same twice. */
export function footstep(surface, running = false) {
  if (!ctx || ctx.state !== "running" || getSetting("muted")) return;
  const [thump, thumpGain, scuff, scuffGain, dur] = STEPS[surface] ?? STEPS.carpet;
  const force = between(0.75, 1.15) * (running ? 1.35 : 1);
  const pitch = between(0.88, 1.12);
  foot = -foot;
  const out = placed(foot * 0.14, bus.sfx);
  tone(thump * pitch, { dur: 0.07, gain: thumpGain * force, to: thump * pitch * 0.62, out });
  hiss({ at: between(0, 0.008), dur, gain: scuffGain * force, freq: scuff * between(0.85, 1.2), q: 0.8, out });
}

/** A place between the left (-1) and right (1) speaker, on one of the buses. */
function placed(pan, to) {
  if (!ctx.createStereoPanner) return to;
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  node.connect(to);
  node.echo = to.echo;
  return node;
}

/** Continuous roll for a wheel or a stampede. Returns a stop function. */
export function roll({ freq = 520, gain = 0.09, rate = 7 } = {}) {
  if (!ctx || ctx.state !== "running") return () => {};
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 2.2;
  amp.gain.value = 0.0001;
  amp.gain.setTargetAtTime(gain, ctx.currentTime, 0.2);
  lfo.frequency.value = rate;
  depth.gain.value = gain * 0.45;
  lfo.connect(depth).connect(amp.gain);
  src.connect(filter).connect(amp).connect(bus.sfx);
  src.start();
  lfo.start();
  let live = true;
  return () => {
    if (!live) return;
    live = false;
    amp.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.18);
    src.stop(ctx.currentTime + 0.9);
    lfo.stop(ctx.currentTime + 0.9);
  };
}

/* ── Rooms ──────────────────────────────────────────────────────────────── */

const LOUNGE = [[50, [60, 65, 69, 72]], [55, [59, 65, 69, 74]], [48, [59, 64, 67, 74]], [57, [60, 64, 67, 71]]];
const SUNSET = [[53, [60, 64, 67, 69]], [52, [59, 62, 67, 71]], [50, [60, 65, 69, 72]], [55, [59, 62, 65, 69]]];
const CLUB = [[45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [48, [55, 60, 64, 67]], [43, [55, 59, 62, 67]]];

/** The band: chords, tempo and feel. `air` is what the place sounds like when no room says otherwise. */
const SCENES = {
  casino: { air: "floor", band: LOUNGE, bpm: 92, feel: "bossa" },
  strip: { air: "street", band: SUNSET, bpm: 78, feel: "pad" },
  hotel: { air: "lobby", band: SUNSET, bpm: 72, feel: "pad" },
  lounge: { air: "bar", band: LOUNGE, bpm: 76, feel: "bossa" },
  pool: { air: "beach", band: SUNSET, bpm: 98, feel: "bossa" },
  club: { air: "crowd", band: CLUB, bpm: 122, feel: "house" },
  water: { air: "reef", band: SUNSET, bpm: 56, feel: "pad" },
  calm: { air: "hush", band: SUNSET, bpm: 60, feel: "pad" },
};

/**
 * Steady layers of a place, each one filtered noise under a slow swell:
 * [filter, Hz, Q, gain, swells a second, depth of the swell, pan].
 */
const LAYERS = {
  murmur: [["bandpass", 420, 0.9, 0.27, 0.23, 0.35, -0.2], ["bandpass", 900, 1.8, 0.1, 0.61, 0.5, 0.3]],
  hubbub: [["bandpass", 480, 0.8, 0.31, 0.31, 0.3, 0.2], ["bandpass", 1150, 1.4, 0.11, 0.83, 0.5, -0.3]],
  whispers: [["bandpass", 520, 1.1, 0.13, 0.17, 0.5, 0.1]],
  surf: [["lowpass", 520, 0.3, 0.25, 0.09, 0.85, -0.35], ["bandpass", 1500, 0.4, 0.09, 0.125, 0.95, 0.4]],
  lapping: [["bandpass", 640, 0.7, 0.13, 0.37, 0.8, 0.2]],
  fountain: [["bandpass", 1700, 0.35, 0.09, 0.7, 0.15, 0]],
  rumble: [["lowpass", 95, 0.8, 0.5, 0.07, 0.4, 0], ["bandpass", 210, 1.2, 0.18, 0.16, 0.7, -0.2]],
  wind: [["bandpass", 380, 1.6, 0.2, 0.08, 0.8, -0.4], ["bandpass", 760, 2.4, 0.08, 0.13, 0.9, 0.5]],
  city: [["lowpass", 170, 0.6, 0.26, 0.05, 0.3, 0]],
  traffic: [["lowpass", 260, 0.7, 0.2, 0.043, 0.85, -0.6], ["lowpass", 340, 0.7, 0.16, 0.071, 0.9, 0.6]],
  steam: [["highpass", 4800, 0.5, 0.03, 0.21, 0.6, 0.3]],
  vent: [["bandpass", 235, 1.4, 0.18, 0.11, 0.2, 0]],
  engine: [["lowpass", 120, 1.2, 0.24, 0.19, 0.5, 0.3]],
  leaves: [["bandpass", 3100, 0.7, 0.03, 0.17, 0.9, -0.3]],
};

/**
 * The sound of each place. `beds` are LAYERS, `bass` is a club heard through a
 * wall, `shots` are the odd things that happen, every `gap` seconds or so.
 */
const AIRS = {
  floor: { beds: ["murmur"], shots: ["slots", "slots", "slots", "chips", "jackpot", "cheer"], gap: [1.6, 4.5] },
  tables: { beds: ["whispers"], shots: ["chips", "chips", "riffle", "glass", "slots"], gap: [3.5, 9] },
  sports: { beds: ["hubbub"], shots: ["cheer", "groan", "whistle", "glass", "slots"], gap: [4, 9] },
  lobby: { beds: ["whispers", "fountain"], shots: ["bell", "lift", "suitcase", "phone"], gap: [5, 12] },
  lifts: { beds: ["whispers"], shots: ["lift", "lift", "glass", "suitcase"], gap: [5, 11] },
  hall: { beds: ["vent"], shots: ["lift", "door", "ice", "suitcase"], gap: [8, 18] },
  hush: { beds: ["city"], shots: ["siren", "door", "lift"], gap: [14, 30] },
  spa: { beds: ["lapping", "steam"], shots: ["drip", "drip", "drip", "bowl"], gap: [1.8, 6] },
  bar: { beds: ["murmur"], shots: ["glass", "glass", "pour", "cork", "laugh"], gap: [4, 10] },
  sky: { beds: ["wind", "city", "whispers"], shots: ["glass", "cork", "siren", "horn"], gap: [6, 14] },
  bridge: { beds: ["wind", "traffic"], shots: ["horn", "tram", "horn", "suitcase"], gap: [6, 14] },
  crowd: { beds: ["hubbub"], shots: ["cheer", "glass", "cheer"], gap: [6, 14] },
  velvet: { beds: ["whispers"], bass: true, shots: ["glass", "cork", "riffle", "till"], gap: [5, 11] },
  backstage: { beds: ["vent", "whispers"], bass: true, shots: ["strum", "glass", "door", "cheer"], gap: [6, 14] },
  service: { beds: ["vent"], bass: true, shots: ["trolley", "door", "buzz", "drip"], gap: [6, 14] },
  shops: { beds: ["murmur", "fountain"], shots: ["till", "bell", "suitcase", "till"], gap: [5, 12] },
  expo: { beds: ["hubbub"], shots: ["chime", "robot", "phone", "till"], gap: [5, 12] },
  arena: { beds: ["hubbub", "vent"], shots: ["cheer", "whistle", "gong", "groan"], gap: [5, 12] },
  reef: { beds: ["rumble"], shots: ["bubbles", "bubbles", "drip", "deep"], gap: [3, 9] },
  jungle: { beds: ["rumble", "leaves"], shots: ["bubbles", "drip", "bird", "drip"], gap: [3, 8] },
  beach: { beds: ["surf"], shots: ["gull", "splash", "splash", "whistle", "laugh"], late: ["cricket", "splash"], gap: [4, 10] },
  cabanas: { beds: ["lapping", "leaves"], shots: ["splash", "ice", "cork", "gull"], late: ["cricket", "ice", "cork"], gap: [4, 11] },
  party: { beds: ["surf", "hubbub"], shots: ["splash", "cheer", "cork", "laugh"], gap: [5, 12] },
  street: { beds: ["traffic", "city"], shots: ["horn", "horn", "siren", "laugh", "bus"], late: ["horn", "siren", "bus", "laugh"], gap: [4, 11] },
  fair: { beds: ["traffic", "leaves"], shots: ["hooves", "trumpet", "horn", "laugh"], gap: [5, 12] },
  court: { beds: ["murmur"], shots: ["hooves", "clang", "trumpet", "cheer"], gap: [4, 10] },
  tomb: { beds: ["murmur", "vent"], shots: ["gong", "lift", "bird", "slots"], gap: [6, 14] },
  garage: { beds: ["engine", "traffic"], shots: ["tyres", "beep", "horn", "door"], gap: [4, 10] },
};

/** One-shots, each played somewhere to the left or right. They are far off, so most of them echo. */
const SHOTS = {
  slots: (out) => { const root = pickOf([72, 76, 79, 84]); [0, 4, 7, 12].forEach((n, i) => tone(midi(root + n), { at: i * 0.085, dur: 0.24, gain: 0.03, type: "triangle", out, wet: 0.7 })); },
  jackpot: (out) => { for (let i = 0; i < 22; i++) tone(midi([72, 76, 79, 84][i % 4] + (i > 11 ? 2 : 0)), { at: i * 0.08, dur: 0.3, gain: 0.034, type: "triangle", out, wet: 0.9 }); for (let i = 0; i < 16; i++) hiss({ at: 0.4 + i * 0.09, dur: 0.03, gain: 0.03, freq: between(2300, 3400), q: 3, out }); },
  chips: (out) => { for (let i = 0; i < 5; i++) hiss({ at: i * between(0.045, 0.07), dur: 0.03, gain: between(0.05, 0.11), freq: between(2300, 3300), q: 4, out }); },
  riffle: (out) => { for (let i = 0; i < 14; i++) hiss({ at: i * 0.028, dur: 0.028, gain: 0.05, freq: between(2600, 4000), q: 1.4, out }); },
  cheer: (out) => { hiss({ dur: between(1.4, 2.2), gain: 0.1, freq: 850, to: 1250, q: 0.8, attack: 0.35, out }); hiss({ at: 0.1, dur: 1.5, gain: 0.05, freq: 1900, q: 1.2, attack: 0.4, out }); },
  groan: (out) => hiss({ dur: 1.5, gain: 0.12, freq: 620, to: 260, q: 1.4, attack: 0.25, out }),
  laugh: (out) => { const f = between(300, 520); for (let i = 0; i < 5; i++) tone(f * (1 - i * 0.05), { at: i * 0.15, dur: 0.11, gain: 0.024, type: "sawtooth", to: f * 0.8, attack: 0.02, out: muffled(1100, out), wet: 0.5 }); },
  glass: (out) => { const f = between(2100, 3300); [1, 2.32, 4.25].forEach((k, i) => tone(f * k, { dur: 0.5 / (i + 1), gain: 0.03 / (i + 1), out, wet: 0.6 })); },
  pour: (out) => { hiss({ dur: 1.1, gain: 0.03, freq: 900, to: 2300, q: 2.2, attack: 0.15, out }); },
  ice: (out) => { for (let i = 0; i < 4; i++) tone(between(1700, 3100), { at: i * between(0.05, 0.1), dur: 0.09, gain: 0.03, out, wet: 0.4 }); },
  cork: (out) => { tone(420, { dur: 0.07, gain: 0.2, to: 130, out, wet: 0.7 }); hiss({ dur: 0.03, gain: 0.12, freq: 1400, out }); hiss({ at: 0.09, dur: 1.2, gain: 0.02, freq: 6200, q: 0.5, out }); },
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
  bus: (out) => { hiss({ dur: 1.4, gain: 0.07, freq: 190, to: 110, q: 0.8, attack: 0.4, out }); hiss({ at: 1.2, dur: 0.6, gain: 0.05, freq: 3200, q: 0.5, out }); },
  tram: (out) => { hiss({ dur: 3.4, gain: 0.09, freq: 300, to: 520, q: 1.4, attack: 1.3, out }); [79, 84].forEach((n, i) => tone(midi(n), { at: 0.4 + i * 0.28, dur: 0.7, gain: 0.03, out, wet: 0.6 })); },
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
  clang: (out) => [1, 1.71, 2.63, 3.9].forEach((k, i) => tone(740 * k, { dur: 0.9 / (i + 1), gain: 0.035 / (i + 1), type: "triangle", out, wet: 0.7 })),
  trumpet: (out) => { const hall = muffled(2100, out); [67, 67, 72, 76].forEach((n, i) => tone(midi(n), { at: [0, 0.16, 0.32, 0.62][i], dur: i === 3 ? 0.8 : 0.17, gain: 0.03, type: "sawtooth", attack: 0.02, out: hall, wet: 0.8 })); },
};

const pickOf = (list) => list[Math.floor(rng() * list.length)];

/** Something heard from another room or down the street: the top is gone. */
function muffled(freq, out) {
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = freq;
  filter.connect(out);
  filter.echo = out.echo;
  return filter;
}

/**
 * Which band a place plays, and what the place itself sounds like.
 * @param {string | null} name a key of SCENES, or null for silence
 * @param {{ air?: string, night?: boolean }} [place] air: a key of AIRS, if not the scene's own
 */
export function setScene(name, place = {}) {
  wanted = SCENES[name] ? { name, air: AIRS[place.air] ? place.air : SCENES[name].air } : null;
  night = Boolean(place.night);
  if (!ctx || ctx.state !== "running") return;
  // Rooms that share a band share the tune: it plays on through the door.
  if (scene.name !== (wanted?.name ?? null)) { scene.stopBand?.(); scene.name = wanted?.name ?? null; scene.stopBand = wanted && startBand(SCENES[wanted.name]); }
  if (scene.air !== (wanted?.air ?? null)) { scene.stopAir?.(); scene.air = wanted?.air ?? null; scene.stopAir = wanted && startAir(AIRS[wanted.air]); }
}

function layer([type, freq, q, gain, rate, depth, pan]) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  const lfo = ctx.createOscillator();
  const swell = ctx.createGain();
  src.buffer = noise;
  src.loop = true;
  // Each layer reads the shared noise at its own speed, so two of them never sound like one.
  src.playbackRate.value = between(0.9, 1.1);
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  amp.gain.value = 0.0001;
  amp.gain.setTargetAtTime(gain, ctx.currentTime, 0.9);
  lfo.frequency.value = rate;
  swell.gain.setValueAtTime(0, ctx.currentTime);
  swell.gain.setTargetAtTime(gain * depth, ctx.currentTime, 0.9);
  lfo.connect(swell).connect(amp.gain);
  src.connect(filter).connect(amp).connect(placed(pan, bus.ambience));
  src.start(0, rng() * 1.5);
  lfo.start();
  return () => {
    amp.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
    swell.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    src.stop(ctx.currentTime + 2.5);
    lfo.stop(ctx.currentTime + 2.5);
  };
}

function startAir({ beds, bass, shots, late, gap }) {
  const stops = beds.flatMap((name) => LAYERS[name].map(layer));
  if (bass) {
    const out = ctx.createGain();
    out.gain.value = 0.0001;
    out.gain.setTargetAtTime(1, ctx.currentTime, 1);
    out.connect(bus.ambience);
    let next = ctx.currentTime + 0.4;
    let beat = 0;
    const thump = setInterval(() => {
      for (; next < ctx.currentTime + 1.4; next += 60 / 122, beat += 1) {
        tone(62, { at: next - ctx.currentTime, dur: 0.24, gain: 0.2, to: 41, out });
        if (beat % 2) tone(midi([33, 29, 36, 31][Math.floor(beat / 8) % 4]), { at: next - ctx.currentTime + 0.24, dur: 0.2, gain: 0.12, out });
      }
    }, 800);
    stops.push(() => { clearInterval(thump); out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); });
  }
  let timer = 0;
  const later = () => {
    timer = setTimeout(() => {
      if (ctx.state === "running" && !getSetting("muted")) SHOTS[pickOf(night && late ? late : shots)](placed(between(-0.85, 0.85), bus.shots));
      later();
    }, between(...gap) * 1000);
  };
  later();
  stops.push(() => clearTimeout(timer));
  return () => stops.forEach((stop) => stop());
}

function startBand(spec) {
  const beat = 60 / spec.bpm;
  const out = ctx.createGain();
  out.gain.value = 0.0001;
  out.gain.setTargetAtTime(1, ctx.currentTime, 1);
  out.connect(bus.music);
  out.echo = ctx.createGain();
  out.echo.connect(bus.echo.music);
  let bar = 0;
  let next = ctx.currentTime + 0.15;
  const schedule = () => {
    while (next < ctx.currentTime + 1.2) {
      playBar(spec, bar++, next - ctx.currentTime, beat, out);
      next += beat * 4;
    }
  };
  schedule();
  const timer = setInterval(schedule, 700);
  return () => {
    clearInterval(timer);
    for (const node of [out, out.echo]) node.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35);
  };
}

function keys(note, at, dur, gain, out) {
  tone(midi(note), { at, dur, gain, out, attack: 0.012, wet: 0.4 });
  tone(midi(note + 12), { at, dur: dur * 0.35, gain: gain * 0.35, out });
}

function playBar({ band, feel }, bar, at, beat, out) {
  const start = Math.max(0, at);
  const [bass, chord] = band[Math.floor(bar / 2) % band.length];
  if (feel === "pad") {
    chord.forEach((n) => tone(midi(n), { at: start, dur: beat * 4.6, gain: 0.05, attack: beat, out, wet: 0.7 }));
    tone(midi(bass - 12), { at: start, dur: beat * 4, gain: 0.1, attack: 0.2, out });
    if (bar % 2) keys(chord[Math.floor(rng() * 4)] + 12, start + beat * between(1, 3), 1.6, 0.05, out);
    return;
  }
  const hats = feel === "house" ? [0.5, 1.5, 2.5, 3.5] : [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
  hats.forEach((b) => hiss({ at: start + b * beat, dur: 0.05, gain: b % 1 ? 0.05 : 0.028, freq: 7200, type: "highpass", out }));
  if (feel === "house") {
    for (let b = 0; b < 4; b++) tone(118, { at: start + b * beat, dur: 0.22, gain: 0.34, to: 44, out });
    [0.5, 1.5, 2.25, 3.5].forEach((b) => tone(midi(bass - 12), { at: start + b * beat, dur: 0.2, gain: 0.16, type: "sawtooth", out }));
    [1, 2.5].forEach((b) => chord.forEach((n) => tone(midi(n), { at: start + b * beat, dur: 0.22, gain: 0.045, type: "sawtooth", out, wet: 0.4 })));
    return;
  }
  [[0, 0], [1.5, 7], [2, 7], [3.5, 0]].forEach(([b, n]) => tone(midi(bass - 12 + n), { at: start + b * beat, dur: beat * 0.9, gain: 0.15, type: "triangle", out }));
  [0, 1.5, 3].forEach((b) => chord.forEach((n) => keys(n, start + b * beat, 0.5, 0.045, out)));
  if (rng() < 0.6) {
    let step = between(0, 1.5);
    for (let i = 0; i < 4; i++, step += rng() < 0.5 ? 0.5 : 0.75) {
      if (step < 4) keys(chord[Math.floor(rng() * 4)] + 12, start + step * beat, 0.45, 0.06, out);
    }
  }
}

/** Open the audio context on the first gesture and pause it in the background. */
export function armSound() {
  if (typeof window === "undefined" || armSound.done) return;
  armSound.done = true;
  const start = () => {
    if (!open()) return;
    waking = true;
    ctx.resume().then(() => { if (wanted && !scene.name) setScene(wanted.name, { air: wanted.air, night }); }).catch(() => {}).finally(() => { waking = false; });
    window.removeEventListener("pointerdown", start, true);
    window.removeEventListener("keydown", start, true);
  };
  window.addEventListener("pointerdown", start, true);
  window.addEventListener("keydown", start, true);
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
  onSettingChange(() => setVolumes());
}
