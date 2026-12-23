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
let scene = null;
let wanted = null;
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
  set(bus.music, getSetting("music") * 0.5);
  set(bus.sfx, getSetting("sfx"));
  set(bus.ambience, getSetting("ambience") * 0.6);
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
  if (wet) { const send = ctx.createGain(); send.gain.value = wet; amp.connect(send).connect(bus.room); }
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

/** murmur: crowd; chimes: slot aisle; surf: waves; band: chords, tempo and feel. */
const SCENES = {
  casino: { murmur: 0.1, chimes: 0.4, band: LOUNGE, bpm: 92, feel: "bossa" },
  strip: { murmur: 0.07, surf: 0.05, band: SUNSET, bpm: 78, feel: "pad" },
  hotel: { murmur: 0.035, band: SUNSET, bpm: 72, feel: "pad" },
  lounge: { murmur: 0.07, band: LOUNGE, bpm: 76, feel: "bossa" },
  pool: { murmur: 0.045, surf: 0.17, band: SUNSET, bpm: 98, feel: "bossa" },
  club: { murmur: 0.08, band: CLUB, bpm: 122, feel: "house" },
  water: { surf: 0.1, band: SUNSET, bpm: 56, feel: "pad" },
  calm: { band: SUNSET, bpm: 60, feel: "pad" },
};

/** Which bed a resort room plays: a key of SCENES, or null for silence. */
export function setScene(name) {
  wanted = SCENES[name] ? name : null;
  if (!ctx || ctx.state !== "running" || scene?.name === wanted) return;
  scene?.stop();
  scene = wanted ? startScene(wanted) : null;
}

function bed({ freq, q, gain, rate, depth }) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  const lfo = ctx.createOscillator();
  const swell = ctx.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  amp.gain.value = 0.0001;
  amp.gain.setTargetAtTime(gain, ctx.currentTime, 0.9);
  lfo.frequency.value = rate;
  swell.gain.value = gain * depth;
  lfo.connect(swell).connect(amp.gain);
  src.connect(filter).connect(amp).connect(bus.ambience);
  src.start();
  lfo.start();
  return () => {
    amp.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
    src.stop(ctx.currentTime + 2);
    lfo.stop(ctx.currentTime + 2);
  };
}

function startScene(name) {
  const spec = SCENES[name];
  const stops = [];
  if (spec.murmur) {
    stops.push(bed({ freq: 420, q: 0.9, gain: spec.murmur, rate: 0.23, depth: 0.35 }));
    stops.push(bed({ freq: 900, q: 1.8, gain: spec.murmur * 0.4, rate: 0.61, depth: 0.5 }));
  }
  if (spec.surf) stops.push(bed({ freq: 560, q: 0.4, gain: spec.surf, rate: 0.11, depth: 0.85 }));

  const beat = 60 / spec.bpm;
  const out = ctx.createGain();
  out.gain.value = 0.0001;
  out.gain.setTargetAtTime(1, ctx.currentTime, 1);
  out.connect(bus.music);
  let bar = 0;
  let next = ctx.currentTime + 0.15;
  const schedule = () => {
    while (next < ctx.currentTime + 1.2) {
      playBar(spec, bar++, next - ctx.currentTime, beat, out);
      next += beat * 4;
    }
    if (spec.chimes && rng() < spec.chimes) {
      const root = [72, 76, 79, 84][Math.floor(rng() * 4)];
      [0, 4, 7].forEach((n, i) => tone(midi(root + n), { at: i * 0.09, dur: 0.25, gain: 0.018, type: "triangle", out: bus.ambience, wet: 0.6 }));
    }
  };
  schedule();
  const timer = setInterval(schedule, 700);
  stops.push(() => { clearInterval(timer); out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35); });
  return { name, stop: () => stops.forEach((stop) => stop()) };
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
    ctx.resume().then(() => { if (wanted && !scene) setScene(wanted); }).catch(() => {}).finally(() => { waking = false; });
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
