/**
 * Every sound in the resort, synthesised with Web Audio: table and machine
 * effects and a small generative lounge band here, the places themselves in
 * ambience.js. Nothing is downloaded. The context opens on the first key press or tap.
 */
import { AIRS, openPlace, placed, writeAhead } from "./ambience.js";
import { seeded } from "./gfx/hash.js";
import { getSetting, onSettingChange } from "./settings.js";

const rng = seeded(20031999);
let ctx = null;
let bus = null;
let noise = null;
/** What is heard now. */
const heard = { band: null, stopBand: null, place: null };
/** Where the player is, and the screens open on top, the newest last. Either may be set before sound is allowed. */
let base = null;
const covers = [];
/** Wheels and drums still turning. They stop with the place they are in. */
const rolls = new Set();
/** Until when a gesture made before the audio clock has started may leave a sound behind, so that it is heard too. */
let waking = 0;
const WAKING_MS = 500;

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
  // Echoes follow the volume of whatever made them.
  bus.echo = {};
  for (const name of ["music", "sfx"]) {
    bus.echo[name] = ctx.createGain();
    bus.echo[name].connect(bus.room);
    bus[name].echo = bus.echo[name];
  }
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
  for (const [name, level] of Object.entries(levels)) { set(bus[name], level); if (bus.echo[name]) set(bus.echo[name], level); }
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
  if (!ctx || (ctx.state !== "running" && performance.now() > waking) || getSetting("muted")) return;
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
  const out = placed(ctx, foot * 0.14, bus.sfx);
  tone(thump * pitch, { dur: 0.07, gain: thumpGain * force, to: thump * pitch * 0.62, out });
  hiss({ at: between(0, 0.008), dur, gain: scuffGain * force, freq: scuff * between(0.85, 1.2), q: 0.8, out });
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
  const stop = () => {
    if (!rolls.delete(stop)) return;
    amp.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.18);
    src.stop(ctx.currentTime + 0.9);
    lfo.stop(ctx.currentTime + 0.9);
  };
  rolls.add(stop);
  return stop;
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

/** @returns {{ name: string, air: string, night: boolean } | null} null is silence */
function wish(name, { air, night = false } = {}) {
  return SCENES[name] ? { name, air: AIRS[air] ? air : SCENES[name].air, night } : null;
}

/** Make what is heard match the screen on top, or the place underneath when nothing covers it. */
function settle() {
  if (!ctx || ctx.state !== "running") return;
  const { name = null, air = null } = (covers.length ? covers.at(-1).want : base) ?? {};
  const night = Boolean(base?.night);
  // Rooms that share a band share the tune: it plays on through the door.
  if (heard.band !== name) { heard.stopBand?.(); heard.band = name; heard.stopBand = name && startBand(SCENES[name]); }
  if ((heard.place?.name ?? null) !== air) {
    heard.place?.leave();
    for (const stop of [...rolls]) stop();
    heard.place = air && openPlace({ ctx, tone, hiss, rng, to: bus.ambience, quiet: () => ctx.state !== "running" || getSetting("muted") }, air, night);
  }
  // A screen has no clock of its own: it is night there when it is night outside.
  if (heard.place) heard.place.night = night;
}

/**
 * Where the player is: the band there, and what the place itself sounds like.
 * Whatever played before fades out. A screen covering the place keeps its own sound.
 * @param {string | null} name a key of SCENES, or null for silence
 * @param {{ air?: string, night?: boolean }} [place] air: a key of AIRS, if not the scene's own
 */
export function setScene(name, place) {
  base = wish(name, place);
  settle();
}

/**
 * A screen opened on top of a place, with a sound of its own until it is lifted.
 * The place underneath comes back by itself, so no screen has to remember it.
 * @param {string | null} name as in setScene
 * @param {{ air?: string, night?: boolean }} [place]
 * @returns {{ change: (name: string | null, place?: { air?: string, night?: boolean }) => void, lift: () => void }}
 */
export function coverScene(name, place) {
  const cover = { want: wish(name, place) };
  covers.push(cover);
  settle();
  return {
    change(next, at) { cover.want = wish(next, at); settle(); },
    lift() { const i = covers.indexOf(cover); if (i >= 0) { covers.splice(i, 1); settle(); } },
  };
}

let hush = null;

/** Silence the place while a game plays its own music, and give it back after. */
export function hushScene(quiet) {
  if (quiet) hush ??= coverScene(null);
  else { hush?.lift(); hush = null; }
}

/** The band and the place being heard now, for checks. */
export const nowPlaying = () => ({ band: heard.band, air: heard.place?.name ?? null, night: heard.place?.night ?? false, layers: heard.place?.layers ?? 0, covers: covers.length });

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

/** A finger going down does not count as a gesture until it lifts, so listen to both ends of a touch. */
const GESTURES = ["pointerdown", "pointerup", "click", "keydown"];

/** Open the audio context on the first gesture the browser accepts, and pause it in the background. */
export function armSound() {
  if (typeof window === "undefined" || armSound.done) return;
  armSound.done = true;
  // Kept for the whole visit: the browser may refuse one gesture and take the next, and a phone call stops the clock again.
  const start = () => {
    if (ctx?.state === "running") return;
    if (!open()) return;
    waking = performance.now() + WAKING_MS;
    ctx.onstatechange = settle;
    ctx.resume().then(settle).catch(() => {});
  };
  for (const type of GESTURES) window.addEventListener(type, start, true);
  // The loops are written while nobody is waiting for them.
  (globalThis.requestIdleCallback ?? ((run) => setTimeout(run, 1200)))(writeAhead);
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
  onSettingChange(() => setVolumes());
}
